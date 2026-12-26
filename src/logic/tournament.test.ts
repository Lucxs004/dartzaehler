import { describe, expect, it } from 'vitest'
import { emptyRounds, emptySlots } from './bracket'
import type { MatchState } from './match'
import type { Id, Match, Playoff, Tournament } from './model'
import { correctWinner, getFollowing, getTournamentState, startMatch } from './tournament'
import { setup } from './testUtils'

const { config, format } = setup(['x', 'y'])
const groupFormat = { legsToWinSet: 2, setsToWinMatch: 1 }

const knockout = (players: string, thirdPlace?: null): Tournament => ({
  id: 't', name: 'T', size: 4, config, format, createdAt: 0, rounds: emptyRounds(4),
  slots: [...players].map((id) => (id === '-' ? { type: 'bye' } : { type: 'player', playerId: id })),
  ...(thirdPlace === null && { thirdPlace }),
})
const withGroup = (playoff: Playoff, size: 0 | 2 | 4): Tournament => ({
  id: 't', name: 'T', size, config, format, createdAt: 0, slots: emptySlots(size), rounds: emptyRounds(size), thirdPlace: null,
  group: { playerIds: [...'abcd'], format: groupFormat, playoff, matchIds: Array(6).fill(null), deciderId: null },
})

/** Spielt Match für Match: je Zeichen gewinnt dieser Spieler das nächste Match, beim Entscheidungsleg gilt die Reihenfolge "cab". */
function run(tournament: Tournament, winners: string[]) {
  const matches: Match[] = []
  const states = new Map<Id, MatchState>()
  const played: string[] = []
  for (const [i, order] of winners.entries()) {
    const state = getTournamentState(tournament, matches, states)
    const started = startMatch(tournament, state, state.next!, `m${i}`, 0)
    tournament = started.tournament
    matches.push({ ...started.match, status: 'finished', winnerId: order[0] })
    states.set(`m${i}`, { places: [...order], legWinners: [order[0]] } as MatchState)
    played.push(started.match.playerIds.join(''))
  }
  return { tournament, matches, states, played, state: getTournamentState(tournament, matches, states) }
}

it('spielt Gruppe, Platz 3 und Finale in dieser Reihenfolge', () => {
  const { played, state, matches } = run(withGroup('final', 2), [...'acabacbc'])
  expect(played).toEqual(['ab', 'cd', 'ca', 'db', 'ad', 'bc', 'bd', 'ac'])
  expect(state).toMatchObject({ championId: 'c', next: undefined, groups: [{ decider: null }] })
  expect(matches[0].format).toEqual(groupFormat)
  expect(matches[7].format).toEqual(format)
})

it('spielt nach der Gruppe Halbfinale mit 1. gegen 4. und 2. gegen 3.', () => {
  const { played, state } = run(withGroup('semifinal', 4), [...'acabacdbab'])
  expect(played.slice(6)).toEqual(['ad', 'cb', 'ac', 'db'])
  expect(state.championId).toBe('b')
})

it('kürt ohne Endrunde den Tabellenersten', () => {
  expect(run(withGroup('none', 0), [...'acaba']).state.championId).toBeNull()
  expect(run({ ...withGroup('none', 0), thirdPlace: undefined }, [...'acabac']).state).toMatchObject({ championId: 'a', next: undefined })
})

it('trennt einen Gleichstand mit einem Entscheidungsleg', () => {
  // a schlägt b, b schlägt c, c schlägt a, alle schlagen d
  const open = run(withGroup('final', 2), [...'accbab'])
  expect(open.state.next).toBe(open.state.groups[0].decider)
  expect(open.state.groups[0].decider!.players).toEqual(['a', 'b', 'c'])
  expect(open.state.bracket[0][0].players).toEqual([null, null])

  const { state, matches, tournament } = run(withGroup('final', 2), [...'accbab', 'ca'])
  expect(matches[6].format).toEqual({ legsToWinSet: 1, setsToWinMatch: 1 })
  expect(state.bracket[0][0].players).toEqual(['c', 'a'])
  expect(state.thirdPlace!.players).toEqual(['b', 'd'])
  expect(getFollowing(tournament, 'm0')).toEqual(['m6'])
})

