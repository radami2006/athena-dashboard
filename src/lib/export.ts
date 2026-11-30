export interface ExportPayload {
  view: string
  fileStem: string
  filters: Record<string, string>
  columns: { key: string; label: string }[]
  rows: Record<string, string | number | null>[]
  definitions?: unknown
  summary?: unknown
}

const EXPORTED_AT = () => new Date().toISOString()

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const cell = (v: unknown) => {
  if (v === null || v === undefined) return ''
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(p: ExportPayload) {
  const head = p.columns.map((c) => c.key).join(',')
  const body = p.rows.map((r) => p.columns.map((c) => cell(r[c.key])).join(',')).join('\n')
  return `${head}\n${body}\n`
}

export function toJson(p: ExportPayload) {
  return JSON.stringify(
    {
      view: p.view,
      exported_at: EXPORTED_AT(),
      fictional_demo_data: true,
      filters: p.filters,
      columns: p.columns,
      summary: p.summary,
      definitions: p.definitions,
      rows: p.rows,
    },
    null,
    2,
  )
}

export function exportAs(p: ExportPayload, format: 'csv' | 'json') {
  const stamp = '2026-11-28'
  if (format === 'csv') download(`${p.fileStem}-${stamp}.csv`, 'text/csv;charset=utf-8', toCsv(p))
  else download(`${p.fileStem}-${stamp}.json`, 'application/json', toJson(p))
}
