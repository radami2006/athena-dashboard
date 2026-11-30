import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { INDICATORS } from '../lib/indicators'
import { dateTime } from '../lib/format'
import { ICON, IconButton, cx } from './ui'

const Ctx = createContext<(id: string) => void>(() => {})

/** "How is this calculated?": one modal dialog for every indicator. */
export function MethodProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [id, setId] = useState<string | null>(null)
  const open = useCallback((next: string) => {
    setId(next)
    ref.current?.showModal()
  }, [])
  const ind = id ? INDICATORS[id] : null

  return (
    <Ctx.Provider value={open}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="method-title"
        onClose={() => setId(null)}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-auto w-[min(520px,calc(100vw-32px))] rounded-panel border border-line bg-raised p-0 text-text shadow-float"
      >
        {ind && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-label text-muted">How is this calculated?</p>
                <h2 id="method-title" className="mt-1 text-section font-medium">
                  {ind.name}
                </h2>
              </div>
              <IconButton label="Close" onClick={() => ref.current?.close()} className="-mt-1 -mr-2">
                <X {...ICON} />
              </IconButton>
            </div>
            <p className="mt-3 text-body text-muted">{ind.definition}</p>

            <dl className="mt-5 grid grid-cols-[112px_1fr] gap-x-4 gap-y-4 border-t border-line pt-5 text-body">
              <dt className="text-muted">Formula</dt>
              <dd className="tnum rounded-control bg-sunken px-3 py-2 whitespace-pre-line">{ind.formula}</dd>
              <dt className="text-muted">Sources</dt>
              <dd>
                <ul className="space-y-1">
                  {ind.sources.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
              <dt className="text-muted">Last update</dt>
              <dd className="tnum">{dateTime(ind.lastUpdate)}</dd>
              {ind.note && (
                <>
                  <dt className="text-muted">Note</dt>
                  <dd className="text-muted">{ind.note}</dd>
                </>
              )}
            </dl>
            <p className="mt-6 text-label text-muted">
              Definitions are versioned and published with the source code. Fictional demo data.
            </p>
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  )
}

export function MethodLink({ id, className, children = 'How is this calculated?' }: { id: string; className?: string; children?: ReactNode }) {
  const open = useContext(Ctx)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        open(id)
      }}
      className={cx(
        'text-label text-muted underline decoration-line-strong underline-offset-4 transition-colors t-calm hover:text-text hover:decoration-current',
        className,
      )}
    >
      {children}
    </button>
  )
}
