import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { AlertDrawer, statusLabel, typeLabel, USER } from '../components/AlertDrawer'
import { MethodLink } from '../components/Method'
import { useExportPayload, ViewTitle } from '../components/Shell'
import { Card, Dot, ICON, Num, Segmented, Select, cx } from '../components/ui'
import { alertsData } from '../data'
import type { Alert, AlertStatus, AlertType, Team } from '../data/types'
import { date, dateTime, deltaInt, int, shortDate } from '../lib/format'
import { INDICATORS } from '../lib/indicators'

type TypeFilter = 'all' | AlertType
type StatusFilter = 'open' | AlertStatus | 'any'
type SortKey = 'overdue' | 'patient' | 'team' | 'due' | 'status'
type Sort = { key: SortKey; dir: 'asc' | 'desc' }

const TEAMS: Team[] = ['Cardiology', 'Internal medicine', 'Neurology', 'Oncology', 'Orthopaedics', 'Radiology']
const STATUS_ORDER: Record<AlertStatus, number> = { awaiting: 0, assigned: 1, reviewed: 2 }

export interface Decision {
  kind: 'reviewed' | 'assigned'
  reason: string
  team?: Team
}

export default function AlertsView({ alerts, setAlerts }: { alerts: Alert[]; setAlerts: Dispatch<SetStateAction<Alert[]>> }) {
  const [type, setType] = useState<TypeFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('open')
  const [team, setTeam] = useState<'all' | Team>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>({ key: 'overdue', dir: 'desc' })
  const [selected, setSelected] = useState<string | null>(null)
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const open = alerts.filter((a) => a.status !== 'reviewed')
  const over14 = open.filter((a) => a.daysOverdue > 14).length
  const reviewedWeek = alerts.filter((a) => a.status === 'reviewed').length
  const prev = alertsData.previousMonth

  const byStatus = alerts.filter((a) =>
    status === 'any' ? true : status === 'open' ? a.status !== 'reviewed' : a.status === status,
  )
  const scoped = byStatus.filter(
    (a) => (team === 'all' || a.team === team || a.assignedTeam === team) && a.patientRef.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const count = (t: TypeFilter) => scoped.filter((a) => t === 'all' || a.type === t).length

  const rows = useMemo(() => {
    const list = scoped.filter((a) => type === 'all' || a.type === type)
    const f = sort.dir === 'asc' ? 1 : -1
    const val = (a: Alert): string | number =>
      sort.key === 'overdue' ? a.daysOverdue : sort.key === 'patient' ? a.patientRef : sort.key === 'team' ? a.team : sort.key === 'due' ? a.dueDate : STATUS_ORDER[a.status]
    return [...list].sort((a, b) => {
      const x = val(a)
      const y = val(b)
      return (x < y ? -1 : x > y ? 1 : b.daysOverdue - a.daysOverdue) * f
    })
  }, [scoped, type, sort])

  const current = alerts.find((a) => a.id === selected) ?? null

  const decide = (id: string, d: Decision | null) => {
    setAlerts((list) =>
      list.map((a) => {
        if (a.id !== id) return a
        const original = alertsData.alerts.find((o) => o.id === id)!
        if (!d) return original
        return {
          ...a,
          status: d.kind,
          assignedTeam: d.kind === 'assigned' ? d.team : a.assignedTeam,
          audit: [
            ...original.audit,
            {
              at: '2026-11-28T09:14:00',
              by: `${USER.name} (you)`,
              action: d.kind === 'reviewed' ? 'Marked as reviewed' : `Assigned to ${d.team}`,
              reason: d.reason,
            },
          ],
        }
      }),
    )
  }

  useExportPayload({
    view: 'Patient follow-up alerts',
    fileStem: 'athena-followup-alerts',
    filters: {
      hospital: alertsData.hospital,
      type: type === 'all' ? 'All types' : typeLabel[type],
      status: statusFilterLabel[status],
      team: team === 'all' ? 'All teams' : team,
      search: query,
      sort: `${sort.key} ${sort.dir}`,
    },
    columns: [
      { key: 'alert_id', label: 'Alert' },
      { key: 'patient_ref', label: 'Patient (pseudonym)' },
      { key: 'age_band', label: 'Age band' },
      { key: 'type', label: 'Type' },
      { key: 'detail', label: 'Detail' },
      { key: 'team', label: 'Team' },
      { key: 'due_date', label: 'Due' },
      { key: 'days_overdue', label: 'Days overdue' },
      { key: 'status', label: 'Status' },
      { key: 'rule', label: 'Rule' },
      { key: 'last_decision', label: 'Last decision' },
    ],
    rows: rows.map((a) => {
      const last = a.audit.length > 1 ? a.audit[a.audit.length - 1] : null
      return {
        alert_id: a.id,
        patient_ref: a.patientRef,
        age_band: a.ageBand,
        type: typeLabel[a.type],
        detail: a.detail,
        team: a.team,
        due_date: a.dueDate,
        days_overdue: a.daysOverdue,
        status: statusLabel(a),
        rule: a.rule.id,
        last_decision: last ? `${last.action}: ${last.reason ?? ''} (${last.by}, ${last.at})` : null,
      }
    }),
    definitions: [INDICATORS.open, INDICATORS.over14, INDICATORS.reviewedWeek, INDICATORS.overdue],
    summary: { open_alerts: open.length, open_over_14_days: over14, reviewed_last_7_days: reviewedWeek },
  })

  const sortBy = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'overdue' ? 'desc' : 'asc' }))

  const moveFocus = (i: number) => {
    const next = rows[Math.max(0, Math.min(rows.length - 1, i))]
    if (next) rowRefs.current[next.id]?.focus()
  }

  const docked = !!current

  return (
    <div className={cx(docked && 'xl:pr-[456px]')}>
      <ViewTitle
        title="Patient follow-up alerts"
        lead={
          <>
            Patients whose follow-up, test or result review is later than planned in {alertsData.hospital} records. Each alert stays open until a professional records a decision.
          </>
        }
        aside={<p className="tnum text-label text-muted">Records updated {dateTime(alertsData.asOf)}</p>}
      />

      {/* figures */}
      <Card as="div" className="grid grid-cols-1 divide-y divide-line sm:grid-cols-[1.5fr_1fr_1fr] sm:divide-x sm:divide-y-0">
        <Figure
          label="Open alerts"
          value={open.length}
          hero
          change={`${deltaInt(open.length - prev.open)} vs 28 Oct`}
          method="open"
        />
        <Figure label="Over 14 d past due" value={over14} change={`${deltaInt(over14 - prev.over14)} vs 28 Oct`} method="over14" />
        <Figure label="Reviewed, last 7 days" value={reviewedWeek} change={`${deltaInt(reviewedWeek - prev.reviewedWeek)} vs previous 7 days`} method="reviewedWeek" />
      </Card>

      {/* toolbar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Alert type"
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: 'All', count: count('all') },
            { value: 'missed_followup', label: 'Missed follow-up', count: count('missed_followup') },
            { value: 'delayed_test', label: 'Delayed test', count: count('delayed_test') },
            { value: 'awaiting_review', label: 'Waiting for review', count: count('awaiting_review') },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex items-center">
            <span className="sr-only">Search by patient pseudonym</span>
            <Search {...ICON} aria-hidden className="pointer-events-none absolute left-3 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Patient pseudonym"
              className="h-9 w-[176px] rounded-control border border-line-strong bg-card pr-3 pl-9 text-body placeholder:text-faint"
            />
          </label>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="w-[152px]">
            {(Object.keys(statusFilterLabel) as StatusFilter[]).map((k) => (
              <option key={k} value={k}>
                {statusFilterLabel[k]}
              </option>
            ))}
          </Select>
          <Select label="Team" value={team} onChange={(e) => setTeam(e.target.value as Team)} className="w-[152px]">
            <option value="all">All teams</option>
            {TEAMS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </div>
      </div>

      {/* queue */}
      <Card className="mt-4 overflow-hidden" aria-labelledby="queue-title">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
          <h2 id="queue-title" className="text-body">
            <span className="font-medium">{rows.length === 1 ? '1 alert' : `${rows.length} alerts`}</span>
            <span className="text-muted"> · {statusFilterLabel[status].toLowerCase()}{team !== 'all' ? ` · ${team}` : ''}</span>
          </h2>
          <MethodLink id="overdue">How is “days overdue” calculated?</MethodLink>
        </div>
        <div className="overflow-x-auto">
          <table className={cx('w-full border-collapse text-table', docked ? 'min-w-[600px]' : 'min-w-[880px]')}>
            <caption className="sr-only">Flagged patients. Select a row to see why the alert was raised.</caption>
            <thead>
              <tr className="text-left text-label text-muted">
                <th scope="col" className="w-10 pl-5" aria-label="Selected" />
                <Th label="Patient" k="patient" sort={sort} onSort={sortBy} className={docked ? 'w-[112px]' : 'w-[148px]'} />
                <th scope="col" className="py-3 pr-4 font-normal">Reason</th>
                {!docked && <Th label="Team" k="team" sort={sort} onSort={sortBy} className="w-[148px]" />}
                {!docked && <Th label="Due" k="due" sort={sort} onSort={sortBy} className="w-[88px]" align="right" />}
                <Th label="Overdue" k="overdue" sort={sort} onSort={sortBy} className={docked ? 'w-[80px]' : 'w-[96px]'} align="right" />
                <Th label="Status" k="status" sort={sort} onSort={sortBy} className={docked ? 'w-[168px] pl-4' : 'w-[216px] pl-8'} />
              </tr>
            </thead>
            <tbody>
              {rows.map((a, i) => {
                const on = a.id === selected
                return (
                  <tr
                    key={a.id}
                    onClick={() => setSelected(a.id)}
                    className={cx('cursor-pointer border-t border-line transition-colors t-calm', on ? 'bg-sunken' : 'hover:bg-sunken/60')}
                  >
                    <td className="pl-5">
                      <span className="flex w-2 justify-center">{on && <Dot kind="selected" />}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        ref={(el) => {
                          rowRefs.current[a.id] = el
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelected(a.id)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown') (e.preventDefault(), moveFocus(i + 1))
                          if (e.key === 'ArrowUp') (e.preventDefault(), moveFocus(i - 1))
                        }}
                        aria-label={`${a.patientRef}, ${typeLabel[a.type]}, ${a.daysOverdue} days overdue. Open details`}
                        aria-expanded={on}
                        className="tnum text-left font-medium"
                      >
                        {a.patientRef}
                      </button>
                      <div className="text-label text-muted">{a.ageBand} yrs</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div>{a.detail}</div>
                      <div className="text-label text-muted">
                        {typeLabel[a.type]}
                        {docked && ` · ${a.team}`}
                      </div>
                    </td>
                    {!docked && <td className="py-3 pr-4">{a.team}</td>}
                    {!docked && <td className="tnum py-3 pr-4 text-right text-muted">{shortDate(a.dueDate)}</td>}
                    <td className={cx('tnum py-3 pr-4 text-right', a.daysOverdue > 14 && a.status !== 'reviewed' ? 'font-medium' : '')}>
                      {a.daysOverdue} d
                    </td>
                    <td className={cx('py-3 pr-5', docked ? 'pl-4' : 'pl-8')}>
                      <span className={cx('flex items-center gap-2', a.status === 'reviewed' && 'text-muted')}>
                        <Dot kind={a.status} />
                        {statusLabel(a)}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={docked ? 5 : 7} className="px-5 py-12 text-center text-muted">
                    No alerts match these filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-label text-muted">
          <span>Use ↑ and ↓ to move between patients, Enter to open</span>
          <span>Data as of {date(alertsData.asOf)}</span>
        </div>
      </Card>

      <AlertDrawer
        alert={current}
        onClose={() => {
          const id = selected
          setSelected(null)
          if (id) rowRefs.current[id]?.focus()
        }}
        onDecide={decide}
      />
    </div>
  )
}

const statusFilterLabel: Record<StatusFilter, string> = {
  open: 'Open',
  awaiting: 'Awaiting review',
  assigned: 'Assigned',
  reviewed: 'Reviewed',
  any: 'All statuses',
}

function Figure({ label, value, change, method, hero }: { label: string; value: number; change: string; method: string; hero?: boolean }) {
  return (
    <div className="flex flex-col px-6 pt-5 pb-4">
      <p className="truncate text-body text-muted">{label}</p>
      <div className="mt-2 flex h-12 items-end">
        <Num value={value} format={int} className={cx('font-medium', hero ? 'text-hero text-accent' : 'text-figure')} />
      </div>
      <p className="tnum mt-1 truncate text-label text-muted">{change}</p>
      <MethodLink id={method} className="mt-auto self-start pt-2" />
    </div>
  )
}

function Th({ label, k, sort, onSort, className, align }: { label: string; k: SortKey; sort: Sort; onSort: (k: SortKey) => void; className?: string; align?: 'right' }) {
  const on = sort.key === k
  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cx('py-3 pr-4 font-normal', align === 'right' && 'text-right', className)}>
      <button onClick={() => onSort(k)} className={cx('inline-flex h-4 items-center gap-1 transition-colors t-calm hover:text-text', on && 'text-text', align === 'right' && 'flex-row-reverse')}>
        {label}
        <span aria-hidden className="flex size-4 items-center justify-center">
          <Arrow {...ICON} className={on ? 'opacity-100' : 'opacity-0'} />
        </span>
      </button>
    </th>
  )
}
