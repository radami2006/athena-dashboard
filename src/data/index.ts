// Typed access to the generated demo data (see generator.ts, `npm run data`).
import alertsJson from './alerts.json'
import equityJson from './equity.json'
import geometryJson from './geometry.json'
import type { AlertsData, EquityData, Geometry } from './types'

export const alertsData = alertsJson as AlertsData
export const equity = equityJson as EquityData
export const geometry = geometryJson as Geometry
