import { useEffect, useState } from 'react'
import { Pencil, Trophy } from 'lucide-react'
import Sheet from '../components/Sheet'
import GroupView from '../components/GroupView'
import PlayerForm from '../components/PlayerForm'
import { isPlayable, type Pairing } from '../logic/bracket'
import type { MatchState } from '../logic/match'
import { TOURNAMENT_NAME_LENGTH, type Id, type Match, type Tournament } from '../logic/model'
import { correctWinner, getFollowing, getTournamentState, startMatch } from '../logic/tournament'
import { deleteTournament, getFinalStates, getMatches, getPlayers, getTournament, getTournaments, newId, saveTournament } from '../storage/db'

interface Data {
  tournament: Tournament
  matches: Match[]
  names: Map<Id, string>
  finalStates: Map<Id, MatchState>
}

const ROUND_NAMES = ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale']

async function loadBracket(tournamentId: Id): Promise<Data | undefined> {
  const [tournament, all, players] = await Promise.all([getTournament(tournamentId), getMatches(), getPlayers()])
  if (!tournament) return
  const matches = all.filter((m) => m.tournamentId === tournamentId)
  return { tournament, matches, names: new Map(players.map((p) => [p.id, p.name])), finalStates: await getFinalStates(matches) }
}

interface Props {
  tournamentId: Id
  onOpen: (matchId: Id) => void
  onExit: () => void
}

export default function BracketScreen({ tournamentId, onOpen, onExit }: Props) {
  const [data, setData] = useState<Data>()
  const [selected, setSelected] = useState<Match>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [others, setOthers] = useState<Tournament[]>() // gesetzt, solange umbenannt wird

  useEffect(() => {
    void loadBracket(tournamentId).then(setData)
  }, [tournamentId])

  if (!data) return null
  const { tournament, matches, names, finalStates } = data
  const state = getTournamentState(tournament, matches, finalStates)
  const { bracket, thirdPlace, next, championId } = state

  async function play(pairing: Pairing) {
    if (pairing.matchId) return onOpen(pairing.matchId)
    const started = startMatch(tournament, state, pairing, newId())
    await saveTournament(started.tournament, [started.match])
    onOpen(started.match.id)
  }

  const select = (p: Pairing) => (p.winnerId ? setSelected(matches.find((m) => m.id === p.matchId)) : play(p))

  function score({ matchId }: Pairing, playerId: Id) {
    const player = finalStates.get(matchId!)?.players.find((p) => p.id === playerId)
    return matches.find((m) => m.id === matchId)?.format.setsToWinMatch === 1 ? player?.legs : player?.sets
  }

  async function correct(matchId: Id) {
    const result = correctWinner(tournament, matches, matchId)
    await saveTournament(result.tournament, result.changed)
    setSelected(undefined)
    setData(await loadBracket(tournamentId))
  }

  async function openRename() {
    setOthers((await getTournaments()).filter((t) => t.id !== tournamentId))
  }

  async function rename(name: string) {
    const renamed = { ...tournament, name }
    await saveTournament(renamed)
    setOthers(undefined)
    setData({ ...data!, tournament: renamed })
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
        {id && score(pairing, id)}
      </span>
    )
  }

  const pairingButton = (pairing: Pairing) => (
    <button
      className={pairing === next ? 'next' : ''}
      disabled={pairing.bye || (!pairing.winnerId && !isPlayable(pairing))}
      onClick={() => select(pairing)}
    >
      {playerRow(pairing, 0)}
      {playerRow(pairing, 1)}
    </button>
  )

  const isDecider = !!selected && selected.playerIds.length > 2
  const loserId = selected?.playerIds.find((id) => id !== selected.winnerId)

  return (
    <div className="tournament">
      <header>
        <button className="back" onClick={onExit}>
          Zurück
        </button>
        <h1>
          <button aria-label={`${tournament.name}, umbenennen`} onClick={openRename}>
            {tournament.name}
            <Pencil aria-hidden />
          </button>
        </h1>
        <button className="back danger" onClick={() => setConfirmDelete(true)}>
          Löschen
        </button>
      </header>

      {tournament.group ? (
        <GroupView state={state} playoff={tournament.group.playoff} league={tournament.group.league} names={names} score={score} onSelect={select} />
      ) : (
        <div className="bracket">
          {bracket.map((pairings, r) => (
            <section key={r}>
              <h2 className="list-title">{ROUND_NAMES[bracket.length - 1 - r]}</h2>
              {pairings.map((pairing, i) => (
                <div key={i} className="pairing">
                  {pairingButton(pairing)}
                </div>
              ))}
              {thirdPlace && r === bracket.length - 1 && (
                <div className="pairing third-place">
                  <h2 className="list-title">Spiel um Platz 3</h2>
                  {pairingButton(thirdPlace)}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {championId && (
        <p className="champion">
          <Trophy aria-hidden /> {names.get(championId)} gewinnt das Turnier
        </p>
      )}
      {next && (
        <button className="primary wide" onClick={() => play(next)}>
          {next.matchId ? 'Weiterspielen' : 'Nächstes Spiel'}: {next.players.length > 2 ? 'Entscheidungsleg' : next.players.map((id) => names.get(id!)).join(' gegen ')}
        </button>
      )}

      {selected && (
        <Sheet title={`${names.get(selected.winnerId!)} gewinnt ${isDecider ? 'das Entscheidungsleg' : `gegen ${names.get(loserId!)}`}`} closeLabel="Schließen" onClose={() => setSelected(undefined)}>
          <button onClick={() => onOpen(selected.id)}>Spiel ansehen</button>
          {!isDecider && getFollowing(tournament, selected.id).length > 0 && <p>Bei einer Korrektur werden Folgespiele abgebrochen, die auf diesem Ergebnis aufbauen.</p>}
          {!isDecider && (
            <button className="danger" onClick={() => correct(selected.id)}>
              Korrigieren: {names.get(loserId!)} hat gewonnen
            </button>
          )}
        </Sheet>
      )}

      {others && (
        <Sheet title="Turnier umbenennen" onClose={() => setOthers(undefined)}>
          <PlayerForm name={tournament.name} maxLength={TOURNAMENT_NAME_LENGTH} others={others} onSave={rename} />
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
