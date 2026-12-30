import { placeStyle } from './place-colors.js'
import { openFlights, flightEntry } from './flights.js'
import { origin as flightOrigin, stations as flightStops, loadStations } from './airports.js'
import { group, orderOf, inTour } from './layers.js'
import { satelliteAir } from './air-layer.js'
import { drawPrint, nextPrint } from './tour-print.js'
import cfg from '../config.js'
import { BASE, Projection, TileLayer, parseTile, readMarkers, plain } from './core.js'
import { buildNetwork, portalExits, pickTransit, reach } from './transit.js'
import { $, html, raw, set, icon, store, toast, copy, num, heading, seg, slide } from './ui.js'
import { camera } from './camera.js'
import { worldEdge } from './world-edge.js'
import { fx, lens, watch } from './glass.js'
import { sheet } from './sheet.js'
import { weather } from './sky.js'
import { WAYS, way, compass, cube, mapNode, listNode } from './block.js'
import { art, listArt } from './art.js'
import { msg, localizePage } from './i18n.js'

localizePage(document)
const L = window.L
const S = {
  worlds: [], places: [], markers: new Map(), world: null, map: null, proj: null, tab: 'players', from: 'players', sel: null, line: null, cat: '', ready: false,
  open: false, trail: [], cur: -1, players: [], follow: null, who: null, chat: [], talking: store.get('chat', false) && innerWidth > 760, unread: 0,
  off: new Set(store.get('off', [])), on: new Set(store.get('on', [])), fav: new Set(store.get('fav', [])), recent: store.get('recent', []),
  labels: store.get('labels', true), showPlayers: store.get('players', true),
  area: null, aim: null, tour: null, clock: null, stamp: 0, online: true, server: {},
}
const calm = matchMedia('(prefers-reduced-motion:reduce)'), still = () => calm.matches
const systemDark = matchMedia('(prefers-color-scheme:dark)')
function applyTone() {
  const root = document.documentElement, mode = root.dataset.theme
  if (mode === 'dark' || (!mode && systemDark.matches)) root.dataset.tone = 'graphite'
  else delete root.dataset.tone
}
applyTone()
systemDark.addEventListener('change', applyTone)
const mobile = () => innerWidth <= 760
const EASE = 'cubic-bezier(.22,1,.36,1)'
const OW = cfg.transit.overworld, NE = cfg.transit.nether, AIR = cfg.flights.world
// 仅始发站本身换装，保留原图层筛选和关联站点本来的分类。
const flightOriginStyle = { model: 'flight', color: 'var(--air-signal)', card: 'var(--air-card)' }
const placeGroup = p => p.id === flightOrigin?.key ? flightOriginStyle : group(p.set)
const nameOf = p => p.label || p.group || msg.unnamed
const worldOf = n => S.worlds.find(w => w.name === n)
const xyz = p => [p.x, p.y, p.z].map(Math.round).join(' ')
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const visible = p => p.hidden ? S.on.has(p.set) : !S.off.has(p.set)
const named = world => S.places.filter(p => p.world === world && p.label && !p.hidden)
const nearest = (p, list) => (list || named(p.world)).reduce((b, q) => { const d = dist(p, q); return q !== p && (!b || d < b.d) ? { p: q, d } : b }, null)
/** 长英文名在下划线处换行 */
const soft = s => s.split('_').map((t, i) => i ? html`_<wbr>${t}` : t)
const nearText = (p, list, none) => { const n = nearest(p, list); return n && n.d < 1500 ? (n.d < 40 ? n.p.label : msg.relative(n.p.label, heading(n.p, p), n.d)) : none ?? `X ${num(p.x)}${msg.separator}Z ${num(p.z)}` }
const faceURL = n => `${BASE}tiles/faces/32x32/${encodeURIComponent(n)}.png`
const face = (n, s = 28) => html`<img class="face" src="${faceURL(n)}" width="${s}" height="${s}" alt="" data-face>`
const str = h => h[Object.getOwnPropertySymbols(h)[0]]
const query = () => $('#query').value.trim()
document.addEventListener('error', e => { if (e.target.matches?.('[data-face]')) { e.target.removeAttribute('data-face'); e.target.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#8b9299" d="M0 0h8v8H0z"/><path fill="#fff" d="M1 4h2v1H1zM5 4h2v1H5z"/></svg>') } }, true)

/* ───────── 地图 ───────── */
const map = L.map('map', { crs: L.CRS.Simple, zoomControl: false, attributionControl: false, center: [0, 0], zoom: 0, minZoom: 0, maxZoom: 8, zoomSnap: 1, zoomAnimation: false, markerZoomAnimation: false, boxZoom: false, bounceAtZoomLimits: false, inertiaDeceleration: 2600, keyboardPanDelta: 160, renderer: L.svg({ padding: 0.6 }) })
map.createPane('players').style.zIndex = 660
const boundary = worldEdge(map, calm, cfg.limits)
const pins = L.layerGroup().addTo(map), shapes = L.layerGroup().addTo(map), people = L.layerGroup().addTo(map), hot = L.layerGroup().addTo(map)
let rails = []
// 手机面板有展开动画，一律按终点位置算，不读动画途中的坐标
const shelf = sheet($('#panel'), $('#body'), { mobile, change: at => { if (at === 'peek') { $('#query').blur(); $('#body').scrollTop = 0 } if (at === 'full' && S.pop) popup(S.pop); if (at !== 'peek' && S.talking) talk(false); if (S.area && at !== 'full') requestAnimationFrame(() => { if (S.area) showNearby(true) }); if (pinList.length) { paintPins(); setTimeout(paintPins, 480) } } })
const side = () => S.open && !mobile() ? $('#panel').offsetLeft + $('#panel').offsetWidth : 0
/** 去掉面板遮挡后，可见区域的中心 */
function middle() {
  if (S.air) return S.air.middle()
  const s = map.getSize()
  if (S.tour && S.sel) return tourFrame(S.sel, s).at
  if (document.body.classList.contains('bare')) return s.divideBy(2)
  return mobile() ? L.point(s.x / 2, (112 + Math.max(260, s.y - shelf.height())) / 2) : L.point((s.x + side()) / 2, s.y / 2)
}
const cam = camera(map, { still, middle })
const sample = watch(() => cam.on || map.dragging.moving())
// 飞行和缩放途中，屏幕外的标记先不画，停稳后一起归位
const Mark = L.Marker.extend({ update() {
  if (!this._icon || !this._map) return this
  const p = cam.point(this._latlng), o = cam.on && map._getMapPanePos(), s = o && map.getSize(), off = !!o && (p.x + o.x < -240 || p.y + o.y < -60 || p.x + o.x > s.x + 240 || p.y + o.y > s.y + 60)
  if (off !== !!this._away) { this._away = off; this._icon.style.display = off ? 'none' : '' }
  if (!off) this._setPos(p)
  return this
} })
const mark = (at, cls, inner, o) => new Mark(at, { interactive: false, keyboard: false, ...o, icon: L.divIcon({ className: cls, iconSize: null, html: str(inner) }) })
let tiles, under, pinList = []
const ll = p => S.proj.toLatLng(p)
const ground = () => (S.world.sealevel || 0) + 1
const here = () => S.proj.toWorld(map.containerPointToLatLng(middle()), ground())
const centered = (at, z) => map.unproject(map.project(at, z).subtract(middle().subtract(map.getSize().divideBy(2))), z)

let cool = () => {}
function flyTo(c, z) {
  if (S.air) return cam.fly(c, z)
  under?.route(map.getCenter(), c, map.getSize()); cool(); cool = tiles && !still() ? tiles.warm(c, z, map.getSize()) : () => {}
  return cam.fly(c, z)
}
const go = (p, zoom = Math.max(Math.round(cam.goal?.z ?? map.getZoom()), 4)) => { const z = Math.max(0, Math.min(zoom, map.getMaxZoom())); return flyTo(centered(ll(p), z), z) }

/** 换世界或视角时，把旧画面原样留在上层，等新底图就绪后再淡出 */
let ghost = null
function leave() {
  const pane = map.getPane('tilePane'), box = document.createElement('div'), inner = document.createElement('div')
  box.className = 'ghost'; inner.style.transform = map.getPane('mapPane').style.transform
  box.style.background = $('#map').style.background; box.append(inner)
  for (const t of [under, tiles]) if (t?._container) { inner.append(t._container); t._container = document.createElement('div'); t._tiles = {}; t._levels = {} }
  boundary?.freeze(inner)
  ghost?.remove(); ghost = box; map.getContainer().append(box); return box
}
/** 眼前的瓦片齐了、地点也有了，再在后台备底图；开了省流量就不备 */
function stockUp() {
  if (!S.ready || !under?._map || under.want || !tiles?._map || tiles._loading || navigator.connection?.saveData) return
  const pts = S.places.filter(p => p.world === S.world.name).map(ll); if (pts.length) under.stock(pts, map.getCenter())
}
function useMap(world, m, at, zoom, exact) {
  if(S.air) S.air.dismiss()
  const changed = world !== S.world
  if (!changed && m === S.map) return exact ? flyTo(exact, zoom) : at ? go(at, zoom) : Promise.resolve(true)
  at ||= !changed && S.world ? here() : world.center
  zoom ??= changed ? 3 : Math.round(map.getZoom())
  cam.stop(); cool()
  const old = S.map && !still() ? leave() : null
  S.world = world; S.map = m; S.proj = new Projection(m); document.body.dataset.world = world.name; document.body.toggleAttribute('data-transit', world.name === NE)
  tiles?.remove(); under?.remove(); marks.forEach(k => k.m.remove()); marks.clear()
  map.options.maxZoom = m.mapzoomout + m.mapzoomin
  const none = e => e.tile.classList.add('none')
  under = new TileLayer(world, m, true).on('tileerror', none); tiles = new TileLayer(world, m).on('tileerror', none)
  tiles.goal = () => cam.on && cam.mode === 'fly' ? cam.goal?.z : null
  $('#map').style.background = m.background || { [NE]: '#1b0605' }[world.name] || '#0d1013'
  zoom = Math.min(zoom, map.options.maxZoom)
  map.setView(exact || centered(ll(at), zoom), zoom, { animate: false }); map.fire('zoom')
  boundary?.use(world.name, S.proj, m.inclination === 90)
  const ready = new Promise(r => { under.once('load', () => r(true)); setTimeout(r, 1600, true) })
  // 先铺低清底图，再取清晰瓦片，慢网时不互相抢带宽
  const mine = tiles, fill = () => { if (tiles === mine && !mine._map) { mine.addTo(map); wait(); mine.once('load', stockUp) } }
  under.once('load', fill); setTimeout(fill, 500); under.addTo(map)
  if (changed) { S.stamp = 0; S.clock = null; S.line = S.line && world.name === NE ? S.line : null }
  drawPins(); drawPlayers(); drawAim(); drawChrome()
  if (changed) { poll(true); if (S.tab === 'places' && !S.sel) render({ keep: true }) }
  const pane = map.getPane('markerPane'); pane.classList.remove('enter'); pane.offsetWidth; pane.classList.add('enter'); setTimeout(() => pane.classList.remove('enter'), 900)
  return ready.then(async () => {
    if (old) { old.classList.add('out'); setTimeout(() => { old.remove(); if (ghost === old) ghost = null }, 420) }
    return S.map === m && S.world === world
  })
}
const viewWorld = (w, at, zoom, exact) => { const world = worldOf(w); return world ? useMap(world, world.maps.find(m => (m.inclination === 90) === (S.map?.inclination === 90)) || world.maps[0], at, zoom, exact) : Promise.resolve(false) }
const visit = (p, zoom) => p.world && p.world !== S.world.name ? viewWorld(p.world, p, zoom ?? 4) : go(p, zoom)
let waiting; function wait() { clearTimeout(waiting); waiting = setTimeout(() => document.body.classList.toggle('loading', !!tiles?._loading), 700); tiles.once('load', () => { clearTimeout(waiting); document.body.classList.remove('loading') }) }

/* 走过的画面：返回时连同缩放、位置和面板一起恢复 */
function keepTrail() {
  if (!S.world) return
  const g = cam.goal || { c: map.getCenter(), z: Math.round(map.getZoom()) }
  S.trail.push({ w: S.world, m: S.map, ...g, sel: S.sel, area: S.area, line: S.line, tab: S.tab, from: S.from, cat: S.cat, q: $('#query').value, top: $('#body').scrollTop, open: S.open, sheet: shelf.at, name: query() ? msg.results : S.sel ? nameOf(S.sel) : S.line ? msg.lineName(S.line) : S.aim ? msg.coordinates : S.tab === 'players' ? msg.players : msg.list, aim: S.aim })
  if (S.trail.length > 30) S.trail.shift()
}
async function goBack() {
  const t = S.trail.pop(); if (!t) return
  Object.assign(S, { sel: t.sel, area: t.area, line: t.line, tab: t.tab, from: t.from, cat: t.cat, open: t.open, aim: t.aim }); unfollow(); drawBar(); drawAim(); $('#query').value = t.q
  if (mobile()) shelf.set(t.sheet)
  render({ dir: -1 }); $('#body').scrollTop = t.top
  const p = useMap(t.w, t.m, null, t.z, t.c); paintPins(); focusLine(); await p; saveHash()
}

/* 地点标记：图标永远钉在真实坐标上，名字向两侧展开；远景合并计数 */
const pen = document.createElement('canvas').getContext('2d'), FONT = getComputedStyle(document.body).fontFamily
const wide = (t, size, weight = 600) => { pen.font = `${weight} ${size}px ${FONT}`; return pen.measureText(t).width }
function drawShapes(w, data, changedSet) {
  // 同一图层可以同时有点和线。单独开关它时，不重建下界的交通线和交互区域。
  if (changedSet) {
    shapes.eachLayer(layer => { if (layer.options.sourceSet === changedSet) shapes.removeLayer(layer) })
    if (cfg.transit.lineSets.includes(changedSet)) {
      hot.clearLayers()
      rails = rails.filter(r => r.own.options.sourceSet !== changedSet)
    }
  } else { shapes.clearLayers(); hot.clearLayers(); rails = [] }
  if (!data) return
  const shown = id => {
    if (changedSet && id !== changedSet) return false
    const s = data.sets.find(s => s.id === id)
    return s.hidden ? S.on.has(id) : !S.off.has(id)
  }
  for (const a of data.areas) if (shown(a.set)) L.polygon(a.x.map((x, i) => ll({ x, y: a.y, z: a.z[i] })), { sourceSet: a.set, color: a.color, weight: a.weight, opacity: a.opacity, fillColor: a.fill, fillOpacity: a.fillOpacity, interactive: !!a.label }).bindTooltip(str(html`${a.label}`)).addTo(shapes)
  for (const l of data.lines) if (shown(l.set)) {
    const pts = l.x.map((x, i) => ll({ x, y: l.y[i], z: l.z[i] })), rail = w === NE && cfg.transit.lineSets.includes(l.set) && l.label, c = 'ln' + (rail ? ' ln-' + rail.replace(/\s/g, '_') : '')
    const add = o => L.polyline(pts, { sourceSet: l.set, interactive: false, ...o }).addTo(shapes)
    add({ className: c + ' base', color: '#07090c', weight: 7.5, opacity: 0.8 }); const own = add({ className: c, color: WAYS[rail] || l.color, weight: 4, opacity: 1 }); if (rail) rails.push({ name: rail, own, pts })
    if (rail) add({ className: 'hit', interactive: true, color: '#000', weight: 22, opacity: 0 }).on('click', e => { L.DomEvent.stop(e); openLine(rail) }).on('mouseover', () => { if (!S.line && !S.sel) focusLine(rail) }).on('mouseout', () => focusLine())
  }
}
function drawPins(changedSet) {
  const w = S.world.name, data = S.markers.get(w)
  drawShapes(w, data, changedSet)
  // 开关图层时保留其他地点的节点、展开方向和避让状态。换世界、投影或数据时重新定位。
  const active = new Set(data?.places.filter(p => visible(p) || p === S.sel))
  const kept = new Map()
  for (const q of pinList) {
    if (changedSet && active.has(q.p)) kept.set(q.p, q)
    else { clearTimeout(q.turn); pins.removeLayer(q.m) }
  }
  pinList = []
  if (!data) return
  for (const p of active) {
    if (kept.has(p)) { pinList.push(kept.get(p)); continue }
    const g = placeGroup(p), n = nameOf(p)
    const m = mark(ll(p), 'pin', html`<span class="in" data-k="${kind(p)}" style="${placeStyle(g)};--c:var(--t);--d:${Math.floor(Math.random() * 240)}ms"><b>${n}<em></em></b><i>${w === NE && cfg.transit.stationSets.includes(p.set) ? mapNode(WAYS[lineOf(p)?.label] || '#fff6ea') : cube(g.color)}</i></span>`, { interactive: true, keyboard: true, title: n, alt: n, riseOnHover: true })
    const q = { p, m, w: wide(n, 13.5), big: wide(n, 16, 700), kids: [], left: false }
    m.on('click', () => {
      // 始发站是航线入口，即使它代表一组重叠地点也直接进航线图。
      if (p.id === flightOrigin?.key) {
        if (S.tour) stopTour(false)
        if (S.pop) popup(S.pop)
        return flights(flightOrigin.id)
      }
      if (q.kids.length && q.state === 'many' && map.getZoom() < map.getMaxZoom() - 1) spread(q)
      else select(p, { move: false })
    })
    pinList.push(q)
  }
  paintPins(); focusLine()
}
/** 点聚合：放大到成员能分开为止 */
function spread(q) {
  const b = L.latLngBounds([q, ...q.kids].map(k => k.m.getLatLng())), z = Math.min(Math.max(Math.round(map.getZoom()) + 1, map.getBoundsZoom(b.pad(0.4))), map.getMaxZoom() - 1)
  keepTrail(); flyTo(centered(b.getCenter(), z), z)
}
/** 名字要让开的东西：面板、工具条、天气卡和屏幕边缘。面板按落位后的高度算 */
let wall, walled = 0
function walls(moving) {
  // 画面在动时控件不动，沿用刚量过的位置
  if (moving && wall && performance.now() - walled < 900) return wall
  const s = map.getSize(), bare = document.body.classList.contains('bare'), out = []
  for (const k of bare ? ['#bar'] : ['#worlds', '#sky', '#tour-launch', '#tools', '#angle', '#zoom', '#chat', '#bar', '#pop', ...(mobile() ? [] : ['#panel'])]) { const e = $(k); if (!e || e.hidden || !e.offsetWidth) continue; const b = e.getBoundingClientRect(); out.push([b.left, b.top, b.right, b.bottom]) }
  if (!bare && mobile()) out.push([0, s.y - shelf.height(), s.x, s.y])
  walled = performance.now()
  return wall = (b, m) => b[0] >= 4 + m && b[2] <= s.x - 4 - m && b[1] >= 0 && b[3] <= s.y && !out.some(w => b[0] < w[2] + 4 + m && b[2] > w[0] - 4 - m && b[1] < w[3] + 2 && b[3] > w[1] - 2)
}
/** 选中胶囊和普通名字各占多大，left 表示名字在图标左边 */
const boxOf = (at, q, sel, left, mini, more) => { const big = mobile() ? Math.min(q.big, 120) : q.big, r = sel ? 18 : mini ? 7 : 12, h = sel ? 18 : 12, w = sel ? big + 39 : (mini ? 10 : 18) + q.w + more; return left ? [at.x - w, at.y - (sel ? 80 : h), at.x + r, at.y + h] : [at.x - r, at.y - (sel ? 80 : h), at.x + w, at.y + h] }
function paintPins(moving) {
  if (!S.world || S.air) return
  const z = map.getZoom(), taken = [], hosts = [], limit = z < 1.5 ? 1 : z < 2.5 ? 2 : 9, mini = z < 3.5, size = map.getSize(), free = walls(moving === true)
  const off = map.project(map.getCenter()).subtract(size.divideBy(2)), show = S.labels && !S.tour
  let room = mobile() ? (mini ? 6 : 9) : mini ? 16 : 40
  const rank = q => (q.p === S.sel ? 0 : S.line && lineOf(q.p)?.label === S.line ? 0.5 : (group(q.p.set).rank || 3) + (S.line ? 9 : 0)) - (q.state === 'full' ? 0.3 : 0)
  const list = pinList.map(q => ({ q, r: rank(q), at: map.project(q.m.getLatLng()).subtract(off) })).sort((a, b) => a.r - b.r)
  const hits = (a, b) => a[0] < b[2] + 3 && a[2] > b[0] - 3 && a[1] < b[3] + 2 && a[3] > b[1] - 2
  const under_ = (at, box) => box && at.x > box[0] - 4 && at.x < box[2] + 4 && at.y > box[1] - 2 && at.y < box[3] + 2
  for (const o of list) {
    const { q, at } = o, sel = q.p === S.sel && !S.tour, was = q.state; q.kids = []
    const host = q.p !== S.sel && hosts.find(h => Math.hypot(h.at.x - at.x, h.at.y - at.y) < (h.sel ? 26 : mini ? 15 : 22) || under_(at, h.box))
    let state = 'gone'
    if (host) host.q.kids.push(q)
    else {
      const seen = at.x > 0 && at.y > 0 && at.x < size.x && at.y < size.y, want = sel || (show && seen && room > 0 && o.r <= limit)
      let box = null
      if (want) {
        // 先留在原来那一侧；要换边或重新展开，得多出 12 px 空档，免得在临界处来回跳
        const more = !sel && list.some(k => k !== o && k.r >= o.r && (Math.hypot(k.at.x - at.x, k.at.y - at.y) < 22 || under_(k.at, boxOf(at, q, sel, q.left, mini, 0)))) ? 25 : 0
        for (const left of [q.left, !q.left]) { const b = boxOf(at, q, sel, left, mini, more), stay = was === 'full' && left === q.left; if (free(b, sel ? 0 : stay ? 6 : 18) && (sel || !taken.some(t => hits(b, t)))) { box = b; q.left = left; break } }
        if (!box && sel) box = boxOf(at, q, sel, q.left, mini, 0)
        if (box && !sel) room--
      }
      state = box ? 'full' : 'dot'; taken.push(box || [at.x - 7, at.y - 7, at.x + 7, at.y + 7]); hosts.push({ q, at, box, sel })
    }
    q.state = state
  }
  for (const q of pinList) {
    // 避让计算会读取页面布局。等算好再挂新点，避免折叠的名字先亮一帧再淡出。
    if (!q.m.getElement()) q.m.addTo(pins)
    const el = q.m.getElement()
    if (q.state === 'dot' && q.kids.length && !S.tour) q.state = 'many'
    const c = el.classList, sel = q.p === S.sel && !S.tour, shown = c.contains('open')
    for (const k of ['dot', 'many', 'gone']) c.toggle(k, q.state === k)
    c.toggle('open', q.state === 'full'); c.toggle('mini', mini && q.state === 'full'); c.toggle('sel', sel); c.toggle('off', !!S.line && !sel && lineOf(q.p)?.label !== S.line); c.toggle('goal', !!S.tour && q.p === S.sel)
    // 换边：文字先收回图标，再从另一侧展开，不横穿图标
    if (q.left !== c.contains('left') && shown && q.state === 'full' && !still()) { if (!q.turn) { c.add('turn'); q.turn = setTimeout(() => { q.turn = 0; c.toggle('left', q.left); el.offsetWidth; c.remove('turn') }, 140) } } else if (!q.turn) c.toggle('left', q.left)
    if (q.pale === undefined && q.state === 'full') { const v = under?.bright(q.m.getLatLng()); if (v != null) { q.pale = v > 0.56; c.toggle('pale', q.pale) } }
    el.tabIndex = q.state === 'gone' ? -1 : 0
    const k = q.kids.length, em = q.state === 'full' && k && !sel ? '+' + k : '', e = el.querySelector('em'); if (e.textContent !== em) e.textContent = em
    if (q.state === 'many') el.firstChild.lastChild.dataset.n = k + 1
    // 远景相邻小方块的透明点击区会盖住始发站，让可见的入口优先命中。
    q.m.setZIndexOffset(sel || q.p === S.sel ? 90000 : q.p.id === flightOrigin?.key ? 24000 : q.state === 'full' ? 20000 : 0)
  }
  clearFlightOrigin()
}
/** 选中的名字被裁掉或压在控件下时，镜头只挪开需要的那一点 */
function tuck() {
  const q = pinList.find(q => q.p === S.sel); if (!q || S.tour) return Promise.resolve(true)
  const at = map.latLngToContainerPoint(q.m.getLatLng()), free = walls(), s = map.getSize()
  if ([false, true].some(l => free(boxOf(at, q, true, l), 0))) { paintPins(); return Promise.resolve(true) }
  const b = boxOf(at, q, true, false), a = mobile() ? [16, 142] : [side() + 20, 72], z = mobile() ? [s.x - 74, s.y - shelf.height() - 76] : [s.x - 76, s.y - 76]
  const move = (lo, hi, min, max) => lo < min ? lo - min : hi > max ? Math.max(hi - max, 0) && Math.min(hi - max, lo - min) : 0
  return flyTo(map.unproject(map.project(cam.goal?.c || map.getCenter()).add([move(b[0], b[2], a[0], z[0]), move(b[1], b[3], a[1], z[1])])), Math.round(map.getZoom()))
}
/** 列表里指到谁，地图上就抬起谁。只改样式，不动镜头 */
let lifted = null
function lift(id) {
  if (lifted === (id || null)) return
  lifted = id || null; near(id)
  const q = pinList.find(q => q.p.id === id), pane = map.getPane('markerPane')
  pinList.forEach(k => k.m.getElement()?.classList.toggle('lift', k === q)); pane.classList.toggle('hush', !!q)
  const el = $('#edge'); el.hidden = true
  if (!q || mobile()) return
  // 目标在画面外：在边缘指个方向
  const at = map.latLngToContainerPoint(q.m.getLatLng()), s = map.getSize(), box = [side() + 24, 24, s.x - 84, s.y - 24]
  if (at.x > box[0] && at.x < box[2] && at.y > box[1] && at.y < box[3]) return
  const c = middle(), d = at.subtract(c), k = Math.min(...[d.x > 0 ? (box[2] - 60 - c.x) / d.x : (box[0] + 60 - c.x) / d.x, d.y > 0 ? (box[3] - 24 - c.y) / d.y : (box[1] + 60 - c.y) / d.y].filter(v => v > 0))
  set(el, html`<i style="rotate:${Math.atan2(d.y, d.x)}rad">${icon('arrow', 16)}</i>${nameOf(q.p)}`); el.style.transform = `translate(${c.x + d.x * k}px,${c.y + d.y * k}px)`; el.hidden = false
}
function ripple(at, color, big) { const m = mark(at, 'ripple' + (big ? ' big' : ''), html`<span style="--c:${color}"></span>`, { zIndexOffset: 80000 }).addTo(map); setTimeout(() => m.remove(), 1500) }
/** 落地：标记弹一下。从远处飞来才加一圈波纹 */
function land(p, far = true) {
  if (p.world !== S.world.name) return
  const el = pinList.find(q => q.p === p)?.m.getElement()
  if (el) { el.classList.remove('land'); el.offsetWidth; el.classList.add('land'); setTimeout(() => el.classList.remove('land'), 900) }
  if (far && !still()) ripple(ll(p), 'var(--rose)')
}
function focusLine(name) {
  const st = S.world?.name === NE && S.sel && net?.stops.get(S.sel.id), n = name || S.line || st?.line?.label, pane = map.getPane('overlayPane')
  pane.classList.toggle('focus', !!n)
  pane.querySelectorAll('.ln').forEach(e => e.classList.toggle('on', !!n && e.classList.contains('ln-' + n.replace(/\s/g, '_'))))
}

function transitHub() {
  const center = cfg.transit.hub
  if (!center || !net) return null
  const stop = nearest(center, [...net.stops.values()].map(s => s.st))
  return stop && stop.d <= cfg.transit.snap ? stop.p : null
}
/** 点开一条线：亮光从换乘中心沿真实线段掠过一次，然后静止 */
function glint(name) {
  if (still() || S.line !== name) return
  const hub = transitHub(), c = hub && map.project(ll(hub)); if (!c) return
  for (const r of rails) if (r.name === name) {
    const p = r.own.getElement(); if (!p) continue
    const [a, b] = [r.pts[0], r.pts.at(-1)].map(q => map.project(q).distanceTo(c)), e = p.cloneNode(), back = b < a
    e.setAttribute('class', 'glint'); e.setAttribute('pathLength', 100); p.after(e)
    e.animate([{ strokeDashoffset: back ? -100 : 22 }, { strokeDashoffset: back ? 22 : -100 }], { duration: 420, delay: Math.min(700, Math.min(a, b) * 0.9), easing: 'ease-in-out', fill: 'both' }).onfinish = () => e.remove()
  }
}
/** 列表指到某站时，只提亮它两侧的线段 */
function near(id) {
  hot.clearLayers(); const s = S.line && id && S.world.name === NE && net?.stops.get(id); if (!s) return
  // 沿线走到下一个站点或岔口为止
  const own = n => net.adj[n].filter(e => e.line.label === S.line), ends = new Set([...net.stops.values()].filter(t => t.line.label === S.line).map(t => t.node)), seen = new Set([s.node]), todo = [[s.node, 0]]
  // 交叉处会切出相距几格的碎点，合在一起数有几条长段伸出去，三条以上才是岔口
  const fork = n => { const hub = new Set([n]), q = [n]; let k = 0; while (q.length) for (const e of own(q.pop())) if (e.len > 12) k++; else if (!hub.has(e.to)) { hub.add(e.to); q.push(e.to) } return k > 2 }
  while (todo.length) { const [n, d] = todo.pop(); for (const e of own(n)) if (!seen.has(e.to)) { seen.add(e.to); const far = d + e.len; if (far < 40 || (!ends.has(e.to) && !fork(e.to))) todo.push([e.to, far]); L.polyline([ll(net.nodes[n]), ll(net.nodes[e.to])], { color: '#fff', weight: 2.5, opacity: 0.95, interactive: false }).addTo(hot) } }
}

/* ───────── 玩家：连续移动做插值，传送、换世界、断线后直接重新定位 ───────── */
const marks = new Map()
// 远景只挪开挡住始发站的头像和名牌，坐标、插值和跟随仍使用玩家的实际位置。
function clearFlightOrigin() {
  if (!marks.size || S.air) return
  const hub = !S.tour && map.getZoom() < 3.5 && pinList.find(q => q.p.id === flightOrigin?.key && q.state !== 'gone')
  const at = hub && map.latLngToContainerPoint(hub.m.getLatLng())
  for (const k of marks.values()) {
    const el = k.m.getElement()
    if (!el) continue
    let offset = 0
    if (at) {
      const pt = map.latLngToContainerPoint(k.m.getLatLng())
      const dx = Math.abs(pt.x - at.x), dy = pt.y - at.y
      if ((dx < 36 && Math.abs(dy) < 36) || (dx < 28 + k.b.name.length * 5 && dy > -59 && dy < -4)) {
        // 保持同一侧直到脱离重叠区，避免玩家走过方块时头像上下跳。
        const below = at.y < 84 || (at.y < map.getSize().y - 86 && (k.offset ? k.offset > 0 : dy >= -12))
        offset = below ? 58 - dy : -61 - dy
      }
    }
    if ((k.offset || 0) === offset) continue
    k.offset = offset
    el.classList.toggle('below-hub', offset > 0)
    if (offset) el.style.setProperty('--hub-shift', offset + 'px')
    else el.style.removeProperty('--hub-shift')
  }
}
let ticking = 0
const posOf = (k, now) => { const t = Math.min(1, (now - k.t0) / k.ms); return { x: k.a.x + (k.b.x - k.a.x) * t, y: k.a.y + (k.b.y - k.a.y) * t, z: k.a.z + (k.b.z - k.a.z) * t } }
function drawPlayers() {
  const now = performance.now(), show = S.showPlayers ? S.players.filter(p => p.world === S.world.name) : []
  for (const [n, k] of marks) if (!show.some(p => p.account === n)) {
    marks.delete(n)
    // 只有真正下线才淡出。隐身或换世界立刻消失，不留残影
    if (S.players.some(p => p.account === n) || still()) k.m.remove(); else { k.m.getElement()?.classList.add('out'); setTimeout(() => k.m.remove(), 260) }
  }
  for (const p of show) {
    let k = marks.get(p.account)
    if (!k) {
      const m = mark(ll(p), 'who', html`<span class="in"><span class="card"></span>${face(p.account, 28)}<b>${p.name}</b></span>`, { pane: 'players', interactive: true, keyboard: true, alt: p.name })
      m.on('click', e => { if (e.originalEvent?.target.closest('[data-act]')) return; S.who = S.who === p.account ? null : p.account; drawPlayers() }).addTo(people)
      marks.set(p.account, k = { m, a: p, b: p, t0: now, ms: 1, seen: now })
    } else if (p.x !== k.b.x || p.y !== k.b.y || p.z !== k.b.z || now - k.seen > 6000) {
      const at = posOf(k, now), jump = still() || now - k.seen > 6000 || Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) > 96
      k.a = jump ? p : at; k.b = p; k.t0 = now; k.ms = jump ? 1 : Math.max(700, Math.min(2800, now - k.seen + 150))
    }
    k.seen = now
    const el = k.m.getElement(), on = S.follow === p.account
    el?.classList.toggle('sel', on); el?.classList.toggle('open', S.who === p.account); el?.classList.toggle('old', !S.online)
    const card = el?.querySelector('.card'); if (card) set(card, html`<b>${p.name}</b><small>${nearText(p)}</small><small>X ${num(p.x)}　Y ${num(p.y)}　Z ${num(p.z)}</small><button data-act="follow" data-who="${p.account}">${on ? msg.stopFollowing : msg.follow}</button>`)
  }
  ticking ||= requestAnimationFrame(tick)
}
function tick(now) {
  ticking = 0; let more = false
  for (const [n, k] of marks) {
    const t = now - k.t0; if (t > k.ms + 40 && k.done === k.b && S.follow !== n) continue
    k.m.setLatLng(ll(posOf(k, now))); k.done = t > k.ms ? k.b : null; more ||= t <= k.ms
    if (S.follow === n) cam.track(k.m.getLatLng(), middle())
  }
  clearFlightOrigin()
  if (more && !document.hidden) ticking = requestAnimationFrame(tick)
}
// Dynmap 也会为未提供地图的世界返回占位符，不能据此推断玩家的隐私设置。
const unavailableLocation = msg.unavailable
function follow(account) {
  const p = S.players.find(p => p.account === account)
  if (S.follow !== account && !p?.world) return toast(p ? msg.noLocation : msg.left)
  S.follow = S.follow === account ? null : account; S.who = null
  cam.pin = S.follow ? middle : null
  if (S.follow) { drop(); visit(p, Math.max(5, Math.round(map.getZoom()))); if (mobile()) shelf.set('peek') }
  drawPlayers(); drawBar(); if (S.tab === 'players') render({ keep: true })
}
const unfollow = () => { if (!S.follow) return; S.follow = null; cam.pin = null; drawPlayers(); drawBar(); if (S.tab === 'players' && !query()) render({ keep: true }) }

/* ───────── 交通线路 ───────── */
let net, exits
function buildTransit() {
  const data = S.markers.get(NE)
  if (!data || !S.markers.get(OW)) { net = null; return }
  const { lines, stations } = pickTransit(data, cfg.transit)
  net = buildNetwork(lines, stations, cfg.transit); exits = portalExits(stations, S.markers.get(OW).places, cfg.transit)
}
function fit(pts, max = 5, nearby = false) {
  const b = L.latLngBounds(pts.map(p => ll({ y: 64, ...p }))), m = mobile(), s = map.getSize()
  const a = nearby ? (m ? L.point(38, 162) : L.point(side() + 64, 138)) : m ? L.point(36, 190) : L.point(side() + 70, 96)
  const z = nearby ? (m ? L.point(88, shelf.height()+80) : L.point(120, 102)) : m ? L.point(64, Math.min(shelf.height(), s.y * 0.55) + 40) : L.point(120, 70)
  const zoom = Math.max(0, Math.min(max, map.getBoundsZoom(b, false, a.add(z)))), c = map.project(b.getCenter(), zoom).add(z.subtract(a).divideBy(2))
  return flyTo(map.unproject(c, zoom), zoom)
}

/* 线路：点地图上的线，或从站点详情进来 */
const lineOf = p => p?.world === NE && net?.stops.get(p.id)?.line
function openLine(name, { move = true } = {}) {
  keepTrail(); home(); S.sel = null; S.line = name; S.tab = 'places'; $('#query').value = ''; show(); paintPins(); focusLine(); render({ dir: 1 })
  const go_ = () => { const pts = S.markers.get(NE).lines.filter(l => l.label === name && cfg.transit.lineSets.includes(l.set)).flatMap(l => l.x.map((x, i) => ({ x, y: l.y[i], z: l.z[i] }))); return move && pts.length ? fit(pts, 4) : Promise.resolve(true) }, lit = ok => { if (ok) glint(name) }
  if (S.world.name !== NE) viewWorld(NE, null, 2).then(ok => { if (ok) { focusLine(); go_().then(lit) } }); else go_().then(lit)
}
function lineView() {
  const hub = transitHub(), far = hub && reach(net, hub.id)
  const list = [...net.stops.values()].filter(s => s.line.label === S.line && s.st !== hub).map(s => ({ p: S.places.find(p => p.id === s.st.id), d: far?.get(s.st.id) })).filter(s => s.p).sort((a, b) => a.d - b.d)
  return html`${whoLine(S.line)}<p class="hint">${hub ? msg.byHub(hub.label) : msg.stops}</p><div class="stops" style="--w:${WAYS[S.line] || '#c9b3a4'}">${list.map(({ p, d }) => row(p, Number.isFinite(d) ? msg.blocks(d) : '', twinOf(p) ? msg.linked(worldOf(OW)?.title) : p.group))}</div>`
}

/* ───────── 面板 ───────── */
const TABS = [['players', msg.players], ['places', msg.places]]
const badge = l => {
  const name = l.label || msg.line
  const chars = Array.from(name)
  return html`<i class="line" style="--l:${WAYS[l.label] || l.color}" title="${name}">${chars.length > 2 ? chars[0] : name}</i>`
}
/** 每一类地点有自己的插画。线路页里站点串在线上，用菱形 */
const kind = p => placeGroup(p).model || 'sight'
// 筛选与图层使用同一套地点符号，去掉列表中的方形底板。
const categoryIcon = g => g ? html`<span class="cat-icon" style="${placeStyle(g)}">${listArt(g.model,true)}</span>` : ''
const glyph = p => html`<i class="glyph">${S.line && p.world === NE ? listNode(WAYS[lineOf(p)?.label] || '#c9b3a4') : html`<u class="tile" style="${placeStyle(placeGroup(p))}">${listArt(kind(p))}</u>`}</i>`
const wayOf = p => way(p, lineOf(p)?.label)
const wayColor = (p, fallback) => !wayOf(p) ? 'transparent' : WAYS[wayOf(p)?.k] || fallback
const far = (p, s) => { const w = wayOf(p); return !w ? '' : html`<div class="far">${compass(w.k, s)}${w.k ? html`<strong>${w.k}</strong><b>${w.d}</b><small>${msg.blockUnit(w.d)}</small>` : html`<small>${msg.lineStart}</small>`}</div>` }
const row = (p, side, sub, i) => html`<button class="row ${i !== undefined && i === S.cur ? 'cur' : ''}" data-act="place" data-id="${p.id}"${i !== undefined ? html` role="option" id="r${i}"` : ''}>${glyph(p)}<span><b>${nameOf(p)}</b><small>${sub ?? p.group}</small></span><em>${side}</em></button>`
/** 目标在屏幕上的方向，箭头照着画面指 */
const bearing = (a, b) => { const p = map.project(ll(a), 5), q = map.project(ll(b), 5); return html`<i class="way" style="rotate:${Math.atan2(q.y - p.y, q.x - p.x).toFixed(2)}rad">${icon('arrow', 13)}</i>` }
function open() { if (mobile()) shelf.open(); else S.open = true }

/** 手机上看地图上的东西时，面板让到半开 */
function show() { if (mobile()) shelf.set('half'); else open() }

function drawSign() {
  const el = $('#sign'), q = query(), p = !q && S.tab === 'places' ? S.sel : null, line = !q && S.tab === 'places' && !p && S.line, last = S.trail.at(-1)
  document.body.classList.toggle('detail', !!(p || line)); el.hidden = !(p || line)
  if (el.hidden) return
  const nav = html`<div class="nav ">${last ? html`<button data-act="back">${icon('back', 18)}<span>${last.name}</span></button>` : ''}<b class="mini" aria-hidden="true">${line ? msg.lineName(line) : nameOf(p)}</b><button data-act="unselect" aria-label="${msg.closeDetails}">${icon('x', 18)}</button></div>`
  set(el, nav)
}
function whoLine(line) { const c = [...net.stops.values()].filter(s => s.line.label === line), l = c[0]?.line || { label: line, color: '#888' }; return html`<div id="who" class="route" style="--w:${WAYS[line] || l.color}"><div><h1>${msg.lineName(line)}</h1><p>${worldOf(NE)?.title} · ${msg.transit}</p><div class="far">${compass(line, 52)}<b>${c.length}</b><small>${msg.stopUnit(c.length)}</small></div></div></div>` }
const whoPlace = p => html`<div id="who" class="${wayOf(p) ? '' : 'overworld'}" style="${placeStyle(placeGroup(p))};--w:${wayColor(p, 'var(--cream)')}"><i class="glyph">${art(kind(p))}</i><div class="${nameOf(p).length > 9 ? 'long' : ''}"><h1>${soft(nameOf(p))}</h1><p>${worldOf(p.world)?.title} · ${p.group}</p>${far(p, 52)}</div></div>`
function drawTabs() {
  seg($('#tabs'), TABS.map(([k, t]) => ({ k, t, act: 'tab', role: 'tab', n: k === 'players' ? S.players.length : 0 })), S.tab)
  const f = $('#fold'); if (f.dataset.on !== String(S.open)) { f.dataset.on = S.open; set(f, icon('chev', 18)); f.setAttribute('aria-expanded', S.open) }
}
let morphing, trainArrival
function scrolled() { const b = $('#body'), w = $('#who'), c = $('#panel').classList; c.toggle('edge', b.scrollTop > 2); c.toggle('past', !!w && b.scrollTop > w.offsetHeight - 14) }
$('#body').addEventListener('scroll', scrolled, { passive: true })
/** 键盘选中的浅底在行间移动，不逐行闪 */
function placeCur() { const c = $('#cur'), r = $('#body .row.cur'); if (!c) return; c.style.opacity = r ? 1 : 0; if (r) { c.style.height = r.offsetHeight + 'px'; c.style.transform = `translateY(${r.offsetTop}px)`; c.offsetWidth; c.className = 'on' } }
function render({ keep = false, dir = 0, fadeDetail = false, h = 0 } = {}) {
  const body = $('#body'), panel = $('#panel'), top = body.scrollTop, q = query(), wide = !mobile()
  const h0 = h || panel.getBoundingClientRect().height
  const resize = wide && (h || morphing || !keep)
  morphing?.cancel()
  morphing = null
  drawSign(); lift(null)
  document.body.classList.toggle('finding', !!q); document.body.classList.toggle('folded', wide && !S.open && !q); $('#clear').hidden = !q
  drawTabs(); $('#query').setAttribute('aria-expanded', !!q)
  // 位置更新会重绘整行，复用已显示的正脸，避免重复加载和闪烁。
  const heads = new Map(Array.from(body.querySelectorAll('.row img[data-face]'), img => [img.src, img]))
  set(body, q ? results(q) : S.tab === 'players' ? players() : !S.ready ? skeleton() : S.sel ? detail(S.sel) : S.line && net ? lineView() : catalog())
  if (heads.size) for (const img of body.querySelectorAll('.row img[data-face]')) {
    const old = heads.get(img.src)
    if (old) img.replaceWith(old)
  }
  const pin = $('#near-list') ? S.sel : null
  if (!pin || S.area !== pin.id) S.area = null
  const floating = $('#near-float')
  floating.hidden = !pin
  set(floating, pin ? nearButtons(pin) : '')
  // 同一站点因窗口或数据刷新重绘时，沿用首次进场的时间。
  const train = S.sel && body.querySelector('#who .ncTrain')
  if (!train) trainArrival = null
  else if (keep && trainArrival && trainArrival.id === S.sel.id) {
    train.style.animationDelay = (trainArrival.start - performance.now()) + 'ms'
  } else trainArrival = { id: S.sel.id, start: performance.now() }
  body.scrollTop = keep ? top : 0; scrolled()
  placeCur()
  if (still()) return
  if (resize) {
    const h1 = panel.getBoundingClientRect().height
    if (Math.abs(h1 - h0) > 2) {
      // 展开时让外框裁切已经排好的内容，避免临时滚动条挤窄卡片。
      // 取实际可用高度，矮窗口仍可滚动。动画取消或结束时下限自动解除。
      const floor = body.getBoundingClientRect().height + 'px'
      const frame = height => ({ height: height + 'px', '--body-floor': floor })
      const a = morphing = panel.animate([frame(h0), frame(h1)], { duration: 380, easing: EASE })
      a.onfinish = a.oncancel = () => { if (morphing === a) morphing = null }
    }
  }
  if (dir) body.animate([{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE })
  // 在最终位置淡入，插画内部的动画仍由各自的 SVG 图层控制。
  if (fadeDetail) {
    for (const part of body.querySelectorAll('#who > .glyph, #who > div')) {
      part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' })
    }
  }
}
/** 以附近的另一处命名地点区分同名结果 */
const by = (p, towns) => { const n = nearest(p, towns); return n && n.d < 1500 ? html` · <strong>${n.p.label}</strong>${n.d < 40 ? '' : ' · ' + msg.offset(heading(n.p, p), n.d)}` : '' }
const skeleton = () => html`<div class="bones" aria-label="${msg.loading}">${Array.from({ length: 6 }, (_, i) => html`<div class="row"><i class="glyph"></i><span><b style="width:${[46, 62, 38, 54, 70, 42][i]}%"></b><small style="width:${[30, 24, 36, 28, 22, 34][i]}%"></small></span></div>`)}</div>`
function results(q) {
  const m = /^(-?\d+)(?:[\s,，]+(-?\d+))?[\s,，]+(-?\d+)$/.exec(q), low = q.toLowerCase(), out = []
  let i = 0
  if (m) { const p = { x: +m[1], z: +m[3], y: m[2] ? +m[2] : ground() }; out.push(html`<button class="row ${i === S.cur ? 'cur' : ''}" data-act="coord" data-x="${p.x}" data-y="${p.y}" data-z="${p.z}"${m[2] ? raw(' data-exact="1"') : ''} role="option" id="r${i++}"><i class="glyph">${icon('target', 17)}</i><span><b>X ${p.x}　Z ${p.z}</b><small>${S.world.title}${msg.separator}${nearText({ ...p, world: S.world.name })}</small></span><em>${msg.go}</em></button>`) }
  const who = S.players.filter(p => p.name.toLowerCase().includes(low))
  if (who.length) out.push(html`<h2>${msg.onlinePlayers}</h2>`, who.map(p => playerRow(p, i++)))
  const fit = p => { const n = nameOf(p).toLowerCase(); return n === low ? 0 : n.startsWith(low) ? 1 : n.includes(low) ? 2 : p.group.toLowerCase().includes(low) ? 3 : 9 }
  const hit = S.places.filter(visible).map(p => ({ p, f: fit(p) })).filter(h => h.f < 9), best = w => Math.min(...hit.filter(h => h.p.world === w).map(h => h.f))
  const worlds = [...new Set(hit.map(h => h.p.world))].sort((a, b) => best(a) - best(b) || (b === S.world.name) - (a === S.world.name))
  for (const w of worlds) {
    const towns = named(w)
    out.push(html`<h2>${worldOf(w)?.title}</h2>`, hit.filter(h => h.p.world === w).sort((a, b) => a.f - b.f).slice(0, 40).map(({ p }) => row(p, `${p.x}, ${p.z}`, html`${p.group}${lineOf(p) ? ` · ${msg.lineName(lineOf(p).label)}` : by(p, towns)}`, i++)))
  }
  S.hits = i
  return html`<i id="cur"></i>${out}${!i ? html`<p class="empty">${msg.noResults(q)}<br>${msg.noResultsHint}</p>` : ''}`
}
function catalog() {
  const all = S.places.filter(p => p.world === S.world.name && visible(p))
  const cats = [...new Map(all.map(p => [p.set, p.group]))]
  cats.sort(([a], [b]) => orderOf(a) - orderOf(b))
  const own = cats.some(c => c[0] === S.cat)
  if (S.cat && !['@saved', '@recent'].includes(S.cat) && !own) S.cat = ''
  const c = here(), pickIds = ids => ids.map(id => S.places.find(p => p.id === id)).filter(Boolean)
  const list = S.cat === '@saved' ? pickIds([...S.fav]) : S.cat === '@recent' ? pickIds(S.recent) : all.filter(p => !S.cat || p.set === S.cat)
  if (S.cat !== '@recent') list.sort((a, b) => (b.world === S.world.name) - (a.world === S.world.name) || dist(a, c) - dist(b, c))
  const chip = (k, t, g) => html`<button data-act="cat" data-cat="${k}" aria-pressed="${String(S.cat === k)}">${categoryIcon(g)}${t}</button>`
  const lines = S.world.name === NE && net && !S.cat ? [...new Map([...net.stops.values()].map(s => [s.line.label, s.line])).values()] : []
  return html`<div class="chips categories">${chip('', `${msg.all} ${num(all.length)}`)}${cats.map(([k, t]) => chip(k, t, group(k)))}${S.recent.length ? chip('@recent', msg.recent) : ''}${chip('@saved', msg.favorites)}</div>
    ${S.world.name === AIR && (!S.cat || flightStops.some(s => s.set === S.cat)) ? flightEntry() : ''}
    ${lines.length ? html`<h2>${msg.lines}</h2><div class="lines">${lines.map(l => html`<button data-act="line" data-line="${l.label}">${badge(l)}${msg.lineName(l.label)}</button>`)}</div>` : ''}
    ${list.length ? html`<p class="hint">${S.cat === '@recent' ? msg.recentPlaces : msg.byDistance}</p>${list.map(p => row(p, p.world === S.world.name ? msg.blocks(dist(p, c)) : worldOf(p.world)?.title))}`
    : html`<p class="empty">${S.cat === '@saved' ? msg.noFavorites : S.failed ? html`${msg.placesFailed}<br><button class="main" data-act="reload">${msg.retry}</button>` : msg.emptyWorld(S.world.title)}</p>`}`
}
const NEARBY_PLACE_RADIUS = 3000
const CLOSE_ZOOM = 4
const nearbyPlaces = p => named(p.world)
  .filter(q => q !== p && !q.hidden)
  .map(q => ({ q, d: dist(p, q) }))
  .filter(({ d }) => d <= NEARBY_PLACE_RADIUS)
  .sort((a, b) => a.d - b.d)
  .slice(0, 6)
const nearButtons = p => html`<button data-act="near-view" data-k="close" aria-pressed="${String(S.area !== p.id)}">${msg.local}</button>
  <button data-act="near-view" data-k="area" aria-pressed="${String(S.area === p.id)}">${msg.area}</button>`
function showNearby(wide) {
  const p = S.sel
  if (!p || p.world !== S.world?.name || S.tour || !$('#near-list')) return
  const list = nearbyPlaces(p)
  if (!list.length) return
  S.area = wide ? p.id : null
  lift(null)
  if (mobile() && shelf.at === 'full') shelf.set('half')
  for (const b of document.querySelectorAll('.near-switch button')) b.setAttribute('aria-pressed', String((b.dataset.k === 'area') === wide))
  if (wide) fit([p, ...list.map(({ q }) => q)], CLOSE_ZOOM - 1, true)
  else go(p, CLOSE_ZOOM)
}
function detail(p) {
  const flight = flightEntry(p, true)
  const note = cfg.notes[`${p.world}/${p.label}`] || {}, desc = note.desc || p.desc, href = /^(https?:\/\/|\.{0,2}\/)/.test(note.link || '') && note.link
  const twin = twinOf(p), l = lineOf(p), near = nearbyPlaces(p), fav = S.fav.has(p.id)
  return html`${whoPlace(p)}<button class="coords" data-act="copy" aria-label="${msg.copyCoords}"><span>X<b>${p.x}</b></span><span>Y<b>${p.y}</b></span><span>Z<b>${p.z}</b></span><i class="swapper">${icon('copy', 18)}${icon('check', 18)}</i></button>
    ${desc ? html`<p class="desc">${desc}</p>` : ''}${href ? html`<p class="desc"><a href="${href}" target="_blank" rel="noopener">${msg.about}</a></p>` : ''}
    <div class="acts"><button data-act="share"><i class="swapper">${icon('link')}${icon('check')}</i>${msg.link}</button><button data-act="fav" aria-pressed="${String(fav)}">${icon('star')}<span>${fav ? msg.saved : msg.save}</span></button></div>
    ${twin || l || flight ? html`<div class="links">${twin ? html`<button class="row" data-act="place" data-id="${twin.id}">${glyph(twin)}<span><small>${msg.counterpart + ' · ' + worldOf(twin.world)?.title}</small><b>${twin.label}</b></span>${lineOf(twin) ? badge(lineOf(twin)) : ''}${icon('next', 16)}</button>` : ''}${l ? html`<button class="row" data-act="line" data-line="${l.label}">${badge(l)}<span><small>${msg.onLine}</small><b>${msg.lineName(l.label)}</b></span>${icon('next', 16)}</button>` : ''}${flight}</div>` : ''}
    ${near.length ? html`<div class="near-head"><h2>${msg.nearby}</h2>
      <div class="near-switch" role="group" aria-label="${msg.nearView}">${nearButtons(p)}</div></div>
      <div id="near-list">${near.map(({ q, d }) => row(q, html`${bearing(p, q)}${msg.blocks(d)}`, `${q.group} · ${heading(p, q)}`))}</div>` : ''}`
}
function twinOf(p) {
  if (!exits) return null
  if (p.world === NE) { const e = exits.get(p.id); return e?.named ? S.places.find(q => q.world === OW && q.label === e.named && q.x === e.x && q.z === e.z) : null }
  if (p.world !== OW) return null
  for (const [id, e] of exits) if (e.named === p.label && e.x === p.x && e.z === p.z) return S.places.find(q => q.id === id)
  return null
}
const playerRow = (p, i) => html`<button class="row ${S.follow === p.account ? 'on' : ''} ${i !== undefined && i === S.cur ? 'cur' : ''}" data-act="follow" aria-description="${S.follow === p.account ? msg.stopFollowing : p.world ? msg.followPlayer : unavailableLocation}" data-who="${p.account}"${i !== undefined ? html` role="option" id="r${i}"` : ''}>${face(p.account, 40)}<span><b>${p.name}</b><small>${p.world ? `${worldOf(p.world)?.title ?? p.world}${msg.separator}${nearText(p)}` : unavailableLocation}</small></span>${S.follow === p.account ? html`<em>${msg.following}</em>` : ''}</button>`
const players = () => html`${S.players.length ? S.players.map(p => playerRow(p)) : html`<div class="none"><span>${msg.noPlayers}</span>${S.places.some(inTour) ? html`<button data-act="tour">${msg.tour}</button>` : ""}</div>`}`
const chatRows = () => S.chat.length ? S.chat.map(m => html`<div class="msg">${m.account ? face(m.account, 24) : html`<i class="web">${msg.web}</i>`}<p><b>${m.playerName ? plain(m.playerName) : m.account || msg.guest}</b><time>${new Date(m.timestamp).toTimeString().slice(0, 5)}</time><br>${plain(m.message)}</p></div>`) : html`<p class="empty">${msg.emptyChat}</p>`
/* 聊天：左下角，和 LiveAtlas 的位置一致。收起时按钮上显示最新一条 */
function drawChat() {
  const el = $('#chat'), last = S.chat.at(-1), can = S.server.allowwebchat && !S.server['webchat-requires-login']
  el.hidden = !S.server.allowchat; el.classList.toggle('open', S.talking); document.body.classList.toggle('talking', S.talking && !el.hidden)
  if (!el.firstChild) set(el, html`<button id="chat-tab" data-act="chat" aria-controls="talk">${icon('chat', 20)}<span></span><sup hidden></sup>${icon('chev', 18)}</button><div id="talk" role="log"></div>${can ? html`<form id="say"><input id="line" autocomplete="off" enterkeyhint="send" maxlength="${S.server.chatlengthlimit || 256}" placeholder="${msg.sendTo}" aria-label="${msg.message}"><button class="main">${msg.send}</button></form>` : ''}`)
  const b = $('#chat-tab'), n = b.querySelector('sup'), box = $('#talk'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 40
  b.setAttribute('aria-expanded', S.talking); b.setAttribute('aria-label', S.unread ? msg.unread(S.unread) : msg.chat)
  b.querySelector('span').textContent = !S.talking && S.unread && last ? `${last.playerName ? plain(last.playerName) : last.account || msg.guest}${msg.colon}${plain(last.message)}` : msg.chat
  n.hidden = !S.unread; n.textContent = S.unread > 99 ? '99+' : S.unread
  set(box, chatRows()); if (stick) box.scrollTop = 1e6
}
let chatting = null
function talk(on = !S.talking, type = false) {
  if (!S.server.allowchat) return
  const el = $('#chat'), was = el.getBoundingClientRect(), turn = on !== S.talking
  S.talking = on; if (on) { S.unread = 0; if (mobile()) { shelf.set('peek'); if (S.pop) popup(S.pop) } }
  if (!mobile()) store.set('chat', on)
  chatting?.cancel(); drawChat()
  // 和左上面板同一套展开动画；途中再点，从当前大小接着走
  if (turn && !still()) {
    const w = el.offsetWidth, h = el.offsetHeight
    if (on) el.style.setProperty('--full', w + 'px')
    el.classList.add('moving')
    const a = chatting = el.animate([{ width: was.width + 'px', height: was.height + 'px' }, { width: w + 'px', height: h + 'px' }], { duration: 380, easing: EASE })
    a.onfinish = a.oncancel = () => { if (chatting === a) { chatting = null; el.classList.remove('moving') } }
  }
  if (on) { $('#talk').scrollTop = 1e6; if (type) $('#line')?.focus({ preventScroll: true }) } else $('#line')?.blur()
}

/** 打开地点或线路前记住在哪个标签，关掉时回到那里 */
function home() { if (!S.sel && !S.line) S.from = S.tab; drop() }
/** 去一个没有标记的坐标：先退出旧地点和线路，留一个十字和坐标条。地址栏、分享和画面都以它为准 */
async function aimAt(p, zoom = 5) {
  if (S.tour) stopTour(false)
  // 坐标已经到手，搜索词不留进历史：返回时直接回到原来的地点或线路
  $('#query').value = ''; unfollow(); keepTrail(); home(); S.sel = S.line = null; S.tab = S.from
  const at = S.aim = { ...p, world: p.world || S.world.name }
  $('#query').blur(); if (mobile()) shelf.set('peek')
  render(); paintPins(); focusLine(); drawBar(); drawAim()
  if (await visit(at, zoom) && S.aim === at) { ripple(ll(at), '#0a6cff', true); saveHash() }
}
let cross
function drawAim() { document.body.classList.toggle('aiming', !!S.aim); cross?.remove(); cross = S.aim?.world === S.world.name ? mark(ll(S.aim), 'aim', html`<span></span>`, { zIndexOffset: 70000 }).addTo(map) : null }
function drop() { document.body.classList.remove('aiming'); if (!S.aim) return; S.aim = null; drawAim(); drawBar(); saveHash() }
async function select(p, { move = true, zoom = CLOSE_ZOOM, fromList = false } = {}) {
  if (S.tour) stopTour(false)
  if (S.sel !== p) keepTrail()
  home(); S.sel = p; S.line = null; S.tab = 'places'; $('#query').value = ''; $('#query').blur(); show()
  if (p.id) { S.recent = [p.id, ...S.recent.filter(i => i !== p.id)].slice(0, 12); store.set('recent', S.recent) }
  render({ dir: fromList ? 0 : 1, fadeDetail: fromList })
  let ok = true; const far = p.world !== S.world.name || map.latLngToContainerPoint(ll(p)).distanceTo(middle()) > 500
  if (p.world === S.world.name) {
    if (pinList.some(q => q.p === p)) paintPins(); else drawPins()
    focusLine()
    // 从地图上点的，看得见就不动；名字被挡住才小幅挪开
    ok = move ? await go(p, zoom) : await tuck()
  } else ok = await visit(p, zoom)
  if (ok && S.sel === p) { land(p, far); focusLine() }
  saveHash()
}
function unselect() { drop(); S.sel = S.line = null; S.tab = S.from; S.trail.length = 0; paintPins(); focusLine(); render({ dir: -1 }); saveHash() }
function setTab(t) {
  if (t === S.tab && !query() && !S.sel && !S.line && !mobile()) return fold()
  S.tab = t
  if (S.sel || S.line) { S.sel = S.line = null; S.trail.length = 0; paintPins(); focusLine(); saveHash() }
  $('#query').value = ''; open(); render()
}
function fold() { const h = $('#panel').offsetHeight; S.open = !S.open; render({ keep: true, h }) }

/* ───────── 外围控件 ───────── */
function drawChrome() {
  document.body.dataset.flat = S.map.inclination === 90 ? 1 : 0;
  seg($('#worlds'), S.worlds.map(w => ({ k: w.name, t: w.title, act: 'world' })), S.world.name)
  $('#angle').hidden = S.world.maps.length < 2
  seg($('#angle'), S.world.maps.map((m, i) => ({ k: String(i), t: plain(m.title) || m.name, act: 'map' })), String(S.world.maps.indexOf(S.map)))
  drawTools(); drawSky(); drawStatus()
}
function drawTools() {
  const el = $('#tools'), t = [['layers', 'layers', msg.layers, S.pop === 'layers'], ['more', 'more', msg.more, S.pop === 'more']]
  $('#tour-launch').hidden = S.ready && !S.places.some(inTour)
  if (!el.firstChild) set(el, t.map(([a, i, n]) => html`<button data-act="${a}" aria-label="${n}">${icon(i, 21)}<span>${n}</span></button>`))
  t.forEach(([a, , , on]) => el.querySelector(`[data-act=${a}]`).setAttribute('aria-pressed', String(!!on)))
}
const showSky = weather($('#sky'))
function drawSky() {
  const el = $('#sky')
  // 两个有天气的世界之间保留卡片位置，等首包到达再更新读数。
  const available = S.world && S.world.name !== NE && !['nether','the_end'].includes(String(S.world.environment).toLowerCase())
  const pending = available && S.online && !S.clock
  const none = !available || (pending && el.hidden)
  if (el.hidden !== none) el.hidden = none
  document.body.classList.toggle('nosky', none)
  document.body.classList.toggle('offline', !S.online)
  if (!none) showSky(S.clock, S.online)
}
let cursor = null
function drawStatus() {
  const p = cursor || (S.proj && here()); if (!p) return
  const x = Math.floor(p.x), z = Math.floor(p.z)
  set($('#status'), html`<b>${S.map.inclination === 90 ? '' : msg.approx}X ${x}　Z ${z}</b><i class="spin" title="${msg.loadingMap}"></i>`)
}
const sw = (a, on, t, s, d = '') => html`<button class="switch" data-act="${a}" data-key="${d}" aria-pressed="${String(!!on)}">${a === 'layer' ? categoryIcon(group(d)) : ''}<span><b>${t}</b>${s ? html`<small>${s}</small>` : ''}</span><i></i></button>`
/** 菜单的高低跟着按钮走，但不越出屏幕，手机上也不压住底部面板 */
function placePop(kind) {
  const el = $('#pop'), toolsTop = $('#tools').getBoundingClientRect().top
  const buttonTop = toolsTop + $(`#tools [data-act=${kind}]`).offsetTop
  // 让菜单停在漫游入口下方。手机横屏时优先给滚动内容留出空间。
  const end = mobile() ? innerHeight - shelf.height() - 68 : innerHeight - 76
  const belowCards = Math.max(toolsTop, $('#sky').getBoundingClientRect().bottom + 8)
  const top = Math.max(0, Math.min(belowCards, end - 120))
  el.classList.toggle('compact', top < toolsTop - 1)
  el.lastElementChild.style.maxHeight = Math.max(80, end - top) + 'px'
  el.style.top = Math.max(top, Math.min(buttonTop - 4, end - el.offsetHeight)) + 'px'
}
/** 玻璃外壳单独变形，文字和开关始终是原尺寸。中途反向时从眼前的大小接着走 */
let shell = []
function popup(kind) {
  const el = $('#pop'), [skin, inner] = el.children, was = S.pop, live = !el.hidden, r0 = live && skin.getBoundingClientRect(), o0 = live ? getComputedStyle(skin).opacity : 0.35, seen = live ? getComputedStyle(inner).opacity : 0
  S.pop = was === kind ? null : kind
  shell.forEach(a => { a.onfinish = null; a.cancel() }); shell = []
  el.querySelector('.past')?.remove()
  if (S.pop) {
    if (was && !still()) { const c = inner.cloneNode(true); c.className = 'in past'; c.inert = true; el.append(c); c.scrollTop = inner.scrollTop; c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }).onfinish = () => c.remove() }
    el.hidden = false; drawPop(inner, sw); inner.scrollTop = 0; if (mobile() && shelf.at === 'full') shelf.set('half'); placePop(S.pop)
  }
  el.inert = !S.pop; drawTools(); paintPins()
  if (still()) { el.hidden = !S.pop; return }
  const e = el.getBoundingClientRect(), b = $(`#tools [data-act=${S.pop || was}]`).getBoundingClientRect(), box = r => ({ left: r.left - e.left + 'px', top: r.top - e.top + 'px', right: e.right - r.right + 'px', bottom: e.bottom - r.bottom + 'px' })
  const from = box(r0 || b), to = box(S.pop ? e : b), run = (n, k, duration, o) => shell.push(n.animate(k, { duration, easing: EASE, fill: 'both', ...o })), pick = (b, ...k) => Object.fromEntries(k.map(i => [i, b[i]]))
  // 靠按钮的一边先到，远端再舒展开
  run(skin, [pick(from, 'right'), pick(to, 'right')], S.pop ? 130 : 170); run(skin, [pick(from, 'left', 'top', 'bottom'), pick(to, 'left', 'top', 'bottom')], S.pop ? 290 : 170)
  if (S.pop) { run(skin, [{ opacity: o0 }, { opacity: 1 }], 150, { easing: 'linear' }); run(inner, [{ opacity: was ? 0 : seen, transform: 'translateX(4px)' }, { opacity: 1, transform: 'none' }], 150, { delay: was ? 50 : live ? 0 : 110 }) }
  else { run(inner, [{ opacity: seen }, { opacity: 0 }], 80, { easing: 'linear' }); run(skin, [{ opacity: o0 }, { opacity: o0, offset: 0.5 }, { opacity: 0 }], 170, { easing: 'linear' }) }
  shell.at(-1).onfinish = () => { if (S.pop) return; el.hidden = true; shell.forEach(a => a.cancel()); shell = []; paintPins() }
}
function drawPop(el, sw) {
  const chips = (act, now, list) => html`<div class="chips">${list.map(([k, t]) => html`<button data-act="${act}" data-to="${k}" aria-pressed="${String(now === k)}">${t}</button>`)}</div>`
  if (S.pop === 'layers') {
    const g = new Map(); for (const s of S.markers.get(S.world.name)?.sets || []) if (s.count) g.set(s.id, s)
    set(el, html`<h2>${msg.worldLayers(S.world.title)}</h2>${[...g.values()].sort((a,b) => orderOf(a.id) - orderOf(b.id)).map(s => sw('layer', s.hidden ? S.on.has(s.id) : !S.off.has(s.id), s.group, '', s.id))}
      <h2>${msg.overlays}</h2>${sw('players', S.showPlayers, msg.onlinePlayers)}${sw('labels', S.labels, msg.labels)}${S.world.name===AIR?flightEntry(S.sel)||flightEntry():''}`)
  } else if (S.pop === 'more') {
    set(el, html`<h2>${msg.appearance}</h2>${chips('theme', document.documentElement.dataset.theme || '', [['', msg.system], ['light', msg.light], ['dark', msg.dark]])}
      <h2>${msg.effects}</h2>${chips('fx', fx.want, [['auto', msg.automatic], ['full', msg.full], ['low', msg.performance]])}<p class="fine">${{ full: msg.glass, lite: msg.blur, low: msg.opaque }[fx.level]}</p>
      ${cfg.classic ? html`<h2>${msg.otherPages}</h2><a href="${BASE}${cfg.classic}${location.hash}">${msg.classic}</a>` : ''}
      ${mobile() ? '' : html`<h2>${msg.shortcuts}</h2><dl><dt>/</dt><dd>${msg.keySearch}</dd><dt>1 – 9</dt><dd>${msg.keyWorld}</dd><dt>V</dt><dd>${msg.keyView}</dd><dt>T</dt><dd>${msg.chat}</dd><dt>B</dt><dd>${msg.back}</dd><dt>H</dt><dd>${msg.hide}</dd><dt>Esc</dt><dd>${msg.escape}</dd></dl>`}<p class="fine">${msg.copyHint}</p>`)
  }
}
/** 内容有变时原地更新。结构没变就只改开关状态，滑块才滑得起来 */
function repop() {
  if (!S.pop) return
  const el = $('#pop').children[1], next = document.createElement('div'), t = el.scrollTop, keys = n => [...n.querySelectorAll('[data-act],a')].map(b => (b.dataset.act || b.href) + b.dataset.key + b.dataset.to).join()
  drawPop(next, sw)
  if (keys(next) === keys(el)) { const to = [...next.querySelectorAll('[aria-pressed]')]; el.querySelectorAll('[aria-pressed]').forEach((b, i) => b.setAttribute('aria-pressed', to[i].getAttribute('aria-pressed'))); const f = [...next.querySelectorAll('.fine')]; el.querySelectorAll('.fine').forEach((p, i) => { p.textContent = f[i].textContent }) }
  else { el.replaceChildren(...next.childNodes); placePop(S.pop); el.scrollTop = t }
}

/* 底部操作条：逛逛、跟随共用 */
function showBar(cls, inner) { const el = $('#bar'); document.body.classList.toggle('barred', !!cls); if (!cls) { el.hidden = true; return } el.className = 'glass solid ' + cls; set(el, inner); el.hidden = false }
function drawBar() {
  if (S.tour) return
  const p = S.follow && S.players.find(p => p.account === S.follow)
  if (!p && S.aim) { const a = S.aim, last = S.trail.at(-1); return showBar('spot', html`${last ? html`<button data-act="back" aria-label="${msg.returnTo(last.name)}">${icon('back', 18)}</button>` : ''}<div><b>X ${a.x}${a.exact ? `　Y ${a.y}` : ''}　Z ${a.z}</b><small>${worldOf(a.world)?.title}${msg.separator}${nearText(a, null, msg.noNearby)}</small></div><button data-act="aim-copy" aria-label="${msg.copyCoords}"><i class="swapper">${icon('copy', 18)}${icon('check', 18)}</i></button><button data-act="aim-link" aria-label="${msg.copyLink}"><i class="swapper">${icon('link', 18)}${icon('check', 18)}</i></button><button data-act="aim-shut" aria-label="${msg.close}">${icon('x', 18)}</button>`) }
  if (!p) return showBar()
  showBar('follow', html`${face(p.account, 32)}<div><b>${p.name}</b><small>${S.online ? msg.followHint : msg.followLost}</small></div><button data-act="follow" data-who="${p.account}">${msg.stop}</button>`)
}
/* 随便逛逛 */
function startTour() {
  const list = S.places.filter(p => inTour(p))
  // 只有一站的世界放进「全部」，单独循环会一直飞回原地。
  const counts = new Map()
  for (const {world} of list) counts.set(world, (counts.get(world) || 0) + 1)
  const has = w => counts.get(w) > 1
  if (!list.length) return toast(msg.tourEmpty)
  for (let i = list.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  if (S.pop) popup(S.pop)
  unfollow(); keepTrail(); home(); $('#query').value = ''; $('#query').blur(); S.cur = -1; lift(null)
  S.tour = { all: list, worlds: S.worlds.filter(w => has(w.name)), i: -1, n: 0, left: 0 }
  // 上次选过就沿用；没选过就只逛当前这个世界
  const w = store.get('tour', S.world.name); scope(has(w) ? w : ''); document.body.classList.add('bare')
  showBar('tour', html`${counts.size > 1 && S.tour.worlds.length ? html`<nav class="seg" aria-label="${msg.tourWorld}"></nav>` : ''}<section id="stop"><button data-act="hold"></button><button data-act="next">${msg.next}</button><button class="main" data-act="end">${msg.viewPlace}</button></section><span class="tour-track" aria-hidden="true"><i class="run"></i></span>`)
  step(1)
}
/** 限定逛哪个世界，空字符串是全部 */
function scope(w) { const t = S.tour; t.world = w; t.list = w ? t.all.filter(p => p.world === w) : t.all; t.i = t.list.indexOf(S.sel) }
/** 按钮只改字不重建，换站时手指不用追着点 */
function drawTour() {
  const t = S.tour, n = $('#bar .seg'); if (n) seg(n, [{ k: '', t: msg.all, act: 'scope' }, ...t.worlds.map(w => ({ k: w.name, t: w.title, act: 'scope' }))], t.world)
  $('#bar [data-act=hold]').textContent = t.hold ? msg.resume : msg.pause
}
const nap = ms => new Promise(r => setTimeout(r, ms))
// 世界切换栏在窄屏会换行，按实测高度留出画面并重新定位选中底块。
new ResizeObserver(() => {
  if (!S.tour) return
  $('#cap').style.setProperty('--bar-height', $('#bar').offsetHeight + 'px')
  const seg = $('#bar .seg')
  if (seg) slide(seg)
}).observe($('#bar'))
// 将地点放在海报留给地图的区域，横屏偏右，竖屏偏上。
function tourFrame(p, s = map.getSize()) {
  const portrait = matchMedia('(max-width:760px) and (orientation:portrait)').matches
  const sky = cfg.notes[`${p.world}/${p.label}`]?.tourOffset ?? .05
  const y = portrait ? Math.max(120, s.y - $('#bar').offsetHeight) * (.31 + sky * .7) : s.y * (.5 + sky)
  const level = cfg.notes[`${p.world}/${p.label}`]?.tourZoom ?? cfg.tour.zoom?.[p.set] ?? 4
  // 近拍时让主体远离海报边缘，窄屏留出周围环境。
  const close = level >= 6
  const at = L.point(s.x * (portrait ? .5 : close ? .73 : .69), y)
  const zoom = level - Number(portrait || s.y < 480 || (close && s.x < 1024))
  return { at, zoom }
}
function title(p) {
  const el = $('#cap')
  if (p) {
    const t = S.tour, theme = placeGroup(p)
    $('#bar').style.setProperty('--tour-color', theme.card || theme.color)
    drawPrint(el, p, theme, worldOf(p.world).title, nextPrint(t), t.i, t.list.length, $('#bar').offsetHeight)
  }
  el.classList.toggle('on', !!p)
}
async function step(d) {
  const t = S.tour; if (!t) return
  const n = ++t.n, gone = () => S.tour !== t || t.n !== n
  clearTimeout(t.timer); t.bar?.cancel(); t.bar = null; t.here = false; t.t0 = 0; t.left = cfg.tour.seconds * 1000
  t.i = (t.i + d + t.list.length) % t.list.length
  const p = t.list[t.i]; S.area = null; S.sel = p; S.line = null; title(); drawTour()
  const going = visit(p, tourFrame(p).zoom); if (pinList.some(q => q.p === p)) paintPins(); else drawPins()
  // 半路被手指按停：当作暂停，等人点“继续”
  if (!await going) { if (!gone()) { t.hold = true; drawTour() } return }
  // 等眼前的瓦片清楚了再开始看，最多等一秒半
  for (let i = 0; i < 25 && !gone() && !tiles.sharpAt(ll(p)); i++) await nap(60)
  if (!gone()) await nap(120)
  if (gone()) return
  t.here = true; title(p)
  if (!still()) { t.bar = $('#bar .run').animate([{ clipPath: 'inset(0 100% 0 0 round 9px)' }, { clipPath: 'inset(0 0% 0 0 round 9px)' }], { duration: t.left, fill: 'both' }); t.bar.pause() }
  count()
}
/** 观景倒计时。暂停时进度留着，继续时接着走 */
function count() {
  const t = S.tour; if (!t?.here) return
  clearTimeout(t.timer); if (t.t0) t.left -= performance.now() - t.t0; t.t0 = 0
  if (t.hold) { t.bar?.pause(); return }
  t.t0 = performance.now(); t.timer = setTimeout(() => step(1), Math.max(0, t.left)); t.bar?.play()
}
function pauseTour(away) { const t = S.tour; if (!t) return; t.hold = true; drawTour(); count(); if (away) { t.here = false; title() } }
function stopTour(show = true) {
  const t = S.tour; if (!t) return
  clearTimeout(t.timer); t.bar?.cancel(); t.n++; S.tour = null
  const flying = cam.on; title()
  $('#bar').style.removeProperty('--tour-color')
  document.body.classList.remove('bare'); drawTools(); drawBar()
  if (!show || !S.sel) { paintPins(); return }
  S.tab = 'places'; open(); render({ fadeDetail: true })
  const p = S.sel, at = map.latLngToContainerPoint(ll(p)), s = map.getSize()
  const hidden = flying || at.x < side() + 90 || at.x > s.x - 90 || at.y < 60 || at.y > (mobile() ? s.y - shelf.height() - 50 : s.y - 60)
  paintPins(); (hidden ? visit(p, Math.round(flying ? 5 : map.getZoom())) : Promise.resolve(true)).then(ok => { if (ok && S.sel === p) { land(p, false); saveHash() } })
}

/* 右键菜单 */
let spot
function menu(e) {
  if (!S.world || S.air) return
  spot = { world: S.world.name, y: ground(), ...S.proj.toWorld(e.latlng, ground()) }; spot.x = Math.floor(spot.x); spot.z = Math.floor(spot.z)
  const w = spot.world, el = $('#ctx'), b = (a, t, i) => html`<button role="menuitem" data-act="${a}">${icon(i, 17)}${t}</button>`
  const other = w === OW ? worldOf(NE) : w === NE ? worldOf(OW) : null
  set(el, html`<p>X ${spot.x}　Z ${spot.z}</p>${b('ctx-copy', msg.copyCoords, 'copy')}${b('ctx-link', msg.copyHere, 'link')}${other ? b('ctx-other', msg.showIn(other.title), 'portal') : ''}`)
  el.hidden = false
  const x = Math.min(e.containerPoint.x, innerWidth - el.offsetWidth - 8), y = Math.min(e.containerPoint.y, innerHeight - el.offsetHeight - 8)
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transformOrigin = `${e.containerPoint.x - x}px ${e.containerPoint.y - y}px`
  ripple(e.latlng, '#0a6cff')
}

/* ───────── 链接：沿用旧版 #世界;视角;x,y,z;缩放，末尾多一段地点 id ───────── */
let writing = ''
const link = (p, z = Math.max(4, Math.round(map.getZoom())), id = '') => location.href.split('#')[0] + `#${encodeURIComponent(p.world || S.world.name)};${encodeURIComponent(p.world && p.world !== S.world.name ? worldOf(p.world).maps[0].name : S.map.name)};${[p.x, p.y, p.z].map(Math.round).join(',')};${z}${id && ';' + encodeURIComponent(id)}`
function saveHash() {
  if (!S.world || S.tour || cam.on || S.want || S.air || map.getZoom() < 0) return
  // 地点已经拖出画面，链接就只记画面，免得在手机上打开又被带回旧地点
  const u = link(S.aim?.world === S.world.name ? S.aim : { ...here(), world: S.world.name }, Math.round(map.getZoom()), S.tab === 'places' && S.sel?.world === S.world.name && map.getBounds().contains(ll(S.sel)) ? S.sel.id : '')
  writing = u.slice(u.indexOf('#')); history.replaceState(null, '', writing)
}
function parseHash() { try { return location.hash.slice(1).split(';').map(decodeURIComponent) } catch { return [] } }
/** 手机屏幕窄，电脑上分享的画面里选中地点可能落在屏幕外或面板下，这时把它移进来 */
function reveal(p) {
  if (!p || !mobile() || p.world !== S.world.name) return
  const a = map.latLngToContainerPoint(ll(p)), m = middle()
  if (Math.abs(a.x - m.x) > innerWidth / 2 - 40 || Math.abs(a.y - m.y) > m.y - 136) go(p, Math.round(map.getZoom()))
}
function readHash() {
  const part = parseHash()
  S.air?.dismiss()
  if (S.world) drop()
  const w = worldOf(part[0]) || worldOf(cfg.start.world || S.server.defaultworld) || S.worlds[0], m = w.maps.find(m => m.name === part[1]) || (!part[0] && w.maps.find(m => m.name === (cfg.start.map || S.server.defaultmap))) || w.maps.at(-1)
  const n = (part[2] || '').split(',').map(Number), at = n.length === 3 && n.every(Number.isFinite) ? { x: n[0], y: n[1], z: n[2] } : w.center, z = part[3] !== undefined && part[3] !== '' && Number.isFinite(+part[3]) ? +part[3] : cfg.start.zoom ?? S.server.defaultzoom ?? 3
  S.area = null
  S.sel = part[4] ? S.places.find(p => p.id === part[4]) || null : null; S.line = null; S.from = 'players'; S.tab = part[4] ? 'places' : 'players'; S.trail.length = 0
  // 地点还没载入时先记着，期间不改写地址栏，免得把分享链接里的地点冲掉
  S.want = !S.ready && part[4] || null
  if (part[4]) open()
  const zoom = Math.round(Math.max(0, Math.min(z, m.mapzoomout + m.mapzoomin)))
  const there = w === S.world && m === S.map ? go(at, zoom) : useMap(w, m, at, zoom); there.then(ok => ok && reveal(S.sel))
  paintPins(); render()
}

/* ───────── 数据 ───────── */
const json = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error('HTTP ' + r.status); return await r.json() } finally { clearTimeout(t) } }
async function loadMarkers(w) {
  S.markers.set(w, readMarkers(w, await json(`${BASE}tiles/_markers_/marker_${encodeURIComponent(w)}.json?_=${Date.now()}`)))
  if (w === AIR) loadStations(S.markers.get(w))
  const id = S.sel?.id; S.places = S.worlds.flatMap(w => S.markers.get(w.name)?.places || [])
  if (id) S.sel = S.places.find(p => p.id === id) || null
  buildTransit()
}
async function loadAll() {
  const got = await Promise.allSettled(S.worlds.map(w => loadMarkers(w.name).then(() => { if (w === S.world) drawPins() })))
  S.failed = got.some(r => r.status === 'rejected'); S.ready = true
  if (S.failed) toast(msg.someMissing)
  if (S.want && !S.sel) S.sel = S.places.find(p => p.id === S.want) || null
  S.want = null
  if (S.sel && !pinList.some(q => q.p === S.sel)) drawPins(); else paintPins()
  focusLine(); render({ keep: true }); if (S.sel) { land(S.sel); reveal(S.sel) }
  drawTools(); saveHash(); stockUp()
}
let timer, run = 0, fails = 0, stale
function setOnline(on) { if (S.online === on) return; S.online = on; drawSky(); drawPlayers(); drawBar(); if (S.tab === 'players' && !query()) render({ keep: true }) }
async function poll(now) {
  clearTimeout(timer)
  if (!now && document.hidden) return
  const id = ++run, w = S.world.name
  try {
    const d = await json(`${BASE}up/world/${encodeURIComponent(w)}/${S.stamp}`)
    if (id !== run) return
    const first = !S.stamp; S.stamp = d.timestamp; fails = 0
    const back = !S.online
    apply(d, w, first, back)
  } catch (e) {
    if (id !== run) return
    if (!(e instanceof TypeError || e instanceof SyntaxError || /HTTP|abort/i.test(e.name + e.message))) console.error(e)
    if (++fails > 1) setOnline(false)
  }
  timer = setTimeout(poll, Math.min(30000, (S.server.updaterate || 2000) * 2 ** Math.min(fails, 4)))
}
function apply(d, w, first, back) {
  S.clock = { world: w, ticks: d.servertime, at: Date.now(), storm: d.hasStorm, thunder: d.isThundering }
  const sig = JSON.stringify([d.players, d.currentcount])
  const list = (d.players || []).map(p => ({ name: plain(p.name) || p.account, account: p.account || plain(p.name), world: worldOf(p.world) ? p.world : null, x: p.x, y: p.y, z: p.z })).sort((a, b) => a.name.localeCompare(b.name, msg.lang))
  const moved = sig !== S.sig, count = d.currentcount !== S.count || list.length !== S.players.length
  S.sig = sig; S.players = list; S.count = d.currentcount
  let said = false
  for (const u of d.updates || []) {
    if (u.type === 'tile') {
      const t = parseTile(u.name); if (!t) continue
      if (t.prefix === S.map.prefix) { tiles.refresh(u.name, u.timestamp); under.refresh(u.name, u.timestamp) }
    } else if (u.type === 'chat') { if (!S.chat.some(m => m.timestamp === u.timestamp && m.message === u.message)) { S.chat.push(u); S.chat = S.chat.slice(-200); said = true; if (!S.talking && !first) S.unread++ }
    } else if (u.type === 'component' && u.ctype === 'markers' && !first && !String(u.id).startsWith('_spawn')) {
      clearTimeout(stale); stale = setTimeout(() => loadMarkers(w).then(() => { drawPins(); drawTools(); if (S.tab === 'places') render({ keep: true }) }).catch(() => {}), 2500)
    }
  }
  if (back) { marks.forEach(k => { k.seen = 0 }); setOnline(true) }
  drawPlayers()
  const q = query()
  if (count) drawTabs()
  if (said) drawChat()
  if (!q && moved && S.tab === 'players') render({ keep: true, h: count ? $('#panel').offsetHeight : 0 })
  // 搜索时有人上下线：结果跟着变，键盘停在原来那一条上
  if (q && moved) { const key = r => r?.dataset.id || r?.dataset.who, was = key($('#body .row.cur')); render({ keep: true }); const i = [...document.querySelectorAll('#body [role=option]')].findIndex(r => key(r) === was); if (i >= 0 && i !== S.cur) { $('#r' + S.cur)?.classList.remove('cur'); S.cur = i; $('#r' + i).classList.add('cur'); placeCur() } }
  const f = S.follow && list.find(p => p.account === S.follow)
  if (S.follow && !f?.world) { toast(f ? msg.lostPlayer : msg.followLeft); unfollow() } else if (f && f.world !== w) viewWorld(f.world, f, Math.round(map.getZoom()))
  drawSky()
}
let lastSay = 0
async function say(text) {
  const wait = (S.server['webchat-interval'] || 5) * 1000 - (Date.now() - lastSay)
  if (wait > 0) return toast(msg.cooldown(Math.ceil(wait / 1000)))
  lastSay = Date.now()
  try { const r = await fetch(BASE + 'up/sendmessage', { method: 'POST', credentials: 'include', body: JSON.stringify({ name: null, message: text }) }); if (!r.ok) throw r; const i = $('#line'); if (i) i.value = '' } catch (e) { toast(e.status === 403 ? msg.tooFast : msg.sendFailed) }
}

/* ───────── 操作 ───────── */
/** 复制成功时按钮图标变对勾；不行就把文字摆出来让人手动选 */
async function copyFrom(b, text, said) {
  if (await copy(text)) { toast(said || msg.copied(text)); if (b?.isConnected) { b.classList.add('done'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('done'), 1500) } return }
  showBar('manual', html`<div><small>${msg.manual}</small><input readonly value="${text}" aria-label="${msg.clipboard}"></div><button class="main" data-act="shut">${msg.done}</button>`); $('#bar input').select()
}
const flip = (s, k) => { s.has(k) ? s.delete(k) : s.add(k) }
function flights(id, target, filter='', glide=true) {
  if (!flightOrigin || !worldOf(AIR)) return
  if(document.getElementById('airways'))return
  if(S.world.name!==AIR){
    viewWorld(AIR).then(ok=>{if(ok)flights(id,target,filter,glide)})
    return
  }
  unfollow()
  S.air=satelliteAir({map,cam,ll,still,glide,layers:[under,tiles],finish:()=>{S.air=null;paintPins();saveHash()}})
  openFlights(id, { target, initialFilter:filter, geo:S.air, flat:S.map.inclination===90,
    canSwitch: S.world.maps.some(m => (m.inclination === 90) !== (S.map.inclination === 90)),
    changeView:(origin,dest,tab,flat)=>{
      const next=S.world.maps.find(m=>(m.inclination===90)===flat)
      if(next&&next!==S.map) useMap(S.world,next)
      flights(origin,dest,tab,false)
    },
    locate: s => aimAt({x:s.x,y:s.y,z:s.z,world:AIR,exact:true},6),
    details: s => {
      const p=S.places.find(p=>p.id===s.key)
      if(p) { S.open=true; select(p) }
      else aimAt({x:s.x,y:s.y,z:s.z,world:AIR,exact:true},5)
    }
  })
}
const A = {
  flights: b => { if(S.pop)popup(S.pop);flights(b.dataset.station) },
  'near-view': b => showNearby(b.dataset.k === 'area'),
  place: b => { const p = S.places.find(p => p.id === b.dataset.id); if (p) select(p, { fromList: true }) },
  coord: b => aimAt({ x: +b.dataset.x, y: +b.dataset.y, z: +b.dataset.z, exact: !!b.dataset.exact }),
  'aim-copy': b => copyFrom(b, S.aim.exact ? xyz(S.aim) : `${S.aim.x} ${S.aim.z}`), 'aim-link': b => copyFrom(b, link(S.aim, 5), msg.linkCopied), 'aim-shut': () => drop(),
  unselect, back: goBack, clear: () => { $('#query').value = ''; S.cur = -1; render(); if (!mobile()) $('#query').focus() }, fold,
  line: b => openLine(b.dataset.line), reload: loadAll,
  cat: b => { S.cat = b.dataset.cat; render() }, tab: b => setTab(b.dataset.k),
  copy: b => copyFrom(b, xyz(S.sel)), share: b => copyFrom(b, link(S.sel, CLOSE_ZOOM, S.sel.id), msg.placeLinkCopied),
  fav: b => {
    const id = S.sel.id, on = !S.fav.has(id); flip(S.fav, id); store.set('fav', [...S.fav])
    b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? msg.saved : msg.save
    if (on && !still()) { const s = document.createElement('i'); s.className = 'burst'; set(s, Array.from({ length: 6 }, (_, i) => html`<u style="--a:${i * 60 + 15}deg"></u>`)); b.append(s); setTimeout(() => s.remove(), 700) }
  },
  follow: b => { $('#query').value = ''; if (b.closest('#body') && S.tab !== 'players') S.tab = 'players'; follow(b.dataset.who); if (b.closest('#body')) render({ keep: true }) },
  chat: () => talk(),
  world: b => { const w = b.dataset.k; if (w === S.world.name) return; unfollow(); drop(); if (S.sel || S.line) keepTrail(); const was = S.sel || S.line; if (S.sel?.world !== w) S.sel = null; if (w !== NE) S.line = null; if (was && !S.sel && !S.line) S.tab = S.from; viewWorld(w); render({ keep: true }); repop() },
  map: b => useMap(S.world, S.world.maps[+b.dataset.k]).then(ok => { if (ok && S.sel) S.area ? showNearby(true) : tuck() }), 'zoom-in': () => cam.zoomBy(1), 'zoom-out': () => cam.zoomBy(-1),
  layers: () => popup('layers'), more: () => popup('more'),
  scope: b => { const w = b.dataset.k, t = S.tour; if (w === t.world) return; store.set('tour', w); scope(w); step(t.i < 0 ? 1 : 0) },
  tour: () => { S.tour ? stopTour() : startTour(); drawTools() }, next: () => step(1), hold: () => { const t = S.tour; t.hold = !t.hold; drawTour(); if (!t.hold && !t.here && !cam.on) step(0); else count() }, end: () => stopTour(), shut: () => { showBar(); drawBar() },
  layer: b => { const k = b.dataset.key, s = S.markers.get(S.world.name)?.sets.find(s => s.id === k); flip(s?.hidden ? S.on : S.off, k); store.set('on', [...S.on]); store.set('off', [...S.off]); drawPins(k); if (S.tab === 'places' || query()) render({ keep: true }); repop() },
  players: () => { S.showPlayers = !S.showPlayers; store.set('players', S.showPlayers); drawPlayers(); repop() }, labels: () => { S.labels = !S.labels; store.set('labels', S.labels); paintPins(); repop() },
  fx: b => { fx.set(b.dataset.to); repop() },
  theme: b => {
    const t = b.dataset.to, r = document.documentElement; r.classList.add('theming'); setTimeout(() => r.classList.remove('theming'), 500)
    if (t) r.dataset.theme = t; else delete r.dataset.theme
    applyTone()
    try { localStorage.setItem('nc:theme', t || 'system') } catch { /* 只在本次生效 */ } repop()
  },
  'ctx-copy': () => copyFrom(null, `${spot.x} ${spot.z}`), 'ctx-link': () => copyFrom(null, link(spot), msg.linkCopied),
  'ctx-other': () => { const k = spot.world === OW ? 1 / cfg.transit.scale : cfg.transit.scale, p = { world: spot.world === OW ? NE : OW, x: Math.floor(spot.x * k), y: 64, z: Math.floor(spot.z * k) }; aimAt(p, 4) },
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]')
  if (!e.target.closest('#ctx')) $('#ctx').hidden = true
  if (S.pop && !e.target.closest('#pop,[data-act=layers],[data-act=more]')) popup(S.pop)
  if (b && S.world) { A[b.dataset.act]?.(b); if (b.closest('#ctx')) $('#ctx').hidden = true }
})
/* 列表与地图联动：指针、键盘选中同一套高亮 */
$('#body').addEventListener('pointerover', e => { if (e.pointerType !== 'touch') lift(e.target.closest('.row[data-id]')?.dataset.id) })
$('#body').addEventListener('pointerleave', () => lift(null))
$('#body').addEventListener('focusin', e => lift(e.target.closest('.row[data-id]')?.dataset.id))
$('#body').addEventListener('focusout', e => { if (e.target.closest('#near-list')) lift(null) })
$('#query').addEventListener('input', () => { S.cur = query() ? 0 : -1; open(); render(); peekCur() })
$('#query').addEventListener('blur', () => $('#panel').classList.remove('typing'))
$('#query').addEventListener('focus', () => { $('#panel').classList.add('typing'); if (mobile()) shelf.set('full'); else if (query()) render() })
const peekCur = () => { const r = $('#body .row.cur'); $('#query').setAttribute('aria-activedescendant', r?.id || ''); lift(r?.dataset.id); r?.scrollIntoView({ block: 'nearest' }) }
$('#query').addEventListener('keydown', e => {
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !query() || !S.hits) return
  e.preventDefault(); $('#r' + S.cur)?.classList.remove('cur'); S.cur = (S.cur + (e.key === 'ArrowDown' ? 1 : -1) + S.hits) % S.hits; $('#r' + S.cur)?.classList.add('cur'); placeCur(); peekCur()
})
$('#search').addEventListener('submit', e => { e.preventDefault(); if (e.isComposing || !query()) return; ($('#body .row.cur') || $('#body .row'))?.click() })
document.addEventListener('submit', e => { if (e.target.id === 'say') { e.preventDefault(); const t = $('#line').value.trim(); if (t) say(t) } })
document.addEventListener('keydown', e => {
  if (e.isComposing || !S.world) return
  if (S.air) { if(e.key==='Escape'){e.preventDefault();S.air.back()} return }
  if (e.key === 'Escape') {
    if (!$('#ctx').hidden) $('#ctx').hidden = true
    else if (S.pop) popup(S.pop)
    else if (S.tour) stopTour()
    else if (document.body.classList.contains('bare')) document.body.classList.remove('bare')
    else if ($('#query').value) A.clear()
    else if (S.follow) unfollow()
    else if (e.target.id === 'line') talk(false)
    else if ((S.sel || S.line) && S.tab === 'places') unselect()
    return
  }
  if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return
  const k = e.key.toLowerCase()
  if (S.tour && k === '/') stopTour(false)
  else if (S.tour) return
  if (k === '/') { e.preventDefault(); document.body.classList.remove('bare'); $('#query').focus() } else if (S.worlds[+k - 1]) A.world({ dataset: { k: S.worlds[+k - 1].name } })
  else if (k === 'v') { const m = S.world.maps; A.map({ dataset: { k: (m.indexOf(S.map) + 1) % m.length } }) }
  else if (k === 't') { e.preventDefault(); talk(true, true) }
  else if (k === 'b') goBack()
  else if (k === 'h' && !S.tour) { if (document.body.classList.toggle('bare')) toast(msg.restore) }
})
$('#grip').addEventListener('click', () => shelf.set({ peek: 'half', half: 'peek', full: 'half' }[shelf.at]))

