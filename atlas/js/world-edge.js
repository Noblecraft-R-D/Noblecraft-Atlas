import { breeze } from './edge-wind.js'

const L = window.L
const clamp = x => Math.max(0, Math.min(1, x))
function soft(x) { x = clamp(x); return x * x * (3 - 2 * x) }

// 世界的正方形在两个视角下投影不同。直接用 Dynmap 的投影矩阵算出每条边的法向与垂距。
function geometry(map, proj, span, flat) {
  const { x: w, y: h } = map.getSize(), z = map.getZoom()
  if (!w || !h) return null
  const off = map._getMapPanePos()
  const origin = map.project(proj.toLatLng({ x: 0, y: 64, z: 0 })).subtract(map.getPixelOrigin()).add(off)
  const scale = map.getZoomScale(z, 0) / proj.k, W = proj.w
  const ax = W[0] * scale, ay = -W[3] * scale, bx = W[2] * scale, by = -W[5] * scale
  const da = Math.hypot(bx, by), db = Math.hypot(ax, ay), area = Math.abs(ax * by - bx * ay)
  if (!area) return null
  const nx = by / da, ny = -bx / da, mx = -ay / db, my = ax / db
  const ha = area * span / da, hb = area * span / db
  const far = clamp(1 - Math.log2(Math.max(1, Math.min(ha, hb)) / 400) / 4)
  const width = Math.max(8, Math.min(Math.min(ha, hb) * .142, 89 * (.68 + .32 * far)))
  const distance = (x, y) => Math.max(Math.abs(nx * (x - origin.x) + ny * (y - origin.y)) - ha,
    Math.abs(mx * (x - origin.x) + my * (y - origin.y)) - hb)
  const outer = Math.max(distance(0, 0), distance(w, 0), distance(0, h), distance(w, h))
  if (outer < -width - 3) return null
  // 风纹完全在地形外侧。镜头只碰到渐隐带或完全移到远处时，保持静态底色即可。
  const wind = outer > 0 && distance(w / 2, h / 2) < Math.hypot(w, h) / 2 + 110
  const windScale = Math.min(1, Math.min(ha, hb) / 300)
  return { w, h, z, off, origin, nx, ny, mx, my, ha, hb, far, width, flat, wind, windScale }
}

// 夜幕 A 的固定渐隐，只有视野变化时才重画。按原来的采样间距由浏览器平滑放大。
function shade(canvas, f, pixels) {
  const { w, h, z, flat, width, origin, nx, ny, mx, my, ha, hb } = f
  const step = document.body.classList.contains('zooming') ? 5 : w * h > 2800000 ? 4 : 3
  const sw = Math.ceil(w / step), sh = Math.ceil(h / step)
  const g = canvas.getContext('2d')
  if (canvas.width !== sw || canvas.height !== sh) { canvas.width = sw; canvas.height = sh }
  if (pixels?.width !== sw || pixels.height !== sh) pixels = g.createImageData(sw, sh)
  const data = pixels.data, perX = w / sw, perY = h / sh
  const allowance = flat ? 0 : Math.min(180, Math.max(0, 2 ** z * 2.65 - 5))
  const intensity = flat ? 1 : .99 - .33 * soft((z - 1.8) / 3.5)
  for (let j = 0, at = 0; j < sh; j++) {
    const y = (j + .5) * perY - origin.y
    let u = nx * (perX * .5 - origin.x) + ny * y, v = mx * (perX * .5 - origin.x) + my * y
    for (let i = 0; i < sw; i++, at += 4, u += nx * perX, v += mx * perX) {
      const dist = Math.max(Math.abs(u) - ha, Math.abs(v) - hb)
      if (dist < -width) { data[at + 3] = 0; continue }
      const a = soft(1 + dist / width), k = soft((dist + 6) / (12 + allowance))
      const band = 1 - soft((dist + width * .20) / 140)
      data[at] = 13 + band * 9
      data[at + 1] = 18 + band * 14
      data[at + 2] = 26 + band * 16
      data[at + 3] = 255 * (a * intensity + (1 - a * intensity) * k)
    }
  }
  g.putImageData(pixels, 0, 0)
  return pixels
}

export function worldEdge(map, reduced, limits = {}) {
  const container = map.getContainer()
  if (!Object.keys(limits).length) return
  const pane = map.getPane('mapPane')
  let span, proj, flat, view, mask, wind, pixels, frame, raf = 0, last = 0, time = .32
  function drawWind() {
    const { w, h } = frame, ctx = wind.getContext('2d')
    ctx.setTransform(wind.width / w, 0, 0, wind.height / h, 0, 0)
    ctx.clearRect(0, 0, w, h)
    // 在远景下按投影大小缩短风纹。
    const { windScale: k, origin, ha, hb } = frame
    if (k === 1) return breeze(ctx, frame, time)
    ctx.scale(k, k)
    breeze(ctx, { ...frame, w: w/k, h: h/k, origin: origin.divideBy(k), ha: ha/k, hb: hb/k }, time)
  }
  function tick(now) {
    if (!last) last = now
    if (now - last >= 40) {
      time += Math.min(now - last, 100) / 1000
      last = now
      drawWind()
    }
    raf = requestAnimationFrame(tick)
  }
  function schedule() {
    if (!frame?.wind || reduced.matches || document.hidden) {
      cancelAnimationFrame(raf)
      raf = last = 0
    } else if (!raf) raf = requestAnimationFrame(tick)
  }
  function place() {
    frame = proj && geometry(map, proj, span, flat)
    container.classList.toggle('edge-visible', !!frame)
    if (!frame) {
      if (view) view.hidden = true
      schedule()
      return
    }
    if (!view) {
      view = L.DomUtil.create('div', 'world-edge', pane)
      view.setAttribute('aria-hidden', 'true')
      mask = L.DomUtil.create('canvas', 'edge-fade', view)
      wind = L.DomUtil.create('canvas', 'edge-wind', view)
    }
    const { off, w, h } = frame
    view.hidden = false
    L.DomUtil.setPosition(view, L.point(-off.x, -off.y))
    view.style.width = w + 'px'
    view.style.height = h + 'px'
    pixels = shade(mask, frame, pixels)
    wind.hidden = !frame.wind
    if (frame.wind) {
      const scale = Math.min(1.6, devicePixelRatio)
      if (wind.width !== Math.ceil(w * scale)) wind.width = Math.ceil(w * scale)
      if (wind.height !== Math.ceil(h * scale)) wind.height = Math.ceil(h * scale)
      drawWind()
    }
    schedule()
  }
  map.on('move moveend resize', place)
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', schedule)
  map.once('unload', () => {
    frame = null
    schedule()
    map.off('move moveend resize', place)
    document.removeEventListener('visibilitychange', schedule)
    reduced.removeEventListener('change', schedule)
  })
  return {
    // 和旧世界的瓦片一起淡出，避免过渡时短暂露出黑色台阶。
    freeze(inner) {
      if (!frame) return
      inner.append(view)
      frame = view = mask = wind = proj = null
      schedule()
    },
    use(world, projection, isFlat) {
      span = Object.hasOwn(limits, world) ? Number(limits[world]) : 0
      proj = span > 0 ? projection : null
      flat = isFlat
      place()
    },
  }
}
