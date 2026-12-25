import { useEffect, useState } from 'react'
import CricketBoard from '../components/CricketBoard'
import DartPad from '../components/DartPad'
import Sheet from '../components/Sheet'
import TurnDisplay from '../components/TurnDisplay'
import { suggestCheckout } from '../logic/checkout'
import { createDartRecord, formatAverage, getMatchState, type PlayerState } from '../logic/match'
import type { DartRecord, Id, Match } from '../logic/model'
import { dartLabel, type Dart } from '../logic/x01'
import { addDart, getDarts, getMatch, getPlayers, newId, removeLastDart, saveMatch } from '../storage/db'
import MatchSummary from './MatchSummary'

interface Game {
  match: Match
  darts: DartRecord[]
  names: Map<Id, string>
}

interface Props {
  matchId: Id
  onOpen: (matchId: Id) => void
  onExit: () => void
}

export default function GameScreen({ matchId, onOpen, onExit }: Props) {
  const [game, setGame] = useState<Game>()
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirmAbort, setConfirmAbort] = useState(false)
  useWakeLock()

  useEffect(() => {
    void Promise.all([getMatch(matchId), getDarts(matchId), getPlayers()]).then(([match, darts, players]) => {
      if (match) setGame({ match, darts, names: new Map(players.map((p) => [p.id, p.name])) })
    })
  }, [matchId])

  if (!game) return null
  const { match, darts, names } = game
  const state = getMatchState(match, darts)
  const active = state.players[state.active]

  /** Zeigt den neuen Stand sofort an und speichert Darts und Match-Ergebnis im Hintergrund. */
  function update(nextDarts: DartRecord[], saveDart: Promise<unknown>) {
    const { winnerId } = getMatchState(match, nextDarts)
    const next: Match = { ...match, winnerId, status: winnerId ? 'finished' : 'running', finishedAt: winnerId ? Date.now() : null }
    setGame({ match: next, darts: nextDarts, names })
    const saveResult = winnerId !== match.winnerId ? saveMatch(next) : null
    Promise.all([saveDart, saveResult]).catch(() => setSaveFailed(true))
  }

  function throwDart(dart: Dart) {
    const record = createDartRecord(match, darts, dart)
    update([...darts, record], addDart(record))
  }

  const undo = () => update(darts.slice(0, -1), removeLastDart(match.id))

  async function leave(status: 'paused' | 'aborted') {
    await saveMatch({ ...match, status, finishedAt: status === 'aborted' ? Date.now() : null })
    onExit()
  }

  async function rematch() {
    const next: Match = { ...match, id: newId(), status: 'running', winnerId: null, winnerCorrected: false, tournamentId: null, createdAt: Date.now(), finishedAt: null }
    await saveMatch(next)
    onOpen(next.id)
  }

  const showSets = match.format.setsToWinMatch > 1
  const score = (p: PlayerState) => `${showSets ? `${p.sets} Sets · ` : ''}${p.legs} Legs`

  if (state.winnerId) {
    return <MatchSummary cricket={match.config.mode === 'cricket'} state={state} names={names} showSets={showSets} onRematch={rematch} onExit={onExit} onUndo={undo} />
  }

  const dartsLeft = state.newTurn ? 3 : 3 - active.turn.length
  const isCricket = match.config.mode === 'cricket'
  const checkout = match.config.mode === 'x01' && suggestCheckout(active.rest, dartsLeft, match.config.outRule)

  return (
    <div className="game">
      <header>
        <button className="back" onClick={() => leave('paused')}>
          Pause
        </button>
        <span>
          {showSets && `Set ${state.setNo} · `}Leg {state.legNo}
        </span>
        <button className="back danger" onClick={() => setConfirmAbort(true)}>
          Beenden
        </button>
      </header>
      {saveFailed && <p className="error" role="alert">Speichern fehlgeschlagen. Bitte die App neu öffnen.</p>}

      {isCricket && <CricketBoard state={state} names={names} score={score} />}
      {!isCricket && state.players.length > 1 && (
        <ol className="players">
          {state.players.map((p) => (
            <li key={p.id} aria-current={p === active || undefined}>
              <span className="name">{names.get(p.id)}</span>
              <span className="rest">{p.rest}</span>
              <TurnDisplay player={p} />
              <small>{score(p)}</small>
            </li>
          ))}
        </ol>
      )}

      <section className="active-player">
        <div className="name">{names.get(active.id)}</div>
        {!isCricket && <div className="score-value">{active.rest}</div>}
        <TurnDisplay player={active} />
        {!isCricket && <div className="checkout">{checkout && checkout.map(dartLabel).join('  ')}</div>}
        <small>
          {isCricket ? 'Marks pro Runde' : 'Average'} {formatAverage(active)} ·{' '}
          {active.darts + (state.newTurn ? 0 : active.turn.length)} Darts
          {!isCricket && state.players.length === 1 && ` · ${score(active)}`}
        </small>
      </section>

      <DartPad onDart={throwDart} onUndo={darts.length > 0 ? undo : undefined} />

      {confirmAbort && (
        <Sheet title="Spiel beenden?" onClose={() => setConfirmAbort(false)}>
          <p>Es zählt dann nicht für die Statistik und lässt sich nicht fortsetzen.</p>
          <button className="danger" onClick={() => leave('aborted')}>
            Spiel beenden
          </button>
        </Sheet>
      )}
    </div>
  )
}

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
