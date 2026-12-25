// Ablauf eines Turniers: Gruppe, Entscheidungsleg, Turnierbaum und Spiel um Platz 3. Alles aus den Matches berechnet.

import { emptySlots, getBracket, isPlayable, type Pairing } from './bracket'
import { getGroupPairs, getPlayoffSlots, getTable, type TableRow } from './group'
import type { MatchState } from './match'
import type { Id, Match, Tournament } from './model'

export interface TournamentState {
  group: Pairing[]
  table: TableRow[]
  /** Ein Leg aller Spieler, die in der Tabelle nicht zu trennen sind. */
  decider: Pairing | null
  bracket: Pairing[][]
  thirdPlace: Pairing | null
  next: Pairing | undefined
  championId: Id | null
}

/** `states` enthält den Endstand jedes beendeten Matches. */
export function getTournamentState(tournament: Tournament, matches: Match[], states: Map<Id, MatchState>): TournamentState {
  const { group: settings, rounds } = tournament
  const pairing = (players: (Id | null)[], matchId: Id | null): Pairing => {
    const match = matches.find((m) => m.id === matchId)
    return { players, bye: false, matchId, winnerId: match?.status === 'finished' ? match.winnerId : null }
  }

  let group: Pairing[] = []
  let table: TableRow[] = []
  let decider: Pairing | null = null
  let ranking: Id[] | null = null // steht erst nach der Gruppe fest
  if (settings) {
    group = getGroupPairs(settings.playerIds).map((players, i) => pairing(players, settings.matchIds[i]))
    const results = group.flatMap(({ winnerId, matchId }, i) =>
      winnerId ? [{ playerIds: group[i].players as Id[], winnerId, legWinners: states.get(matchId!)?.legWinners ?? [] }] : [],
    )
    const deciderMatch = matches.find((m) => m.id === settings.deciderId)
    const places = deciderMatch?.status === 'finished' ? (states.get(deciderMatch.id)?.places ?? []) : []
    const order = places.length > 0 ? [...places, ...deciderMatch!.playerIds.filter((id) => !places.includes(id))] : []
    const { rows, tied } = getTable(settings.playerIds, results, order)
    table = rows
    if (results.length === group.length) {
      const players = deciderMatch?.playerIds ?? tied
      if (players.length > 0) decider = pairing(players, settings.deciderId)
      if (tied.length === 0) ranking = rows.map((r) => r.playerId)
    }
  }

  const slots = !settings ? tournament.slots : ranking ? getPlayoffSlots(ranking, settings.playoff) : emptySlots(tournament.size)
  const bracket = getBracket({ slots, rounds }, matches)

  let thirdPlace: Pairing | null = null
  if (tournament.thirdPlace !== undefined) {
    const semifinals = bracket.at(-2)
    const losers = semifinals
      ? semifinals.map((p) => (p.winnerId ? p.players.find((id) => id !== p.winnerId)! : null))
      : [ranking?.[2] ?? null, ranking?.[3] ?? null]
    if (!semifinals?.some((p) => p.bye)) thirdPlace = pairing(losers, tournament.thirdPlace)
  }

  const order = [...group, decider, ...bracket.slice(0, -1).flat(), thirdPlace, ...(bracket.at(-1) ?? [])]
  return {
    group,
    table,
    decider,
    bracket,
    thirdPlace,
    next: order.find((p) => p !== null && isPlayable(p)) ?? undefined,
    championId: bracket.length > 0 ? bracket.at(-1)![0].winnerId : (ranking?.[0] ?? null),
  }
}

/** Legt das Match einer Paarung an und trägt es im Turnier ein. */
export function startMatch(tournament: Tournament, state: TournamentState, pairing: Pairing, id: Id, createdAt = Date.now()): { tournament: Tournament; match: Match } {
  const { group } = tournament
  const pick = (p: Pairing | null, old: Id | null) => (p === pairing ? id : old)
  const isGroupMatch = state.group.includes(pairing)
  return {
    tournament: {
      ...tournament,
      rounds: tournament.rounds.map((ids, r) => ids.map((old, i) => pick(state.bracket[r][i], old))),
      ...(group && { group: { ...group, matchIds: group.matchIds.map((old, i) => pick(state.group[i], old)), deciderId: pick(state.decider, group.deciderId) } }),
      ...(tournament.thirdPlace !== undefined && { thirdPlace: pick(state.thirdPlace, tournament.thirdPlace) }),
    },
    match: {
      id,
      status: 'running',
      config: tournament.config,
      format: pairing === state.decider ? { legsToWinSet: 1, setsToWinMatch: 1 } : isGroupMatch ? group!.format : tournament.format,
      playerIds: pairing.players as Id[],
      winnerId: null,
      winnerCorrected: false,
      tournamentId: tournament.id,
      createdAt,
      finishedAt: null,
    },
  }
}

/** Entfernt Matches aus dem Turnier, ihre Paarungen sind danach wieder offen. */
export function removeMatches(tournament: Tournament, removed: Id[]): Tournament {
  const { group, thirdPlace } = tournament
  const keep = (id: Id | null) => (id && removed.includes(id) ? null : id)
  return {
    ...tournament,
    rounds: tournament.rounds.map((ids) => ids.map(keep)),
    ...(group && { group: { ...group, matchIds: group.matchIds.map(keep), deciderId: keep(group.deciderId) } }),
    ...(thirdPlace !== undefined && { thirdPlace: keep(thirdPlace) }),
  }
}

/** Schon angelegte Matches, die auf dem Ergebnis dieses Matches aufbauen. */
export function getFollowing({ rounds, group, thirdPlace }: Tournament, matchId: Id): Id[] {
  const round = rounds.findIndex((ids) => ids.includes(matchId))
  let following: (Id | null | undefined)[] = []
  if (round >= 0) {
    const index = rounds[round].indexOf(matchId)
    following = rounds.flatMap((ids, r) => (r > round ? [ids[index >> (r - round)]] : []))
    if (round === rounds.length - 2) following.push(thirdPlace)
  } else if (group?.matchIds.includes(matchId)) {
    following = [group.deciderId, ...rounds.flat(), thirdPlace]
  } else if (group?.deciderId === matchId) {
    following = [...rounds.flat(), thirdPlace]
  }
  return following.filter((id) => id != null)
}

/** Erklärt den anderen Spieler zum Sieger. Abhängige Matches gelten danach als abgebrochen und fallen aus dem Turnier. */
export function correctWinner(tournament: Tournament, matches: Match[], matchId: Id): { tournament: Tournament; changed: Match[] } {
  const removed = getFollowing(tournament, matchId)
  const changed = matches.flatMap((m): Match[] => {
    if (m.id === matchId) return [{ ...m, winnerId: m.playerIds.find((id) => id !== m.winnerId)!, winnerCorrected: !m.winnerCorrected }]
    return removed.includes(m.id) ? [{ ...m, status: 'aborted' }] : []
  })
  return { tournament: removeMatches(tournament, removed), changed }
}
