import { useEffect, useState } from 'react'
import CricketBoard from '../components/CricketBoard'
import DartPad from '../components/DartPad'
import PlayerBoard from '../components/PlayerBoard'
import Sheet from '../components/Sheet'
import ThemeButton from '../components/ThemeButton'
import TurnDisplay from '../components/TurnDisplay'
import { suggestCheckout } from '../logic/checkout'
import { createDartRecord, formatAverage, getMatchState, getRematchOrder, type PlayerState } from '../logic/match'
import type { DartRecord, Id, Match } from '../logic/model'
import { getFollowing } from '../logic/tournament'
import { dartLabel, type Dart } from '../logic/x01'
import { addDart, deleteMatch, getDarts, getMatch, getPlayers, getTournament, newId, removeLastDart, saveMatch } from '../storage/db'
import MatchSummary from './MatchSummary'

interface Game {
  match: Match
  darts: DartRecord[]
  names: Map<Id, string>
  /** Turnierspiel, auf dessen Ergebnis schon ein weiteres Spiel aufbaut. */
  locked: boolean
}

/** Nur das Entscheidungsleg einer Gruppe hat im Turnier mehr als 2 Spieler. */
const isDecider = (match: Match) => !!match.tournamentId && match.playerIds.length > 2

interface Props {
  matchId: Id
  onOpen: (matchId: Id) => void
  onExit: () => void
}

