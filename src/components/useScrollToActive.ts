import { useEffect, useRef } from 'react'
import type { Id } from '../logic/model'

/** Scrollt beim Spielerwechsel seitlich zum aktiven Spieler. Dazwischen bleibt die von Hand gewählte Stelle stehen. */
export function useScrollToActive<T extends HTMLElement>(activeId: Id) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const box = ref.current?.getBoundingClientRect()
    const card = ref.current?.querySelector('[aria-current]')?.getBoundingClientRect()
    if (!box || !card) return
    ref.current!.scrollBy({ left: card.left + card.width / 2 - box.left - box.width / 2, behavior: 'smooth' })
  }, [activeId])

  return ref
}
