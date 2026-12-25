// Dauerhafter Speicher (IndexedDB). Nur Lesen und Schreiben, keine Spiellogik.

import { openDB, type DBSchema } from 'idb'
import { SCHEMA_VERSION, type DartRecord, type Id, type Match, type Player, type Tournament } from '../logic/model'

interface Schema extends DBSchema {
  players: { key: Id; value: Player }
  matches: { key: Id; value: Match }
  darts: { key: [Id, number]; value: DartRecord }
  tournaments: { key: Id; value: Tournament }
}

const db = openDB<Schema>('dartzaehler', SCHEMA_VERSION, {
  upgrade(db, oldVersion) {
    // Spätere Versionen ergänzen hier weitere "if (oldVersion < n)"-Blöcke.
    if (oldVersion < 1) {
      db.createObjectStore('players', { keyPath: 'id' })
      db.createObjectStore('matches', { keyPath: 'id' })
      db.createObjectStore('darts', { keyPath: ['matchId', 'seq'] })
      db.createObjectStore('tournaments', { keyPath: 'id' })
    }
  },
})

/** crypto.randomUUID() fehlt ohne HTTPS, also beim WLAN-Test am Handy. */
export const newId = (): Id =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

/** Alle Darts eines Matches; ein Array sortiert in IndexedDB hinter jeder Zahl. */
const dartsOf = (matchId: Id) => IDBKeyRange.bound([matchId], [matchId, []])

/** Enthält auch gelöschte Spieler (deletedAt), damit der Verlauf Namen anzeigen kann. */
export const getPlayers = async () => (await db).getAll('players')
export const savePlayer = async (player: Player) => (await db).put('players', player)

export const getMatches = async () => (await db).getAll('matches')
export const getMatch = async (id: Id) => (await db).get('matches', id)
export const saveMatch = async (match: Match) => (await db).put('matches', match)

/** Löscht das Match mit allen Darts endgültig. */
export async function deleteMatch(id: Id) {
  const tx = (await db).transaction(['matches', 'darts'], 'readwrite')
  await Promise.all([tx.objectStore('matches').delete(id), tx.objectStore('darts').delete(dartsOf(id)), tx.done])
}

export const getTournaments = async () => (await db).getAll('tournaments')
export const saveTournament = async (tournament: Tournament) => (await db).put('tournaments', tournament)

/** In Wurfreihenfolge. */
export const getDarts = async (matchId: Id) => (await db).getAll('darts', dartsOf(matchId))

export const getAllDarts = async () => (await db).getAll('darts')

/** Schlägt fehl, wenn die laufende Nummer schon vergeben ist. */
export const addDart = async (dart: DartRecord) => (await db).add('darts', dart)

/** Undo: löscht den letzten Dart des Matches und gibt ihn zurück. */
export async function removeLastDart(matchId: Id): Promise<DartRecord | undefined> {
  const tx = (await db).transaction('darts', 'readwrite')
  const cursor = await tx.store.openCursor(dartsOf(matchId), 'prev')
  await cursor?.delete()
  await tx.done
  return cursor?.value
}
