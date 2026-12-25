import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { moveItem } from '../logic/order'

const HOLD_MS = 300
const MOVE_TOLERANCE = 10 // px, darüber gilt die Berührung als Scrollen
const SCROLL_EDGE = 70 // px vom Rand, ab da scrollt die Seite beim Ziehen mit

interface Drag {
  from: number
  to: number
  shift: number
  rowHeight: number
}

interface Props {
  items: { id: string; name: string }[]
  onMove: (from: number, to: number) => void
  /** Beschriftung je Stelle, sonst 1, 2, 3 … */
  label?: (position: number) => string
}

/** Liste mit fester Beschriftung je Stelle: Zeile gedrückt halten und an die neue Stelle ziehen. */
export default function ReorderList({ items, onMove, label = (position) => String(position + 1) }: Props) {
  const list = useRef<HTMLOListElement>(null)
  const touch = useRef<{ pointerId: number; startY: number; y: number; timer: number }>(undefined)
  const [drag, setDrag] = useState<Drag>()
  const dragging = drag !== undefined

  // iOS: Nur ein nicht passiver touchmove-Listener kann das Scrollen während des Ziehens verhindern.
  useEffect(() => {
    const element = list.current
    if (!dragging || !element) return
    const prevent = (e: TouchEvent) => e.preventDefault()
    element.addEventListener('touchmove', prevent, { passive: false })
    return () => element.removeEventListener('touchmove', prevent)
  }, [dragging])

  // Jeden Frame statt je Bewegung, damit die Seite auch bei ruhigem Finger am Rand weiterscrollt.
  useEffect(() => {
    const scroller = list.current?.closest('main')
    if (!dragging || !scroller) return
    const startScroll = scroller.scrollTop
    let frame = requestAnimationFrame(function follow() {
      frame = requestAnimationFrame(follow)
      if (!touch.current) return
      const { startY, y } = touch.current
      const { top, bottom } = scroller.getBoundingClientRect()
      if (y < top + SCROLL_EDGE) scroller.scrollTop -= 6
      if (y > bottom - SCROLL_EDGE) scroller.scrollTop += 6
      const wanted = y - startY + scroller.scrollTop - startScroll
      setDrag((d) => {
        if (!d) return d
        const shift = Math.max(-d.from * d.rowHeight, Math.min((items.length - 1 - d.from) * d.rowHeight, wanted))
        return shift === d.shift ? d : { ...d, shift, to: d.from + Math.round(shift / d.rowHeight) }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [dragging, items.length])

  useEffect(() => () => clearTimeout(touch.current?.timer), [])

  function press(e: PointerEvent<HTMLLIElement>, from: number) {
    if (touch.current || e.button !== 0) return
    const row = e.currentTarget
    const { pointerId, clientY } = e
    const timer = window.setTimeout(() => {
      row.setPointerCapture(pointerId)
      navigator.vibrate?.(10)
      setDrag({ from, to: from, shift: 0, rowHeight: list.current!.offsetHeight / items.length })
    }, HOLD_MS)
    touch.current = { pointerId, startY: clientY, y: clientY, timer }
  }

  function move(e: PointerEvent) {
    if (e.pointerId !== touch.current?.pointerId) return
    touch.current.y = e.clientY
    if (!drag && Math.abs(e.clientY - touch.current.startY) > MOVE_TOLERANCE) release(e)
  }

  function release(e: PointerEvent) {
    if (e.pointerId !== touch.current?.pointerId) return
    clearTimeout(touch.current.timer)
    touch.current = undefined
    if (drag && e.type === 'pointerup' && drag.from !== drag.to) onMove(drag.from, drag.to)
    setDrag(undefined)
  }

  /** Position jeder Zeile, solange gezogen wird. Die Liste selbst ändert sich erst beim Loslassen. */
  const positions = items.map((_, i) => i)
  const shown = drag ? moveItem(positions, drag.from, drag.to) : positions

  return (
    <ol
      ref={list}
      className={`list reorder${drag ? ' dragging' : ''}`}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={(e) => !drag && release(e)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map(({ id, name }, i) => {
        const position = shown.indexOf(i)
        const held = drag?.from === i
        const shift = held ? drag.shift : drag ? (position - i) * drag.rowHeight : 0
        return (
          <li key={id} className={held ? 'held' : ''} style={drag && { transform: `translateY(${shift}px)` }} onPointerDown={(e) => press(e, i)}>
            <strong>{label(position)}</strong>
            <span>{name}</span>
            <GripVertical aria-hidden />
          </li>
        )
      })}
    </ol>
  )
}
