// 玻璃材质：边缘折射（仅 Chromium）、指针高光，以及卡顿时自动降级
import { store } from './ui.js'
const root = document.documentElement
const chromium = /Chrome\/\d+/.test(navigator.userAgent) && matchMedia('(hover:hover)').matches
const LEVELS = ['low', 'lite', 'full']
let want = store.get('fx', 'auto'), auto = store.get('fx-auto', 'full')
const defs = document.body.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute'

/** 圆角矩形玻璃的位移图：越靠边弯得越厉害，中间保持平整 */
function bend(w, h, r, rim) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'), img = g.createImageData(w, h)
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), inside = -(len + Math.min(Math.max(qx, qy), 0) - r)
    const k = Math.max(0, 1 - inside / rim) ** 2.2
    const nx = len ? ox / len * Math.sign(px) : qx > qy ? Math.sign(px) : 0, ny = len ? oy / len * Math.sign(py) : qx > qy ? 0 : Math.sign(py)
    img.data[i] = 128 - nx * k * 127; img.data[i + 1] = 128 - ny * k * 127; img.data[i + 2] = 128; img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0); return c.toDataURL()
}
const lenses = new Map()
let n = 0
export function lens(el, rim = 14) {
  const id = 'lens' + n++, make = () => {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return
    const r = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, w / 2, h / 2)
    document.getElementById(id)?.remove()
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feImage href="${bend(w, h, r, rim)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="b" in2="m" scale="${rim * 2.6}" xChannelSelector="R" yChannelSelector="G"/></filter>`)
    el.style.setProperty('--lens', `url(#${id})`)
  }
  lenses.set(el, make)
  let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (root.dataset.fx === 'full') make() }, 120) }).observe(el)
}
export const fx = {
  get want() { return want },
  get level() { return root.dataset.fx },
  set(k) { want = k; store.set('fx', k); if (k === 'auto') { auto = 'full'; store.set('fx-auto', auto) } paint() },
}
function paint() {
  let l = want === 'auto' ? auto : want
  if (l === 'full' && !chromium) l = 'lite'
  root.dataset.fx = l
  if (l === 'full') lenses.forEach(f => f())
}
paint()

/** 地图运动时量帧时间。连续几次明显卡顿就降一级，只在“自动”下生效 */
let bad = 0
export function watch(moving) {
  let last = 0, list = [], raf = 0
  const tick = t => {
    if (last) list.push(t - last)
    last = t
    if (moving()) { raf = requestAnimationFrame(tick); return }
    raf = 0; last = 0
    if (list.length > 20) {
      const slow = list.sort((a, b) => a - b)[Math.floor(list.length * 0.7)] > 27
      bad = slow ? bad + 1 : Math.max(0, bad - 1)
      if (bad > 2 && want === 'auto' && auto !== 'low') { bad = 0; auto = LEVELS[LEVELS.indexOf(root.dataset.fx) - 1] || 'low'; store.set('fx-auto', auto); paint() }
    }
    list = []
  }
  return () => { raf ||= requestAnimationFrame(tick) }
}

// 桌面端：高光轻微跟随指针，只更新指针附近的那块玻璃
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let raf = 0, e0
  addEventListener('pointermove', e => {
    e0 = e; raf ||= requestAnimationFrame(() => {
      raf = 0; if (root.dataset.fx === 'low') return
      for (const el of document.querySelectorAll('.glass')) {
        const r = el.getBoundingClientRect(), near = e0.clientX > r.left - 60 && e0.clientX < r.right + 60 && e0.clientY > r.top - 60 && e0.clientY < r.bottom + 60
        if (near) { el.style.setProperty('--mx', e0.clientX - r.left + 'px'); el.style.setProperty('--my', e0.clientY - r.top + 'px') }
        if (near !== (el.dataset.lit === '1')) el.dataset.lit = near ? '1' : ''
      }
    })
  }, { passive: true })
}
