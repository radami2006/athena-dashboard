export type Team =
  | 'Cardiology'
  | 'Radiology'
  | 'Oncology'
  | 'Internal medicine'
  | 'Orthopaedics'
  | 'Neurology'

export type AlertType = 'missed_followup' | 'delayed_test' | 'awaiting_review'
export type AlertStatus = 'awaiting' | 'assigned' | 'reviewed'

export interface Evidence {
  date: string
  source: string
  event: string
}

export interface Source {
  name: string
  system: string
  lastSync: string
  records: number
}

export interface AuditEntry {
  at: string
  by: string
  action: string
  reason?: string
}

export interface Alert {
  id: string
  patientRef: string
  ageBand: string
  type: AlertType
  detail: string
  team: Team
  dueDate: string
  raisedAt: string
  daysOverdue: number
  status: AlertStatus
  assignedTeam?: Team
  rule: { id: string; text: string; threshold: string }
  evidence: Evidence[]
  sources: Source[]
  audit: AuditEntry[]
}

export interface AlertsData {
  hospital: string
  asOf: string
  previousMonth: { open: number; over14: number; reviewedWeek: number }
  alerts: Alert[]
}

export interface AreaInfo {
  id: string
  name: string
  hospital: string
  population: number
}

export interface Measure {
  medianWait: number
  prevMedianWait: number
  waiting: number
  within60: number
  prevWithin60: number
  over90: number
  prevOver90: number
}

export interface EquityData {
  region: string
  period: string
  previous: string
  asOf: string
  standardDays: number
  specialties: string[]
  areas: AreaInfo[]
  measures: Record<string, Record<string, Measure>>
}

export interface Geometry {
  width: number
  height: number
  outline: string
  areas: { id: string; path: string; cx: number; cy: number }[]
}

export interface Indicator {
  id: string
  name: string
  definition: string
  formula: string
  sources: string[]
  lastUpdate: string
  note?: string
}
