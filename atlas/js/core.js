// Dynmap 坐标、瓦片和标记的读取规则
const L = window.L
// 配置、动态更新和瓦片都相对 Dynmap 根目录，兼容首页与 /atlas/ 两种入口。
export const BASE = new URL('../../', import.meta.url).href
export const plain = s => String(s ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&(lt|gt|quot|amp|nbsp|#39);/g, (_, k) => ({ lt: '<', gt: '>', quot: '"', amp: '&', nbsp: ' ', '#39': "'" })[k]).trim()

export class Projection {
  constructor(map) { this.w = map.worldtomap; this.m = map.maptoworld; this.k = 2 ** map.mapzoomout; this.size = 128 << (map.tilescale || 0) }
  toLatLng({ x, y, z }) {
    const w = this.w
    return L.latLng(-(this.size - (w[3] * x + w[4] * y + w[5] * z)) / this.k, (w[0] * x + w[1] * y + w[2] * z) / this.k)
  }
  toWorld(ll, y) {
    const m = this.m, lat = this.size + ll.lat * this.k, lng = ll.lng * this.k
    return { x: m[0] * lng + m[1] * lat + m[2] * y, y, z: m[6] * lng + m[7] * lat + m[8] * y }
  }
}

export function tileName(map, c) {
  const d = Math.max(0, map.mapzoomout - c.z), k = 2 ** d, x = c.x * k, y = -c.y * k
  return `${map.prefix}/${x >> 5}_${y >> 5}/${'z'.repeat(d)}${d ? '_' : ''}${x}_${y}.${map['image-format'] || 'png'}`
}
export function parseTile(name) {
  const m = /^(.+?)\/-?\d+_-?\d+\/(?:(z+)_)?(-?\d+)_(-?\d+)\.\w+$/.exec(name)
  return m && { prefix: m[1], depth: m[2]?.length || 0, x: +m[3], y: +m[4] }
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

/** under 为真时只取低清瓦片垫底：飞行、快速拖动和慢网时先看到轮廓，不露黑底 */
export const TileLayer = L.TileLayer.extend({
  initialize(world, map, under = false) {
    this.under = under
    this.src = map; this.dir = `${BASE}tiles/${encodeURIComponent(world.name)}/`; this.stamps = new Map()
    // 航线全览和返程在零级以下仍需显示底图。地图自身的最小缩放独立控制。
    L.TileLayer.prototype.initialize.call(this, '', { tileSize: 128 << (map.tilescale || 0), minZoom: under ? -4 : 0, minNativeZoom: 0,
      maxNativeZoom: under ? 0 : map.mapzoomout, maxZoom: map.mapzoomout + map.mapzoomin, errorTileUrl: BLANK, keepBuffer: under ? 1 : 3, updateWhenZooming: under, className: under ? 'under' : '' })
  },
  getTileUrl(c) {
    const name = tileName(this.src, { ...c, z: this._getZoomForUrl() })
    const t = this.stamps.get(name)
    return this.dir + name + (t ? '?t=' + t : '')
  },
  _getTiledPixelBounds(c) { const b = L.TileLayer.prototype._getTiledPixelBounds.call(this, c); return this.under && this._map.getZoom() > this.options.maxNativeZoom + 0.8 ? L.bounds(b.min.subtract(b.getSize().divideBy(3)), b.max.add(b.getSize().divideBy(3))) : b },
  /** 飞行前先取目的地的瓦片，落地就是清晰的。返回取消函数 */
  warm(ll, zoom, size) {
    if (!this._map) return () => {}
    const map = this._map, z = Math.min(Math.round(zoom), this.src.mapzoomout), t = this.getTileSize().x, k = map.getZoomScale(zoom, z)
    const c = map.project(ll, z), h = size.divideBy(2 * k), a = c.subtract(h).divideBy(t).floor(), b = c.add(h).divideBy(t).floor(), imgs = []
    for (let y = a.y; y <= b.y; y++) for (let x = a.x; x <= b.x; x++) imgs.push({ x, y, d: Math.hypot(x + 0.5 - c.x / t, y + 0.5 - c.y / t) })
    if (imgs.length > 160) return () => {}
    const live = imgs.sort((p, q) => p.d - q.d).map(({ x, y }) => { const i = new Image(), n = tileName(this.src, { x, y, z }), s = this.stamps.get(n); i.src = this.dir + n + (s ? '?t=' + s : ''); return i })
    return () => { for (const i of live) if (!i.complete) i.src = BLANK }
  },
  /** 底图只用最粗的一级，十几张就能铺满屏幕。先把有地点的一带存进内存，飞到哪里都有画面垫着 */
  stock(points, near) {
    this.have = new Map(); this.want = []; this.busy = 0
    const seen = new Set(), at = this._cell(near)
    for (const c of points.map(p => this._cell(p))) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) seen.add(Math.floor(c.x) + x + ',' + (Math.floor(c.y) + y))
    this.want = [...seen].map(k => { const [x, y] = k.split(',').map(Number); return { x, y, z: 0, d: Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) } }).sort((p, q) => q.d - p.d)
    this._pull()
  },
  _cell(ll) { return this._map.project(ll, 0).divideBy(this.getTileSize().x) },
  /** 起飞时把沿途缺的底图排到最前面，先取终点一侧 */
  route(from, to, size) {
    if (!this._map || !this.have) return
    const a = this._cell(from), b = this._cell(to), n = Math.ceil(a.distanceTo(b)) + 1, w = Math.min(size.x / 256, n / 2) + 1, h = Math.min(size.y / 256, n / 2) + 1, add = new Map()
    for (let i = 0; i <= n; i++) { const cx = a.x + (b.x - a.x) * i / n, cy = a.y + (b.y - a.y) * i / n; for (let y = Math.floor(cy - h); y <= cy + h; y++) for (let x = Math.floor(cx - w); x <= cx + w; x++) add.set(x + ',' + y, { x, y, z: 0 }) }
    this.want.push(...add.values()); this._pull()
  },
  _pull() {
    while (this._map && this.busy < 8 && this.want.length) {
      const c = this.want.pop(), n = tileName(this.src, c); if (this.have.has(n)) continue
      const i = new Image(), s = this.stamps.get(n); this.have.set(n, i); this.busy++
      i.onload = i.onerror = () => { this.busy--; this._pull() }; i.src = this.dir + n + (s ? '?t=' + s : '')
    }
  },
  /** 飞行途中由底图垫着，不为一闪而过的级别取图；快落地时再铺终点那一级。goal 由外面给，没在飞时为空 */
  _update(c) {
    const g = !this.under && this._map ? this.goal?.() : null
    if (g != null) { const z = this._map.getZoom(); if (Math.abs(z - this._tileZoom) > 0.6 && Math.round(z) !== Math.round(g)) return }
    L.TileLayer.prototype._update.call(this, c)
  },
  /** 飞行拉远时清晰瓦片渐隐，交给底图。否则每缩小一半，浏览器就要把上百张瓦片重画一遍，画面会顿住 */
  veil() {
    const s = this._container?.style; if (!s) return
    const d = this.goal?.() != null ? this._tileZoom - this._map.getZoom() : 0, o = Math.max(0, Math.min(1, 1.9 - 2 * d))
    s.opacity = o < 1 ? o.toFixed(2) : ''; s.display = o ? '' : 'none'
  },
  /** 缩放途中让底图不再逐帧重画。只能在镜头够远时才锁：近处底图放大了几十倍，那时锁住会按放大后的尺寸占显存，
   *  拉远后撑爆显存，浏览器会丢掉界面上已画好的内容，浮层就闪成一整块白 */
  hold(on) { this._container?.classList.toggle('held', on && (this._container.classList.contains('held') || this._map.getZoom() < 1.8)) },
  /** 某处的清晰瓦片到了没有 */
  sharpAt(ll) { const z = this._tileZoom, c = this._map?.project(ll, z).unscaleBy(this.getTileSize()).floor(); return !!c && !!this._tiles[`${c.x}:${c.y}:${z}`]?.loaded },
  /** 某处附近底图的明暗，0 到 1。雪地上的地名要加深底衬 */
  bright(ll) {
    if (!this._map || !this.src) return null
    const c = this._cell(ll), x = Math.floor(c.x), y = Math.floor(c.y), i = this._tiles?.[`${x}:${y}:0`]?.el || this.have?.get(tileName(this.src, { x, y, z: 0 }))
    if (!i?.complete || !i.naturalWidth) return null
    this.pen ||= Object.assign(document.createElement('canvas'), { width: 12, height: 6 }).getContext('2d', { willReadFrequently: true })
    try { this.pen.clearRect(0, 0, 12, 6); this.pen.drawImage(i, (c.x - x) * i.naturalWidth - 3, (c.y - y) * i.naturalHeight - 3, 12, 6, 0, 0, 12, 6); const d = this.pen.getImageData(0, 0, 12, 6).data; let s = 0, n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { s += d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; n++ } return n ? s / n / 255 : null } catch { return null }
  },
  // 底图不做淡入，备好的瓦片当帧就能盖住空白
  _tileReady(...a) { const m = this._map, f = m?._fadeAnimated; if (m && this.under) m._fadeAnimated = false; L.TileLayer.prototype._tileReady.apply(this, a); if (m) m._fadeAnimated = f },
  // 屏幕缩放为 125%、150% 时相邻瓦片会露缝，略微放大盖住
  _initTile(el) { L.TileLayer.prototype._initTile.call(this, el); const s = this.getTileSize(); el.style.width = s.x + 0.7 + 'px'; el.style.height = s.y + 0.7 + 'px'; el.classList.toggle('sharp', this._tileZoom > this.src.mapzoomout) },
  refresh(name, stamp) {
    this.stamps.set(name, stamp)
    for (const { el, coords, current } of Object.values(this._tiles || {})) {
      if (current && tileName(this.src, { ...coords, z: this._getZoomForUrl() }) === name) el.src = this.getTileUrl(coords)
    }
  },
})

export const day = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }

