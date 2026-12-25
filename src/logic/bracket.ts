// K.-o.-Turnierbaum. Platz 2i spielt gegen Platz 2i + 1, der Sieger rückt in Paarung floor(i / 2) der nächsten Runde.

import type { BracketSize, BracketSlot, Id, Match, Tournament } from './model'
import { shuffle } from './shuffle'

export interface Pairing {
  players: [Id | null, Id | null] // null = Freilos oder noch offen
  bye: boolean
  matchId: Id | null
  winnerId: Id | null
}

/** Paarung mit zwei feststehenden Spielern, die noch keinen Sieger hat. */
export const isPlayable = (p: Pairing) => !p.winnerId && p.players.every((id) => id !== null)

export const emptySlots = (size: BracketSize): BracketSlot[] => Array.from({ length: size }, () => ({ type: 'empty' }))

/** Ein Eintrag je Paarung, von der ersten Runde bis zum Finale. */
export function emptyRounds(size: BracketSize): null[][] {
  const rounds: null[][] = []
  for (let n = size / 2; n >= 1; n /= 2) rounds.push(Array(n).fill(null))
  return rounds
}

/** Verteilt die Spieler zufällig auf leere Plätze, der Rest wird Freilos. Gesetzte Plätze bleiben. */
export function fillRandomly(slots: BracketSlot[], playerIds: Id[]): BracketSlot[] {
  const result = [...slots]
  const placed = slots.flatMap((s) => (s.type === 'player' ? [s.playerId] : []))
  const waiting = shuffle(playerIds.filter((id) => !placed.includes(id)))
  const isEmpty = (i: number) => result[i].type === 'empty'

  // Zuerst bekommt jede Paarung ohne Spieler einen, damit nie zwei Freilose aufeinandertreffen.
  const first: number[] = []
  for (let i = 0; i < slots.length; i += 2) {
    const pair = [i, i + 1]
    if (pair.every((k) => slots[k].type !== 'player')) first.push(...shuffle(pair.filter(isEmpty)).slice(0, 1))
  }
  const rest = slots.map((_, i) => i).filter((i) => isEmpty(i) && !first.includes(i))
  for (const i of [...shuffle(first), ...shuffle(rest)]) {
    const playerId = waiting.pop()
    result[i] = playerId ? { type: 'player', playerId } : { type: 'bye' }
  }
  return result
}

/** Grund, warum das Turnier so nicht starten kann, oder null. */
export function getSlotsError(slots: BracketSlot[]): string | null {
  const ids = slots.flatMap((s) => (s.type === 'player' ? [s.playerId] : []))
  if (new Set(ids).size < ids.length) return 'Ein Spieler ist doppelt gesetzt.'
  if (slots.some((s) => s.type === 'empty')) return 'Es sind noch Plätze frei.'
  if (slots.some((s, i) => i % 2 === 0 && s.type === 'bye' && slots[i + 1].type === 'bye')) {
    return 'Zwei Freilose können nicht gegeneinander spielen.'
  }
  return null
}

export function getBracket({ slots, rounds }: Pick<Tournament, 'slots' | 'rounds'>, matches: Match[]): Pairing[][] {
  const result: Pairing[][] = []
  rounds.forEach((matchIds, round) => {
    result.push(
      matchIds.map((matchId, i) => {
        const pair = [2 * i, 2 * i + 1]
        const bye = round === 0 && pair.some((k) => slots[k].type === 'bye')
        const players = pair.map((k) => {
          if (round > 0) return result[round - 1][k].winnerId
          const slot = slots[k]
          return slot.type === 'player' ? slot.playerId : null
        }) as Pairing['players']
        const match = matches.find((m) => m.id === matchId)
        const winnerId = bye ? (players[0] ?? players[1]) : match?.status === 'finished' ? match.winnerId : null
        return { players, bye, matchId, winnerId }
      }),
    )
  })
  return result
}

/** Nach einer Korrektur: entfernt alle späteren Matches auf dem Weg dieser Paarung ins Finale. */
export function resetFollowing(rounds: (Id | null)[][], round: number, index: number): { rounds: (Id | null)[][]; removed: Id[] } {
  const removed: Id[] = []
  const next = rounds.map((matchIds, r) =>
    matchIds.map((id, i) => {
      if (r <= round || i !== index >> (r - round)) return id
      if (id) removed.push(id)
      return null
    }),
  )
  return { rounds: next, removed }
}

/** Erklärt den anderen Spieler zum Sieger. Abhängige Matches gelten danach als abgebrochen und fallen aus dem Baum. */
export function correctWinner(tournament: Tournament, matches: Match[], matchId: Id): { tournament: Tournament; changed: Match[] } {
  const round = tournament.rounds.findIndex((ids) => ids.includes(matchId))
  const { rounds, removed } = resetFollowing(tournament.rounds, round, tournament.rounds[round].indexOf(matchId))
  const changed = matches.flatMap((m): Match[] => {
    if (m.id === matchId) return [{ ...m, winnerId: m.playerIds.find((id) => id !== m.winnerId)!, winnerCorrected: !m.winnerCorrected }]
    return removed.includes(m.id) ? [{ ...m, status: 'aborted' }] : []
  })
  return { tournament: { ...tournament, rounds }, changed }
}

/** Hängt schon ein späteres Match vom Ergebnis dieses Matches ab? */
export function hasFollowing({ rounds }: Tournament, matchId: Id): boolean {
  const round = rounds.findIndex((ids) => ids.includes(matchId))
  return round >= 0 && resetFollowing(rounds, round, rounds[round].indexOf(matchId)).removed.length > 0
}
