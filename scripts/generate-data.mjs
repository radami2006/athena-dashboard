// Writes the seeded demo data to src/data/*.json (Node 22.6+ strips the TS types).
import { writeFileSync } from 'node:fs'
import { generateAlerts, generateEquity } from '../src/data/generator.ts'

const out = (name, data) =>
  writeFileSync(new URL(`../src/data/${name}`, import.meta.url), JSON.stringify(data, null, 1) + '\n')

out('alerts.json', generateAlerts())
out('equity.json', generateEquity())
console.log('alerts.json and equity.json written')
