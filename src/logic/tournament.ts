// Ablauf eines Turniers: Gruppen, Entscheidungsleg, Turnierbaum und Spiel um Platz 3. Alles aus den Matches berechnet.

import { emptySlots, getBracket, isPlayable, type Pairing } from './bracket'
import { getGroupPairs, getLeaguePairs, getPlayoffSlots, getSeeds, getTable, type TableRow } from './group'
import type { MatchState } from './match'
import type { GameConfig, GroupPlan, Id, Match, Tournament } from './model'

export interface GroupState {
  pairings: Pairing[]
  table: TableRow[]
  /** Ein Leg aller Spieler, die in der Tabelle nicht zu trennen sind. */
  decider: Pairing | null
}

export interface TournamentState {
  groups: GroupState[] // keine, eine oder zwei
  bracket: Pairing[][]
  thirdPlace: Pairing | null
  next: Pairing | undefined
  championId: Id | null
}

const getPlans = ({ group }: Tournament): GroupPlan[] => (group ? [group, ...(group.second ? [group.second] : [])] : [])

/** Ändert die Match-IDs aller Gruppen. `index` ist 0 für Gruppe A und 1 für Gruppe B. */
function mapPlans({ group }: Tournament, change: (plan: GroupPlan, index: number) => Pick<GroupPlan, 'matchIds' | 'deciderId'>): Pick<Tournament, 'group'> {
  if (!group) return {}
  return { group: { ...group, ...change(group, 0), ...(group.second && { second: { ...group.second, ...change(group.second, 1) } }) } }
}

/** `states` enthält den Endstand jedes beendeten Matches. */
export function getTournamentState(tournament: Tournament, matches: Match[], states: Map<Id, MatchState>): TournamentState {
  const { group: settings, rounds } = tournament
  const plans = getPlans(tournament)
  /** Nur Ligaphase: So viele kommen weiter, um den letzten dieser Plätze gibt es ein Entscheidungsleg. */
  const leaguePlaces = settings?.league && (settings.playoff === 'final' ? 2 : 4)
  const pairing = (players: (Id | null)[], matchId: Id | null): Pairing => {
    const match = matches.find((m) => m.id === matchId)
    return { players, bye: false, matchId, winnerId: match?.status === 'finished' ? match.winnerId : null }
  }

  const rankings: Id[][] = [] // nur Gruppen, deren Reihenfolge feststeht
  const groups = plans.map((plan): GroupState => {
    const pairings = (settings?.league ? getLeaguePairs : getGroupPairs)(plan.playerIds).map((players, i) => pairing(players, plan.matchIds[i]))
    const results = pairings.flatMap(({ players, winnerId, matchId }) =>
      winnerId ? [{ playerIds: players as Id[], winnerId, legWinners: states.get(matchId!)?.legWinners ?? [] }] : [],
    )
    const deciderMatch = matches.find((m) => m.id === plan.deciderId)
    const places = deciderMatch?.status === 'finished' ? (states.get(deciderMatch.id)?.places ?? []) : []
    // Zu zweit (nur Ligaphase) zählt der Sieger, er kann von Hand korrigiert sein
    const first = deciderMatch?.playerIds.length === 2 ? places.slice(0, 1).map(() => deciderMatch.winnerId!) : places
    const order = first.length > 0 ? [...first, ...deciderMatch!.playerIds.filter((id) => !first.includes(id))] : []
    const { rows, tied } = getTable(plan.playerIds, results, order, leaguePlaces)
    let decider: Pairing | null = null
    if (results.length === pairings.length) {
      const players = deciderMatch?.playerIds ?? tied
      if (players.length > 0) decider = pairing(players, plan.deciderId)
      if (tied.length === 0) rankings.push(rows.map((r) => r.playerId))
    }
    return { pairings, table: rows, decider }
  })
  const ranking = settings && rankings.length === plans.length ? getSeeds(rankings) : null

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

  // Zwei Gruppen spielen abwechselnd
  const longest = Math.max(0, ...groups.map((g) => g.pairings.length))
  const groupOrder = Array.from({ length: longest }, (_, i) => groups.map((g) => g.pairings[i] ?? null)).flat()
  const order = [...groupOrder, ...groups.map((g) => g.decider), ...bracket.slice(0, -1).flat(), thirdPlace, ...(bracket.at(-1) ?? [])]
  return {
    groups,
    bracket,
    thirdPlace,
    next: order.find((p) => p !== null && isPlayable(p)) ?? undefined,
    championId: bracket.length > 0 ? bracket.at(-1)![0].winnerId : (ranking?.[0] ?? null),
  }
}

