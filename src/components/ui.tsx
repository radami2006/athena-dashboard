import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

export const ICON = { size: 16, strokeWidth: 1.5 } as const

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

/* ----------------------------------------------------------------- buttons */
type Variant = 'primary' | 'secondary' | 'ghost'
export function Button({
  variant = 'secondary',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 rounded-control px-4 text-body font-medium whitespace-nowrap transition-colors t-calm disabled:cursor-not-allowed',
        variant === 'primary' &&
          'bg-accent-fill text-on-accent hover:bg-accent-fill-hover disabled:bg-sunken disabled:text-faint',
        variant === 'secondary' &&
          'border border-line-strong bg-card text-text hover:bg-sunken disabled:text-faint',
        variant === 'ghost' && 'text-muted hover:bg-sunken hover:text-text',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cx('inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors t-calm hover:bg-sunken hover:text-text', className)}
    >
      {children}
    </button>
  )
}

/* ----------------------------------------------------------------- select */
export function Select({ label, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className={cx('relative inline-flex items-center', className)}>
      <span className="sr-only">{label}</span>
      <select
        {...rest}
        className="h-9 w-full cursor-pointer rounded-control border border-line-strong bg-card pr-9 pl-3 text-body transition-colors t-calm hover:bg-sunken"
      >
        {children}
      </select>
      <ChevronDown {...ICON} className="pointer-events-none absolute right-3 text-muted" aria-hidden />
    </label>
  )
}

/* ------------------------------------------------------------ segmented */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; count?: number }[]
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-9 items-center gap-1 rounded-control bg-sunken p-1">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'focus-inset inline-flex h-7 items-center gap-2 rounded-[6px] px-3 text-body whitespace-nowrap transition-colors t-calm',
              on ? 'bg-card font-medium text-text shadow-[0_0_0_1px_var(--border)]' : 'text-muted hover:text-text',
            )}
          >
            {o.label}
            {o.count !== undefined && <span className={cx('tnum', on ? 'text-muted' : 'text-faint')}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------ status dot */
export function Dot({ kind }: { kind: 'selected' | 'awaiting' | 'assigned' | 'reviewed' }) {
  const style =
    kind === 'selected'
      ? { background: 'var(--accent)' }
      : kind === 'awaiting'
        ? { background: 'var(--text)' }
        : kind === 'assigned'
          ? { boxShadow: 'inset 0 0 0 1.5px var(--text-muted)' }
          : { background: 'var(--border-strong)' }
  return <span aria-hidden className="dot" style={style} />
}

/* ----------------------------------------------------------- tweened number */
export function useTween(target: number, ms = 200) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  const raf = useRef(0)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const a = from.current
    if (reduce || a === target) {
      from.current = target
      setV(target)
      return
    }
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms)
      const e = 1 - Math.pow(1 - p, 3)
      const cur = a + (target - a) * e
      from.current = cur
      setV(cur)
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, ms])
  return v
}

export function Num({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const v = useTween(value)
  return <span className={cx('tnum', className)}>{format(v)}</span>
}

/* ---------------------------------------------------------------- card */
export function Card({ children, className, as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div'; 'aria-labelledby'?: string }) {
  return (
    <As {...rest} className={cx('rounded-card border border-line bg-card', className)}>
      {children}
    </As>
  )
}
