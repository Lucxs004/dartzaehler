// Dauerhafter Speicher (IndexedDB). Nur Lesen und Schreiben, keine Spiellogik.

import { openDB, type DBSchema } from 'idb'
import { getMatchState, type MatchState } from '../logic/match'
import { SCHEMA_VERSION, type BackupFile, type DartRecord, type Id, type Match, type Player, type Tournament } from '../logic/model'
import { removeMatches } from '../logic/tournament'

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
export const newPlayer = (name: string): Player => ({ id: newId(), name, type: 'human', createdAt: Date.now(), deletedAt: null })
export const savePlayer = async (player: Player) => (await db).put('players', player)

export const getMatches = async () => (await db).getAll('matches')
export const getMatch = async (id: Id) => (await db).get('matches', id)
export const saveMatch = async (match: Match) => (await db).put('matches', match)

/** Löscht das Match mit allen Darts endgültig, auch aus seinem Turnierbaum. */
export async function deleteMatch(id: Id) {
  const tx = (await db).transaction(['matches', 'darts', 'tournaments'], 'readwrite')
  const tournaments = tx.objectStore('tournaments')
  const tournamentId = (await tx.objectStore('matches').get(id))?.tournamentId
  const tournament = tournamentId && (await tournaments.get(tournamentId))
  if (tournament) {
    void tournaments.put(removeMatches(tournament, [id]))
  }
  await Promise.all([tx.objectStore('matches').delete(id), tx.objectStore('darts').delete(dartsOf(id)), tx.done])
}

export const getTournaments = async () => (await db).getAll('tournaments')
export const getTournament = async (id: Id) => (await db).get('tournaments', id)
export const deleteTournament = async (id: Id) => (await db).delete('tournaments', id)

/** Speichert das Turnier zusammen mit geänderten Matches: entweder alles oder nichts. */
export async function saveTournament(tournament: Tournament, matches: Match[] = []) {
  const tx = (await db).transaction(['tournaments', 'matches'], 'readwrite')
  await Promise.all([tx.objectStore('tournaments').put(tournament), ...matches.map((m) => tx.objectStore('matches').put(m)), tx.done])
}

/** In Wurfreihenfolge. */
export const getDarts = async (matchId: Id) => (await db).getAll('darts', dartsOf(matchId))

/** Endstand jedes beendeten Matches. */
export async function getFinalStates(matches: Match[]): Promise<Map<Id, MatchState>> {
  const finished = matches.filter((m) => m.status === 'finished')
  return new Map(await Promise.all(finished.map(async (m) => [m.id, getMatchState(m, await getDarts(m.id))] as const)))
}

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

/** Ersetzt den gesamten Datenbestand in einer Transaktion: entweder alles oder nichts. */
export async function replaceAll(data: Pick<BackupFile, 'players' | 'matches' | 'darts' | 'tournaments'>) {
  const tx = (await db).transaction(['players', 'matches', 'darts', 'tournaments'], 'readwrite')
  const requests: Promise<unknown>[] = []
  try {
    for (const name of tx.objectStoreNames) requests.push(tx.objectStore(name).clear())
    for (const p of data.players) requests.push(tx.objectStore('players').put(p))
    for (const m of data.matches) requests.push(tx.objectStore('matches').put(m))
    for (const d of data.darts) requests.push(tx.objectStore('darts').put(d))
    for (const t of data.tournaments) requests.push(tx.objectStore('tournaments').put(t))
    await Promise.all([...requests, tx.done])
  } catch (e) {
    if (!tx.error) tx.abort()
    await Promise.allSettled([...requests, tx.done])
    throw e
  }
}
