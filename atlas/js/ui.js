// 小工具：安全模板、图标、存储、复制、天色
const RAW = Symbol()
export const raw = s => ({ [RAW]: s })
const put = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(put).join('') : v[RAW] !== undefined ? v[RAW]
  : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
/** html`<b>${不可信文字}</b>`，插值一律转义，嵌套的 html`` 除外 */
export const html = (s, ...v) => raw(s.reduce((a, t, i) => a + put(v[i - 1]) + t))
export const set = (el, h) => { el.innerHTML = put(h) }
export const $ = q => document.querySelector(q)

const P = {
  house: 'M3 11 12 4l9 7M6 9v11h12V9M10 20v-6h4v6', star: 'm12 3 2.6 6 6.4.6-4.8 4.3 1.4 6.4L12 17l-5.6 3.3 1.4-6.4L3 9.6 9.4 9z',
  cube: 'm12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', shop: 'M4 10v10h16V10M3 9l2-5h14l2 5zM9 20v-6h6v6',
  pin: 'M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', portal: 'M5 21V3h14v18zM9 21V7h6v14',
  flag: 'M6 21V4h12l-3 4 3 4H6', layers: 'm12 4 9 5-9 5-9-5zM3 14l9 5 9-5', ruler: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2',
  dice: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01', photo: 'M4 5h16v14H4zM4 16l4.500-4.500 3.500 3.500 2.500-2.500L20 17M15.500 9h.01', camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  more: 'M5 12h.01M12 12h.01M19 12h.01', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', link: 'M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1-1',
  chat: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12.500h5',
  route: 'M6 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M18 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M8.500 18.500H16a3.500 3.500 0 0 0 0-7H8a3.500 3.500 0 0 1 0-7h7.500', x: 'M6 6l12 12M18 6 6 18', swap: 'M7 4v15m-4-4 4 4 4-4M17 20V5m-4 4 4-4 4 4', back: 'M15 5l-7 7 7 7',
  check: 'm5 12.5 4.500 4.500L19 7.500', chev: 'm6 9.500 6 6 6-6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4.500 4.500', arrow: 'M4 12h15m-6-6 6 6-6 6', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', next: 'm9 5 7 7-7 7', target: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14M12 2v5M12 17v5M2 12h5M17 12h5',
}
export const icon = (k, s = 20) => raw(`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || P.pin}"/></svg>`)

export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('nc:' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('nc:' + k, JSON.stringify(v)) } catch { /* 隐私模式下不保存 */ } },
}
let timer
export function toast(s) { const t = $('#toast'); t.textContent = s; t.className = 'on'; clearTimeout(timer); timer = setTimeout(() => { t.className = '' }, 2600) }

/** 站点是 HTTP，navigator.clipboard 不可用，退回到选区复制。返回是否成功 */
export async function copy(s) {
  let ok = false
  if (navigator.clipboard && window.isSecureContext) ok = await navigator.clipboard.writeText(s).then(() => true, () => false)
  if (!ok) {
    const t = document.createElement('textarea'), was = document.activeElement
    t.value = s; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:-99px;font-size:16px'
    document.body.append(t); t.select(); t.setSelectionRange(0, s.length)
    try { ok = document.execCommand('copy') } catch { /* 下面会给手动复制 */ }
    t.remove(); was?.focus?.({ preventScroll: true })
  }
  return ok
}
/** 分段选择：同一块玻璃底在选项间滑动，按钮本身不重建 */
export function seg(el, items, now) {
  const sig = items.map(i => i.k + i.t).join('|')
  if (el.dataset.sig !== sig) { set(el, html`<i class="thumb"></i>${items.map(i => html`<button data-act="${i.act}" data-k="${i.k}"${raw(i.role ? ` role="${i.role}"` : '')}>${i.t}<sup hidden></sup></button>`)}`); el.dataset.sig = sig; el.dataset.fresh = '1' }
  const btns = [...el.querySelectorAll('button')]
  btns.forEach((b, i) => { const on = items[i].k === now; b.setAttribute(items[i].role ? 'aria-selected' : 'aria-pressed', on); const s = b.lastChild; s.hidden = !items[i].n; s.textContent = items[i].n || '' })
  slide(el)
}
export function slide(el) {
  const b = el.querySelector('[aria-selected=true],[aria-pressed=true]'), t = el.querySelector('.thumb')
  if (!t) return
  t.style.opacity = b ? 1 : 0
  if (!b || !b.offsetWidth) return
  const x = b.offsetLeft, w = b.offsetWidth, all = [...el.querySelectorAll('button')], i = all.indexOf(b), was = +(el.dataset.at ?? i), fresh = el.dataset.fresh
  if ((el.id === 'worlds' || el.id === 'angle') && (fresh || i !== was) && el.scrollWidth > el.clientWidth) el.scrollLeft = x - (el.clientWidth - w) / 2
  if (!fresh && i === was && t.dataset.x === x + ',' + w) return
  const now = getComputedStyle(t), x0 = new DOMMatrix(now.transform).m41, w0 = parseFloat(now.width)
  t.dataset.x = x + ',' + w; el.dataset.at = i; delete el.dataset.fresh; el.edge?.cancel()
  const near = Math.abs(i - was) === 1 && !fresh && w0 && !matchMedia('(prefers-reduced-motion:reduce)').matches
  if (fresh || near) t.style.transition = 'none'
  t.style.width = w + 'px'; t.style.transform = `translateX(${x}px)`
  if (fresh || near) { t.offsetWidth; t.style.transition = '' }
  if (!near) return
  // 相邻切换：前缘先到，后缘晚 40 ms，途中略微拉长。跨得远就直接滑过去
  const ease = v => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3.2, right = x > x0, n = 14, ms = 340
  el.edge = t.animate(Array.from({ length: n + 1 }, (_, k) => {
    const at = k / n * ms, lead = ease(at / 300), tail = ease((at - 40) / 300), l = x0 + (x - x0) * (right ? tail : lead), r = x0 + w0 + (x + w - x0 - w0) * (right ? lead : tail)
    const long = r - l - Math.max(w0, w) - 8, cut = Math.max(0, long); return { transform: `translateX(${right ? l + cut : l}px)`, width: r - l - cut + 'px' }
  }), { duration: ms })
}
export const num = n => Math.round(n).toLocaleString('en-US')
export const heading = (a, b) => ['东', '东南', '南', '西南', '西', '西北', '北', '东北'][(Math.round(Math.atan2(b.z - a.z, b.x - a.x) / (Math.PI / 4)) + 8) % 8]

// 天色：0 = 06:00，一天 24000 刻。游戏一分钟现实不到一秒，时刻只报到半小时，约 25 秒变一次
const SKY = [[0, '#e9a26b', '#7fa9d8'], [1500, '#a9d2f2', '#4f93dc'], [10500, '#a9d2f2', '#4f93dc'], [12200, '#f0894f', '#5b6fae'], [13600, '#2b2f57', '#101531'], [22300, '#2b2f57', '#101531'], [24000, '#e9a26b', '#7fa9d8']]
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
export function sky(ticks) {
  const t = ((ticks % 24000) + 24000) % 24000, i = SKY.findIndex(s => s[0] > t), a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0])
  const m = Math.floor((t + 6000) % 24000 / 500) * 30, isDay = t < 12786 || t >= 23216
  const arc = isDay ? ((t + 784) % 24000) / 13570 : (t - 12786) / 10430
  return { low: mix(a[1], b[1], k), high: mix(a[2], b[2], k), isDay, arc: Math.min(1, Math.max(0, arc)),
    clock: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }
}
