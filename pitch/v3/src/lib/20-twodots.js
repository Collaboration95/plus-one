/* Two dots (carry) · Plus-One v3. Built on the point-field pack (10-point-field.js).
   A quiet star field of 1,700 faint points (everyone else) plus TWO hero dots: orange = you, lavender = the friend.
   Every slide gives:
     shape()   → [[x, y, g], …] dust slots (the slide's figure drawn in dots: a door gap, a ladder, a path, doors…)
     style(g)  → { c, a, r } per slot group (palette index, alpha, radius)
     heroes    → [[x, y, alpha?, scale?], [x, y, …]] or (e, t, P) => that (e = eased arrival 0…1)
     under / over(g, P, t)  extra luminous lines and marks, drawn below / above the dots (P = arrival 0…1)
   On a forward step the dust reforms (point-field, ≤ 1.2 s) and the two hero dots travel from where they were on
   the last slide to their new places: orange leads, lavender falls into step 0.12 s later on a mirrored arc, so they
   never overlap in flight. Back, jumps, print: final state at once. When the two dots are within reach of each other
   a soft bridge of light joins them. Far below, another pair of dots crosses the bottom edge once every 46 s.
   window.TD: slide(id, L), seg(), arc(), rect(), ring(), door(), dots(), hero(), cur (live hero positions). */
