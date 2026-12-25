import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import Sheet from '../components/Sheet'
import { correctWinner, getBracket, hasFollowing, isPlayable, type Pairing } from '../logic/bracket'
import { getMatchState } from '../logic/match'
import type { Id, Match, Tournament } from '../logic/model'
import { deleteTournament, getDarts, getMatches, getPlayers, getTournament, newId, saveTournament } from '../storage/db'

interface Data {
  tournament: Tournament
  matches: Match[]
  names: Map<Id, string>
  /** Gewonnene Legs (oder Sets) je beendetem Match und Spieler. */
  scores: Map<Id, Map<Id, number>>
}

const ROUND_NAMES = ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale']

async function loadBracket(tournamentId: Id): Promise<Data | undefined> {
  const [tournament, all, players] = await Promise.all([getTournament(tournamentId), getMatches(), getPlayers()])
  if (!tournament) return
  const matches = all.filter((m) => m.tournamentId === tournamentId)
  const scores = await Promise.all(
    matches
      .filter((m) => m.status === 'finished')
      .map(async (m) => {
        const state = getMatchState(m, await getDarts(m.id))
        return [m.id, new Map(state.players.map((p) => [p.id, m.format.setsToWinMatch > 1 ? p.sets : p.legs]))] as const
      }),
  )
  return { tournament, matches, names: new Map(players.map((p) => [p.id, p.name])), scores: new Map(scores) }
}

const createMatch = ({ id, config, format }: Tournament, playerIds: Id[]): Match => ({
  id: newId(),
  status: 'running',
  config,
  format,
  playerIds,
  winnerId: null,
  winnerCorrected: false,
  tournamentId: id,
  createdAt: Date.now(),
  finishedAt: null,
})

interface Props {
  tournamentId: Id
  onOpen: (matchId: Id) => void
  onExit: () => void
}

export default function BracketScreen({ tournamentId, onOpen, onExit }: Props) {
  const [data, setData] = useState<Data>()
  const [selected, setSelected] = useState<Match>()
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    void loadBracket(tournamentId).then(setData)
  }, [tournamentId])

  if (!data) return null
  const { tournament, matches, names, scores } = data
  const bracket = getBracket(tournament, matches)
  const next = bracket.flat().find(isPlayable)
  const winnerId = bracket.at(-1)![0].winnerId

  async function play({ matchId, players }: Pairing) {
    if (matchId) return onOpen(matchId)
    const match = createMatch(tournament, players as Id[])
    const rounds = tournament.rounds.map((ids, r) => ids.map((id, i) => (bracket[r][i].players === players ? match.id : id)))
    await saveTournament({ ...tournament, rounds }, [match])
    onOpen(match.id)
  }

  async function correct(matchId: Id) {
    const result = correctWinner(tournament, matches, matchId)
    await saveTournament(result.tournament, result.changed)
    setSelected(undefined)
    setData(await loadBracket(tournamentId))
  }

  async function remove() {
    await deleteTournament(tournamentId)
    onExit()
  }

  const playerRow = (pairing: Pairing, k: 0 | 1) => {
    const id = pairing.players[k]
    const className = id ? (id === pairing.winnerId ? 'won' : '') : 'open'
    return (
      <span className={className}>
        <span className="name">{id ? names.get(id) : pairing.bye ? 'Freilos' : '–'}</span>
        {id && pairing.matchId && scores.get(pairing.matchId)?.get(id)}
      </span>
    )
  }

  const loserId = selected?.playerIds.find((id) => id !== selected.winnerId)

  return (
    <div className="tournament">
      <header>
        <button className="back" onClick={onExit}>
          Zurück
        </button>
        <h1>{tournament.name}</h1>
        <button className="back danger" onClick={() => setConfirmDelete(true)}>
          Löschen
        </button>
      </header>

      <div className="bracket">
        {bracket.map((pairings, r) => (
          <section key={r}>
            <h2 className="list-title">{ROUND_NAMES[bracket.length - 1 - r]}</h2>
            {pairings.map((pairing, i) => (
              <div key={i} className="pairing">
                <button
                  className={pairing === next ? 'next' : ''}
                  disabled={pairing.bye || (!pairing.winnerId && !isPlayable(pairing))}
                  onClick={() => (pairing.winnerId ? setSelected(matches.find((m) => m.id === pairing.matchId)) : play(pairing))}
                >
                  {playerRow(pairing, 0)}
                  {playerRow(pairing, 1)}
                </button>
              </div>
            ))}
          </section>
        ))}
      </div>

      {winnerId && (
        <p className="champion">
          <Trophy aria-hidden /> {names.get(winnerId)} gewinnt das Turnier
        </p>
      )}
      {next && (
        <button className="primary wide" onClick={() => play(next)}>
          {next.matchId ? 'Weiterspielen' : 'Nächstes Spiel'}: {next.players.map((id) => names.get(id!)).join(' gegen ')}
        </button>
      )}

      {selected && (
        <Sheet title={`${names.get(selected.winnerId!)} gewinnt gegen ${names.get(loserId!)}`} closeLabel="Schließen" onClose={() => setSelected(undefined)}>
          <button onClick={() => onOpen(selected.id)}>Spiel ansehen</button>
          {hasFollowing(tournament, selected.id) && <p>Bei einer Korrektur werden Folgespiele abgebrochen, die auf diesem Ergebnis aufbauen.</p>}
          <button className="danger" onClick={() => correct(selected.id)}>
            Korrigieren: {names.get(loserId!)} hat gewonnen
          </button>
        </Sheet>
      )}

      {confirmDelete && (
        <Sheet title="Turnier löschen?" onClose={() => setConfirmDelete(false)}>
          <p>Die einzelnen Spiele bleiben im Verlauf und in der Statistik.</p>
          <button className="danger" onClick={remove}>
            Turnier löschen
          </button>
        </Sheet>
      )}
    </div>
  )
}
