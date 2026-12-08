// Derive the walker sprites from the shared Pango art (B1 or B2: same file names, so a swap is a copy + re-run).
//   node pitch/v4/tools/derive-pango.mjs  → src/assets/pango/pango-bare.svg (armoured minus plate),
//                                          src/assets/pango/pango-pair.svg (wingman minus plate and strap)
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = join(dirname(fileURLToPath(import.meta.url)), '../src/assets/pango')
const cut = (svg, startRe, endRe) => {
  const s = svg.search(startRe); if (s < 0) return svg
  const rest = svg.slice(s), m = rest.match(endRe); if (!m) return svg
  return svg.slice(0, s) + rest.slice(m.index + m[0].length)
}
let a = readFileSync(join(dir, 'pango-armoured.svg'), 'utf8')
a = cut(a, /<!--[^>]*CAN TAHAN plate[^>]*-->/, /<\/g>/)
writeFileSync(join(dir, 'pango-bare.svg'), a.replace(/aria-label="[^"]*"/, 'aria-label="Pango, ready to carry the plate"'))
let w = readFileSync(join(dir, 'pango-wingman.svg'), 'utf8')
w = cut(w, /<!--[^>]*CAN TAHAN plate[^>]*-->/, /<\/g>/)
w = cut(w, /<!--[^>]*shoulder strap[^>]*-->/, /\/>/)
writeFileSync(join(dir, 'pango-pair.svg'), w.replace(/aria-label="[^"]*"/, 'aria-label="Pango and friend walking together, no plate"'))
console.log('derived pango-bare.svg, pango-pair.svg')
