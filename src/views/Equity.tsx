import { X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { MethodLink } from '../components/Method'
import { MapLegend, RegionMap } from '../components/RegionMap'
import { useExportPayload, ViewTitle } from '../components/Shell'
import { Button, Card, Dot, ICON, Num, Select, cx } from '../components/ui'
import { WaitChart } from '../components/WaitChart'
import { equity } from '../data'
import { ALL, areaRows, regionSummary, type AreaRow, type Summary } from '../lib/equity'
import { dateTime, days, deltaDays, deltaInt, deltaPp, int, pct } from '../lib/format'
import { INDICATORS } from '../lib/indicators'

const P = equity.previous // "Q2 2026"
const ordinal = (n: number) => (n === 1 ? '' : n === 2 ? 'second ' : n === 3 ? 'third ' : `${n}th `)

export default function EquityView() {
  const [specialty, setSpecialty] = useState(ALL)
  const [selected, setSelected] = useState<string | null>(null)

  const rows = useMemo(() => areaRows(specialty), [specialty])
  const region = useMemo(() => regionSummary(rows), [rows])
  const sel = rows.find((r) => r.id === selected) ?? null
  const longest = [...rows].sort((a, b) => b.medianWait - a.medianWait)[0]
  const shortest = [...rows].sort((a, b) => a.medianWait - b.medianWait)[0]

  useExportPayload({
    view: 'Regional equity',
    fileStem: 'athena-regional-equity',
    filters: { region: equity.region, period: equity.period, specialty, selected_area: sel?.name ?? 'Whole region' },
    columns: [
      { key: 'area_id', label: 'Area ID' },
      { key: 'area', label: 'Health area' },
      { key: 'residents', label: 'Residents' },
      { key: 'waiting', label: 'On waiting list' },
      { key: 'median_wait_days', label: `Median wait, ${equity.period}` },
      { key: 'median_wait_prev_days', label: `Median wait, ${P}` },
      { key: 'treated_within_60d_pct', label: 'Treated within 60 days (%)' },
      { key: 'waiting_over_90d', label: 'Waiting more than 90 days' },
    ],
    rows: [...rows]
      .filter((r) => !sel || r.id === sel.id)
      .sort((a, b) => b.medianWait - a.medianWait)
      .map((r) => ({
        area_id: r.id,
        area: r.name,
        residents: r.population,
        waiting: r.waiting,
        median_wait_days: Math.round(r.medianWait * 10) / 10,
        median_wait_prev_days: Math.round(r.prevMedianWait * 10) / 10,
        treated_within_60d_pct: Math.round(r.within60 * 1000) / 10,
        waiting_over_90d: r.over90,
      })),
    summary: {
      region_median_wait_days: region.median,
      gap_longest_shortest_days: Math.round(region.gap * 10) / 10,
      treated_within_60d_pct: Math.round(region.within60 * 1000) / 10,
      waiting_over_90d: region.over90,
    },
    definitions: ['medianWait', 'gap', 'within60', 'over90', 'waitByArea', 'map', 'share90'].map((k) => INDICATORS[k]),
  })

  const scope = sel ? sel.name : 'Whole region'

  return (
    <>
      <ViewTitle
        title="Regional equity"
        lead={
          <>
            How long residents of each health area wait from referral to first treatment, {equity.period}. Areas are compared by where patients live, to plan services across {equity.region}, not to rank hospitals.
          </>
        }
        aside={
          <div className="flex items-center gap-3">
            {sel && (
              <Button variant="ghost" onClick={() => setSelected(null)} className="pr-3 pl-3">
                <Dot kind="selected" />
                {sel.name}
                <X {...ICON} aria-label="Clear area selection" className="text-muted" />
              </Button>
            )}
            <Select label="Specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-[200px]">
              <option>{ALL}</option>
              {equity.specialties.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
        }
      />

      {/* stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <Stat
          hero
          label="Median wait"
          scope={scope}
          value={sel ? sel.medianWait : region.median}
          format={days}
          change={`${deltaDays(sel ? sel.medianWait - sel.prevMedianWait : region.median - region.prevMedian)} vs ${P}`}
          compare={sel ? `Region ${days(region.median)}` : `${int(region.waiting)} patients on the waiting list`}
          method="medianWait"
        />
        {sel ? (
          <Stat
            label="Difference from region"
            scope={scope}
            value={sel.medianWait - region.median}
            format={(n) => deltaDays(n).replace('no change', '0 d')}
            change={`${deltaDays(sel.medianWait - region.median - (sel.prevMedianWait - region.prevMedian))} vs ${P}`}
            compare={`${sel.name} vs regional median`}
            method="gap"
          />
        ) : (
          <Stat
            label="Gap between areas"
            scope="Whole region"
            value={region.gap}
            format={days}
            change={`${deltaDays(region.gap - region.prevGap)} vs ${P}`}
            compare={`${longest.name} vs ${shortest.name}`}
            method="gap"
          />
        )}
        <Stat
          label="Treated within 60 days"
          scope={scope}
          value={sel ? sel.within60 : region.within60}
          format={pct}
          change={`${deltaPp(sel ? sel.within60 - sel.prevWithin60 : region.within60 - region.prevWithin60)} vs ${P}`}
          method="within60"
        />
        <Stat
          label="Waiting more than 90 days"
          scope={scope}
          value={sel ? sel.over90 : region.over90}
          format={int}
          change={`${deltaInt(sel ? sel.over90 - sel.prevOver90 : region.over90 - region.prevOver90)} vs 30 Jun`}
          method="over90"
        />
      </div>

      {/* chart + map */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <Card className="p-6" aria-labelledby="chart-title">
          <Head
            id="chart-title"
            title="Median wait by health area"
            sub={
              <>
                From {days(shortest.medianWait)} in {shortest.name} to {days(longest.medianWait)} in {longest.name}
                {specialty !== ALL && `, ${specialty.toLowerCase()} only`}.{' '}
                {longest.medianWait / shortest.medianWait >= 1.5 && `That is ${(longest.medianWait / shortest.medianWait).toFixed(1)} times as long.`}
              </>
            }
            method="waitByArea"
          />
          <div className="mt-4 mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-label text-muted" aria-hidden>
            <span className="flex items-center gap-2">
              <span className="h-2 w-4 rounded-[2px] bg-[var(--bar)]" />
              {equity.period}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-4 rounded-[2px] bg-accent" />
              {sel ? 'Selected area' : 'Longest wait'}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3 w-0.5 bg-olive" />
              {P}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 border-t border-dashed border-current" />
              Regional median
            </span>
          </div>
          <WaitChart rows={rows} regionMedian={region.median} focus={sel?.id ?? longest.id} selected={selected} onSelect={setSelected} previous={P} />
        </Card>

        <Card className="flex flex-col p-6" aria-labelledby="map-title">
          <h2 id="map-title" className="text-section font-medium">
            Health areas
          </h2>
          <p className="mt-1 text-body text-muted">Darker is a longer median wait. Select an area to focus the page.</p>
          <div className="mt-4">
            <MapLegend />
          </div>
          <div className="mt-6 flex-1">
            <RegionMap rows={rows} selected={selected} onSelect={setSelected} region={equity.region} />
          </div>
          <MethodLink id="map" className="mt-4 self-start" />
        </Card>
      </div>

      {/* where to look */}
      <section aria-labelledby="look-title" className="mt-12">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
          <h2 id="look-title" className="text-section font-medium">
            Where to look{sel ? ` in ${sel.name}` : ''}
          </h2>
          <p className="text-label text-muted">Starting points for discussion with the area teams, not conclusions</p>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-3 md:divide-x md:divide-line">
          {insights(rows, region, sel, specialty).map((it, i) => (
            <li key={i} className="flex gap-4 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
              <span className="tnum pt-px text-body text-faint">{i + 1}</span>
              <div>
                <p className="text-body">{it.text}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {it.area && it.area !== selected && (
                    <button onClick={() => setSelected(it.area!)} className="text-label text-accent-text underline decoration-current/30 underline-offset-[3px] hover:decoration-current">
                      Focus on {rows.find((r) => r.id === it.area)!.name}
                    </button>
                  )}
                  {it.method && <MethodLink id={it.method} />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* table */}
      <Card className="mt-8 overflow-hidden" aria-labelledby="table-title">
        <div className="flex items-baseline justify-between gap-4 border-b border-line px-5 py-3">
          <h2 id="table-title" className="text-body font-medium">
            All health areas <span className="font-normal text-muted">· {specialty === ALL ? 'all specialties' : specialty.toLowerCase()}, {equity.period}</span>
          </h2>
          <p className="tnum text-label text-muted">Updated {dateTime(equity.asOf)}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-table">
            <caption className="sr-only">Waiting indicators for every health area. Select a row to focus the page on that area.</caption>
            <thead>
              <tr className="text-label text-muted">
                <th scope="col" className="w-10 pl-5" aria-label="Selected" />
                <th scope="col" className="py-3 pr-4 text-left font-normal">Health area</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">Residents</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">On waiting list</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">Median wait</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">vs {P}</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">Within 60 d</th>
                <th scope="col" className="py-3 pr-5 text-right font-normal">Over 90 d</th>
              </tr>
            </thead>
            <tbody>
              {[...rows]
                .sort((a, b) => b.medianWait - a.medianWait)
                .map((r) => {
                  const on = r.id === selected
                  return (
                    <tr key={r.id} onClick={() => setSelected(on ? null : r.id)} className={cx('cursor-pointer border-t border-line transition-colors t-calm', on ? 'bg-sunken' : 'hover:bg-sunken/60')}>
                      <td className="pl-5">
                        <span className="flex w-2 justify-center">{on && <Dot kind="selected" />}</span>
                      </td>
                      <th scope="row" className="py-3 pr-4 text-left font-normal">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelected(on ? null : r.id)
                          }}
                          aria-pressed={on}
                          className={cx('text-left', on && 'font-medium')}
                        >
                          {r.name}
                        </button>
                        <span className="block text-label text-muted">{r.hospital}</span>
                      </th>
                      <td className="tnum py-3 pr-4 text-right">{int(r.population)}</td>
                      <td className="tnum py-3 pr-4 text-right">{int(r.waiting)}</td>
                      <td className="tnum py-3 pr-4 text-right font-medium">
                        <Num value={r.medianWait} format={days} />
                      </td>
                      <td className="tnum py-3 pr-4 text-right text-muted">{deltaDays(r.medianWait - r.prevMedianWait).replace('no change', '0 d')}</td>
                      <td className="tnum py-3 pr-4 text-right">{pct(r.within60)}</td>
                      <td className="tnum py-3 pr-5 text-right">{int(r.over90)}</td>
                    </tr>
                  )
                })}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-strong">
                <td />
                <th scope="row" className="py-3 pr-4 text-left font-medium">
                  {equity.region}
                </th>
                <td className="tnum py-3 pr-4 text-right">{int(region.population)}</td>
                <td className="tnum py-3 pr-4 text-right">{int(region.waiting)}</td>
                <td className="tnum py-3 pr-4 text-right font-medium">{days(region.median)}</td>
                <td className="tnum py-3 pr-4 text-right text-muted">{deltaDays(region.median - region.prevMedian).replace('no change', '0 d')}</td>
                <td className="tnum py-3 pr-4 text-right">{pct(region.within60)}</td>
                <td className="tnum py-3 pr-5 text-right">{int(region.over90)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  )
}

function Head({ id, title, sub, method }: { id: string; title: string; sub: ReactNode; method: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 id={id} className="text-section font-medium">
          {title}
        </h2>
        <p className="mt-1 text-body text-muted">{sub}</p>
      </div>
      <MethodLink id={method} className="mt-1 shrink-0" />
    </div>
  )
}

function Stat({
  label,
  scope,
  value,
  format,
  change,
  compare,
  method,
  hero,
}: {
  label: string
  scope: string
  value: number
  format: (n: number) => string
  change: string
  compare?: string
  method: string
  hero?: boolean
}) {
  return (
    <Card as="div" className={cx('flex flex-col px-6 pt-5 pb-4', hero && 'sm:col-span-2 xl:col-span-1')}>
      <p className="flex items-baseline justify-between gap-3 text-body">
        <span className="font-medium">{label}</span>
        {hero && <span className="truncate text-label text-muted">{scope}</span>}
      </p>
      <Num value={value} format={format} className={cx('mt-3 font-medium', hero ? 'text-hero text-accent' : 'text-figure')} />
      <p className="tnum mt-2 text-label text-muted">
        {change}
        {compare && <span className="block">{compare}</span>}
      </p>
      <MethodLink id={method} className="mt-auto self-start pt-4" />
    </Card>
  )
}

/* -------------------------------------------------------- plain-language */
type Insight = { text: string; area?: string; method?: string }
function insights(rows: AreaRow[], region: Summary, sel: AreaRow | null, specialty: string): Insight[] {
  const pop = rows.reduce((s, r) => s + r.population, 0)
  const o90 = rows.reduce((s, r) => s + r.over90, 0)
  const ratio = (r: AreaRow) => r.over90 / o90 / (r.population / pop)
  const share = (r: AreaRow) =>
    `${r.name} has ${pct(r.population / pop)} of the region’s residents and ${pct(r.over90 / o90)} of patients waiting more than 90 days.`

  if (sel) {
    const rank = [...rows].sort((a, b) => b.medianWait - a.medianWait).findIndex((r) => r.id === sel.id) + 1
    const first: { text: string; area?: string; method?: string } = {
      text:
        rank <= 6
          ? `${sel.name} has the ${ordinal(rank)}longest median wait of the ${rows.length} areas: ${days(sel.medianWait)}, against ${days(region.median)} for the region.`
          : `${sel.name} has the ${ordinal(rows.length - rank + 1)}shortest median wait of the ${rows.length} areas: ${days(sel.medianWait)}, against ${days(region.median)} for the region.`,
      method: 'medianWait',
    }
    let second: { text: string; method?: string }
    if (specialty === ALL) {
      const diffs = equity.specialties.map((s) => {
        const rs = areaRows(s)
        const reg = regionSummary(rs).median
        const mine = rs.find((r) => r.id === sel.id)!.medianWait
        return { s, mine, diff: mine - reg }
      })
      const worst = diffs.sort((a, b) => b.diff - a.diff)[0]
      second =
        worst.diff > 0
          ? { text: `${worst.s} is where ${sel.name} is furthest behind: ${days(worst.mine)}, ${days(worst.diff)} more than the region for the same specialty.` }
          : { text: `${sel.name} is at or below the regional median in every specialty.` }
    } else {
      const ch = sel.medianWait - sel.prevMedianWait
      second = { text: `In ${specialty.toLowerCase()}, the median wait in ${sel.name} changed by ${deltaDays(ch)} since ${P}, against ${deltaDays(region.median - region.prevMedian)} for the region.` }
    }
    return [first, second, { text: share(sel) + (ratio(sel) > 1.2 ? ' Long waits are concentrated here.' : ratio(sel) < 0.8 ? ' Fewer long waits than its size would suggest.' : ''), method: 'share90' }]
  }

  const longest = [...rows].sort((a, b) => b.medianWait - a.medianWait)[0]
  const rise = [...rows].sort((a, b) => b.medianWait - b.prevMedianWait - (a.medianWait - a.prevMedianWait))[0]
  const over = [...rows].sort((a, b) => ratio(b) - ratio(a))[0]
  const items: { text: string; area?: string; method?: string }[] = [
    {
      text: `${longest.name} has the longest median wait, ${days(longest.medianWait)}. That is ${days(longest.medianWait - region.median)} above the regional median and ${deltaDays(longest.medianWait - longest.prevMedianWait)} vs ${P}.`,
      area: longest.id,
      method: 'medianWait',
    },
    rise.id !== longest.id
      ? { text: `${rise.name} had the largest rise since ${P}: ${deltaDays(rise.medianWait - rise.prevMedianWait)}, to ${days(rise.medianWait)}. Its wait is now ${rise.medianWait > region.median ? 'above' : 'below'} the regional median.`, area: rise.id }
      : (() => {
          const second = [...rows].sort((a, b) => b.medianWait - b.prevMedianWait - (a.medianWait - a.prevMedianWait))[1]
          return { text: `${second.name} had the second largest rise since ${P}: ${deltaDays(second.medianWait - second.prevMedianWait)}, to ${days(second.medianWait)}.`, area: second.id }
        })(),
    { text: share(over), area: over.id, method: 'share90' },
  ]
  return items
}