;(() => {
  const PF = Pack['point-field']
  const TAU = Math.PI * 2
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
  const easeOut = p => 1 - Math.pow(1 - p, 3)
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const YOU = [224, 112, 58], YOU_HI = '#FF9A62', FR = [166, 168, 232], FR_HI = '#D4D5FF'

  /* the star field: uniform, slightly denser toward the top (a night sky), seeded so every slide shares it */
  const R = rng(2026), stars = []
  for (let i = 0; i < 1700; i++) { const v = Math.pow(R(), 1.25); stars.push({ u: .01 + R() * .98, v: .02 + v * .96, k: 0, w: R() }) }
  PF.config({
    points: stars,
    /* 0 star-white lavender · 1 you · 2 friend · 3 warm peach · 4 mint · 5 white · 6 deep lavender · 7 dim violet */
    palette: ['#CFCBFA', '#E0703A', '#A6A8E8', '#F6A57C', '#7FD8A6', '#FFFFFF', '#8E89DA', '#6C62B8'],
    home: { x: 0, y: 0, w: 1920, h: 1080 },
    dust: { r: 1.5, a: .2 },
    breathe: { amp: .6, rate: .22, pulse: .09 },
    dur: .85, spread: .24, curl: .14,
  })

  /* ---------- shape helpers: every one returns [[x, y, g], …] ---------- */
  const seg = (x0, y0, x1, y1, pitch = 14, g = 0, skipEnd = false) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / pitch)), out = []
    for (let i = 0; i <= n - (skipEnd ? 1 : 0); i++) out.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, g])
    return out
  }
  const poly = (pts, pitch, g, closed) => { const out = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; out.push(...seg(a[0], a[1], b[0], b[1], pitch, g, true)) } if (!closed) out.push([...pts[pts.length - 1], g]); return out }
  /* a quadratic curve through control c, evenly spaced */
  const arc = (x0, y0, cx, cy, x1, y1, pitch = 14, g = 0) => {
    const q = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]
    let L = 0, prev = q(0); for (let i = 1; i <= 200; i++) { const p = q(i / 200); L += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p }
    const n = Math.max(1, Math.round(L / pitch)), out = []
    /* walk by arc length so spacing is even */
    let acc = 0, want = 0, last = q(0); out.push([...last, g]); want += L / n
    for (let i = 1; i <= 400 && out.length <= n; i++) { const p = q(i / 400), d = Math.hypot(p[0] - last[0], p[1] - last[1]); acc += d; last = p; if (acc >= want) { out.push([p[0], p[1], g]); want += L / n } }
    return out
  }
  const rect = (x, y, w, h, pitch = 12, g = 0, hole) => {
    const out = []; let row = 0
    for (let yy = y + pitch / 2; yy < y + h; yy += pitch * .866, row++) for (let xx = x + (row % 2 ? pitch : pitch / 2); xx < x + w; xx += pitch) {
      if (hole && hole(xx, yy)) continue
      out.push([xx, yy, g])
    }
    return out
  }
  const ring = (cx, cy, r, pitch = 12, g = 0, a0 = 0, a1 = TAU) => { const n = Math.max(3, Math.round(r * (a1 - a0) / pitch)), out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), g]) } return out }
  /* a door: an arched outline standing on y (bottom), w wide, h tall */
  const door = (cx, y, w, h, pitch = 12, g = 0) => {
    const r = w / 2, top = y - h + r
    return [...seg(cx - r, y, cx - r, top, pitch, g, true), ...ring(cx, top, r, pitch, g, Math.PI, TAU), ...seg(cx + r, top, cx + r, y, pitch, g).slice(1)]
  }

  /* ---------- the two hero dots ---------- */
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
  function hero(g, x, y, col, hi, a = 1, s = 1, t = 0, k = 0) {
    if (a <= .01) return
    const pulse = 1 + .07 * Math.sin(t * 1.25 + k * 2.1)
    const G = g.createRadialGradient(x, y, 0, x, y, 70 * s * pulse)
    G.addColorStop(0, rgba(col, .55 * a)); G.addColorStop(.28, rgba(col, .22 * a)); G.addColorStop(1, rgba(col, 0))
    g.globalAlpha = 1; g.fillStyle = G; g.beginPath(); g.arc(x, y, 70 * s * pulse, 0, TAU); g.fill()
    g.globalAlpha = a; g.fillStyle = rgba(col, 1); g.beginPath(); g.arc(x, y, 15 * s, 0, TAU); g.fill()
    g.fillStyle = hi; g.globalAlpha = .55 * a; g.beginPath(); g.arc(x - 4.5 * s, y - 4.5 * s, 4.6 * s, 0, TAU); g.fill()
    g.globalAlpha = 1
  }
  function bridge(g, A, B, a = 1) {
    const d = Math.hypot(B[0] - A[0], B[1] - A[1]); if (d > 150 || d < 20) return
    const k = (1 - d / 150) * a * (A[2] ?? 1) * (B[2] ?? 1)
    const G = g.createLinearGradient(A[0], A[1], B[0], B[1]); G.addColorStop(0, rgba(YOU, .55 * k)); G.addColorStop(1, rgba(FR, .55 * k))
    g.strokeStyle = G; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke()
  }
  /* far below, another pair walks the bottom edge together, once every 46 s (edge of attention) */
  function pair(g, t) {
    const T = 46, tau = ((t + 17) % T + T) % T, dur = 30
    if (tau > dur) return
    const x = -40 + (tau / dur) * 2000, y = 1052 + Math.sin(tau * 2.2) * 1.5
    g.globalAlpha = .55; g.fillStyle = '#F6A57C'; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill()
    g.fillStyle = '#C9CBFF'; g.beginPath(); g.arc(x - 13, y + Math.sin(tau * 2.2 + 1) * 1.5, 3.2, 0, TAU); g.fill(); g.globalAlpha = 1
  }

  const TD = window.TD = { seg, poly, arc, rect, ring, door, hero, ease, easeOut, clamp, cur: [[700, 560, 0], [1220, 560, 0]], fieldIds: new Set(['s0']) }
  const order = () => [...document.querySelectorAll('section.slide')]
  const isStep = (el, ctx) => { if (ctx.from == null) return false; const L = order(), prev = document.getElementById('s' + ctx.from); return L.indexOf(el) === L.indexOf(prev) + 1 }

  TD.slide = (id, L) => {
    TD.fieldIds.add(id)
    let S = null
    const fig = { slots() { if (!S) { const a = L.shape ? L.shape() : []; S = { own: false, n: a.length, x: Float32Array.from(a.map(q => q[0])), y: Float32Array.from(a.map(q => q[1])), g: Uint16Array.from(a.map(q => q[2] || 0)), pitch: L.pitch || 13 } } return S } }
    const st = g => (L.style && L.style(g)) || {}
    const place = PF.fill(fig, { r: (p, g) => st(g).r ?? 3, a: (p, g) => st(g).a ?? .85, c: (p, g) => st(g).c ?? 0, order: L.order || 'near', d: L.d || 'random' })
    let fromH = null, fresh = false
    /* registered before PF.slide, so it runs before point-field paints its first frame */
    Deck.on(id, {
      enter(el, ctx) {
        const step = ctx.play && isStep(el, ctx) && TD.fieldIds.has('s' + ctx.from)
        fromH = step ? TD.cur.map(q => q.slice()) : null
        fresh = !!ctx.play && !step
      },
    })
    const targetH = (e, t, P) => (typeof L.heroes === 'function' ? L.heroes(e, t, P) : L.heroes).map(q => [q[0], q[1], q[2] ?? 1, q[3] ?? 1])
    PF.slide(id, {
      place,
      breathe: L.breathe,
      under(g, P, t) { L.under?.(g, P, t) },
      over(g, P, t) {
        L.over?.(g, P, t)
        if (L.pair !== false) pair(g, t)
        if (!L.heroes) return
        const eY = ease(clamp(P / .78)), eF = ease(clamp((P - .12) / .78))
        const to = targetH(Math.min(eY, 1), t, P)
        const H = to.map((q, k) => {
          if (!fromH || P >= 1) return fresh && P < 1 ? [q[0], q[1] - 30 * (1 - easeOut(clamp(P * 2.2))), q[2] * easeOut(clamp(P * 2.2)), q[3]] : q
          const e = k ? eF : eY, f = fromH[k], dx = q[0] - f[0], dy = q[1] - f[1], bow = (k ? -.16 : .16) * Math.sin(Math.PI * e)
          return [f[0] + dx * e - dy * bow, f[1] + dy * e + dx * bow, (f[2] ?? 1) + (q[2] - (f[2] ?? 1)) * e, (f[3] ?? 1) + (q[3] - (f[3] ?? 1)) * e]
        })
        if (L.bridge !== false) bridge(g, H[0], H[1])
        hero(g, H[1][0], H[1][1], FR, FR_HI, H[1][2], H[1][3], t, 1)
        hero(g, H[0][0], H[0][1], YOU, YOU_HI, H[0][2], H[0][3], t, 0)
        if (Deck.current()?.id === id) TD.cur = H.map(q => q.slice())
      },
    })
  }
  /* luminous line helper for under/over: a soft glow pass then a crisp pass */
  TD.glowLine = (g, pts, col, w = 3, a = 1) => {
    if (pts.length < 2) return
    g.lineCap = 'round'; g.lineJoin = 'round'
    for (const [lw, al] of [[w * 5, .12], [w, .9]]) {
      g.globalAlpha = al * a; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke()
    }
    g.globalAlpha = 1
  }
})()
