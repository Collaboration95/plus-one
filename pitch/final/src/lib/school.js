/* Plus-One v1 "After the bell" · the one panorama the camera pans along (a scene for Pack.pan).
   One Singapore school afternoon, side elevation, world x 0 … 13620 at depth 1, y 0 … 1340:
     corridor (0 – 5000) → covered walkway (5000 – 8300) → student-services wing (8300 – 10500) → canteen (10500 – end)
   Sky: humid teal afternoon → golden 5 pm → rose → lavender dusk, following the camera. The headline zone (y < 380)
   is always open sky; the eave sits at y 398 – 452 everywhere; floors start at y 905.
   Brand style throughout: flat fills, 3 px ink outlines (#2B2350), Pango terracotta trim, terrazzo chips in the
   brand colours. Actors on the one clock: ceiling fans, an MRT on the far viaduct, students walking in pairs across
   the field, rain-tree leaves falling, two mynahs, clouds, stars at dusk. Exposes window.School.STOPS. */
;(() => {
  const P = window.Pack.pan
  const INK = '#2B2350', TERRA = '#E0703A', LAV = '#A6A8E8', MINT = '#7FD8A6'
  const W = 13620
  const STOPS = [0, 1000, 2100, 3200, 4400, 5600, 6800, 8000, 9300, 10500, 11700]
  window.School = { STOPS }
  const EAVE = 398, EAVE_B = 452, FLOOR = 905
  const CORR = [-480, 4980], WALK = [4980, 8300], WING = [8300, 10500], CANT = [10500, W + 480]
  const f1 = v => (+v).toFixed(1)
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
  const ramp = (st, p) => { let i = 0; while (i < st.length - 2 && p > st[i + 1][0]) i++; const a = st[i], b = st[i + 1], t = clamp((p - a[0]) / (b[0] - a[0])); return a.slice(1).map((c, j) => mix(c, b[j + 1], t)) }
  const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`

  /* the sky: top, middle, horizon at journey progress p */
  const SKY = [
    [0, '#4FB3BE', '#8ED3CF', '#CFEBD6'],      /* 3:30 pm, humid teal haze */
    [.3, '#5CB8C0', '#A9DCCB', '#EFE5B4'],
    [.55, '#E5A24F', '#F3C273', '#FADFA0'],    /* golden 5 pm */
    [.78, '#B8738F', '#E59A8C', '#F4C08E'],    /* rose */
    [1, '#4A4392', '#8C86D4', '#E3AABE'],      /* lavender dusk, deep enough for cream headlines */
  ]
  /* the light on the buildings (multiplied over everything below the headline zone) */
  const TINT = [[0, '#D5EEEA', .28], [.3, '#E4F0E2', .22], [.55, '#FFD58E', .34], [.78, '#F6B3A6', .36], [1, '#A49BE0', .5]]
  const tintAt = p => { let i = 0; while (i < TINT.length - 2 && p > TINT[i + 1][0]) i++; const a = TINT[i], b = TINT[i + 1], t = clamp((p - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), a[2] + (b[2] - a[2]) * t] }

  /* ---------- pieces (depth-1 coordinates) ---------- */
  const door = (x, w = 200, h = 370, col = '#B8774A') => `<g>
    <rect x="${x - 8}" y="${FLOOR - h - 8}" width="${w + 16}" height="${h + 8}" fill="#E9DCC0" ${O}/>
    <rect x="${x}" y="${FLOOR - h}" width="${w}" height="${h}" fill="${col}" ${O}/>
    <rect x="${x + w * .2}" y="${FLOOR - h + 34}" width="${w * .6}" height="70" rx="4" fill="#A9D8E4" ${O}/>
    <path d="M${x + w * .26} ${FLOOR - h + 90}l${w * .3} -48" stroke="#fff" stroke-opacity=".6" stroke-width="6"/>
    <rect x="${x + w - 30}" y="${FLOOR - h * .48}" width="16" height="8" rx="4" fill="#C9CED6" ${O}/>
    <rect x="${x + w * .12}" y="${FLOOR - h - 62}" width="${w * .76}" height="34" rx="8" fill="${INK}"/>
    <rect x="${x + w * .2}" y="${FLOOR - h - 49}" width="${w * .5}" height="7" rx="3.5" fill="#FFF8EC" fill-opacity=".7"/></g>`
  const louvre = (x, y, w = 250, h = 170, frame = '#3E8C7A') => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#9FD0DD" ${O}/>`
    for (let k = 1; k < 9; k++) s += `<path d="M${x + 6} ${y + k * h / 9}h${w - 12}" stroke="${frame}" stroke-width="3" stroke-opacity=".55"/>`
    s += `<path d="M${x + w / 2} ${y}v${h}" stroke="${frame}" stroke-width="5"/><path d="M${x + 30} ${y + h - 20}l70 -${h - 50}M${x + 64} ${y + h - 14}l40 -${h * .5}" stroke="#fff" stroke-opacity=".45" stroke-width="8"/>`
    return s + `<rect x="${x - 10}" y="${y + h}" width="${w + 20}" height="12" rx="3" fill="#E9DCC0" ${O}/>`
  }
  const board = (x, y, w, h, R) => {
    let s = `<rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="8" fill="#8A5A3A" ${O}/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#C98E55"/>`
    const cols = ['#FFF1C9', '#D9F4E6', '#E6E6FB', '#FFE1CF', '#CDEBF5']
    for (let k = 0; k < 4; k++) {
      const px = x + 18 + k * (w - 36) / 4 + R() * 12, pw = (w - 36) / 4 - 16, ph = h * (.5 + R() * .35), py = y + 14 + R() * (h - ph - 24), rot = (R() - .5) * 8
      s += `<g transform="rotate(${f1(rot)} ${f1(px + pw / 2)} ${f1(py)})"><rect x="${f1(px)}" y="${f1(py)}" width="${f1(pw)}" height="${f1(ph)}" fill="${cols[(k + (R() * 5 | 0)) % 5]}" stroke="${INK}" stroke-width="2"/>`
      for (let l = 0; l < 4; l++) s += `<rect x="${f1(px + 8)}" y="${f1(py + 14 + l * 14)}" width="${f1(pw * (.4 + R() * .45))}" height="5" rx="2.5" fill="${INK}" fill-opacity=".3"/>`
      s += `<circle cx="${f1(px + pw / 2)}" cy="${f1(py + 2)}" r="6" fill="${[TERRA, LAV, MINT, '#F2C94C'][k]}" stroke="${INK}" stroke-width="2"/></g>`
    }
    return s
  }
  const column = (x, top = EAVE_B, bot = FLOOR, col = '#EFE2C6') => `<rect x="${x}" y="${top}" width="44" height="${bot - top}" fill="${col}" ${O}/><rect x="${x - 6}" y="${bot - 26}" width="56" height="26" fill="${mix(col, INK, .12)}" ${O}/>`
  const clock = (x, y, hh, mm) => {
    const a = (hh % 12 + mm / 60) * 30 * Math.PI / 180, b = mm * 6 * Math.PI / 180
    return `<circle cx="${x}" cy="${y}" r="30" fill="#fff" ${O}/><path d="M${x} ${y}L${f1(x + 15 * Math.sin(a))} ${f1(y - 15 * Math.cos(a))}M${x} ${y}L${f1(x + 22 * Math.sin(b))} ${f1(y - 22 * Math.cos(b))}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3" fill="${TERRA}"/>`
  }
  const cooler = x => `<rect x="${x}" y="${FLOOR - 150}" width="80" height="150" rx="6" fill="#C9D2DA" ${O}/><rect x="${x + 10}" y="${FLOOR - 140}" width="60" height="22" rx="4" fill="#9AA6B2"/><path d="M${x + 40} ${FLOOR - 132}q10 -14 18 -2" stroke="#7FC8E6" stroke-width="4" fill="none"/><rect x="${x + 14}" y="${FLOOR - 98}" width="52" height="6" rx="3" fill="${INK}" fill-opacity=".25"/>`
  const bin = x => `<path d="M${x} ${FLOOR - 92}h66l-6 92h-54z" fill="#3E8C7A" ${O}/><rect x="${x - 4}" y="${FLOOR - 100}" width="74" height="12" rx="4" fill="#2F6F61" ${O}/>`
  const tubes = (a, b, step) => { let s = ''; for (let x = a; x < b; x += step) s += `<rect x="${x}" y="${EAVE_B + 4}" width="120" height="10" rx="5" fill="#F4F8F4" stroke="${INK}" stroke-width="2"/>`; return s }
  const terrazzo = (a, b, R, base) => {
    let s = `<rect x="${a}" y="${FLOOR}" width="${b - a}" height="440" fill="${base}"/>`
    const cols = [TERRA, LAV, INK, '#FFFFFF', MINT, '#F2C94C'], dots = cols.map(() => [])
    for (let i = 0; i < (b - a) * .5; i++) { const k = R() * cols.length | 0, x = a + R() * (b - a), y = FLOOR + 14 + Math.pow(R(), .8) * 420, r = 1.4 + R() * R() * 4.5; dots[k].push(`M${f1(x)} ${f1(y)}m-${f1(r)} 0a${f1(r)} ${f1(r * .8)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r * .8)} 0 1 0 -${f1(2 * r)} 0`) }
    cols.forEach((c, k) => { s += `<path d="${dots[k].join('')}" fill="${c}" fill-opacity="${c === INK ? .22 : .55}"/>` })
    for (let x = a - (a % 240); x < b; x += 240) s += `<path d="M${x} ${FLOOR}L${x - 260} 1340" stroke="${INK}" stroke-opacity=".08" stroke-width="2"/>`
    s += `<path d="M${a} ${FLOOR + 120}H${b}M${a} ${FLOOR + 300}H${b}" stroke="${INK}" stroke-opacity=".07" stroke-width="2"/>`
    return s + `<rect x="${a}" y="${FLOOR}" width="${b - a}" height="10" fill="${INK}" fill-opacity=".85"/><rect x="${a}" y="${FLOOR + 10}" width="${b - a}" height="34" fill="${INK}" fill-opacity=".08"/>`
  }
  /* the upper storey's parapet: ventilation-block wall (the school's breeze blocks), coping on top. It caps the open
     sky at the top third, so the school, not the sky, carries the colour */
  const upper = (a, b, col = '#E9D9B2', trim = TERRA) => {
    let s = `<rect x="${a}" y="326" width="${b - a}" height="${EAVE - 326}" fill="${col}" ${O}/><rect x="${a}" y="318" width="${b - a}" height="14" fill="${mix(col, INK, .18)}" ${O}/>`
    let slots = ''
    for (let x = a + 14; x < b - 30; x += 34) slots += `M${x} 344h20v12h-20ZM${x} 364h20v12h-20Z`
    s += `<path d="${slots}" fill="${INK}" fill-opacity=".22"/><rect x="${a}" y="${EAVE - 14}" width="${b - a}" height="6" fill="${trim}" fill-opacity=".8"/>`
    return s
  }
  const eave = (a, b, col = '#DCCFB6', trim = TERRA) => `<rect x="${a}" y="${EAVE}" width="${b - a}" height="${EAVE_B - EAVE}" fill="${col}" ${O}/><rect x="${a}" y="${EAVE}" width="${b - a}" height="12" fill="${trim}" ${O}/><rect x="${a}" y="${EAVE_B + 1.5}" width="${b - a}" height="18" fill="${INK}" fill-opacity=".14"/>`
  const wall = (a, b, top, dado, base = '#F3DC98', dcol = '#7BC4A8') => `<rect x="${a}" y="${top}" width="${b - a}" height="${FLOOR - top}" fill="${base}"/><rect x="${a}" y="${dado}" width="${b - a}" height="${FLOOR - dado}" fill="${dcol}"/><path d="M${a} ${dado}H${b}" stroke="${INK}" stroke-width="3"/>`

  /* canteen stall: signboard with a pictogram, glass display, steel counter */
  const PICT = [
    (x, y) => `<path d="M${x - 34} ${y}h68a34 30 0 0 1 -68 0z" fill="#fff" ${O}/><path d="M${x - 14} ${y - 6}q14 -26 28 0" stroke="${INK}" stroke-width="3" fill="none"/>`,                         /* a bowl */
    (x, y) => `<path d="M${x - 18} ${y - 28}h36l-5 52h-26z" fill="#9B6B47" ${O}/><path d="M${x + 4} ${y - 28}l10 -20" stroke="${MINT}" stroke-width="5" stroke-linecap="round"/>`,                         /* an iced drink */
    (x, y) => `<ellipse cx="${x}" cy="${y + 6}" rx="38" ry="12" fill="#fff" ${O}/><path d="M${x - 24} ${y}q10 -26 24 -6q12 -24 24 4" stroke="${INK}" stroke-width="3" fill="none"/>`,              /* a plate of noodles */
    (x, y) => `<circle cx="${x}" cy="${y - 2}" r="24" fill="#F2C94C" ${O}/><path d="M${x - 9} ${y - 2}h18M${x} ${y - 11}v18" stroke="${INK}" stroke-width="3"/>`,                                         /* a bun */
  ]
  const stall = (x, w, k) => {
    const col = [TERRA, MINT, LAV, '#F2C94C', '#5FB7C0'][k % 5]
    let s = `<rect x="${x}" y="470" width="${w}" height="86" rx="8" fill="${col}" ${O}/>${PICT[k % 4](x + 70, 520)}`
    s += `<rect x="${x + 130}" y="500" width="${w * .45}" height="12" rx="6" fill="#fff" fill-opacity=".75"/><rect x="${x + 130}" y="522" width="${w * .3}" height="10" rx="5" fill="#fff" fill-opacity=".5"/>`
    s += `<rect x="${x}" y="574" width="${w}" height="160" fill="#4B4470" ${O}/><rect x="${x + 16}" y="600" width="${w - 32}" height="100" rx="6" fill="#BFE3EC" fill-opacity=".5" stroke="${INK}" stroke-width="2"/>`
    s += `<rect x="${x - 6}" y="734" width="${w + 12}" height="${FLOOR - 734}" fill="#B9C4CC" ${O}/><path d="M${x} 760h${w}" stroke="#fff" stroke-opacity=".7" stroke-width="5"/>`
    return s
  }
  const table = x => `<rect x="${x - 90}" y="808" width="180" height="16" rx="8" fill="#E8EEF2" ${O}/><rect x="${x - 8}" y="824" width="16" height="${FLOOR - 824}" fill="#9AA6B2" ${O}/>
    <rect x="${x - 150}" y="850" width="56" height="12" rx="6" fill="#E8EEF2" ${O}/><rect x="${x - 128}" y="862" width="12" height="${FLOOR - 862}" fill="#9AA6B2"/>
    <rect x="${x + 94}" y="850" width="56" height="12" rx="6" fill="#E8EEF2" ${O}/><rect x="${x + 116}" y="862" width="12" height="${FLOOR - 862}" fill="#9AA6B2"/>`
  const cups = (x, n) => { let s = ''; for (let i = 0; i < n; i++) { const cx = x + i * 40; s += `<path d="M${cx} 700h28l-4 34h-20z" fill="${i % 3 === 2 ? '#E9C79B' : '#8C5A3A'}" fill-opacity=".9" ${O}/><path d="M${cx + 16} 700l6 -18" stroke="${i % 2 ? MINT : TERRA}" stroke-width="4" stroke-linecap="round"/>` } return s }

  P.scene({
    width: W, lift: .05, entry: 520, printT: 14,
    sky: p => { const [a, b, c] = ramp(SKY, p); return `linear-gradient(180deg,${a} 0%,${b} 36%,${c} 62%,${c} 100%)` },
    skyTop: p => { const [a, b] = ramp(SKY, p); return `${a} ${a} ${b}` },
    planes: [
      { /* sky furniture: the sun sinking across the afternoon, a few stars at dusk */
        depth: 0,
        live: c => {
          const R = rng(5), st = []
          for (let i = 0; i < 46; i++) st.push(`<circle cx="${f1(R() * 1920)}" cy="${f1(Math.pow(R(), 1.3) * 340)}" r="${(.8 + R() * 1.4).toFixed(2)}"${i < 8 ? ` class="tw" data-k="${(R() * 6).toFixed(2)}"` : ''}/>`)
          return `<defs><radialGradient id="${c.uid}g"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".9"/><stop offset=".2" stop-color="#FFE6A8" stop-opacity=".4"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>
            <g class="stars" fill="#fff" opacity="0">${st.join('')}</g><g class="sun"><circle r="220" fill="url(#${c.uid}g)"/><circle class="disc" r="46" fill="#FFF3CF"/></g>`
        },
        tick(node, t, still, cam, p) {
          const S = node.__s || (node.__s = { sun: node.querySelector('.sun'), disc: node.querySelector('.disc'), stars: node.querySelector('.stars'), tw: [...node.querySelectorAll('.tw')], p: -1 })
          if (S.p !== p) {
            S.p = p
            const sx = 1836, sy = 232 + 120 * p   /* far right, clear of every headline; sinks behind the roofline by dusk */
            S.sun.setAttribute('transform', `translate(${f1(sx)} ${f1(sy)}) scale(${f1(1 + .5 * p)})`)
            S.disc.setAttribute('fill', mix('#FFF6DA', '#FFC46A', clamp(p * 1.4)))
            S.disc.setAttribute('opacity', f1(1 - clamp((p - .8) / .2)))
            S.stars.setAttribute('opacity', 0)   /* no star field: the close is a lit canteen, not a night sky */
          }
          if (p > .82) for (const s of S.tw) s.setAttribute('opacity', (.3 + .7 * Math.abs(Math.sin(t * 1.1 + +s.dataset.k))).toFixed(2))
        },
      },
      { /* humid cumulus, slow on the one clock */
        depth: .06,
        live: c => {
          const R = rng(23), cl = []
          for (let i = 0; i < 12; i++) {
            const x = -c.m + R() * (c.w + 2 * c.m), y = 150 + R() * 200, s = .7 + R() * .9, puffs = []
            for (let j = 0; j < 6; j++) puffs.push(`<ellipse cx="${f1((j - 2.5) * 50 * s)}" cy="${f1(-Math.sin(j / 5 * Math.PI) * 40 * s)}" rx="${f1((58 + R() * 40) * s)}" ry="${f1((34 + R() * 20) * s)}"/>`)
            cl.push(`<g data-x="${f1(x)}" data-y="${f1(y)}" data-v="${(2 + R() * 4).toFixed(2)}" opacity="${(.18 + R() * .16).toFixed(2)}">${puffs.join('')}</g>`)
          }
          return `<defs><radialGradient id="${c.uid}c"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><g fill="url(#${c.uid}c)">${cl.join('')}</g>`
        },
        tick(node, t) {
          const L = node.__c || (node.__c = [...node.querySelectorAll('g[data-x]')].map(g => ({ g, x: +g.dataset.x, y: +g.dataset.y, v: +g.dataset.v })))
          const span = node.viewBox.baseVal.width, x0 = node.viewBox.baseVal.x
          for (const k of L) k.g.setAttribute('transform', `translate(${f1(x0 + ((k.x - x0 + t * k.v) % span + span) % span)} ${k.y})`)
        },
      },
      { /* HDB blocks beyond the school: slab blocks with corridor stripes, service cores and rooftop tanks, in haze */
        depth: .12,
        draw: c => {
          const R = c.rand, blocks = [], lines = []
          for (let x = -c.m; x < c.w + c.m; x += 150 + R() * 140) {
            const w = 170 + R() * 160, h = 230 + R() * 190, top = 690 - h
            blocks.push(`M${f1(x)} 720V${f1(top)}h${f1(w)}V720Z M${f1(x + w * .42)} ${f1(top)}v-26h${f1(w * .16)}v26Z`)
            for (let y = top + 18; y < 700; y += 22) lines.push(`M${f1(x + 8)} ${f1(y)}h${f1(w - 16)}`)
          }
          return `<path d="${blocks.join('')}" fill="${INK}" fill-opacity=".13"/><path d="${lines.join('')}" stroke="#fff" stroke-opacity=".16" stroke-width="5"/>`
        },
      },
      { /* the MRT viaduct far away, and a train crossing every 34 s */
        depth: .2,
        draw: c => {
          let piers = ''
          for (let x = -c.m; x < c.w + c.m; x += 180) piers += `M${x} 640h14v100h-14Z`
          return `<path d="${piers}" fill="${INK}" fill-opacity=".16"/><rect x="${-c.m}" y="624" width="${c.w + 2 * c.m}" height="18" fill="${INK}" fill-opacity=".2"/>`
        },
        live: () => {
          let cars = ''
          for (let k = 0; k < 4; k++) cars += `<rect x="${k * 128}" y="0" width="122" height="30" rx="${k === 0 || k === 3 ? 12 : 4}" fill="#F4F6F8" fill-opacity=".72"/><rect x="${k * 128 + 10}" y="7" width="102" height="9" rx="3" fill="${INK}" fill-opacity=".28"/><rect x="${k * 128}" y="20" width="122" height="4" fill="${TERRA}" fill-opacity=".55"/>`
          return `<g class="mrt" transform="translate(-9999 594)">${cars}</g>`
        },
        tick(node, t, still) {
          const g = node.__g || (node.__g = node.querySelector('.mrt'))
          const q = ((still ? 14 : t) - 5) % 34 / 20
          g.setAttribute('transform', q >= 0 && q <= 1 ? `translate(${f1(600 + q * 3800)} 594)` : 'translate(-9999 594)')
        },
      },
      { /* the school field: grass, a fence, two rain trees, students in pairs crossing, leaves falling */
        depth: .45,
        draw: c => {
          const R = c.rand
          const tree = (x, s) => {
            let cano = ''
            for (let i = 0; i < 16; i++) { const a = (i / 15 - .5) * Math.PI * .95, rx = (90 + R() * 60) * s; cano += `<ellipse cx="${f1(x + Math.sin(a) * 300 * s)}" cy="${f1(560 * 1 - (Math.cos(a) * 120 + 40 + R() * 40) * s)}" rx="${f1(rx)}" ry="${f1(rx * .55)}"/>` }
            return `<path d="M${x - 16 * s} 770C${x - 10 * s} 680 ${x - 30 * s} 620 ${x - 120 * s} 560M${x} 770C${x + 6 * s} 660 ${x + 10 * s} 610 ${x + 140 * s} 548M${x - 6 * s} 700C${x} 620 ${x - 6 * s} 590 ${x + 10 * s} 520" stroke="#5B4A3E" stroke-width="${f1(26 * s)}" stroke-linecap="round" fill="none"/>
              <g fill="#5E9C5A">${cano}</g><g fill="#7DB56C" fill-opacity=".7">${cano.replace(/cy="([\d.]+)"/g, (m, y) => `cy="${f1(+y - 14 * s)}"`).replace(/rx="([\d.]+)" ry="([\d.]+)"/g, (m, a, b) => `rx="${f1(a * .7)}" ry="${f1(b * .6)}"`)}</g>`
          }
          let fence = ''
          for (let x = -c.m; x < c.w + c.m; x += 34) fence += `M${x} 712v44`
          return `<rect x="${-c.m}" y="740" width="${c.w + 2 * c.m}" height="600" fill="#8DC27A"/><rect x="${-c.m}" y="740" width="${c.w + 2 * c.m}" height="14" fill="#6FA866"/>
            <path d="M${-c.m} 800H${c.w + c.m}" stroke="#E8DDB8" stroke-width="18" stroke-opacity=".75"/>
            <path d="${fence}M${-c.m} 716H${c.w + c.m}" stroke="${INK}" stroke-opacity=".3" stroke-width="3"/>
            ${tree(2850, .8)}${tree(4400, 1.15)}`
        },
        live: () => {
          /* students in pairs: two small figures side by side, school-white shirts, bags */
          const kid = (dx, h, col, bag) => `<g transform="translate(${dx} 0)"><circle cx="0" cy="${-h + 9}" r="9" fill="#3B2E2A"/><rect x="-10" y="${-h + 18}" width="20" height="${h * .42}" rx="6" fill="#F7F7F2" stroke="${INK}" stroke-width="1.5"/><rect x="-10" y="${-h + 18 + h * .42}" width="20" height="${h * .22}" rx="3" fill="${col}"/><g class="legs"><rect class="l1" x="-8" y="${-h * .28}" width="6" height="${h * .28}" rx="3" fill="#3B2E2A"/><rect class="l2" x="2" y="${-h * .28}" width="6" height="${h * .28}" rx="3" fill="#3B2E2A"/></g><rect x="${bag ? -17 : 8}" y="${-h + 22}" width="10" height="20" rx="4" fill="${bag ? TERRA : LAV}"/></g>`
          let s = ''
          const pairs = [[2300, 26, 1], [3100, 22, -1], [3900, 30, 1], [4700, 24, -1]]
          pairs.forEach(([x, v, d], i) => { s += `<g class="pair" data-x="${x}" data-v="${v * d}" data-k="${i}">${kid(0, 66, '#2D4E86', 1)}${kid(26, 60, '#2D4E86', 0)}</g>` })
          /* falling rain-tree leaves */
          for (let i = 0; i < 7; i++) s += `<ellipse class="leaf" data-k="${i}" rx="7" ry="3.5" fill="${i % 3 ? '#9DBE62' : '#D9B85A'}"/>`
          return s
        },
        tick(node, t, still) {
          const S = node.__s || (node.__s = { pairs: [...node.querySelectorAll('.pair')], leaves: [...node.querySelectorAll('.leaf')] })
          for (const g of S.pairs) {
            const v = +g.dataset.v, x = 2300 + (((+g.dataset.x - 2300 + t * v) % 2900) + 2900) % 2900
            g.setAttribute('transform', `translate(${f1(x)} 806) scale(${v < 0 ? -1 : 1} 1)`)
            const sw = still ? 0 : Math.sin(t * 7 + +g.dataset.k) * 4
            for (const l of g.querySelectorAll('.l1')) l.setAttribute('transform', `translate(0 0) skewX(${f1(sw * 3)})`)
            for (const l of g.querySelectorAll('.l2')) l.setAttribute('transform', `skewX(${f1(-sw * 3)})`)
          }
          for (const l of S.leaves) {   /* leaves drift down from the big rain tree, swaying, one at a time */
            const k = +l.dataset.k, f = (((still ? 14 : t) * .11 + k / S.leaves.length) % 1)
            const x = 4400 - 260 + k * 85 + Math.sin(f * 9 + k) * 30 + f * 60, y = 520 + f * 260
            l.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(Math.sin(f * 12 + k) * 50)})`)
            l.setAttribute('opacity', f1(Math.min(1, f * 6) * (1 - Math.pow(f, 6))))
          }
        },
      },
      { /* the school itself, at depth 1 */
        depth: 1,
        draw: c => {
          const R = c.rand
          let s = ''
          /* corridor: butter wall, mint dado, terracotta trim, doors with name plates, louvres, notice boards, columns */
          s += wall(CORR[0], CORR[1], EAVE_B, 770)
          s += upper(CORR[0], CORR[1] - 60) + eave(CORR[0], CORR[1])
          s += tubes(CORR[0] + 140, CORR[1] - 100, 400)
          for (const x of [120, 1480, 2240, 3080, 4060]) s += louvre(x, 520)
          for (const x of [1260, 3420]) s += door(x)
          s += door(2000, 200, 370, '#7B6CB8')
          s += board(2600, 506, 300, 190, R) + board(4400, 506, 360, 190, R)
          s += clock(1170, 520, 3, 30) + cooler(3700) + bin(560) + bin(4300)
          for (let x = -100; x < CORR[1] - 40; x += 820) s += column(x)
          s += `<rect x="${CORR[1] - 60}" y="${EAVE}" width="60" height="${FLOOR - EAVE}" fill="#E4D6B8" ${O}/>`
          s += terrazzo(CORR[0], CORR[1], R, '#D8C7AE')
          /* covered walkway: open sides, slim posts, a blue-grey canopy, a concrete path with a drain */
          s += `<path d="M${WALK[0]} ${EAVE + 12}H${WALK[1]}V${EAVE + 40}H${WALK[0]}Z" fill="#6E7FA3" ${O}/><path d="M${WALK[0]} ${EAVE + 40}H${WALK[1]}" stroke="#fff" stroke-opacity=".3" stroke-width="4" transform="translate(0 -8)"/>`
          for (let x = WALK[0] + 120; x < WALK[1] - 40; x += 560) s += `<rect x="${x}" y="${EAVE + 40}" width="18" height="${FLOOR - EAVE - 40}" fill="#6E7FA3" ${O}/>`
          s += `<rect x="${WALK[0]}" y="${FLOOR}" width="${WALK[1] - WALK[0]}" height="440" fill="#CBBFAA"/>`
          for (let x = WALK[0]; x < WALK[1]; x += 220) s += `<path d="M${x} ${FLOOR}L${x - 240} 1340" stroke="${INK}" stroke-opacity=".1" stroke-width="2"/>`
          s += `<rect x="${WALK[0]}" y="${FLOOR - 4}" width="${WALK[1] - WALK[0]}" height="14" fill="#8F8676" ${O}/>`
          /* student-services wing: lavender wall, plain on purpose (slide 7 hangs its own doors here) */
          s += wall(WING[0], WING[1], EAVE_B, 790, '#D9D6F2', '#9C95D6')
          s += upper(WING[0], WING[1], '#DCD6EE', LAV) + eave(WING[0], WING[1], '#D3C8B4', LAV)
          s += tubes(WING[0] + 160, WING[1] - 100, 460)
          s += `<rect x="${WING[0]}" y="${EAVE}" width="50" height="${FLOOR - EAVE}" fill="#E4D6B8" ${O}/>`
          s += terrazzo(WING[0], WING[1], R, '#D3C6B4')
          /* canteen: stalls with signboards, steel counters, round tables, the drinks stall with iced Milo cups */
          s += wall(CANT[0], CANT[1], EAVE_B, 900, '#F1CFA0', '#E9B98A')
          s += upper(CANT[0], CANT[1], '#E6CFA6', TERRA) + eave(CANT[0], CANT[1], '#CDBB9C', TERRA) + tubes(CANT[0] + 200, CANT[1] - 100, 470)
          let k = 0
          for (let x = CANT[0] + 80; x < CANT[1] - 400; x += 470) s += stall(x, 420, k++)
          s += cups(13030, 6) + clock(12980, 500, 5, 45)
          for (let x = CANT[0] + 40; x < CANT[1]; x += 940) s += column(x, EAVE_B, FLOOR, '#E7D5B5')
          for (const x of [10900, 11800, 12700, 13600]) s += table(x)
          s += terrazzo(CANT[0], CANT[1], R, '#CDBDA6')
          s += `<rect x="${CANT[0]}" y="${EAVE}" width="40" height="${FLOOR - EAVE}" fill="#E4D6B8" ${O}/>`
          return s
        },
        live: () => {
          /* ceiling fans under the corridor and canteen eaves, seen from the side: a rod, a hub, three blades in perspective */
          const fan = (x, k) => `<g transform="translate(${x} ${EAVE_B})"><rect x="-3" y="0" width="6" height="40" fill="${INK}"/><g transform="translate(0 44) scale(1 .2)"><g class="blades" data-k="${k}">${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0 -8C40 -14 100 -12 118 0C100 12 40 14 0 8Z" fill="#E9E4DA" stroke="${INK}" stroke-width="10"/>`).join('')}</g></g><ellipse cx="0" cy="46" rx="16" ry="10" fill="#C9CED6" stroke="${INK}" stroke-width="3"/></g>`
          let s = ''
          ;[[500, 0], [1720, 1], [2900, 2], [4180, 3], [8900, 4], [9800, 5], [11300, 6], [12250, 7], [13200, 8]].forEach(([x, k]) => { s += fan(x, k) })
          /* two mynahs: one on the walkway, one under a canteen table */
          const mynah = (x, k) => `<g class="mynah" data-x="${x}" data-k="${k}"><g class="mb"><ellipse cx="0" cy="-18" rx="20" ry="14" fill="#3A2F2C"/><circle cx="16" cy="-32" r="10" fill="#2A2220"/><path d="M24 -33l12 3 -12 4z" fill="#F2C94C"/><circle cx="18" cy="-34" r="3.6" fill="#F2C94C"/><path d="M-6 -24q-10 6 -2 12" stroke="#fff" stroke-width="4" fill="none"/><path d="M-18 -20l-14 6 14 2z" fill="#2A2220"/><path d="M-2 -5v8M6 -5v8" stroke="#F2C94C" stroke-width="3"/></g></g>`
          s += mynah(6260, 0) + mynah(11620, 1)
          return s
        },
        tick(node, t, still) {
          const S = node.__s || (node.__s = { fans: [...node.querySelectorAll('.blades')], birds: [...node.querySelectorAll('.mynah')] })
          for (const b of S.fans) { const k = +b.dataset.k, v = k === 2 ? 140 : 300 + k * 13; b.setAttribute('transform', `rotate(${f1((t * v + k * 40) % 360)})`) }   /* one fan always turns slower */
          for (const g of S.birds) {   /* hop, hop, peck, rest: a 6 s rhythm, each bird out of step */
            const k = +g.dataset.k, T = ((still ? 3.2 : t) + k * 2.7) % 6, x0 = +g.dataset.x
            let dx = 0, dy = 0, rot = 0
            if (T < .3) { dx = T / .3 * 22; dy = -Math.sin(T / .3 * Math.PI) * 16 }
            else if (T < .6) { dx = 22 + (T - .3) / .3 * 22; dy = -Math.sin((T - .3) / .3 * Math.PI) * 16 }
            else { dx = 44; if (T > 1.4 && T < 1.8) rot = Math.sin((T - 1.4) / .4 * Math.PI) * 26 }
            const cyc = Math.floor((((still ? 3.2 : t) + k * 2.7) / 6)) % 4, dir = cyc < 2 ? 1 : -1, base = cyc < 2 ? cyc * 44 : (4 - cyc) * 44
            g.setAttribute('transform', `translate(${f1(x0 + base + dir * dx)} ${f1(FLOOR + 4 + dy)}) scale(${dir} 1)`)
            g.firstChild.setAttribute('transform', `rotate(${f1(rot)} 14 -20)`)
          }
        },
      },
      { /* the hour's light on the buildings: multiplied below the headline zone, so the sky keeps its own colour */
        depth: 0,
        live: () => `<rect class="tint" x="-480" y="318" width="2880" height="1044" style="mix-blend-mode:multiply"/>`,
        tick(node, t, still, cam, p) {
          if (node.__p === p) return
          node.__p = p
          const r = node.__r || (node.__r = node.querySelector('.tint')), [col, a] = tintAt(p)
          r.setAttribute('fill', col); r.setAttribute('fill-opacity', f1(a))
        },
      },
      { /* dusk: the canteen lights come on (tubes glow, pools of light on the wall and floor, stall counters lit) */
        depth: 1,
        live: () => {
          let s = `<defs><radialGradient id="cl-pool"><stop offset="0" stop-color="#FFF4C8" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs><g class="lamps" opacity="0">`
          for (let x = CANT[0] + 200; x < CANT[1] - 100; x += 470) s += `<ellipse cx="${x + 60}" cy="${EAVE_B + 160}" rx="230" ry="190" fill="url(#cl-pool)"/><rect x="${x}" y="${EAVE_B + 4}" width="120" height="10" rx="5" fill="#FFFDF0" stroke="${INK}" stroke-width="2"/>`
          for (let x = CANT[0] + 80; x < CANT[1] - 400; x += 470) s += `<rect x="${x + 16}" y="600" width="388" height="100" rx="6" fill="#FFD98A" fill-opacity=".55"/>`
          return s + `<ellipse cx="12000" cy="1000" rx="1600" ry="90" fill="url(#cl-pool)" opacity=".5"/></g>`
        },
        tick(node, t, still, cam, p) {
          if (node.__p === p) return
          node.__p = p
          ;(node.__l || (node.__l = node.querySelector('.lamps'))).setAttribute('opacity', f1(clamp((p - .72) / .2)))
        },
      },
    ],
  })
})()
