// Seeded generator for all demo data. Every name, ID, hospital and area is invented.
// Run `npm run data` to rewrite alerts.json and equity.json.
import type { Alert, AlertsData, AlertType, AreaInfo, EquityData, Measure, Team } from './types.ts'

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AS_OF = '2026-11-28T06:00:00'
const TODAY = new Date('2026-11-28T00:00:00Z')

function addDays(d: Date, n: number) {
  return new Date(d.getTime() + n * 86400000)
}
const iso = (d: Date) => d.toISOString().slice(0, 10)

/* ---------------------------------------------------------------- alerts */

const missed: Partial<Record<Team, string[]>> = {
  Cardiology: ['Review after heart failure admission', 'Six-week review after stent', 'Rhythm clinic after Holter'],
  Oncology: ['Post-treatment review', 'Surveillance clinic, 3-month'],
  'Internal medicine': ['Diabetes clinic review', 'Review after pneumonia admission', 'Anticoagulation clinic'],
  Orthopaedics: ['Fracture clinic review', 'Wound check after hip replacement'],
  Neurology: ['Review after transient ischaemic attack', 'Epilepsy clinic review'],
}
const tests: Partial<Record<Team, [string, string][]>> = {
  Radiology: [
    ['Chest CT not reported', 'CT 10 d'],
    ['MRI lumbar spine not reported', 'MRI 21 d'],
    ['Abdominal ultrasound not reported', 'Ultrasound 14 d'],
  ],
  Cardiology: [['Echocardiogram not performed', 'Echo 28 d']],
  Oncology: [['Biopsy histology not reported', 'Histology 10 d']],
  'Internal medicine': [['HbA1c not taken before clinic', 'Bloods 7 d']],
  Neurology: [['EEG not performed', 'EEG 28 d']],
}
const reviews: Partial<Record<Team, string[]>> = {
  'Internal medicine': ['Abnormal potassium result not acknowledged', 'Abnormal kidney function not acknowledged'],
  Radiology: ['Incidental finding awaiting clinician sign-off'],
  Cardiology: ['Abnormal troponin result not acknowledged'],
  Oncology: ['Tumour marker result not acknowledged'],
  Orthopaedics: ['X-ray report awaiting clinician sign-off'],
}

const SOURCES = {
  pas: { name: 'Patient administration system', system: 'Hollin PAS 4.2', lastSync: '2026-11-28T05:40:00' },
  lab: { name: 'Laboratory information system', system: 'LabTrack', lastSync: '2026-11-28T05:52:00' },
  ris: { name: 'Radiology information system', system: 'Ris-One', lastSync: '2026-11-28T05:31:00' },
  ref: { name: 'Referral register', system: 'Norvane e-Referral', lastSync: '2026-11-27T23:00:00' },
}

const RULES: Record<AlertType, { id: string; text: string; threshold: string }> = {
  missed_followup: {
    id: 'FU-02',
    text: 'No attended appointment recorded within 14 days after the planned follow-up date, and no new appointment booked.',
    threshold: '14 days after planned date',
  },
  delayed_test: {
    id: 'TR-05',
    text: 'A requested test has not been performed or reported within the target time for its type.',
    threshold: 'Target time by test type',
  },
  awaiting_review: {
    id: 'RV-03',
    text: 'A result flagged abnormal by the reporting department has not been acknowledged by a clinician within 5 days.',
    threshold: '5 days after report',
  },
}

const ageBands = ['30–39', '40–49', '50–59', '60–69', '70–79', '80–89']
const staff = ['M. Okafor', 'L. Brandt', 'S. Ferreira', 'J. Novak', 'A. Lindqvist', 'R. Haddad']

