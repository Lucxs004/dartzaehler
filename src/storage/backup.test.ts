import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import type { Player } from '../logic/model'
import { play, setup } from '../logic/testUtils'
import { createBackup, parseBackup, restoreBackup } from './backup'
import { addDart, saveMatch, savePlayer } from './db'

const player = (id: string): Player => ({ id, name: id, type: 'human', createdAt: 1, deletedAt: null })
const match = setup(['a', 'b'])

it('stellt nach dem Import genau den gesicherten Stand her', async () => {
  await savePlayer(player('a'))
  await savePlayer(player('b'))
  await saveMatch(match)
  for (const dart of play(match, 'T20 1 0 20')) await addDart(dart)
  const backup = await createBackup()
  expect(backup.darts).toHaveLength(4)

  await savePlayer(player('c'))
  await restoreBackup(parseBackup(JSON.stringify(backup)))
  expect({ ...(await createBackup()), exportedAt: backup.exportedAt }).toEqual(backup)
})

it('lehnt fremde, neuere und beschädigte Dateien ab', async () => {
  const backup = await createBackup()
  const parse = (change: object) => () => parseBackup(JSON.stringify({ ...backup, ...change }))
  expect(() => parseBackup('kein JSON')).toThrow('keine Sicherung von Dart Counter')
  expect(() => parseBackup('null')).toThrow('keine Sicherung von Dart Counter')
  expect(parse({ app: 'andere' })).toThrow('keine Sicherung von Dart Counter')
  expect(parse({ schemaVersion: 99 })).toThrow('neueren Version')
  expect(parse({ matches: undefined })).toThrow('beschädigt')
  expect(parse({ players: [] })).toThrow('beschädigt')
  expect(parse({ darts: backup.darts.slice(1) })).toThrow('beschädigt')
})

it('behält den alten Stand, wenn das Schreiben scheitert', async () => {
  const before = await createBackup()
  const broken = { ...before, players: [{ name: 'ohne id' } as Player] }
  await expect(restoreBackup(broken)).rejects.toThrow()
  expect({ ...(await createBackup()), exportedAt: before.exportedAt }).toEqual(before)
})
