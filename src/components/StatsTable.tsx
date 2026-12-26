import type { ReactNode } from 'react'
import type { Id } from '../logic/model'
import type { Row } from '../statsRows'

interface Props {
  playerIds: Id[]
  /** Dieselben Zeilen für jeden Spieler. */
  getRows: (playerId: Id) => Row[]
  header: (playerId: Id) => ReactNode
}

/** Statistikwerte nebeneinander, eine Spalte je Spieler. */
export default function StatsTable({ playerIds, getRows, header }: Props) {
  const columns = playerIds.map((id) => ({ id, rows: getRows(id) }))
  return (
    <div className="match-stats">
      <table className="summary">
        <thead>
          <tr>
            <th></th>
            {columns.map(({ id }) => (
              <th key={id}>{header(id)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns[0].rows.map(([label], row) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {columns.map(({ id, rows }) => (
                <td key={id}>{rows[row][1]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