export function generateAlerts(seed = 20418): AlertsData {
  const rnd = mulberry32(seed)
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)]
  const alerts: Alert[] = []
  const usedRefs = new Set<string>()
  const plan: AlertType[] = [
    ...Array(20).fill('missed_followup'),
    ...Array(15).fill('delayed_test'),
    ...Array(11).fill('awaiting_review'),
  ]
  plan.forEach((type, i) => {
    const pool = type === 'missed_followup' ? missed : type === 'delayed_test' ? tests : reviews
    const team = pick(Object.keys(pool) as Team[])
    let ref = ''
    do ref = 'PX-' + String(Math.floor(10000 + rnd() * 89999))
    while (usedRefs.has(ref))
    usedRefs.add(ref)

    // overdue: skewed towards shorter delays, with a long tail
    const daysOverdue = Math.max(1, Math.round(Math.pow(rnd(), 1.7) * 38) + 1)
    const due = addDays(TODAY, -daysOverdue - (type === 'missed_followup' ? 14 : type === 'awaiting_review' ? 5 : 0))
    let detail = ''
    let threshold = RULES[type].threshold
    const evidence: Alert['evidence'] = []
    const sources = [] as Alert['sources']
    const rec = () => 3 + Math.floor(rnd() * 40)

    if (type === 'missed_followup') {
      detail = pick(missed[team]!)
      const discharge = addDays(due, -42 - Math.floor(rnd() * 30))
      evidence.push(
        { date: iso(discharge), source: 'Patient administration system', event: `Discharged from ${team.toLowerCase()} ward, follow-up requested` },
        { date: iso(due), source: 'Patient administration system', event: 'Planned follow-up date' },
      )
      const dna = rnd() > 0.35
      if (dna) evidence.push({ date: iso(addDays(due, 1 + Math.floor(rnd() * 5))), source: 'Patient administration system', event: 'Appointment recorded as not attended' })
      else evidence.push({ date: iso(addDays(due, -3)), source: 'Patient administration system', event: 'Appointment cancelled by clinic, not rebooked' })
      evidence.push({ date: iso(addDays(due, 14)), source: 'Athena', event: 'No new appointment found, alert raised' })
      sources.push({ ...SOURCES.pas, records: rec() }, { ...SOURCES.ref, records: 1 + Math.floor(rnd() * 3) })
    } else if (type === 'delayed_test') {
      const [d, th] = pick(tests[team]!)
      detail = d
      threshold = th
      const target = Number(th.match(/\d+/)![0])
      const requested = addDays(due, -target)
      evidence.push(
        { date: iso(requested), source: team === 'Radiology' ? 'Radiology information system' : 'Laboratory information system', event: 'Test requested' },
        { date: iso(due), source: 'Athena', event: `Target time reached (${th})` },
      )
      if (rnd() > 0.5) evidence.push({ date: iso(addDays(due, 2)), source: 'Radiology information system', event: 'Status still "requested", no slot booked' })
      sources.push(
        { ...(team === 'Radiology' ? SOURCES.ris : SOURCES.lab), records: rec() },
        { ...SOURCES.pas, records: rec() },
      )
    } else {
      detail = pick(reviews[team]!)
      const reported = due
      evidence.push(
        { date: iso(addDays(reported, -2)), source: 'Laboratory information system', event: 'Sample received' },
        { date: iso(reported), source: team === 'Radiology' || team === 'Orthopaedics' ? 'Radiology information system' : 'Laboratory information system', event: 'Reported, flagged abnormal' },
        { date: iso(addDays(reported, 5)), source: 'Athena', event: 'Not acknowledged after 5 days, alert raised' },
      )
      sources.push({ ...(team === 'Radiology' || team === 'Orthopaedics' ? SOURCES.ris : SOURCES.lab), records: rec() }, { ...SOURCES.pas, records: rec() })
    }

    const raised = evidence[evidence.length - 1].date
    const r = rnd()
    const status = i % 5 === 3 && r > 0.3 ? 'reviewed' : i % 7 === 2 ? 'assigned' : 'awaiting'
    const audit: Alert['audit'] = [{ at: raised + 'T06:00:00', by: 'Athena', action: `Alert raised by rule ${RULES[type].id}` }]
    let assignedTeam: Team | undefined
    if (status === 'assigned') {
      assignedTeam = pick(['Cardiology', 'Internal medicine', 'Radiology', 'Oncology'] as Team[])
      if (assignedTeam === team) assignedTeam = 'Internal medicine'
      audit.push({ at: '2026-11-27T10:12:00', by: pick(staff), action: `Assigned to ${assignedTeam}`, reason: 'Patient now under their care' })
    }
    if (status === 'reviewed') {
      audit.push({ at: '2026-11-26T15:40:00', by: pick(staff), action: 'Marked as reviewed', reason: pick(['Patient contacted, appointment booked', 'Seen at another hospital', 'Already rebooked by clinic']) })
    }

    alerts.push({
      id: 'AL-' + (20418 + i * 7 + Math.floor(rnd() * 6)),
      patientRef: ref,
      ageBand: pick(ageBands),
      type,
      detail,
      team,
      dueDate: iso(due),
      raisedAt: raised,
      daysOverdue,
      status,
      assignedTeam,
      rule: { ...RULES[type], threshold },
      evidence,
      sources,
      audit,
    })
  })
  return {
    hospital: 'Hollin General Hospital',
    asOf: AS_OF,
    previousMonth: { open: 41, over14: 11, reviewedWeek: 9 },
    alerts,
  }
}

