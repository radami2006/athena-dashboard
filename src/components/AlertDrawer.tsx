import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Alert, AlertType, Team } from '../data/types'
import { date, dateTime, int, shortDate } from '../lib/format'
import type { Decision } from '../views/Alerts'
import { MethodLink } from './Method'
import { Button, Dot, ICON, IconButton, Select, cx } from './ui'

export const USER = { name: 'Ines Varga', role: 'Charge nurse, cardiology' }

export const typeLabel: Record<AlertType, string> = {
  missed_followup: 'Missed follow-up',
  delayed_test: 'Delayed test',
  awaiting_review: 'Waiting for review',
}

export const statusLabel = (a: Alert) =>
  a.status === 'awaiting' ? 'Awaiting review' : a.status === 'assigned' ? `Assigned to ${a.assignedTeam}` : 'Reviewed'

const REVIEW_REASONS = [
  'Patient contacted, follow-up arranged',
  'Already booked in another system',
  'Seen or treated elsewhere',
  'Not clinically needed, in my judgement',
  'Other',
]
const ASSIGN_REASONS = ['Patient is now under their care', 'The test or result belongs to their service', 'Needs their clinical opinion', 'Other']
const TEAMS: Team[] = ['Cardiology', 'Internal medicine', 'Neurology', 'Oncology', 'Orthopaedics', 'Radiology']

export function AlertDrawer({ alert, onClose, onDecide }: { alert: Alert | null; onClose: () => void; onDecide: (id: string, d: Decision | null) => void }) {
  const [shown, setShown] = useState<Alert | null>(alert)
  const panel = useRef<HTMLDivElement>(null)
  const open = !!alert

  useEffect(() => {
    if (alert) setShown(alert)
  }, [alert])

  useEffect(() => {
    if (!open) return
    panel.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open, alert?.id, onClose])

  const a = alert ?? shown
  return (
    <aside
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-label={a ? `Alert for ${a.patientRef}` : 'Alert details'}
      aria-hidden={!open}
      inert={!open}
      className={cx(
        'fixed top-16 right-2 bottom-2 z-30 flex w-[min(448px,calc(100vw-16px))] flex-col rounded-panel border border-line bg-raised shadow-float outline-none transition duration-200 ease-calm',
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-[calc(100%+16px)] opacity-0',
      )}
    >
      {a && <DrawerBody key={a.id} a={a} onClose={onClose} onDecide={onDecide} />}
    </aside>
  )
}

