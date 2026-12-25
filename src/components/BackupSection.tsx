import { useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import type { BackupFile } from '../logic/model'
import { createBackup, parseBackup, restoreBackup } from '../storage/backup'
import Sheet from './Sheet'

/** Export und Import aller Daten. */
export default function BackupSection({ onRestored }: { onRestored: () => void }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<BackupFile>()

  async function save() {
    setMessage('')
    try {
      const backup = await createBackup()
      const day = new Date(backup.exportedAt).toLocaleDateString('sv') // JJJJ-MM-TT
      await shareOrDownload(new File([JSON.stringify(backup)], `dart-counter-${day}.json`, { type: 'application/json' }))
    } catch (e) {
      // AbortError: Teilen-Menü wieder geschlossen
      if ((e as Error).name !== 'AbortError') setMessage('Sichern fehlgeschlagen.')
    }
  }

  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setMessage('')
    try {
      setPending(parseBackup(await file.text()))
    } catch (error) {
      setMessage((error as Error).message)
    }
    input.value = '' // dieselbe Datei darf erneut gewählt werden
  }

  async function restore(backup: BackupFile) {
    setPending(undefined)
    try {
      await restoreBackup(backup)
      setMessage('Sicherung eingespielt.')
      onRestored()
    } catch {
      setMessage('Einspielen fehlgeschlagen. Die bisherigen Daten sind unverändert.')
    }
  }

  return (
    <>
      <h2 className="list-title">Datensicherung</h2>
      <ul className="list">
        <li>
          <button className="accent" onClick={save}>
            <span>Daten sichern</span>
            <Download aria-hidden />
          </button>
        </li>
        <li>
          <label className="accent file">
            <span>Sicherung einspielen</span>
            <Upload aria-hidden />
            <input type="file" accept=".json,application/json" onChange={choose} />
          </label>
        </li>
      </ul>
      <p className="list-title" role="status">
        {message}
      </p>
      {pending && (
        <Sheet title="Sicherung einspielen?" onClose={() => setPending(undefined)}>
          <p>
            Sicherung vom {new Date(pending.exportedAt).toLocaleDateString('de')} mit {pending.players.filter((p) => !p.deletedAt).length} Spielern
            und {pending.matches.length} Spielen. Alle jetzigen Daten auf diesem Gerät werden ersetzt.
          </p>
          <button className="danger" onClick={() => restore(pending)}>
            Daten ersetzen
          </button>
        </Sheet>
      )}
    </>
  )
}

/** Auf iPhone und iPad über das Teilen-Menü, sonst als Download. */
async function shareOrDownload(file: File) {
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