it('spielt im K.-o.-Turnier um Platz 3, außer bei einem Freilos im Halbfinale', () => {
  expect(run(knockout('abcd', null), [...'adbd'])).toMatchObject({ played: ['ab', 'cd', 'bc', 'ad'], state: { championId: 'd' } })
  expect(run(knockout('abcd'), [...'ad']).state.thirdPlace).toBeNull()
  expect(run(knockout('abc-', null), [...'a']).state).toMatchObject({ thirdPlace: null, next: { players: ['a', 'c'] } })
})

it('korrigiert den Sieger und bricht nur abhängige Matches ab', () => {
  const { tournament, matches } = run(knockout('abcd', null), [...'adbd'])
  expect(getFollowing(tournament, 'm0')).toEqual(['m3', 'm2'])
  expect(getFollowing(tournament, 'm2')).toEqual([])
  expect(getFollowing(tournament, 'm3')).toEqual([])

  const result = correctWinner(tournament, matches, 'm0')
  expect(result.tournament).toMatchObject({ rounds: [['m0', 'm1'], [null]], thirdPlace: null })
  expect(result.changed).toMatchObject([
    { id: 'm0', status: 'finished', winnerId: 'b', winnerCorrected: true },
    { id: 'm2', status: 'aborted' },
    { id: 'm3', status: 'aborted' },
  ])
  // Zweimal korrigiert ist wieder das echte Ergebnis.
  expect(correctWinner(result.tournament, result.changed, 'm0').changed[0]).toMatchObject({ winnerId: 'a', winnerCorrected: false })
})

it('setzt nach einer Korrektur in der Gruppe die ganze Endrunde zurück', () => {
  const { tournament, matches } = run(withGroup('final', 2), [...'acabacbc'])
  const result = correctWinner(tournament, matches, 'm2')
  expect(result.tournament).toMatchObject({ rounds: [[null]], thirdPlace: null, group: { matchIds: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] } })
})

const twoGroups = (playoff: Playoff, size: 2 | 4): Tournament => {
  const plan = (players: string) => ({ playerIds: [...players], matchIds: Array(3).fill(null), deciderId: null })
  const base = withGroup(playoff, size)
  return { ...base, group: { ...base.group!, ...plan('abc'), second: plan('xyz') } }
}

it('spielt zwei Gruppen abwechselnd, dann Halbfinale über Kreuz, Platz 3 und Finale', () => {
  // Gruppe A: a vor b vor c, Gruppe B: z vor y vor x
  const { played, state, tournament } = run(twoGroups('semifinal', 4), [...'aybzazabya'])
  expect(played).toEqual(['ab', 'xy', 'bc', 'yz', 'ca', 'zx', 'ay', 'zb', 'yz', 'ab'])
  expect(state).toMatchObject({ championId: 'a', next: undefined })
  expect(tournament.group).toMatchObject({ matchIds: ['m0', 'm2', 'm4'], second: { matchIds: ['m1', 'm3', 'm5'] } })
})

it('lässt bei zwei Gruppen und direktem Finale die Sieger gegeneinander spielen', () => {
  expect(run(twoGroups('final', 2), [...'aybzazya']).played.slice(6)).toEqual(['by', 'az'])
})

it('wartet mit der Endrunde auf das Entscheidungsleg der zweiten Gruppe', () => {
  // x schlägt y, y schlägt z, z schlägt x
  const open = run(twoGroups('final', 2), [...'axbyaz'])
  expect(open.state.next).toBe(open.state.groups[1].decider)
  expect(open.state.bracket[0][0].players).toEqual([null, null])
  const { state, tournament, matches } = run(twoGroups('final', 2), [...'axbyaz', 'yz'])
  expect(matches[6].format).toEqual({ legsToWinSet: 1, setsToWinMatch: 1 })
  expect(state.bracket[0][0].players).toEqual(['a', 'y'])
  // Eine Korrektur in Gruppe A lässt das Entscheidungsleg von Gruppe B stehen
  expect(getFollowing(tournament, 'm0')).toEqual([])
  expect(getFollowing(tournament, 'm1')).toEqual(['m6'])
})

