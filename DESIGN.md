# Athena dashboard: design direction

Prototype for "Design & Delivery of Value for the Customer". Two views of one platform, built from the report sections *Translating our values into product features*, *Products and services*, *Prototype screens* and *Branding*.

## Direction

**Product.** Athena is an open-source, human-led health data platform for European public health services, positioned as the ethical alternative to Palantir. The dashboard has two views.

| View | User | Value | Job |
|---|---|---|---|
| Patient follow-up alerts | Hospital staff | Benevolence (care for patients) | Find patients who may have slipped through the cracks and record what a professional decided |
| Regional equity | Regional health authority | Universalism (fairness across regions) | See where waits differ between areas, and where to look first |

**Character.** Calm, exact, warm. The interface states what it knows, where it comes from and what it cannot know. No urgency theatre: nothing pulses, flashes or shouts.

**World.** A quiet hospital records office in daylight. Paper, ink, ledgers, index cards. In practice: warm paper surfaces, hairline rules instead of boxes, ink-coloured text, tables that read like a register, figures set tabular.

**Moments that matter.**
1. A nurse opens an alert and sees *why* it was raised and *what the platform cannot see*, before any action is offered.
2. The nurse records a decision. Both actions need a reason, none is pre-selected, and the entry is signed with the person's name. The platform never recommends care. "A professional decides" is the shape of the interaction, not a banner.
3. An authority clicks an area on the map and every number on the page re-scopes to it, with the comparison always named ("+4 d vs Q2 2026").
4. Anyone can leave with their data: Export (CSV, JSON) sits in the header of every view, and every indicator opens its formula, sources and last update.

**Signature.** The small round dot from the logo. It marks status and selection, and appears nowhere else: selected nav item, selected table row, status in the queue, selected area on the map, selected radio option.

## Tokens

### Colour

Brand: Athena Teal `#17877A`, Olive `#7D8F3A`, Deep Ink `#1E2A32`, Warm Sand `#F1ECE1`.
One warm-tinted neutral ramp derived from them. Teal is the only accent. Olive is the second data series only.

| Token | Light | Dark |
|---|---|---|
| `page` | `#F7F4EE` | `#1E2A32` (Deep Ink) |
| `card` | `#FDFBF7` | `#24323B` |
| `sunken` (hover, wells) | `#F1ECE1` (Warm Sand) | `#1B2730` |
| `border` | text at 8% | text at 8% |
| `text` | `#1E2A32` | `#EFEBE2` |
| `text-muted` | `#5E666B` (5.9:1 on card) | `#A5ADAF` |
| `text-faint` | `#7C8387` (decorative and large only) | `#7F898D` |
| `accent` (fills, dots, large figures) | `#17877A` | `#2FA394` |
| `accent-text` (small text) | `#0F6E63` | `#5CC4B5` |
| `accent-fill` (button) | `#11776B`, white text 5.4:1 | `#4DB8A9`, ink text 6.1:1 |
| `olive` | `#7D8F3A` | `#9BAE55` |

White on `#17877A` is only 4.4:1, so buttons use the deeper `accent-fill`. Brand teal stays on marks, dots and large figures.

Map scale (one hue, five steps, longer wait = deeper): light `#E6F0ED #C4DFD9 #94C6BC #55A99B #0E6258`; dark `#2A3C44 #2F5C5A #36807A #45A294 #6CC6B6`.

### Type

- **DM Sans** 400 and 500 for everything in the interface. `font-variant-numeric: tabular-nums` on all figures.
- **Crimson Text** 600 for view titles only.
- Sizes (px / line height): 12/16 labels, 13/20 table text, 14/20 body, 16/24 section titles, 20/28 drawer title, 32/36 view title (Crimson), 40/44 hero figure, 28/32 stat figure.
- Sentence case everywhere. No uppercase, no letter-spacing tricks.

### Shape and space

- 4px grid. Radii: input and button 8, card 12, panel (drawer, dialog) 16.
- Hairline borders: text colour at 8%. Shadow only on floating things (drawer, menu, tooltip): `0 8px 24px rgb(30 42 50 / 0.10)`.
- Shell: sidebar 248, header 56, content fluid up to 1440, page padding 32.
- Motion: 120–200 ms, `cubic-bezier(0.22, 1, 0.36, 1)`, on colour, opacity and transform only. Drawer slides. Figures tween. `prefers-reduced-motion` turns it all off.

### Icons

lucide-react, 16px, stroke 1.5, text colour: download, chevron, close, search, sun/moon, sort arrow. None in cards or list items.

## Data model

All data is fictional and generated from a seed (`src/data/generator.ts`, mulberry32). `npm run data` rewrites `src/data/*.json`; the app imports the JSON through typed wrappers in `src/data/index.ts`.

```ts
// Alerts (Hollin General Hospital)
type AlertType = 'missed_followup' | 'delayed_test' | 'awaiting_review'
type AlertStatus = 'awaiting' | 'assigned' | 'reviewed'
interface Alert {
  id: string            // "AL-20418"
  patientRef: string    // pseudonym "PX-48217", never a name
  type: AlertType
  detail: string        // "Cardiology follow-up, due 14 Oct"
  team: Team            // owning clinical team
  dueDate: string       // ISO date the follow-up or result was due
  daysOverdue: number
  status: AlertStatus
  assignedTeam?: Team
  rule: { id: string; text: string; threshold: string }   // why it was raised
  evidence: { date: string; source: string; event: string }[]
  sources: { name: string; lastSync: string; records: number }[]
  audit: { at: string; by: string; action: string; reason?: string }[]
}

// Regional equity (Norvane Region, 11 health areas)
interface Area { id: string; name: string; hospital: string; population: number; path: string; cx: number; cy: number }
interface Measure {            // one area x one specialty, Q3 2026
  medianWait: number; prevMedianWait: number   // days, referral to first treatment
  waiting: number                              // patients on the list
  within60: number                             // share treated within 60 days (0-1)
  over90: number                               // patients waiting more than 90 days
}
type Equity = { period: string; previous: string; specialties: string[]; areas: Area[]; measures: Record<areaId, Record<specialty, Measure>> }

// Every indicator carries a definition
interface Indicator { id: string; name: string; formula: string; sources: string[]; lastUpdate: string; note?: string }
```

Region figures are list-weighted, computed from the area measures in the browser, so cards, chart, map and exports always agree.

## Interactions

- Filters, sort, drawer, area selection, theme, export and "How is this calculated?" are all functional.
- Alert actions are "Mark as reviewed" and "Assign to team" only. Each opens an inline form: reason required, nothing pre-selected, signed with the user's name, written to the activity log.
- Export respects the current filters and writes CSV or JSON (with filters, indicator definitions and the demo-data flag) locally in the browser.
- Static build, hash routing, no backend. Works on GitHub Pages and Vercel.
