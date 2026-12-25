import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import type { DartRecord, Player } from '../logic/model'
import { setup } from '../logic/testUtils'
import { addDart, deleteMatch, getDarts, getMatch, getPlayers, getTournament, removeLastDart, saveMatch, savePlayer, saveTournament } from './db'

const dart = (matchId: string, seq: number): DartRecord => ({
  matchId,
  seq,
  playerId: 'p1',
  setNo: 1,
  legNo: 1,
  turnNo: 1,
  dartNo: 1,
  segment: 20,
  multiplier: 1,
  restBefore: 501,
  bust: false,
})

it('überschreibt einen Spieler beim erneuten Speichern', async () => {
  const player: Player = { id: 'p1', name: 'Anna', type: 'human', createdAt: 1, deletedAt: null }
  await savePlayer(player)
  await savePlayer({ ...player, name: 'Ben' })
  expect(await getPlayers()).toEqual([{ ...player, name: 'Ben' }])
})

it('liefert nur die Darts des Matches, auch ab 10 in Wurfreihenfolge', async () => {
  for (const seq of [10, 2, 0]) await addDart(dart('a', seq))
  await addDart(dart('ab', 0))
  expect((await getDarts('a')).map((d) => d.seq)).toEqual([0, 2, 10])
})

it('lehnt eine doppelte laufende Nummer ab', async () => {
  await addDart(dart('dup', 0))
  await expect(addDart(dart('dup', 0))).rejects.toThrow()
})

it('Undo entfernt nur den letzten Dart des Matches', async () => {
  await addDart(dart('u', 0))
  await addDart(dart('u', 1))
  await addDart(dart('v', 5))
  expect((await removeLastDart('u'))?.seq).toBe(1)
  expect((await getDarts('u')).map((d) => d.seq)).toEqual([0])
  expect(await getDarts('v')).toHaveLength(1)
})

it('Undo ohne Darts ändert nichts', async () => {
  expect(await removeLastDart('leer')).toBeUndefined()
})

it('löscht ein Match nur mit seinen eigenen Darts', async () => {
  await saveMatch({ ...setup(['p1']), id: 'del' })
  await addDart(dart('del', 0))
  await addDart(dart('keep', 0))
  await deleteMatch('del')
  expect(await getMatch('del')).toBeUndefined()
  expect(await getDarts('del')).toEqual([])
  expect(await getDarts('keep')).toHaveLength(1)
})

it('entfernt ein gelöschtes Match aus dem Turnierbaum', async () => {
  const match = { ...setup(['p1', 'p2']), id: 'tm', tournamentId: 't' }
  const { config, format } = match
  await saveTournament({ id: 't', name: 'T', size: 4, config, format, slots: [], rounds: [['tm', 'x'], [null]], createdAt: 1 }, [match])
  expect(await getMatch('tm')).toEqual(match)
  await deleteMatch('tm')
  expect((await getTournament('t'))?.rounds).toEqual([[null, 'x'], [null]])
})
