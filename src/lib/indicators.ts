import type { Indicator } from '../data/types'

const PAS = 'Patient administration system (Hollin PAS 4.2)'
const LAB = 'Laboratory information system (LabTrack)'
const RIS = 'Radiology information system (Ris-One)'
const WL = 'Waiting list returns from 11 area hospitals'
const POP = 'Resident population, Norvane statistics office, mid-2025 estimate'

export const INDICATORS: Record<string, Indicator> = {
  open: {
    id: 'open',
    name: 'Open alerts',
    definition: 'Alerts that no professional has marked as reviewed yet, including those assigned to another team.',
    formula: 'count(alerts where status ≠ reviewed)',
    sources: [PAS, LAB, RIS],
    lastUpdate: '2026-11-28T06:00:00',
    note: 'Compared with the same count on 28 Oct 2026.',
  },
  over14: {
    id: 'over14',
    name: 'Open for more than 14 days past due',
    definition: 'Open alerts whose follow-up, test or review is more than 14 days past the date it was due.',
    formula: 'count(open alerts where today − due date > 14 d)',
    sources: [PAS, LAB, RIS],
    lastUpdate: '2026-11-28T06:00:00',
    note: 'Compared with the same count on 28 Oct 2026.',
  },
  reviewedWeek: {
    id: 'reviewedWeek',
    name: 'Reviewed in the last 7 days',
    definition: 'Alerts a professional marked as reviewed between 21 and 28 Nov 2026, with a recorded reason.',
    formula: 'count(audit entries "Marked as reviewed", last 7 days)',
    sources: ['Athena audit log'],
    lastUpdate: '2026-11-28T06:00:00',
    note: 'Compared with the 7 days before.',
  },
  overdue: {
    id: 'overdue',
    name: 'Days overdue',
    definition: 'How long the follow-up, test or review has been late, counted from the date it was due.',
    formula: 'today − due date, in whole days',
    sources: [PAS, LAB, RIS],
    lastUpdate: '2026-11-28T06:00:00',
    note: 'The due date comes from the rule that raised the alert: planned date + 14 d for follow-ups, the test’s target time, or report date + 5 d for results.',
  },
  medianWait: {
    id: 'medianWait',
    name: 'Median wait',
    definition: 'Days from referral to first treatment for patients treated in the quarter. Half waited less, half waited longer.',
    formula: 'median(first treatment date − referral date)\nRegion: list-weighted median of area medians',
    sources: [WL, 'Norvane e-Referral register'],
    lastUpdate: '2026-11-27T22:00:00',
    note: 'Compared with Q2 2026, same definition.',
  },
  gap: {
    id: 'gap',
    name: 'Gap between areas',
    definition: 'Difference between the area with the longest and the area with the shortest median wait. With an area selected: its difference from the regional median.',
    formula: 'max(area median) − min(area median)\nSelected: area median − regional median',
    sources: [WL],
    lastUpdate: '2026-11-27T22:00:00',
    note: 'Compared with Q2 2026.',
  },
  within60: {
    id: 'within60',
    name: 'Treated within 60 days',
    definition: 'Share of patients treated in the quarter whose wait was 60 days or less, the regional standard.',
    formula: 'patients treated ≤ 60 d after referral ÷ all patients treated',
    sources: [WL],
    lastUpdate: '2026-11-27T22:00:00',
    note: 'Change in percentage points (pp) vs Q2 2026.',
  },
  over90: {
    id: 'over90',
    name: 'Waiting more than 90 days',
    definition: 'Patients on the waiting list on the last day of the quarter whose referral is older than 90 days.',
    formula: 'count(waiting list where 30 Sep 2026 − referral date > 90 d)',
    sources: [WL],
    lastUpdate: '2026-11-27T22:00:00',
    note: 'Compared with 30 Jun 2026.',
  },
  waitByArea: {
    id: 'waitByArea',
    name: 'Median wait by health area',
    definition: 'Median days from referral to first treatment in each of the 11 health areas, by the area where the patient lives, not where they were treated.',
    formula: 'per area: median(first treatment date − referral date)',
    sources: [WL, POP],
    lastUpdate: '2026-11-27T22:00:00',
    note: 'The tick shows the same area in Q2 2026. The dashed line is the regional median.',
  },
  map: {
    id: 'map',
    name: 'Map of median wait',
    definition: 'Each health area shaded by its median wait, in five steps of 6 days. The scale is the same for every specialty, so maps can be compared.',
    formula: 'steps: under 36 d, 36–41 d, 42–47 d, 48–53 d, 54 d or more',
    sources: [WL, 'Health area boundaries, Norvane Region 2024'],
    lastUpdate: '2026-11-27T22:00:00',
  },
  share90: {
    id: 'share90',
    name: 'Share of long waits vs share of residents',
    definition: 'Compares an area’s share of all patients waiting more than 90 days with its share of the region’s residents. Equal shares mean long waits are spread fairly.',
    formula: '(area over-90 ÷ region over-90) ÷ (area population ÷ region population)',
    sources: [WL, POP],
    lastUpdate: '2026-11-27T22:00:00',
  },
}
