import { useState } from 'react'
import { geometry } from '../data'
import { mapClass, MAP_STEPS, type AreaRow } from '../lib/equity'
import { days, deltaDays } from '../lib/format'

const LABEL_NUDGE: Record<string, [number, number]> = { dunmarrow: [16, -4], wexholm: [-6, -4], tarnmoor: [2, 4] }

/** One-hue sequential choropleth. Selection: ink outline and the dot. */
export function RegionMap({ rows, selected, onSelect, region }: { rows: AreaRow[]; selected: string | null; onSelect: (id: string | null) => void; region: string }) {
  const [hover, setHover] = useState<string | null>(null)
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
  const hovered = hover ? byId[hover] : null
  const hg = hover ? geometry.areas.find((g) => g.id === hover)! : null

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        className="block h-auto w-full"
        role="group"
        aria-label={`Map of the ${rows.length} health areas of ${region}, shaded by median wait. Darker means longer. Select an area to focus the page.`}
      >
        {geometry.areas.map((g) => {
          const r = byId[g.id]
          const cls = mapClass(r.medianWait)
          const isSel = g.id === selected
          return (
            <path
              key={g.id}
              d={g.path}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              aria-label={`${r.name}, median wait ${Math.round(r.medianWait)} days`}
              onClick={() => onSelect(isSel ? null : g.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(isSel ? null : g.id))}
              onMouseEnter={() => setHover(g.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(g.id)}
              onBlur={() => setHover(null)}
              fill={`var(--map-${cls + 1})`}
              stroke="var(--map-line)"
              strokeWidth={1.25}
              strokeLinejoin="round"
              className="cursor-pointer outline-none"
              style={{ transition: 'fill 200ms cubic-bezier(0.22,1,0.36,1), stroke 120ms' }}
            />
          )
        })}
        {hover && hover !== selected && (
          <path d={geometry.areas.find((g) => g.id === hover)!.path} fill="none" stroke="var(--text-muted)" strokeWidth={1.5} strokeLinejoin="round" pointerEvents="none" />
        )}
        {selected && (
          <path d={geometry.areas.find((g) => g.id === selected)!.path} fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" pointerEvents="none" />
        )}
        <path d={geometry.outline} fill="none" stroke="var(--text)" strokeOpacity={0.25} strokeWidth={1} pointerEvents="none" />
        {geometry.areas.map((g) => {
          const r = byId[g.id]
          const cls = mapClass(r.medianWait)
          const [dx, dy] = LABEL_NUDGE[g.id] ?? [0, 0]
          const isSel = g.id === selected
          return (
            <g key={g.id} pointerEvents="none" transform={`translate(${g.cx + dx} ${g.cy + dy})`}>
              {isSel && <circle cx={0} cy={-14} r={4} fill="var(--text)" stroke="var(--card)" strokeWidth={2} />}
              <text textAnchor="middle" y={r.name.includes(' ') ? -2 : 4} className={`text-[11px] ${isSel ? 'font-medium' : ''}`} fill={`var(--map-ink-${cls + 1})`}>
                {r.name.split(' ').map((w, i) => (
                  <tspan key={w} x={0} dy={i === 0 ? 0 : 13}>
                    {w}
                  </tspan>
                ))}
              </text>
            </g>
          )
        })}
      </svg>

      {hovered && hg && (
        <div
          className="pointer-events-none absolute z-10 w-max -translate-x-1/2 rounded-control border border-line bg-raised px-3 py-2 text-label shadow-float"
          style={{ left: `${(hg.cx / geometry.width) * 100}%`, top: `calc(${(hg.cy / geometry.height) * 100}% + 16px)` }}
        >
          <p className="text-body font-medium">{hovered.name}</p>
          <p className="tnum text-muted">
            {days(hovered.medianWait)} median · {deltaDays(hovered.medianWait - hovered.prevMedianWait)} vs Q2
          </p>
        </div>
      )}

    </div>
  )
}

export function MapLegend() {
  return (
    <div aria-hidden>
      <div className="grid grid-cols-5 gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="h-2 rounded-[2px]" style={{ background: `var(--map-${i + 1})`, boxShadow: 'inset 0 0 0 1px var(--border)' }} />
        ))}
      </div>
      <div className="tnum mt-1 grid grid-cols-5 gap-1 text-label text-muted">
        <span>&lt;{MAP_STEPS[0]} d</span>
        <span>{MAP_STEPS[0]}–{MAP_STEPS[1] - 1}</span>
        <span>{MAP_STEPS[1]}–{MAP_STEPS[2] - 1}</span>
        <span>{MAP_STEPS[2]}–{MAP_STEPS[3] - 1}</span>
        <span>≥{MAP_STEPS[3]}</span>
      </div>
    </div>
  )
}
