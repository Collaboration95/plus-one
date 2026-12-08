/* Pango comic helpers: the SFX burst (the deck's one emphasis device) is a jagged star fitted behind the word. */
(() => {
  const NS = 'http://www.w3.org/2000/svg'
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  function burst(el, seed) {
    el.querySelector(':scope>svg.bst')?.remove()
    const w = el.offsetWidth, h = el.offsetHeight; if (!w) return
    const R = rng(seed * 31 + 7), padX = 18, padY = 22, rx = w / 2 + padX, ry = h / 2 + padY, n = 16, pts = []
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, out = i % 2 === 0, k = out ? 1 + R() * .12 : .74 + R() * .06
      pts.push([(rx + 14) * k * Math.cos(a), (ry + 10) * k * Math.sin(a)])
    }
    const W = (rx + 40) * 2, H = (ry + 30) * 2
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'bst'); s.setAttribute('aria-hidden', 'true')
    s.setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`); s.setAttribute('width', W); s.setAttribute('height', H)
    s.style.left = (w / 2 - W / 2) + 'px'; s.style.top = (h / 2 - H / 2 + 4) + 'px'
    const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', pts.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '))
    s.appendChild(p); el.appendChild(s)
  }
  const all = () => document.querySelectorAll('.burst').forEach((b, i) => burst(b, i + 1))
  window.Comic = { burst: all }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all()
  document.fonts?.ready.then(all)
})()
