// Builds the fictional Norvane Region map: Voronoi cells from hand-placed seeds,
// clipped to an organic outline, with shared borders roughened identically on both sides.
// Output: src/data/geometry.json
import { Delaunay } from 'd3-delaunay'
import { writeFileSync } from 'node:fs'

const W = 320
const H = 300
const cx = W / 2
const cy = H / 2 + 2

// Area seeds (fractions of the box). Ids match src/data/generator.ts
const seeds = [
  ['hollin', 0.14, 0.34],
  ['saltwick', 0.16, 0.66],
  ['pellam', 0.33, 0.47],
  ['oakrey', 0.36, 0.82],
  ['lindgate', 0.5, 0.52],
  ['brannoch', 0.4, 0.17],
  ['ferrowdale', 0.61, 0.36],
  ['wexholm', 0.6, 0.72],
  ['tarnmoor', 0.74, 0.16],
  ['eastmere', 0.87, 0.53],
  ['dunmarrow', 0.76, 0.81],
]

// Organic outline: radius modulated by a few low-frequency harmonics
const outline = []
const N = 160
for (let i = 0; i < N; i++) {
  const t = (i / N) * Math.PI * 2
  const r =
    1 +
    0.07 * Math.sin(2 * t + 0.6) +
    0.05 * Math.sin(3 * t + 2.1) +
    0.035 * Math.sin(5 * t + 0.4) +
    0.018 * Math.sin(9 * t + 1.3) +
    0.01 * Math.sin(15 * t + 2.7)
  outline.push([cx + Math.cos(t) * 148 * r, cy + Math.sin(t) * 128 * r])
}

const pts = seeds.map(([, x, y]) => [x * W, y * H])
const vor = Delaunay.from(pts).voronoi([-20, -20, W + 20, H + 20])

// Sutherland–Hodgman: clip subject (outline, may be concave) by convex polygon
function clip(subject, clipPoly) {
  let out = subject
  const area = signedArea(clipPoly)
  for (let i = 0; i < clipPoly.length; i++) {
    const a = clipPoly[i]
    const b = clipPoly[(i + 1) % clipPoly.length]
    const inside = (p) => {
      const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
      return area > 0 ? c >= 0 : c <= 0
    }
    const inter = (p, q) => {
      const x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1]
      const x3 = p[0], y3 = p[1], x4 = q[0], y4 = q[1]
      const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d
      return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)]
    }
    const input = out
    out = []
    for (let j = 0; j < input.length; j++) {
      const p = input[j]
      const q = input[(j + 1) % input.length]
      if (inside(q)) {
        if (!inside(p)) out.push(inter(p, q))
        out.push(q)
      } else if (inside(p)) out.push(inter(p, q))
    }
  }
  return out
}
function signedArea(poly) {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    s += x1 * y2 - x2 * y1
  }
  return s / 2
}

// Deterministic hash for an edge, independent of direction
const key = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`
function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10000) / 10000
}
const outlineKeys = new Set()
function isOutlineEdge(p, q) {
  // An edge lies on the outline when both points are (near) outline points or intersections on it.
  return onOutline(p) && onOutline(q) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 9
}
function onOutline(p) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]
    const b = outline[(i + 1) % outline.length]
    if (distSeg(p, a, b) < 0.05) return true
  }
  return false
}
function distSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

// Midpoint displacement, computed in canonical direction so neighbours match
function roughen(p, q, depth = 4) {
  const [a, b, flip] = key(p) < key(q) ? [p, q, false] : [q, p, true]
  const seq = [a]
  const rec = (u, v, d, salt) => {
    if (d === 0) return
    const len = Math.hypot(v[0] - u[0], v[1] - u[1])
    const n = [-(v[1] - u[1]) / len, (v[0] - u[0]) / len]
    const amt = (hash(key(u) + key(v) + salt) - 0.5) * len * 0.22
    const m = [(u[0] + v[0]) / 2 + n[0] * amt, (u[1] + v[1]) / 2 + n[1] * amt]
    rec(u, m, d - 1, salt + 'l')
    seq.push(m)
    rec(m, v, d - 1, salt + 'r')
  }
  rec(a, b, depth, 's')
  seq.push(b)
  return flip ? seq.reverse() : seq
}

const r1 = (n) => Math.round(n * 10) / 10
const areas = seeds.map(([id], i) => {
  const cell = vor.cellPolygon(i).slice(0, -1)
  const poly = clip(outline, cell)
  const rough = []
  for (let j = 0; j < poly.length; j++) {
    const p = poly[j]
    const q = poly[(j + 1) % poly.length]
    if (isOutlineEdge(p, q)) rough.push(p)
    else rough.push(...roughen(p, q).slice(0, -1))
  }
  // centroid
  let A = 0, X = 0, Y = 0
  for (let j = 0; j < poly.length; j++) {
    const [x1, y1] = poly[j]
    const [x2, y2] = poly[(j + 1) % poly.length]
    const c = x1 * y2 - x2 * y1
    A += c; X += (x1 + x2) * c; Y += (y1 + y2) * c
  }
  A /= 2
  const d = 'M' + rough.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L') + 'Z'
  return { id, path: d, cx: r1(X / (6 * A)), cy: r1(Y / (6 * A)) }
})
void outlineKeys

const outlinePath = 'M' + outline.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L') + 'Z'
writeFileSync(
  new URL('../src/data/geometry.json', import.meta.url),
  JSON.stringify({ width: W, height: H, outline: outlinePath, areas }, null, 1),
)
console.log('geometry.json written,', areas.length, 'areas')
