// 镜头：连续缩放、远近飞行、随时可打断。Leaflet 负责瓦片和坐标，这里只负责“怎么动”
const L = window.L
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function camera(map, { still = () => false, middle = () => map.getSize().divideBy(2) } = {}) {
  let raf = 0, done = null, last = null, vel = { x: 0, y: 0 }, zt = null, wh = null, idle = 0, held = false
  const cam = { on: false, mode: '', goal: null, pin: null }
  const lim = z => clamp(z, map.getMinZoom(), map.getMaxZoom())
  const basicStop = map._stop

  // 运动中不取整，避免瓦片和标记一格一格地抖；停稳后再对齐像素
  let smooth = false
  map._getNewPixelOrigin = function (c, z) {
    const p = this.project(c, z)._subtract(this.getSize()._divideBy(2))._add(this._getMapPanePos())
    return smooth ? p : p._round()
  }
  cam.point = ll => { const p = map.project(ll)._subtract(map.getPixelOrigin()); return smooth ? p : p._round() }

  function put(c, z) {
    const t = performance.now(), p = map.project(c, 0)
    if (last && t > last.t) vel = { x: (p.x - last.p.x) / (t - last.t), y: (p.y - last.p.y) / (t - last.t) }
    last = { p, t }
    map._move(c, z, { flyTo: true })
  }
  function play(mode, step) {
    cancelAnimationFrame(raf); done?.(false); done = null
    cam.mode = mode
    if (!cam.on) {
      basicStop.call(map); cam.on = smooth = true; last = null; vel = { x: 0, y: 0 }
      map._moveStart(true, false)
    }
    return new Promise(r => {
      done = r
      const tick = now => { if (step(now)) stop(true); else raf = requestAnimationFrame(tick) }
      raf = requestAnimationFrame(tick)
    })
  }
  function stop(ok = false) {
    cancelAnimationFrame(raf)
    if (!cam.on) return
    cam.on = smooth = false; zt = wh = cam.goal = null; clearTimeout(idle)
    map._move(map.getCenter(), map.getZoom()); map.fire('zoom'); map._moveEnd(true)
    const d = done; done = null; d?.(ok)
  }
  cam.stop = stop
  map._stop = function () { stop(); return basicStop.call(this) }

  /** 飞到某处：近处平移，远处自动先拉远再放大（van Wijk 曲线）。中途改目标会带着原来的速度转向 */
  cam.fly = (to, zoom, { overview = false, returning = false } = {}) => {
    zoom = lim(zoom)
    if (still()) { map.setView(to, zoom, { animate: false }); return Promise.resolve(true) }
    const z0 = map.getZoom(), a = map.project(map.getCenter(), z0), d = map.project(to, z0).subtract(a), size = map.getSize()
    const u1 = Math.hypot(d.x, d.y), w0 = Math.max(size.x, size.y), w1 = w0 * map.getZoomScale(z0, zoom), rho = 1.42, rho2 = 2.0164
    if (u1 < 1 && Math.abs(zoom - z0) < 0.01) { stop(); return Promise.resolve(true) }
    let S, w, u
    if (u1 < 1) { S = Math.abs(Math.log(w1 / w0)) / rho; const k = w1 < w0 ? -1 : 1; w = s => w0 * Math.exp(k * rho * s); u = s => u1 * s / (S || 1) } else {
      const r = i => { const b = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * rho2 * rho2 * u1 * u1) / (2 * (i ? w1 : w0) * rho2 * u1), q = Math.sqrt(b * b + 1) - b; return q < 1e-9 ? -18 : Math.log(q) }
      const r0 = r(0); S = (r(1) - r0) / rho
      w = s => w0 * Math.cosh(r0) / Math.cosh(r0 + rho * s)
      u = s => w0 * (Math.cosh(r0) * Math.tanh(r0 + rho * s) - Math.sinh(r0)) / rho2
    }
    // 进入全览时先拉高，略过目标高度再落稳。横移沿用跟随玩家的路径，
    // 起点已经很远时只平移。一次播放即可被触控、滚轮或另一个目标打断。
    const rise = Math.max(0, z0 - zoom)
    const extra = overview ? Math.min(.24, rise * .16) : 0
    // 退出时全览可能比普通地图的最远视角更远。从当前帧起飞，避免首帧跳到零级。
    const floor = Math.min(z0, map.getMinZoom())
    const ms = returning ? clamp(430 + S * 345, 460, 1550) : extra ? clamp(630 + rise * 155 + S * 54, 700, 1650) : clamp(S * 560, 460, 2300)
    const ease = x => x*x*(3-2*x)
    const along = cam.on && u1 > 1 ? (vel.x * d.x + vel.y * d.y) / u1 * 2 ** z0 * ms / u1 : 0.7, m = clamp(along, 0.2, 2.8)
    zt = wh = null; clearTimeout(idle)
    let t0 = 0
    const p = play('fly', now => {
      t0 ||= now - 12
      const t = Math.min(1, (now - t0) / ms), s = (returning ? ease(t) : m * t * (1 - t) * (1 - t) + ease(t)) * S
      if (t >= 1) { put(L.latLng(to), zoom); return true }
      if (extra) {
        const z = t < .7 ? z0 - (rise + extra) * ease(t / .7) : zoom - extra * (1 - ease((t - .7) / .3))
        const pan = u(S * ease(Math.min(t / .86, 1))) / Math.max(u1, 1e-6)
        put(map.unproject(a.add(d.multiplyBy(pan)), z0), z)
        return
      }
      put(map.unproject(a.add(d.multiplyBy(u(s) / Math.max(u1, 1e-6))), z0), Math.max(floor, z0 + Math.log2(w0 / w(s))))
    })
    cam.goal = { c: L.latLng(to), z: zoom }
    return p
  }

  /** 以某个屏幕点为中心缩放。连续触发时只改目标，不排队 */
  function zoomTo(point, goal, loose = false) {
    goal = lim(goal); point = L.point(point)
    if (still()) { map.setZoomAround(point, Math.round(goal), { animate: false }); return }
    const next = { goal, loose, at: point, hold: map.containerPointToLatLng(point) }
    if (zt && cam.on && cam.mode === 'zoom') { zt = next; return }
    cam.goal = null; zt = next
    let prev = performance.now()
    play('zoom', now => {
      const dt = clamp(now - prev, 1, 50); prev = now
      let z = map.getZoom(); z += (zt.goal - z) * (1 - Math.exp(-dt / 78))
      const near = Math.abs(zt.goal - z) < 0.004; if (near) z = zt.goal
      put(map.unproject(map.project(zt.hold, z).subtract(zt.at).add(map.getSize().divideBy(2)), z), z)
      return near && !zt.loose
    })
  }
  cam.zoomBy = (n, at = middle()) => { const z = zt?.goal ?? cam.goal?.z ?? map.getZoom(); zoomTo(at, n > 0 ? Math.floor(z + 0.01) + n : Math.ceil(z - 0.01) + n) }
  map.setZoom = z => { zoomTo(middle(), Math.round(z)); return map }

  // 滚轮和触控板：跟手连续缩放，停手后落到最近的清晰级别
  map.scrollWheelZoom.disable(); map.doubleClickZoom.disable()
  const el = map.getContainer()
  el.addEventListener('wheel', e => {
    e.preventDefault()
    if (e.ctrlKey ? !e.deltaY : Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
    const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1), notch = Math.abs(px) >= 60 && !e.ctrlKey
    const dz = notch ? -Math.sign(px) * Math.min(1, Math.abs(px) / 110) : -px / (e.ctrlKey ? 60 : 190), at = cam.pin?.() || map.mouseEventToContainerPoint(e)
    wh ||= { from: map.getZoom(), goal: map.getZoom() }
    wh.goal = lim(wh.goal + dz); zoomTo(at, wh.goal, true)
    clearTimeout(idle)
    idle = setTimeout(() => {
      if (!wh) return
      const go = wh.goal - wh.from; let r = Math.round(wh.goal)
      if (Math.abs(go) > 0.18 && r === Math.round(wh.from)) r += Math.sign(go)
      wh = null; zoomTo(at, r)
    }, 130)
  }, { passive: false })
  map.on('dblclick', e => cam.zoomBy(e.originalEvent.shiftKey ? -1 : 1, e.containerPoint))

  // 手一碰到地图，动画立刻交出控制权；松手后若停在半级缩放，再轻轻对齐
  const rest = () => { const z = map.getZoom(); if (!cam.on && !held && !map._panAnim?._inProgress && (z < map.getMinZoom() - 0.001 || (Math.abs(z - map.getMinZoom()) > 0.001 && Math.abs(z - Math.round(z)) > 0.001))) zoomTo(middle(), Math.round(z)) }
  el.addEventListener('pointerdown', () => { held = true; stop() }, true)
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (held) { held = false; setTimeout(rest, 40) } }, true)
  map.on('moveend', () => setTimeout(rest, 40))

  const tz = map.touchZoom; tz.disable()
  const start = tz._onTouchStart
  tz._onTouchStart = function (e) { start.call(this, e); if (this._zooming) { smooth = true; cam.mode = 'zoom' } }
  tz._onTouchEnd = function () {
    L.DomEvent.off(document, 'touchmove', this._onTouchMove, this); L.DomEvent.off(document, 'touchend touchcancel', this._onTouchEnd, this)
    L.Util.cancelAnimFrame(this._animRequest)
    const moved = this._moved && this._zooming; this._zooming = this._moved = false; smooth = false
    if (!moved) return
    if (still()) { map._move(map.getCenter(), Math.round(map.getZoom())); map.fire('zoom'); map._moveEnd(true); return }
    cam.on = smooth = true; const g = Math.round(this._zoom), at = map.latLngToContainerPoint(this._pinchStartLatLng); zoomTo(at, g)
  }
  tz.enable()

  /** 跟随：把某点保持在屏幕指定位置，镜头空闲时才动 */
  let ended = 0
  cam.track = (ll, at) => {
    if (cam.on || held || map._panAnim?._inProgress) return
    const d = map.latLngToContainerPoint(ll).subtract(at)._round()
    if (d.x || d.y) { map._rawPanBy(d); map.fire('move'); if (performance.now() - ended > 600) { ended = performance.now(); map.fire('moveend') } }
  }
  cam.held = () => held
  return cam
}
