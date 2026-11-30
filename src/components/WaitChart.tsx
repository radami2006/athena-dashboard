import { useLayoutEffect, useRef, useState } from 'react'
import type { AreaRow } from '../lib/equity'
import { days, deltaDays } from '../lib/format'
import { useTween } from './ui'

const ROW = 32
const BAR = 14
const TOP = 28
const LABEL = 128
const VALUE = 56
const CHANGE = 72

/** Horizontal bars, sorted longest first. One accent: the area in focus. Olive tick: previous quarter. */
export function WaitChart({
  rows,
  regionMedian,
  focus,
  selected,
  onSelect,
  previous,
}: {
  rows: AreaRow[]
  regionMedian: number
  focus: string
  selected: string | null
  onSelect: (id: string | null) => void
  previous: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(720)
  const [hover, setHover] = useState<string | null>(null)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const sorted = [...rows].sort((a, b) => b.medianWait - a.medianWait)
  const maxV = Math.max(...rows.map((r) => Math.max(r.medianWait, r.prevMedianWait)))
  const domain = useTween(Math.max(60, Math.ceil(maxV / 20) * 20), 200)
  const plotW = Math.max(120, w - LABEL - VALUE - CHANGE)
  const x = (v: number) => LABEL + (v / domain) * plotW
  const ticks = []
  for (let t = 0; t <= domain + 0.01; t += domain > 100 ? 40 : 20) ticks.push(t)
  const h = TOP + sorted.length * ROW + 28
  const medX = x(useTween(regionMedian))

  return (
    <div ref={wrap} className="relative w-full">
      <svg width={w} height={h} role="group" aria-label="Median wait in days by health area, longest first" className="block overflow-visible">
        {/* grid */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={TOP - 6} y2={h - 20} stroke="var(--grid)" />
            <text x={x(t)} y={12} textAnchor="middle" className="tnum fill-[var(--text-faint)] text-[11px]">
              {t === 0 ? '0' : `${Math.round(t)} d`}
            </text>
          </g>
        ))}
        <text x={w} y={12} textAnchor="end" className="fill-[var(--text-faint)] text-[11px]">
          vs {previous.replace(' 2026', '')}
        </text>

        {sorted.map((r, i) => {
          const y = TOP + i * ROW
          const on = r.id === focus
          const isSel = r.id === selected
          return (
            <g
              key={r.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              aria-label={`${r.name}: median wait ${Math.round(r.medianWait)} days, ${deltaDays(r.medianWait - r.prevMedianWait).replace('−', 'minus ')} versus ${previous}. ${isSel ? 'Selected. Press to show the whole region' : 'Press to focus this area'}`}
              onClick={() => onSelect(isSel ? null : r.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(isSel ? null : r.id))}
              onMouseEnter={() => setHover(r.id)}
              onMouseLeave={() => setHover(null)}
              className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-[var(--accent)]"
              style={{ transform: `translateY(${y}px)`, transition: 'transform 200ms cubic-bezier(0.22,1,0.36,1)' }}
            >
              <rect x={0} y={0} width={w} height={ROW} rx={6} fill={hover === r.id ? 'var(--sunken)' : 'transparent'} stroke="transparent" strokeWidth={2} />
              <text x={0} y={ROW / 2 + 4} className={`text-[13px] ${on ? 'fill-[var(--text)] font-medium' : 'fill-[var(--text-muted)]'}`}>
                {r.name}
              </text>
              <rect
                x={LABEL}
                y={(ROW - BAR) / 2}
                width={Math.max(1, x(r.medianWait) - LABEL)}
                height={BAR}
                rx={2}
                fill={on ? 'var(--accent)' : 'var(--bar)'}
                style={{ transition: 'width 200ms cubic-bezier(0.22,1,0.36,1), fill 160ms' }}
              />
              {/* previous quarter */}
              <rect x={x(r.prevMedianWait) - 1} y={(ROW - BAR) / 2 - 4} width={2} height={BAR + 8} fill="var(--olive)" style={{ transition: 'x 200ms cubic-bezier(0.22,1,0.36,1)' }} />
              <text x={w - CHANGE} y={ROW / 2 + 4} textAnchor="end" className={`tnum text-[13px] ${on ? 'fill-[var(--text)] font-medium' : 'fill-[var(--text)]'}`}>
                {days(r.medianWait)}
              </text>
              <text x={w} y={ROW / 2 + 4} textAnchor="end" className="tnum fill-[var(--text-muted)] text-[13px]">
                {deltaDays(r.medianWait - r.prevMedianWait).replace('no change', '0 d')}
              </text>
            </g>
          )
        })}

        {/* region median */}
        <line x1={medX} x2={medX} y1={TOP - 6} y2={h - 20} stroke="var(--text)" strokeOpacity={0.55} strokeDasharray="3 3" />
        <text x={medX} y={h - 4} textAnchor="middle" className="tnum fill-[var(--text)] text-[11px]">
          Region {days(regionMedian)}
        </text>
      </svg>
    </div>
  )
}
