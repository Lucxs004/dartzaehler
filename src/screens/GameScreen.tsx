import { useEffect, useState } from 'react'
import DartPad from '../components/DartPad'
import TurnDisplay from '../components/TurnDisplay'
import { suggestCheckout } from '../logic/checkout'
import { createDartRecord, getMatchState, type PlayerState } from '../logic/match'
import type { DartRecord, Id, Match } from '../logic/model'
import { dartLabel, type Dart } from '../logic/x01'
import { addDart, getDarts, getMatch, getPlayers, removeLastDart, saveMatch } from '../storage/db'

interface Game {
  match: Match
  darts: DartRecord[]
  names: Map<Id, string>
}

export default function GameScreen({ matchId, onExit }: { matchId: Id; onExit: () => void }) {
  const [game, setGame] = useState<Game>()
  const [saveFailed, setSaveFailed] = useState(false)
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

  const showSets = match.format.setsToWinMatch > 1
  const score = (p: PlayerState) => `${showSets ? `${p.sets} Sets · ` : ''}${p.legs} Legs`

  if (state.winnerId) {
    return (
      <>
        <h1>{names.get(state.winnerId)} gewinnt</h1>
        <button className="primary wide" onClick={onExit}>
          Fertig
        </button>
        <button className="wide" onClick={undo}>
          Letzten Dart zurücknehmen
        </button>
      </>
    )
  }

  const dartsLeft = state.newTurn ? 3 : 3 - active.turn.length
  const checkout = match.config.mode === 'x01' && suggestCheckout(active.rest, dartsLeft, match.config.outRule)

  return (
    <div className="game">
      <header>
        <button className="back" onClick={onExit}>
          Pause
        </button>
        <span>
          {showSets && `Set ${state.setNo} · `}Leg {state.legNo}
        </span>
      </header>
      {saveFailed && <p className="error" role="alert">Speichern fehlgeschlagen. Bitte die App neu öffnen.</p>}

      {state.players.length > 1 && (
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
        <div className="score-value">{active.rest}</div>
        <TurnDisplay player={active} />
        <div className="checkout">{checkout && checkout.map(dartLabel).join('  ')}</div>
        <small>
          Average {active.darts ? ((active.points / active.darts) * 3).toFixed(1).replace('.', ',') : '–'} ·{' '}
          {active.darts + (state.newTurn ? 0 : active.turn.length)} Darts
          {state.players.length === 1 && ` · ${score(active)}`}
        </small>
      </section>

      <DartPad onDart={throwDart} onUndo={darts.length > 0 ? undo : undefined} />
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