map.on('click', () => {
  if (!S.proj || S.tour || S.air) return
  if (S.who) { S.who = null; drawPlayers() } else if (S.sel || S.line) unselect(); else if (mobile()) { shelf.set('peek'); if (S.talking) talk(false) }
})
map.on('contextmenu', menu)
map.on('movestart', () => { $('#ctx').hidden = true; $('#edge').hidden = true; sample() })
map.on('dragstart', () => { sample(); unfollow(); drop(); pauseTour(true) })
// 飞行按落点级别取图；滚轮和捏合逐级取图，画面始终清楚
map.on('zoomstart', () => { document.body.classList.add('zooming'); if (cam.mode === 'zoom') pauseTour(); if (tiles) tiles.options.updateWhenZooming = cam.mode === 'zoom' })
map.on('zoomend', () => { document.body.classList.remove('zooming'); under?.hold(false) })
let painted = 0
/** 缩放和飞行途中，线路每帧按真实坐标重画，和图标用同一套换算。Leaflet 默认是把整张线路图拉伸，
 *  那套拉伸依赖它自带的缩放动画，这里关掉了，直接用会整体飞走 */
const ink = map.options.renderer
function redraw() {
  if (!ink._map || !Object.keys(ink._layers).length) return
  document.querySelectorAll('.glint').forEach(e => e.remove())
  map.latLngToLayerPoint = cam.point
  try { ink._reset() } finally { delete map.latLngToLayerPoint }
}
map.on('zoom', redraw)
// 一口气拖出预画范围时补画，免得线的远端缺一截
map.on('move', () => { if (!cam.on && ink._bounds && !ink._bounds.contains(L.bounds(map.containerPointToLayerPoint([0, 0]), map.containerPointToLayerPoint(map.getSize())))) redraw() })
map.on('zoom', () => { if (!S.world) return; tiles.veil(); under.hold(document.body.classList.contains('zooming')); if (cam.on && under?._map && performance.now() - painted > 110) under._update(map.getCenter()) })
// 拖动和缩放途中也重排名字，碰到控件就让开
map.on('move', () => { const t = performance.now(); if (S.world && t - painted > 110) { painted = t; paintPins(true) } })
map.on('drag', () => { if (!document.body.classList.contains('panning') && map.dragging._draggable?._newPos?.distanceTo(map.dragging._draggable._startPos) > 16) document.body.classList.add('panning') })
map.on('moveend', () => { if (!S.world) return; document.body.classList.remove('panning'); tiles.veil(); paintPins(); drawStatus(); saveHash(); const z = cam.goal?.z ?? map.getZoom(); $('[data-act=zoom-in]').disabled = z >= map.getMaxZoom(); $('[data-act=zoom-out]').disabled = z <= 0 })
let raf; map.on('mousemove', e => { if (!S.proj) return; cursor = S.proj.toWorld(e.latlng, ground()); raf ||= requestAnimationFrame(() => { raf = 0; drawStatus() }) })
map.on('mouseout', () => { cursor = null; if (S.proj) drawStatus() })
addEventListener('hashchange', () => { if (S.world && location.hash !== writing) readHash() })
addEventListener('resize', () => { if (S.world) { render({ keep: true }); slide($('#worlds')); slide($('#angle')); if (S.pop) placePop(S.pop) } })
map.on('resize', () => {
  if (S.air) return
  if (S.area && !S.tour && !(mobile() && shelf.at === 'full')) showNearby(true)
  const t = S.tour, p = S.sel
  if (!t || !p) return
  if (t.here) {
    const z = Math.min(tourFrame(p).zoom, map.getMaxZoom())
    map.setView(centered(ll(p), z), z, { animate: false })
  } else if (cam.on) step(0)
})
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.world) poll(true) })
setInterval(() => { if (S.world && !document.hidden) drawSky() }, 1000)
set($('#search .search-icon'), icon('search', 22))
set($('#clear'), icon('x', 16)); set($('[data-act=zoom-in]'), icon('plus', 20)); set($('[data-act=zoom-out]'), icon('minus', 20))
for (const q of ['#worlds', '#tools', '#angle', '#zoom']) lens($(q))
// 面板给左下角的聊天让出高度；手机弹出键盘时，聊天跟着抬起来
new ResizeObserver(() => document.documentElement.style.setProperty('--chat', $('#chat').offsetHeight + 'px')).observe($('#chat'))
window.visualViewport?.addEventListener('resize', () => document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - visualViewport.height)) + 'px'))