/** 把 marker_世界.json 变成统一的地点、线和区域 */
export function readMarkers(world, json) {
  const out = { sets: [], places: [], lines: [], areas: [], circles: [] }
  for (const [id, s] of Object.entries(json.sets || {})) {
    const group = s.label || id
    const set = { id, group, hidden: !!s.hide, prio: s.layerprio || 0, count: 0 }
    const nums = (...a) => a.flat().every(Number.isFinite)
    for (const [key, m] of Object.entries(s.markers || {})) if (nums(m.x, m.y, m.z)) {
      out.places.push({ id: `${world}/${id}/${key}`, world, set: id, group, hidden: set.hidden, icon: m.icon, label: plain(m.label), desc: plain(m.desc), x: m.x, y: m.y, z: m.z })
      set.count++
    }
    const style = m => ({ color: /^#[\da-f]{6}$/i.test(m.color) ? m.color : '#e4002b', weight: +m.weight || 2, opacity: +m.opacity || 0.8,
      fill: /^#[\da-f]{6}$/i.test(m.fillcolor) ? m.fillcolor : '#e4002b', fillOpacity: +m.fillopacity || 0 })
    for (const m of Object.values(s.lines || {})) if (m.x?.length > 1 && nums(m.x, m.y, m.z)) { out.lines.push({ set: id, label: plain(m.label), x: m.x, y: m.y, z: m.z, ...style(m) }); set.count++ }
    for (const m of Object.values(s.areas || {})) if (m.x?.length > 1 && nums(m.x, m.z)) {
      const [x, z] = m.x.length === 2 ? [[m.x[0], m.x[1], m.x[1], m.x[0]], [m.z[0], m.z[0], m.z[1], m.z[1]]] : [m.x, m.z]
      out.areas.push({ set: id, label: plain(m.label), x, z, y: +m.ytop || 64, ...style(m) }); set.count++
    }
    for (const m of Object.values(s.circles || {})) if (nums(m.x, m.y, m.z, m.xr, m.zr)) {
      const a = Array.from({ length: 48 }, (_, i) => i * Math.PI / 24)
      out.areas.push({ set: id, label: plain(m.label), x: a.map(t => m.x + Math.cos(t) * m.xr), z: a.map(t => m.z + Math.sin(t) * m.zr), y: m.y, ...style(m) }); set.count++
    }
    out.sets.push(set)
  }
  return out
}
