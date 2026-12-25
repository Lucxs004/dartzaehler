// Datensicherung: alle Daten als eine JSON-Datei.

import { getMatchState } from '../logic/match'
import { SCHEMA_VERSION, type BackupFile, type DartRecord } from '../logic/model'
import { getTournamentState } from '../logic/tournament'
import { getAllDarts, getMatches, getPlayers, getTournaments, replaceAll } from './db'

export async function createBackup(): Promise<BackupFile> {
  const [players, matches, darts, tournaments] = await Promise.all([getPlayers(), getMatches(), getAllDarts(), getTournaments()])
  return { app: 'dartzaehler', schemaVersion: SCHEMA_VERSION, exportedAt: Date.now(), players, matches, darts, tournaments }
}

/** Prüft den Inhalt einer Sicherungsdatei. Wirft einen Fehler mit Text für die Oberfläche. */
export function parseBackup(text: string): BackupFile {
  let backup: BackupFile
  try {
    backup = JSON.parse(text)
  } catch {
    throw new Error('Die Datei ist keine Sicherung von Dart Counter.')
  }
  if (backup?.app !== 'dartzaehler') throw new Error('Die Datei ist keine Sicherung von Dart Counter.')
  if (backup.schemaVersion > SCHEMA_VERSION) throw new Error('Die Sicherung stammt aus einer neueren Version. Bitte zuerst die App aktualisieren.')
  if (!isConsistent(backup)) throw new Error('Die Sicherung ist beschädigt.')
  return backup
}

export const restoreBackup = (backup: BackupFile) => replaceAll(backup)

/** Jedes Match muss bekannte Spieler haben und sich aus seinen Darts nachspielen lassen. */
function isConsistent({ schemaVersion, players, matches, darts, tournaments }: BackupFile): boolean {
  try {
    if (!Number.isInteger(schemaVersion) || schemaVersion < 1) return false
    const isId = (id: unknown) => typeof id === 'string' && id !== ''
    if (!players.every((p) => isId(p.id) && typeof p.name === 'string')) return false

    const playerIds = new Set(players.map((p) => p.id))
    const dartsByMatch = new Map<string, DartRecord[]>(matches.map((m) => [m.id, []]))
    for (const dart of darts) dartsByMatch.get(dart.matchId)!.push(dart)

    for (const t of tournaments) {
      if (!isId(t.id) || t.slots.length !== t.size) return false
      getTournamentState(t, matches, new Map())
    }

    return matches.every((match) => {
      const own = dartsByMatch.get(match.id)!.sort((a, b) => a.seq - b.seq)
      getMatchState(match, own)
      return isId(match.id) && match.playerIds.length > 0 && match.playerIds.every((id) => playerIds.has(id)) && own.every((d, i) => d.seq === i)
    })
  } catch {
    return false
  }
}
