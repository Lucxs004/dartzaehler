import { useState, type ReactNode } from 'react'
import type { GameConfig, MatchFormat } from '../logic/model'
import Segmented from './Segmented'

const START_SCORES = Array.from({ length: 10 }, (_, i) => 101 + i * 100)
const TO_WIN = Array.from({ length: 10 }, (_, i) => i + 1)

interface SettingsProps {
  config: GameConfig
  onConfig: (config: GameConfig) => void
  /** Weitere Zeilen unter den Startpunkten, nur bei X01. */
  children?: ReactNode
}

export function StartScoreRow({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <li>
      <label>
        {label}
        <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {START_SCORES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
    </li>
  )
}

/** Modus, Startpunkte und Out-Regel, für Spiel und Turnier gleich. */
export default function GameSettings({ config, onConfig, children }: SettingsProps) {
  return (
    <ul className="list">
      <li>
        <Segmented
          label="Modus"
          options={{ x01: 'X01', cricket: 'Cricket' }}
          value={config.mode}
          onChange={(mode) => onConfig(mode === 'x01' ? { mode, startScore: 501, outRule: 'double' } : { mode })}
        />
      </li>
      {config.mode === 'x01' && (
        <>
          <StartScoreRow label="Startpunkte" value={config.startScore} onChange={(startScore) => onConfig({ ...config, startScore })} />
          {children}
          <li>
            <Segmented
              label="Out-Regel"
              options={{ single: 'Single-Out', double: 'Double-Out' }}
              value={config.outRule}
              onChange={(outRule) => onConfig({ ...config, outRule })}
            />
          </li>
        </>
      )}
    </ul>
  )
}

interface FormatProps {
  format: MatchFormat
  onFormat: (format: MatchFormat) => void
}

export function FormatSettings({ format, onFormat }: FormatProps) {
  const [formatType, setFormatType] = useState<'firstTo' | 'bestOf'>('firstTo')

  const toWinSelect = (label: string, key: keyof MatchFormat) => (
    <li>
      <label>
        {label}
        <select value={format[key]} onChange={(e) => onFormat({ ...format, [key]: Number(e.target.value) })}>
          {TO_WIN.map((n) => (
            // Gespeichert wird immer "First to n", "Best of" ändert nur die Beschriftung.
            <option key={n} value={n}>
              {formatType === 'firstTo' ? n : 2 * n - 1}
            </option>
          ))}
        </select>
      </label>
    </li>
  )

  return (
    <ul className="list">
      <li>
        <Segmented label="Format" options={{ firstTo: 'First to', bestOf: 'Best of' }} value={formatType} onChange={setFormatType} />
      </li>
      {toWinSelect('Legs', 'legsToWinSet')}
      {toWinSelect('Sets', 'setsToWinMatch')}
    </ul>
  )
}