/* ---------------------------------------------------------------- equity */

const AREAS: (AreaInfo & { need: number })[] = [
  { id: 'hollin', name: 'Hollin Coast', hospital: 'Hollin General Hospital', population: 184200, need: 0.42 },
  { id: 'saltwick', name: 'Saltwick', hospital: 'Saltwick Community Hospital', population: 96400, need: 0.55 },
  { id: 'pellam', name: 'Pellam', hospital: 'Pellam District Hospital', population: 142800, need: 0.26 },
  { id: 'oakrey', name: 'Oakrey', hospital: 'Oakrey Health Centre', population: 78900, need: 0.33 },
  { id: 'lindgate', name: 'Lindgate', hospital: 'Lindgate University Hospital', population: 412600, need: 0.08 },
  { id: 'brannoch', name: 'Brannoch', hospital: 'Brannoch Valley Hospital', population: 88300, need: 0.62 },
  { id: 'ferrowdale', name: 'Ferrowdale', hospital: 'Ferrowdale Hospital', population: 121500, need: 0.48 },
  { id: 'wexholm', name: 'Wexholm', hospital: 'Wexholm Hospital', population: 156700, need: 0.3 },
  { id: 'tarnmoor', name: 'Tarnmoor', hospital: 'Tarnmoor Cottage Hospital', population: 52100, need: 0.82 },
  { id: 'eastmere', name: 'Eastmere', hospital: 'Eastmere District Hospital', population: 109800, need: 0.93 },
  { id: 'dunmarrow', name: 'Dunmarrow', hospital: 'Dunmarrow Hospital', population: 93600, need: 0.7 },
]

const SPECIALTIES: [string, number, number][] = [
  // name, base median days, share of waiting list
  ['Cardiology', 36, 0.16],
  ['Orthopaedics', 56, 0.24],
  ['Oncology', 19, 0.09],
  ['Ophthalmology', 44, 0.2],
  ['Neurology', 50, 0.12],
  ['General surgery', 39, 0.19],
]

export function generateEquity(seed = 2026): EquityData {
  const rnd = mulberry32(seed)
  const noise = (amp: number) => (rnd() * 2 - 1) * amp
  const measures: EquityData['measures'] = {}
  for (const a of AREAS) {
    measures[a.id] = {}
    for (const [name, base, share] of SPECIALTIES) {
      const median = Math.round(base * (0.66 + 0.78 * a.need) * (1 + noise(0.07)))
      const delta = Math.round((a.need - 0.35) * 9 + noise(2.5))
      const prev = Math.max(8, median - delta)
      const waiting = Math.round(a.population * 0.021 * share * (0.85 + 0.5 * a.need) * (1 + noise(0.06)))
      const w60 = (m: number) => Math.min(0.97, Math.max(0.35, 1.02 - 0.0058 * m + noise(0.015)))
      const o90 = (m: number) => Math.min(0.4, 0.009 * Math.exp(m / 24))
      const m: Measure = {
        medianWait: median,
        prevMedianWait: prev,
        waiting,
        within60: Math.round(w60(median) * 1000) / 1000,
        prevWithin60: Math.round(w60(prev) * 1000) / 1000,
        over90: Math.round(waiting * o90(median)),
        prevOver90: Math.round(waiting * 0.97 * o90(prev)),
      }
      measures[a.id][name] = m
    }
  }
  return {
    region: 'Norvane Region',
    period: 'Q3 2026',
    previous: 'Q2 2026',
    asOf: '2026-11-27T22:00:00',
    standardDays: 60,
    specialties: SPECIALTIES.map((s) => s[0]),
    areas: AREAS.map(({ need: _n, ...a }) => a),
    measures,
  }
}
