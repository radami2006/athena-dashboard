// Screenshots of both views in both themes at 1440x900, for the report.
// Usage: npm run build && npm run shots   (starts `vite preview` itself)
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const out = process.argv[2] ?? 'screenshots'
const extra = `${out}/extras`
mkdirSync(extra, { recursive: true })
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4317', '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1500))

const browser = await chromium.launch()
try {
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: theme })
    await ctx.addInitScript((t) => localStorage.setItem('athena-theme', t), theme)
    const page = await ctx.newPage()

    await page.goto('http://localhost:4317/#/alerts')
    await page.waitForSelector('table')
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${extra}/alerts-queue-${theme}.png` })

    await page.locator('tbody tr').nth(1).click()
    await page.waitForTimeout(400)
    await page.mouse.move(0, 0)
    await page.screenshot({ path: `${out}/alerts-${theme}.png` })
    await page.getByRole('button', { name: 'Mark as reviewed' }).click()
    await page.getByText('Patient contacted, follow-up arranged').click()
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${extra}/alerts-decision-${theme}.png` })

    await page.goto('http://localhost:4317/#/equity')
    await page.waitForSelector('svg')
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${out}/equity-${theme}.png` })
    await page.screenshot({ path: `${extra}/equity-full-${theme}.png`, fullPage: true })
    await page.locator('path[aria-label^="Eastmere"]').click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${extra}/equity-area-${theme}.png`, fullPage: true })
    await ctx.close()
  }
} finally {
  await browser.close()
  server.kill()
}
console.log('screenshots written to', out)
