// One number format for the whole product: en-GB grouping, true minus sign,
// days as "42 d", shares as "82.4%", share changes in percentage points.
const MINUS = '−'
const nf0 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

const sign = (n: number, s: string) => (n > 0 ? '+' + s : n < 0 ? MINUS + s : s)

export const int = (n: number) => nf0.format(Math.round(n))
export const days = (n: number) => `${nf0.format(Math.round(n))} d`
export const pct = (share: number) => `${nf1.format(share * 100)}%`

export const deltaInt = (n: number) => sign(Math.round(n), nf0.format(Math.abs(Math.round(n))))
export const deltaDays = (n: number) => (Math.round(n) === 0 ? 'no change' : sign(Math.round(n), `${nf0.format(Math.abs(Math.round(n)))} d`))
export const deltaPp = (share: number) => {
  const v = Math.round(share * 1000) / 10
  return v === 0 ? 'no change' : sign(v, `${nf1.format(Math.abs(v))} pp`)
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const date = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${months[m - 1]} ${y}`
}
export const shortDate = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${months[m - 1]}`
}
export const dateTime = (iso: string) => `${date(iso)}, ${iso.slice(11, 16)}`