export default function GameScreen({ matchId, onOpen, onExit }: Props) {
  const [game, setGame] = useState<Game>()
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  useWakeLock()

  useEffect(() => {
    void Promise.all([getMatch(matchId), getDarts(matchId), getPlayers()]).then(async ([match, darts, players]) => {
      if (!match) return
      const tournament = match.tournamentId ? await getTournament(match.tournamentId) : undefined
      const locked = match.winnerCorrected || (!!tournament && getFollowing(tournament, matchId).length > 0)
      setGame({ match, darts, names: new Map(players.map((p) => [p.id, p.name])), locked })
    })
  }, [matchId])

  if (!game) return null
  const { match, darts, names, locked } = game
  const state = getMatchState(match, darts)
  const active = state.players[state.active]

  /** Zeigt den neuen Stand sofort an und speichert Darts und Match-Ergebnis im Hintergrund. */
  function update(nextDarts: DartRecord[], saveDart: Promise<unknown>) {
    const { places, over } = getMatchState(match, nextDarts)
    const next: Match = {
      ...match,
      winnerId: places[0] ?? null,
      // Beim Entscheidungsleg im Turnier werden immer alle Plätze ausgespielt.
      playOn: isDecider(match) || (match.playOn && places.length > 0),
      status: over ? 'finished' : 'running',
      finishedAt: over ? Date.now() : null,
    }
    setGame({ ...game!, match: next, darts: nextDarts })
    const changed = next.status !== match.status || next.winnerId !== match.winnerId
    const saveResult = changed ? saveMatch(next) : null
    Promise.all([saveDart, saveResult]).catch(() => setSaveFailed(true))
  }

  function throwDart(dart: Dart) {
    const record = createDartRecord(match, darts, dart)
    update([...darts, record], addDart(record))
  }

  const undo = () => update(darts.slice(0, -1), removeLastDart(match.id))

  async function pause() {
    await saveMatch({ ...match, status: 'paused' })
    onExit()
  }

  async function discard() {
    await deleteMatch(match.id)
    onExit()
  }

  /** Wechselt zwischen Zusammenfassung und Spiel um die weiteren Plätze. */
  async function setPlayOn(playOn: boolean) {
    const next: Match = { ...match, playOn: true, status: playOn ? 'running' : 'finished', finishedAt: playOn ? null : Date.now() }
    await saveMatch(next)
    setConfirmEnd(false)
    setGame({ ...game!, match: next })
  }

  async function rematch() {
    const playerIds = getRematchOrder(getMatchState(match, darts))
    const next: Match = { ...match, id: newId(), playerIds, status: 'running', winnerId: null, playOn: false, winnerCorrected: false, tournamentId: null, createdAt: Date.now(), finishedAt: null }
    await saveMatch(next)
    onOpen(next.id)
  }

  const isCricket = match.config.mode === 'cricket'
  const showSets = match.format.setsToWinMatch > 1
  const score = (p: PlayerState) => `${showSets ? `${p.sets} Sets · ` : ''}${p.legs} Legs`

  /** Inhalt eines Spielerfelds, gleich für X01 und Cricket. */
  const card = (p: PlayerState) => (
    <>
      <div>
        <LegAverage player={p} />
        <div className="row">
          <span className="name">{names.get(p.id)}</span>
          <small>{score(p)}</small>
        </div>
      </div>
      <div className="row">
        <span className="rest">{isCricket ? p.cricket.score : p.rest}</span>
        <Average player={p} />
      </div>
      <TurnDisplay player={p} />
    </>
  )

  if (match.status === 'finished') {
    const canPlayOn = state.places.length < state.players.length - 1
    return (
      <MatchSummary
        game={{ match, darts }}
        state={state}
        winnerId={match.winnerId!}
        corrected={match.winnerCorrected}
        names={names}
        showSets={showSets}
        onPlayOn={canPlayOn ? () => setPlayOn(true) : undefined}
        onRematch={match.tournamentId ? undefined : rematch}
        onExit={onExit}
        onUndo={locked ? undefined : undo}
        onDiscard={locked ? undefined : discard}
      />
    )
  }

  const dartsLeft = state.newTurn ? 3 : 3 - active.turn.length
  const checkout = match.config.mode === 'x01' && suggestCheckout(active.rest, dartsLeft, match.config.outRule)

  return (
    <div className="game">
      <div className="scoreboard">
        <header>
          <button className="back" onClick={pause}>
            Pause
          </button>
          <span>
            {showSets && `Set ${state.setNo} · `}Leg {state.legNo}
          </span>
          <ThemeButton />
          <button className="back danger" onClick={() => setConfirmEnd(true)}>
            Beenden
          </button>
        </header>
        {saveFailed && <p className="error" role="alert">Speichern fehlgeschlagen. Bitte die App neu öffnen.</p>}

        {isCricket && <CricketBoard state={state} card={card} />}
        {!isCricket && state.players.length > 1 && <PlayerBoard state={state} card={card} />}

        <section className="active-player">
          <div>
            <LegAverage player={active} />
            <div className="row">
              <span className="name">{names.get(active.id)}</span>
              <small>
                {active.legDarts + (state.newTurn ? 0 : active.turn.length)} Darts
                {!isCricket && state.players.length === 1 && ` · ${score(active)}`}
              </small>
              <Average player={active} unit={isCricket ? ' Marks' : ''} />
            </div>
          </div>
          {!isCricket && (
            <div className="row">
              <span className="score-value">{active.rest}</span>
              {checkout && (
                <div className="checkout">
                  <small>Checkout</small>
                  {checkout.map(dartLabel).join('  ')}
                </div>
              )}
            </div>
          )}
          <TurnDisplay player={active} unit={isCricket ? ' Marks' : ''} />
        </section>
      </div>

      <DartPad cricketOnly={isCricket} onDart={throwDart} onUndo={darts.length > 0 ? undo : undefined} />

      {confirmEnd && (
        <Sheet title="Spiel beenden?" onClose={() => setConfirmEnd(false)}>
          {match.winnerId ? (
            <button onClick={() => setPlayOn(false)}>Beenden und Ergebnis behalten</button>
          ) : (
            <p>Es wird gelöscht und zählt nicht für die Statistik.</p>
          )}
          <button className="danger" onClick={discard}>
            Spiel verwerfen
          </button>
        </Sheet>
      )}
    </div>
  )
}

const Average = ({ player, unit = '' }: { player: PlayerState; unit?: string }) => (
  <span className="average">
    Ø {formatAverage(player)}
    {unit}
  </span>
)

const LegAverage = ({ player }: { player: PlayerState }) => (
  <small className="leg-average">Leg Ø {formatAverage({ points: player.legPoints, darts: player.legDarts })}</small>
)

/** Hält den Bildschirm an. Der Browser gibt die Sperre beim Verlassen der App frei, daher neu anfordern. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let done = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      lock = await navigator.wakeLock?.request('screen').catch(() => undefined)
      if (done) void lock?.release()
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      done = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}
