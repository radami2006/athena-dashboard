import { useCallback, useEffect, useState } from 'react'
import { Header, Sidebar, ExportProvider, type Theme, type ViewId } from './components/Shell'
import { MethodProvider } from './components/Method'
import { alertsData, equity } from './data'
import type { Alert } from './data/types'
import type { ExportPayload } from './lib/export'
import AlertsView from './views/Alerts'
import EquityView from './views/Equity'

const readView = (): ViewId => (location.hash.includes('equity') ? 'equity' : 'alerts')

export default function App() {
  const [view, setView] = useState<ViewId>(readView)
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) ?? 'light')
  const [payload, setPayload] = useState<ExportPayload | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>(alertsData.alerts)

  useEffect(() => {
    const on = () => {
      setView(readView())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('athena-theme', theme)
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
  }, [theme])

  useEffect(() => {
    document.title = view === 'alerts' ? 'Patient follow-up alerts · Athena' : 'Regional equity · Athena'
  }, [view])

  const setExport = useCallback((p: ExportPayload | null) => setPayload(p), [])
  const openCount = alerts.filter((a) => a.status !== 'reviewed').length

  return (
    <MethodProvider>
      <ExportProvider value={setExport}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Sidebar view={view} theme={theme} openAlerts={openCount} />
        <div className="md:pl-[248px]">
          <Header
            crumbs={view === 'alerts' ? [alertsData.hospital, 'Patient follow-up alerts'] : [equity.region, 'Regional equity']}
            theme={theme}
            onTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            payload={payload}
          />
          <main id="main" className="mx-auto w-full max-w-[1440px] px-8 pt-8 pb-16">
            {view === 'alerts' ? <AlertsView alerts={alerts} setAlerts={setAlerts} /> : <EquityView />}
          </main>
        </div>
      </ExportProvider>
    </MethodProvider>
  )
}
