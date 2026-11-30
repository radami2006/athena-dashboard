import { ChevronDown, Download, Moon, Sun } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import logoColor from '../../brand/Athena_logo_color.svg'
import logoReverse from '../../brand/Athena_logo_reverse.svg'
import { exportAs, type ExportPayload } from '../lib/export'
import { Button, Dot, ICON, IconButton, cx } from './ui'

export type ViewId = 'alerts' | 'equity'
export type Theme = 'light' | 'dark'

/* ------------------------------------------------------ export registration */
const ExportCtx = createContext<(p: ExportPayload | null) => void>(() => {})
export const ExportProvider = ExportCtx.Provider
/** Views describe what "the current view" means for export. */
export function useExportPayload(payload: ExportPayload) {
  const set = useContext(ExportCtx)
  const json = JSON.stringify(payload)
  useEffect(() => {
    set(JSON.parse(json))
    return () => set(null)
  }, [json, set])
}

/* ---------------------------------------------------------------- sidebar */
export function Sidebar({ view, theme, openAlerts }: { view: ViewId; theme: Theme; openAlerts: number }) {
  const groups: { label: string; items: { id: ViewId; label: string; meta?: string }[] }[] = [
    { label: 'Hospital teams', items: [{ id: 'alerts', label: 'Follow-up alerts', meta: String(openAlerts) }] },
    { label: 'Health authorities', items: [{ id: 'equity', label: 'Regional equity' }] },
  ]
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-line bg-sidebar md:flex">
      <div className="flex h-[104px] items-center px-6">
        <img
          src={theme === 'dark' ? logoReverse : logoColor}
          alt="Athena, data that cares. No strings attached"
          width={176}
          height={53}
          className="h-auto w-[176px]"
        />
      </div>
      <nav aria-label="Views" className="flex-1 px-3">
        {groups.map((g) => (
          <div key={g.label} className="mb-6">
            <p className="px-3 pb-2 text-label text-muted">{g.label}</p>
            <ul>
              {g.items.map((it) => {
                const on = it.id === view
                return (
                  <li key={it.id}>
                    <a
                      href={`#/${it.id}`}
                      aria-current={on ? 'page' : undefined}
                      className={cx(
                        'focus-inset flex h-9 items-center gap-3 rounded-control px-3 text-body transition-colors t-calm',
                        on ? 'bg-card font-medium text-text shadow-[0_0_0_1px_var(--border)]' : 'text-muted hover:bg-card hover:text-text',
                      )}
                    >
                      <span className="flex w-2 justify-center">{on && <Dot kind="selected" />}</span>
                      <span className="flex-1 truncate">{it.label}</span>
                      {it.meta && <span className="tnum text-label text-muted">{it.meta}</span>}
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line px-6 py-5 text-label text-muted">
        <p className="text-text">Open source, hosted in the EU</p>
        <p>Prototype 0.4 · Built 28 Nov 2026</p>
      </div>
    </aside>
  )
}

/* ----------------------------------------------------------------- header */
export function Header({
  crumbs,
  theme,
  onTheme,
  payload,
}: {
  crumbs: string[]
  theme: Theme
  onTheme: () => void
  payload: ExportPayload | null
}) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-line bg-page px-8">
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-2 text-body">
        {crumbs.map((c, i) => (
          <span key={c} className="flex min-w-0 items-center gap-2">
            {i > 0 && <span className="text-faint">/</span>}
            <span className={cx('truncate', i === crumbs.length - 1 ? 'text-text' : 'text-muted')}>{c}</span>
          </span>
        ))}
      </nav>
      <p className="hidden text-label text-muted sm:block" title="All names, IDs, hospitals and areas are invented">
        Fictional demo data
      </p>
      <span aria-hidden className="hidden h-5 w-px bg-line-strong sm:block" />
      <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={onTheme}>
        {theme === 'dark' ? <Sun {...ICON} /> : <Moon {...ICON} />}
      </IconButton>
      <ExportMenu payload={payload} />
    </header>
  )
}

function ExportMenu({ payload }: { payload: ExportPayload | null }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    first.current?.focus()
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const items: { f: 'csv' | 'json'; title: string; body: string }[] = [
    { f: 'csv', title: 'CSV', body: 'Rows as shown, for any spreadsheet' },
    { f: 'json', title: 'JSON', body: 'Rows, filters and indicator definitions' },
  ]
  return (
    <div ref={root} className="relative">
      <Button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} disabled={!payload}>
        <Download {...ICON} aria-hidden />
        Export
        <ChevronDown {...ICON} aria-hidden className={cx('-mr-1 text-muted transition-transform t-calm', open && 'rotate-180')} />
      </Button>
      <div
        role="menu"
        aria-label="Export current view"
        className={cx(
          'absolute top-11 right-0 w-[296px] origin-top-right rounded-card border border-line bg-raised p-2 shadow-float transition t-calm',
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        <p className="px-3 pt-2 pb-2 text-label text-muted">
          {payload ? `${payload.rows.length} rows from this view, with current filters` : 'Nothing to export'}
        </p>
        {items.map((it, i) => (
          <button
            key={it.f}
            ref={i === 0 ? first : undefined}
            role="menuitem"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              if (payload) exportAs(payload, it.f)
              setOpen(false)
            }}
            className="focus-inset flex w-full items-baseline gap-3 rounded-control px-3 py-2 text-left transition-colors t-calm hover:bg-sunken"
          >
            <span className="w-10 text-body font-medium">{it.title}</span>
            <span className="text-label text-muted">{it.body}</span>
          </button>
        ))}
        <p className="mt-1 border-t border-line px-3 pt-3 pb-2 text-label text-muted">
          Open formats, no account needed to read them. Your data stays yours.
        </p>
      </div>
    </div>
  )
}

export function ViewTitle({ title, lead, aside }: { title: string; lead: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-8">
      <div className="max-w-[720px]">
        <h1 className="font-serif text-title font-semibold tracking-normal">{title}</h1>
        <p className="mt-2 text-body text-muted">{lead}</p>
      </div>
      {aside}
    </div>
  )
}