async function boot() {
  document.body.classList.toggle('folded', !mobile() && !S.open && !query())
  $('#fatal').hidden = true; drawTabs(); set($('#body'), skeleton())
  try {
    const c = await json(BASE + 'up/configuration')
    S.server = c; document.title = cfg.title || plain(c.title) || 'Atlas'
    $('#hat .word').textContent = cfg.brand || document.title
    const rank = w => { const i = cfg.worlds.indexOf(w.name); return i < 0 ? cfg.worlds.length : i }
    S.worlds = c.worlds.filter(w => !w.protected).map(w => ({ ...w, title: plain(w.title) || w.name, maps: w.maps.filter(m => m.type === 'HDMapType' && !m.protected).sort((a, b) => a.inclination - b.inclination) })).filter(w => w.maps.length).sort((a, b) => rank(a) - rank(b))
    if (!S.worlds.length) throw Error(msg.noWorlds)
    // 先出地图，地点随后补上，慢网时不必对着空白等
    drawChat(); readHash(); await loadAll()
    const params=new URLSearchParams(location.search),route=params.get('air')??params.get('flights')
    if(route!==null) {
      const url=new URL(location.href),target=url.searchParams.get('to')
      url.searchParams.delete('flights');url.searchParams.delete('air');url.searchParams.delete('to')
      history.replaceState(null,'',url)
      flights(route,target,'',false)
    }
  } catch (e) {
    console.error(e); const el = $('#fatal'); el.hidden = false
    set(el, html`<b>${msg.loadingFailed}</b><p>${msg.tryLater}</p><button id="again" class="main">${msg.reconnect}</button>`); $('#again').onclick = boot
  }
}
boot()