function DrawerBody({ a, onClose, onDecide }: { a: Alert; onClose: () => void; onDecide: (id: string, d: Decision | null) => void }) {
  const [mode, setMode] = useState<'idle' | 'review' | 'assign'>('idle')
  const [reason, setReason] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [team, setTeam] = useState<Team | ''>('')
  const decidedByYou = a.audit.some((e) => e.by.endsWith('(you)'))
  const last = a.audit[a.audit.length - 1]

  const reasons = mode === 'review' ? REVIEW_REASONS : ASSIGN_REASONS
  const needsNote = reason === 'Other'
  const valid = !!reason && (!needsNote || note.trim().length > 2) && (mode !== 'assign' || !!team)

  const reset = () => {
    setMode('idle')
    setReason(null)
    setNote('')
    setTeam('')
  }
  const submit = () => {
    if (!valid || !reason) return
    const text = needsNote ? note.trim() : note.trim() ? `${reason}. ${note.trim()}` : reason
    onDecide(a.id, mode === 'review' ? { kind: 'reviewed', reason: text } : { kind: 'assigned', reason: text, team: team as Team })
    reset()
  }

  return (
    <>
      {/* head */}
      <div className="flex items-start justify-between gap-4 border-b border-line px-6 pt-5 pb-5">
        <div className="min-w-0">
          <p className="text-label text-muted">
            {typeLabel[a.type]} · {a.team} · alert {a.id}
          </p>
          <h2 className="tnum mt-1 text-drawer font-medium">{a.patientRef}</h2>
          <p className="mt-1 flex items-center gap-2 text-body">
            <Dot kind={a.status} />
            <span>{statusLabel(a)}</span>
            <span className="text-muted">· {a.ageBand} yrs</span>
          </p>
        </div>
        <IconButton label="Close details" onClick={onClose} className="-mr-2">
          <X {...ICON} />
        </IconButton>
      </div>

      {/* body */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <section aria-labelledby="why">
          <h3 id="why" className="text-body font-medium">
            Why this alert was raised
          </h3>
          <p className="mt-2 text-body">{a.detail}.</p>
          <p className="mt-1 text-body text-muted">
            Rule {a.rule.id}: {a.rule.text}
          </p>

          <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-line bg-line">
            {[
              ['Due', date(a.dueDate)],
              ['Overdue', `${a.daysOverdue} d`],
              ['Threshold', a.rule.threshold],
            ].map(([k, v]) => (
              <div key={k} className="bg-raised px-4 py-3">
                <dt className="text-label text-muted">{k}</dt>
                <dd className="tnum mt-1 text-body font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <MethodLink id="overdue" className="mt-2" />

          <ol className="mt-5" aria-label="Record trail">
            {a.evidence.map((e, i) => (
              <li key={i} className="grid grid-cols-[64px_1fr] gap-3 border-t border-line py-3 first:border-t-0 first:pt-0">
                <span className="tnum text-label leading-5 text-muted">{shortDate(e.date)}</span>
                <span>
                  <span className="block text-body">{e.event}</span>
                  <span className="block text-label text-muted">{e.source}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="blind" className="mt-6 rounded-card bg-sunken px-4 py-3">
          <h3 id="blind" className="text-body font-medium">
            What Athena cannot see
          </h3>
          <p className="mt-1 text-body text-muted">
            Clinical notes, phone calls and care at other providers are not in these sources. The patient may already have been contacted.
          </p>
        </section>

        <section aria-labelledby="src" className="mt-6">
          <h3 id="src" className="text-body font-medium">
            Data sources
          </h3>
          <table className="mt-2 w-full text-table">
            <thead>
              <tr className="text-left text-label text-muted">
                <th scope="col" className="py-2 font-normal">Source</th>
                <th scope="col" className="py-2 text-right font-normal">Updated</th>
                <th scope="col" className="py-2 text-right font-normal">Records</th>
              </tr>
            </thead>
            <tbody>
              {a.sources.map((s) => (
                <tr key={s.name} className="border-t border-line">
                  <td className="py-2 pr-3">
                    {s.name}
                    <span className="block text-label text-muted">{s.system}</span>
                  </td>
                  <td className="tnum py-2 text-right whitespace-nowrap text-muted">{dateTime(s.lastSync).replace(' 2026', '')}</td>
                  <td className="tnum py-2 pl-3 text-right">{int(s.records)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="log" className="mt-6">
          <h3 id="log" className="text-body font-medium">
            Activity
          </h3>
          <ol className="mt-2">
            {a.audit.map((e, i) => (
              <li key={i} className="border-t border-line py-2 first:border-t-0">
                <p className="text-body">
                  {e.action}
                  <span className="text-muted"> · {e.by}</span>
                </p>
                {e.reason && <p className="text-body text-muted">“{e.reason}”</p>}
                <p className="tnum text-label text-muted">{dateTime(e.at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* decision */}
      <div className="border-t border-line px-6 pt-4 pb-5">
        {mode === 'idle' ? (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-body font-medium">Your decision</h3>
              {decidedByYou && (
                <button onClick={() => onDecide(a.id, null)} className="text-label text-muted underline decoration-line-strong underline-offset-[3px] hover:text-text">
                  Undo my decision
                </button>
              )}
            </div>
            <p className="mt-1 text-body text-muted">
              {a.status === 'reviewed'
                ? `${last.action} by ${last.by}, ${dateTime(last.at)}.`
                : 'Athena does not suggest care. Record what you decided after looking at the patient’s record.'}
            </p>
            {a.status !== 'reviewed' && (
              <div className="mt-4 flex gap-3">
                <Button variant="primary" onClick={() => setMode('review')}>
                  Mark as reviewed
                </Button>
                <Button onClick={() => setMode('assign')}>Assign to team</Button>
              </div>
            )}
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <fieldset>
              <legend className="text-body font-medium">{mode === 'review' ? 'Why are you marking this as reviewed?' : 'Assign to which team, and why?'}</legend>
              {mode === 'assign' && (
                <Select label="Team" value={team} onChange={(e) => setTeam(e.target.value as Team)} className="mt-3 w-full" required>
                  <option value="" disabled>
                    Choose a team
                  </option>
                  {TEAMS.filter((t) => t !== a.team).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              )}
              <div className="mt-3 grid gap-1">
                {reasons.map((r) => (
                  <label key={r} className="flex cursor-pointer items-center gap-3 rounded-control px-2 py-1 text-body transition-colors t-calm hover:bg-sunken">
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="peer sr-only" />
                    <span
                      aria-hidden
                      className="flex size-4 flex-none items-center justify-center rounded-full border border-line-strong bg-card peer-checked:border-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                    >
                      {reason === r && <span className="dot" style={{ background: 'var(--accent)' }} />}
                    </span>
                    {r}
                  </label>
                ))}
              </div>
              <label className="mt-3 block">
                <span className="text-label text-muted">{needsNote ? 'Note (required)' : 'Note (optional)'}</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="mt-1 block w-full resize-none rounded-control border border-line-strong bg-card px-3 py-2 text-body"
                />
              </label>
            </fieldset>
            <p className="mt-3 text-label text-muted">
              Signed as {USER.name}, {USER.role.toLowerCase()} · saved to the audit log
            </p>
            <div className="mt-3 flex gap-3">
              <Button type="submit" variant="primary" disabled={!valid}>
                {mode === 'review' ? 'Record review' : 'Record assignment'}
              </Button>
              <Button type="button" variant="ghost" onClick={reset}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </>
  )
}