/** Halbfinale, Spiel um Platz 3 und Finale können eigene Startpunkte haben. */
function getConfig({ config, startScores }: Tournament, { bracket, thirdPlace }: TournamentState, pairing: Pairing): GameConfig {
  const isSemifinal = pairing === thirdPlace || !!bracket.at(-2)?.includes(pairing)
  const startScore = bracket.at(-1)?.includes(pairing) ? startScores?.final : isSemifinal ? startScores?.semifinal : undefined
  return config.mode === 'x01' && startScore ? { ...config, startScore } : config
}

/** Legt das Match einer Paarung an und trägt es im Turnier ein. */
export function startMatch(tournament: Tournament, state: TournamentState, pairing: Pairing, id: Id, createdAt = Date.now()): { tournament: Tournament; match: Match } {
  const pick = (p: Pairing | null, old: Id | null) => (p === pairing ? id : old)
  const isGroupMatch = state.groups.some((g) => g.pairings.includes(pairing))
  return {
    tournament: {
      ...tournament,
      rounds: tournament.rounds.map((ids, r) => ids.map((old, i) => pick(state.bracket[r][i], old))),
      ...mapPlans(tournament, (plan, g) => ({
        matchIds: plan.matchIds.map((old, i) => pick(state.groups[g].pairings[i], old)),
        deciderId: pick(state.groups[g].decider, plan.deciderId),
      })),
      ...(tournament.thirdPlace !== undefined && { thirdPlace: pick(state.thirdPlace, tournament.thirdPlace) }),
    },
    match: {
      id,
      status: 'running',
      config: getConfig(tournament, state, pairing),
      format: state.groups.some((g) => g.decider === pairing) ? { legsToWinSet: 1, setsToWinMatch: 1 } : isGroupMatch ? tournament.group!.format : tournament.format,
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
  const { thirdPlace } = tournament
  const keep = (id: Id | null) => (id && removed.includes(id) ? null : id)
  return {
    ...tournament,
    rounds: tournament.rounds.map((ids) => ids.map(keep)),
    ...mapPlans(tournament, (plan) => ({ matchIds: plan.matchIds.map(keep), deciderId: keep(plan.deciderId) })),
    ...(thirdPlace !== undefined && { thirdPlace: keep(thirdPlace) }),
  }
}

/** Schon angelegte Matches, die auf dem Ergebnis dieses Matches aufbauen. */
export function getFollowing(tournament: Tournament, matchId: Id): Id[] {
  const { rounds, thirdPlace } = tournament
  const plan = getPlans(tournament).find((p) => p.matchIds.includes(matchId) || p.deciderId === matchId)
  const round = rounds.findIndex((ids) => ids.includes(matchId))
  let following: (Id | null | undefined)[] = []
  if (round >= 0) {
    const index = rounds[round].indexOf(matchId)
    following = rounds.flatMap((ids, r) => (r > round ? [ids[index >> (r - round)]] : []))
    if (round === rounds.length - 2) following.push(thirdPlace)
  } else if (plan) {
    following = [plan.deciderId === matchId ? null : plan.deciderId, ...rounds.flat(), thirdPlace]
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
