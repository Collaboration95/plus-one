/* The desk: shared ink filter for rubber stamps, and ambient life on ONE clock on every slide.
   - a classroom ceiling fan above the desk: its soft three-blade shadow turns slowly in the top-right corner
   - the afternoon sun patch from a window, lower each slide (3:30 pm → dusk), static per slide
   - a rain-tree leaf that drifts across the desk once every 47 s, never twice on screen */
;(() => {
  const defs = document.createElement('div')
  defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ink-rough" x="-10%" y="-20%" width="120%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="11" result="h"/>
    <feColorMatrix in="h" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 6.4" result="ha"/>
    <feComposite in="d" in2="ha" operator="in"/></filter></svg>`
  document.body.prepend(defs.firstElementChild)
  const FAN = `<svg viewBox="-300 -300 600 600" width="1100" height="1100"><defs><filter id="fan-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>
    <g filter="url(#fan-blur)" fill="#12030f">${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0-20C60-40 250-60 270-20 280 10 220 30 0 20Z"/>`).join('')}<circle r="34"/></g></svg>`
  const LEAF = `<svg viewBox="-30 -16 60 32" width="64" height="34"><path d="M-28 0C-14-16 14-16 28 0-14 16-14 16-28 0Z" fill="#5E7F3A"/><path d="M-26 0H26" stroke="#3F5A26" stroke-width="2"/></svg>`
  const slides = [...document.querySelectorAll('section.slide')]
  slides.forEach((s, i) => {
    if (s.classList.contains('appendix')) return
    const k = i / Math.max(1, slides.length - 2)
    const a = document.createElement('div'); a.className = 'amb'; a.setAttribute('aria-hidden', 'true')
    a.innerHTML = `<i class="sun" style="--k:${k.toFixed(3)}"></i><div class="fan">${FAN}</div><div class="leaf">${LEAF}</div>`
    s.prepend(a)
    const fan = a.querySelector('.fan'), leaf = a.querySelector('.leaf')
    Deck.clock(a, (t, _, still) => {
      fan.style.transform = `rotate(${(t * 38) % 360}deg)`
      const P = 47, u = ((t + i * 5.3) % P) / 9   /* a 9 s fall inside every 47 s */
      if (still || u > 1) { leaf.style.opacity = 0; return }
      const x = 1980 - u * 1500, y = -60 + u * 520 + Math.sin(u * 9) * 40
      leaf.style.opacity = Math.min(1, u * 8, (1 - u) * 8) * .75
      leaf.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(u * 7) * 50 + u * 200}deg)`
    }, { printT: 6 })
  })
})()
