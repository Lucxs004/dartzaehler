interface Props<T extends string> {
  label: string
  options: Partial<Record<T, string>>
  value: T
  onChange: (value: T) => void
}

export default function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((key) => (
        <button key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
          {options[key]}
        </button>
      ))}
    </div>
  )
}
