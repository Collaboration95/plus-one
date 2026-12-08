/* Carry device "punch-pass": ONE +1 Pass ticket travels the deck. It rests at a spot on each slide and collects a
   new punch or stamp there (marks accumulate in slide order). On a forward step it slides across the desk from the
   previous slide's spot (≤ 1.0 s, a lift and a settle), then the new mark lands. Back, jumps, print: it rests.
     Pass.spot(id, { x, y, r, s, add:[marks], ghost })     x, y = centre in stage px · r deg · s scale
       ghost: true → a spot with no ticket drawn (the intro's printed ticket: s1's pass flies out of it)
     marks: { k:'punch', at:[x,y] } · { k:'rung', n:1..6 } · { k:'ticks' } · { k:'stamp', text, c, at, r, fs }
            { k:'tag' } (eyelet + string) · { k:'tear' } (the stub comes off along the perforation)
   Ticket art is drawn in a 460 × 200 box: green stub 0–120, perforation at 120, body with "+1 PASS" and a six-rung
   punch track (the app's six steps). The body ink follows the slide's --pass-ink (terracotta → plum → lavender). */
;(() => {
  const PK = (window.Pack = window.Pack || {})
  const spots = {}, order = () => [...document.querySelectorAll('section.slide')].map(s => s.id)
  const W = 460, H = 200, RUNG = n => [286 + (n - 1) * 30, 168]
  const shape = 'M16 0H106A14 14 0 0 0 134 0H444A16 16 0 0 1 460 16V184A16 16 0 0 1 444 200H134A14 14 0 0 0 106 200H16A16 16 0 0 1 0 184V16A16 16 0 0 1 16 0Z'
  const hole = (x, y, r, cls = '') => `<g class="pp-hole ${cls}"><circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--pp-hole)"/><path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="rgba(20,4,20,.45)" stroke-width="2.4"/>${cls ? `<circle class="pp-chad" cx="${x}" cy="${y}" r="${r}" fill="#FFF6E8" stroke="rgba(43,35,80,.25)"/>` : ''}</g>`
  function marksUpTo(id) {
    const L = order(), out = []
    for (const sid of L) { const s = spots[sid]; if (s?.add) s.add.forEach(m => out.push({ ...m, nw: sid === id })); if (sid === id) break }
    return out
  }
  function art(id) {
    const ms = marksUpTo(id), torn = ms.some(m => m.k === 'tear')
    const punched = new Set(ms.filter(m => m.k === 'rung').map(m => m.n))
    let stub = '', body = '', over = ''
    for (const m of ms) {
      const c = m.nw ? 'nw' : ''
      if (m.k === 'punch') { const [x, y] = m.at; (x < 120 ? (stub += hole(x, y, m.rad || 13, c)) : (body += hole(x, y, m.rad || 13, c))) }
      if (m.k === 'ticks') over += `<g class="pp-st ${c}" transform="translate(396 46) rotate(-8)" filter="url(#ink-rough)"><path d="M-36 0l12 12 22-24M-12 0l12 12 22-24" fill="none" stroke="#3A8FD0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`
      if (m.k === 'stamp') { const [x, y] = m.at, fs = m.fs || 40, w = m.text.length * fs * .5 + 30
        over += `<g class="pp-st ${c}" transform="translate(${x} ${y}) rotate(${m.r ?? -9})" filter="url(#ink-rough)" style="color:${m.c || '#2F9E69'}"><rect x="${-w / 2}" y="${-fs * .72}" width="${w}" height="${fs * 1.44}" rx="9" fill="none" stroke="currentColor" stroke-width="5"/><text x="0" y="${fs * .36}" text-anchor="middle" fill="currentColor" style="font:400 ${fs}px Anton,sans-serif;letter-spacing:.03em">${m.text}</text></g>` }
      if (m.k === 'tag') stub += `<g class="pp-tag ${c}"><path d="M44 40C10 70 -40 70 -90 120" fill="none" stroke="#E9D6A8" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="40" r="13" fill="#D8B878" stroke="#9C7A40" stroke-width="3"/><circle cx="44" cy="40" r="6.5" style="fill:var(--pp-hole)"/></g>`
    }
    for (let n = 1; n <= 6; n++) { const [x, y] = RUNG(n); body += punched.has(n) ? hole(x, y, 10, ms.find(m => m.k === 'rung' && m.n === n).nw ? 'nw' : '') : `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="rgba(43,35,80,.3)" stroke-width="2.5" stroke-dasharray="3 3.3"/>` }
    const cp = `pp-cp-${id}`
    return `<svg viewBox="-110 -20 ${W + 130} ${H + 40}" width="${W + 130}" height="${H + 40}" style="margin:-20px 0 0 -110px;overflow:visible">
      <defs><clipPath id="${cp}"><path d="${shape}"/></clipPath><linearGradient id="pp-g-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFAF1"/><stop offset=".5" stop-color="#FBF1E1"/><stop offset="1" stop-color="#F1E2CB"/></linearGradient></defs>
      <g class="pp-stubg ${torn ? 'torn' : ''} ${ms.find(m => m.k === 'tear')?.nw ? 'nw' : ''}">
        <g clip-path="url(#${cp})"><rect width="121" height="200" fill="#7FD8A6"/><rect x="10" y="10" width="100" height="180" rx="8" fill="none" stroke="#4FB683" stroke-width="3"/>${stub}</g>
      </g>
      <g class="pp-bodyg"><g clip-path="url(#${cp})"><rect x="119" width="341" height="200" fill="url(#pp-g-${id})"/><rect x="119" width="341" height="12" style="fill:var(--pp-ink)"/>
        <text x="146" y="128" style="font:400 104px 'Titan One',sans-serif;fill:var(--pp-ink)">+1</text>
        <text x="300" y="122" style="font:400 50px Anton,sans-serif;letter-spacing:.04em" fill="#2B2350">PASS</text>${body}</g>
        <path d="M120 18V182" stroke="rgba(43,35,80,.42)" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 11"/></g>
      ${over}</svg>`
  }
  const tf = p => `translate(${p.x - W / 2}px,${p.y - H / 2}px) rotate(${p.r || 0}deg) scale(${p.s || 1})`
  function field(sec) { const v = getComputedStyle(sec).getPropertyValue('--field'); const m = v.match(/#[0-9a-f]{6}/gi); return m ? m[m.length - 1] : '#5a2a50' }
  function mount(id) {
    const s = spots[id], sec = document.getElementById(id)
    if (!sec || s.ghost || s.el) return
    const el = document.createElement('div')
    el.className = 'pp'; el.setAttribute('aria-hidden', 'true')
    el.style.transform = tf(s); el.style.zIndex = s.z ?? 30
    const ink = getComputedStyle(sec).getPropertyValue('--pass-ink').trim() || '#E0703A'
    el.style.setProperty('--pp-ink', ink)
    el.style.setProperty('--pp-hole', `color-mix(in oklab, ${field(sec)} 82%, #12040f)`)
    el.innerHTML = art(id)
    sec.appendChild(el); s.el = el
  }
  PK.pass = {
    spot(id, o) { spots[id] = o; if (window.__ppReady) mount(id) },
  }
  const ready = () => { window.__ppReady = 1; Object.keys(spots).forEach(mount) }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready); else setTimeout(ready)
  Deck.onChange((el, ctx) => {
    const s = spots[el.id]; if (!s || s.ghost || !s.el) return
    const L = order(), i = L.indexOf(el.id), prev = i > 0 ? spots[L[i - 1]] : null
    const travel = ctx.play && !ctx.jump && prev && ctx.dir > 0
    s.el.style.setProperty('--pp-d', travel ? '1.0s' : '.35s')
    s.el.getAnimations().forEach(a => a.cancel())
    if (!travel) return
    const a = prev, b = s, mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 120, r: (b.r || 0) + 10 * Math.sign((b.x - a.x) || 1), s: ((a.s || 1) + (b.s || 1)) / 2 * 1.04 }
    const pull = { x: a.x - Math.sign((b.x - a.x) || 1) * 14, y: a.y + 6, r: (a.r || 0) - 4, s: a.s || 1 }
    const over = { x: b.x + (b.x - a.x) * .018, y: b.y + 4, r: (b.r || 0) + 2.5, s: b.s || 1 }
    s.el.animate([
      { transform: tf(a), filter: 'drop-shadow(0 14px 16px rgba(20,4,20,.4))', offset: 0 },
      { transform: tf(pull), offset: .1, easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: tf(mid), filter: 'drop-shadow(0 60px 34px rgba(20,4,20,.28))', offset: .5, easing: 'cubic-bezier(.3,0,.3,1)' },
      { transform: tf(over), filter: 'drop-shadow(0 14px 16px rgba(20,4,20,.4))', offset: .84, easing: 'ease-out' },
      { transform: tf(b), offset: 1 },
    ], { duration: 1000, easing: 'linear' })
  })
})()
