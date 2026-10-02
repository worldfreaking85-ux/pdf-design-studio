import './fields.css'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clamp } from '@/lib/math'

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="psec">
      <header>
        <h4>{title}</h4>
        {actions}
      </header>
      <div className="psec-body">{children}</div>
    </section>
  )
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="frow">{children}</div>
}

interface NumberFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Decimal places shown. */
  precision?: number
  unit?: string
  disabled?: boolean
  title?: string
}

/** Commits on Enter/blur; ↑/↓ step (Shift ×10). Keeps a draft while typing. */
export function NumberField({
  label,
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision = 0,
  unit,
  disabled,
  title
}: NumberFieldProps) {
  const format = (v: number): string => String(Number(v.toFixed(precision)))
  const [draft, setDraft] = useState(() => format(value))
  const focused = useRef(false)
  /** The mouseup that follows a click-to-focus would otherwise collapse the select-all. */
  const keepSelection = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(String(Number(value.toFixed(precision))))
  }, [value, precision])

  const commit = (raw: string): void => {
    const n = Number.parseFloat(raw.replace(',', '.'))
    if (!Number.isFinite(n)) return setDraft(format(value))
    const v = clamp(Number(n.toFixed(precision)), min, max)
    setDraft(format(v))
    if (v !== value) onChange(v)
  }

  return (
    <label className="nf" title={title ?? label}>
      <span>{label}</span>
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        disabled={disabled}
        onFocus={(e) => {
          focused.current = true
          keepSelection.current = true
          e.currentTarget.select()
        }}
        onMouseUp={(e) => {
          if (keepSelection.current) e.preventDefault()
          keepSelection.current = false
        }}
        onBlur={(e) => {
          focused.current = false
          commit(e.currentTarget.value)
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          keepSelection.current = false
          if (e.key === 'Enter') {
            commit(e.currentTarget.value)
            e.currentTarget.select()
          } else if (e.key === 'Escape') {
            setDraft(format(value))
            e.currentTarget.blur()
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            const base = Number.parseFloat(e.currentTarget.value) || 0
            const delta = (e.key === 'ArrowUp' ? step : -step) * (e.shiftKey ? 10 : 1)
            commit(String(base + delta))
          }
        }}
      />
      {unit && <em>{unit}</em>}
    </label>
  )
}

interface ColorFieldProps {
  label: string
  value: string | null
  onChange: (value: string | null) => void
  /** Allow "no colour". */
  nullable?: boolean
}

export function ColorField({ label, value, onChange, nullable }: ColorFieldProps) {
  return (
    <div className="cf" title={label}>
      <span>{label}</span>
      <label className={`cf-swatch${value ? '' : ' none'}`} style={value ? { background: value } : undefined}>
        <input type="color" value={value ?? '#ffffff'} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      </label>
      {nullable && value && (
        <button type="button" className="cf-clear" title="No colour" onClick={() => onChange(null)}>
          ×
        </button>
      )}
    </div>
  )
}

interface SelectFieldProps<T extends string> {
  label: string
  value: T
  options: readonly { value: T; label: string; group?: string }[]
  onChange: (value: T) => void
  wide?: boolean
}

export function SelectField<T extends string>({ label, value, options, onChange, wide }: SelectFieldProps<T>) {
  const groups = [...new Set(options.map((o) => o.group))]
  const render = (list: typeof options) =>
    list.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))
  return (
    <label className={`sf${wide ? ' wide' : ''}`}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {groups.length > 1
          ? groups.map((g) => (
              <optgroup key={g ?? ''} label={g ?? ''}>
                {render(options.filter((o) => o.group === g))}
              </optgroup>
            ))
          : render(options)}
      </select>
    </label>
  )
}

export function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="sf wide">
      <span>{label}</span>
      <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="tg">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: SliderProps) {
  return (
    <label className="sl">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <em>{format ? format(value) : value}</em>
    </label>
  )
}
