import { equity } from '../data'
import type { Measure } from '../data/types'

export const ALL = 'All specialties'

export interface AreaRow extends Measure {
  id: string
  name: string
  hospital: string
  population: number
}

/** Area measures for one specialty, or list-weighted across all of them. */
export function areaRows(specialty: string): AreaRow[] {
  return equity.areas.map((a) => {
    const ms = specialty === ALL ? equity.specialties.map((s) => equity.measures[a.id][s]) : [equity.measures[a.id][specialty]]
    const waiting = ms.reduce((s, m) => s + m.waiting, 0)
    const w = (k: keyof Measure) => ms.reduce((s, m) => s + m[k] * m.waiting, 0) / waiting
    return {
      ...a,
      waiting,
      medianWait: w('medianWait'),
      prevMedianWait: w('prevMedianWait'),
      within60: w('within60'),
      prevWithin60: w('prevWithin60'),
      over90: ms.reduce((s, m) => s + m.over90, 0),
      prevOver90: ms.reduce((s, m) => s + m.prevOver90, 0),
    }
  })
}

function weightedMedian(pairs: [number, number][]) {
  const sorted = [...pairs].sort((a, b) => a[0] - b[0])
  const total = sorted.reduce((s, p) => s + p[1], 0)
  let acc = 0
  for (const [v, w] of sorted) {
    acc += w
    if (acc >= total / 2) return v
  }
  return sorted[sorted.length - 1][0]
}

export function regionSummary(rows: AreaRow[]) {
  const waiting = rows.reduce((s, r) => s + r.waiting, 0)
  const median = weightedMedian(rows.map((r) => [r.medianWait, r.waiting]))
  const prevMedian = weightedMedian(rows.map((r) => [r.prevMedianWait, r.waiting]))
  const max = Math.max(...rows.map((r) => r.medianWait))
  const min = Math.min(...rows.map((r) => r.medianWait))
  const pmax = Math.max(...rows.map((r) => r.prevMedianWait))
  const pmin = Math.min(...rows.map((r) => r.prevMedianWait))
  const within60 = rows.reduce((s, r) => s + r.within60 * r.waiting, 0) / waiting
  const prevWithin60 = rows.reduce((s, r) => s + r.prevWithin60 * r.waiting, 0) / waiting
  const over90 = rows.reduce((s, r) => s + r.over90, 0)
  const prevOver90 = rows.reduce((s, r) => s + r.prevOver90, 0)
  const population = rows.reduce((s, r) => s + r.population, 0)
  return { waiting, median, prevMedian, gap: max - min, prevGap: pmax - pmin, within60, prevWithin60, over90, prevOver90, population }
}

export type Summary = ReturnType<typeof regionSummary>

/** Five steps of 6 days, fixed across specialties so maps stay comparable. */
export const MAP_STEPS = [36, 42, 48, 54]
export const mapClass = (d: number) => {
  let i = 0
  while (i < MAP_STEPS.length && Math.round(d) >= MAP_STEPS[i]) i++
  return i
}
