import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  closeLabel?: string
  onClose: () => void
  children: ReactNode
}

/** Bottom Sheet. Zum Öffnen rendern, zum Schließen entfernen. */
export default function Sheet({ title, closeLabel = 'Abbrechen', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // Tipp neben das Sheet
    >
      <div className="sheet-body">
        <h2>{title}</h2>
        {children}
        <button onClick={onClose}>{closeLabel}</button>
      </div>
    </dialog>
  )
}