const league = (players: string, playoff: Playoff = 'semifinal', size: 2 | 4 = 4): Tournament => {
  const base = withGroup(playoff, size)
  return { ...base, group: { ...base.group!, playerIds: [...players], matchIds: Array(players.length).fill(null), league: true } }
}

it('spielt Ligaphase, Halbfinale, Platz 3 und Finale', () => {
  // a, c und e gewinnen beide Spiele, f eins
  const { played, state } = run(league('abcdefg'), [...'aceacefacfc'])
  expect(played).toEqual(['ab', 'cd', 'ef', 'ga', 'bc', 'de', 'fg', 'af', 'ce', 'fe', 'ac'])
  expect(state).toMatchObject({ championId: 'c', next: undefined, groups: [{ decider: null }] })
})

it('spielt in der Ligaphase zu zweit um Platz 4 und übernimmt eine Korrektur', () => {
  // a und c gewinnen beide Spiele, d eins, b und e keins
  const { played, tournament, matches, states, state } = run(league('abcde'), ['a', 'c', 'a', 'c', 'd', 'be'])
  expect(played.at(-1)).toBe('be')
  expect(matches[5].format).toEqual({ legsToWinSet: 1, setsToWinMatch: 1 })
  expect(state.bracket[0].map((p) => p.players.join(''))).toEqual(['ab', 'cd'])

  const { changed } = correctWinner(tournament, matches, 'm5')
  const corrected = getTournamentState(tournament, [...matches.slice(0, 5), ...changed], states)
  expect(corrected.bracket[0][0].players).toEqual(['a', 'e'])
})

it('spielt nach der Ligaphase direkt das Finale, mit Entscheidungsleg um Platz 2', () => {
  // a, c und e gewinnen beide Spiele, b, d und f keins
  const { played, matches, state } = run(league('abcdef', 'final', 2), ['a', 'c', 'e', 'c', 'e', 'a', 'eca', 'b', 'e'])
  expect(played.slice(6, 7)).toEqual(['ace'])
  expect(matches[6].format).toEqual({ legsToWinSet: 1, setsToWinMatch: 1 })
  expect(played[7][0]).toBe('a') // Spiel um Platz 3
  expect(played[8]).toBe('ec')
  expect(state).toMatchObject({ championId: 'e', next: undefined })
})

it('verlangt beim direkten Finale kein Entscheidungsleg um Platz 4', () => {
  // a und c gewinnen beide Spiele, d eins, b und e keins
  const { state } = run(league('abcde', 'final', 2), ['a', 'c', 'a', 'c', 'd'])
  expect(state.groups[0].decider).toBeNull()
  expect(state.bracket[0][0].players).toEqual(['a', 'c'])
})

describe('Startpunkte der Endrunde', () => {
  const scores = (tournament: Tournament, winners: string[]) =>
    run(tournament, winners).matches.map((m) => m.config.mode === 'x01' && m.config.startScore)
  const startScores = { semifinal: 301, final: 501 }

  it('gelten für Halbfinale, Spiel um Platz 3 und Finale', () => {
    expect(scores({ ...withGroup('semifinal', 4), startScores }, [...'acabacdbab'])).toEqual([101, 101, 101, 101, 101, 101, 301, 301, 301, 501])
    expect(scores({ ...knockout('abcd', null), startScores }, [...'adbd'])).toEqual([301, 301, 301, 501])
  })

  it('gelten nicht für das Entscheidungsleg', () => {
    expect(scores({ ...withGroup('final', 2), startScores: { final: 501 } }, [...'accbab', 'ca', 'b', 'c'])).toEqual([...Array(8).fill(101), 501])
  })

  it('fehlen in älteren Turnieren, dann gilt überall der gleiche Wert', () => {
    expect(scores(knockout('abcd', null), [...'adbd'])).toEqual([101, 101, 101, 101])
  })
})
