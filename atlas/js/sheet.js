// 手机底部面板：收起、半开、全开三档。拖动跟手，松手按速度落位，中途可以再抓住
export function sheet(panel, body, { mobile, change }) {
  const s = { at: 'peek' }, css = document.documentElement.style
  const safe = () => parseFloat(getComputedStyle(panel).getPropertyValue('--safe')) || 0
  s.height = (at = s.at) => at === 'peek' ? 158 + safe() : at === 'half' ? Math.round(Math.min(innerHeight * 0.52, 440)) : innerHeight - 68
  const apply = () => { css.setProperty('--sheet', s.height() + 'px'); css.setProperty('--pull', s.at === 'peek' ? 0 : 1); panel.style.transform = ''; document.body.dataset.sheet = s.at }
  s.set = at => { const was = s.at; s.at = at; panel.classList.remove('drag'); apply(); if (was !== at) change?.(at) }
  s.open = () => { if (s.at === 'peek') s.set('half') }
  apply(); addEventListener('resize', apply)

  let d = null
  const shown = () => innerHeight - panel.getBoundingClientRect().top
  panel.addEventListener('touchstart', e => {
    if (!mobile() || e.touches.length > 1) { d = null; return }
    const t = e.touches[0]
    d = { x: t.clientX, y: t.clientY, h: shown(), body: !!e.target.closest('#body'), mode: '', log: [[t.clientY, e.timeStamp]] }
  }, { passive: true })
  panel.addEventListener('touchmove', e => {
    if (!d) return
    const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y
    if (!d.mode) {
      if (Math.hypot(dx, dy) < 5) return
      d.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'none' : d.body && s.at === 'full' && (dy < 0 || body.scrollTop > 0) ? 'none' : 'drag'
      if (d.mode === 'drag') panel.classList.add('drag')
    }
    if (d.mode !== 'drag') return
    if (e.cancelable) e.preventDefault()
    const top = s.height('full'); let h = d.h - dy
    if (h > top) h = top + (h - top) * 0.12
    css.setProperty('--pull', Math.max(0, Math.min(1, (h - s.height('peek')) / (s.height('half') - s.height('peek')))).toFixed(3))
    panel.style.transform = `translateY(${panel.offsetHeight - Math.max(60, h)}px)`
    d.log.push([t.clientY, e.timeStamp]); if (d.log.length > 5) d.log.shift()
  }, { passive: false })
  const drop = () => {
    if (d?.mode !== 'drag') { d = null; return }
    const [a, b] = [d.log[0], d.log.at(-1)], v = (a[0] - b[0]) / Math.max(1, b[1] - a[1]), end = shown() + v * 180; d = null
    s.set(['peek', 'half', 'full'].reduce((m, k) => Math.abs(s.height(k) - end) < Math.abs(s.height(m) - end) ? k : m))
  }
  panel.addEventListener('touchend', drop); panel.addEventListener('touchcancel', drop)
  return s
}
