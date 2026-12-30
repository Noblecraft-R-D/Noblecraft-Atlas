// 交通网：把 Dynmap 的折线和站点标记变成可计算的图。纯函数，不碰页面。
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const project = (p, s) => {
  const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, q = dx * dx + dz * dz
  const t = q ? Math.max(0, Math.min(1, ((p.x - s.a.x) * dx + (p.z - s.a.z) * dz) / q)) : 0
  const at = lerp(s.a, s.b, t)
  return { t, at, d: hyp(p, at) }
}
function crossing(s, r) {
  const ax = s.b.x - s.a.x, az = s.b.z - s.a.z, bx = r.b.x - r.a.x, bz = r.b.z - r.a.z
  const det = ax * bz - az * bx
  if (Math.abs(det) < 1e-9) return null
  const cx = r.a.x - s.a.x, cz = r.a.z - s.a.z
  const t = (cx * bz - cz * bx) / det, u = (cx * az - cz * ax) / det
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null
}

/** lines: [{label,color,x[],y[],z[]}]，stations: [{id,x,y,z}]。join 是断口容差，level 是同层高度差上限。 */
export function buildNetwork(lines, stations, { join = 8, snap = 24, level = 6 } = {}) {
  const segs = [], links = []
  for (const l of lines) for (let i = 1; i < l.x.length; i++) {
    segs.push({ line: { label: l.label, color: l.color }, cuts: [0, 1],
      a: { x: l.x[i - 1], y: l.y[i - 1], z: l.z[i - 1] }, b: { x: l.x[i], y: l.y[i], z: l.z[i] } })
  }
  segs.forEach((s, i) => segs.forEach((r, j) => {
    if (i === j) return
    if (i < j) {
      const c = crossing(s, r)
      if (c && Math.abs(lerp(s.a, s.b, c.t).y - lerp(r.a, r.b, c.u).y) <= level) { s.cuts.push(c.t); r.cuts.push(c.u) }
    }
    for (const end of [s.a, s.b]) {
      const p = project(end, r)
      if (p.d <= join && Math.abs(end.y - p.at.y) <= level) {
        r.cuts.push(p.t)
        if (p.d > 0) links.push([end, p.at, s.line])
      }
    }
  }))
  const nodes = [], adj = []
  const node = p => {
    let i = nodes.findIndex(n => hyp(n, p) < 0.75 && Math.abs(n.y - p.y) <= level)
    if (i < 0) { i = nodes.push(p) - 1; adj.push([]) }
    return i
  }
  const join2 = (p, q, line) => {
    const a = node(p), b = node(q)
    if (a === b) return
    const len = hyp(nodes[a], nodes[b])
    adj[a].push({ to: b, len, line }); adj[b].push({ to: a, len, line })
  }
  const at = new Map(), missing = []
  for (const st of stations) {
    let best = null
    for (const s of segs) { const p = project(st, s); if (!best || p.d < best.d) best = { ...p, s } }
    if (!best || best.d > snap) { missing.push(st); continue }
    best.s.cuts.push(best.t)
    at.set(st.id, { st, p: best.at, line: best.s.line })
  }
  for (const s of segs) {
    const cuts = [...new Set(s.cuts)].sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) join2(lerp(s.a, s.b, cuts[i - 1]), lerp(s.a, s.b, cuts[i]), s.line)
  }
  for (const l of links) join2(...l)
  const stops = new Map()
  for (const [id, { st, p, line }] of at) stops.set(id, { st, node: node(p), line })
  return { nodes, adj, stops, missing }
}

/** 从某个站点沿线路到其他所有站点的里程 */
export function reach(net, id) {
  const dist = net.nodes.map(() => Infinity), open = new Set(), s = net.stops.get(id)?.node
  if (s !== undefined) { dist[s] = 0; open.add(s) }
  while (open.size) {
    let n = -1
    for (const i of open) if (n < 0 || dist[i] < dist[n]) n = i
    open.delete(n)
    for (const e of net.adj[n]) if (dist[n] + e.len < dist[e.to] - 1e-9) { dist[e.to] = dist[n] + e.len; open.add(e.to) }
  }
  return new Map([...net.stops].map(([k, v]) => [k, dist[v.node]]))
}

/** 从标记里挑出交通线和站点，只认配置里的图层编号 */
export const pickTransit = (data, { lineSets, stationSets }) => ({
  lines: data.lines.filter(l => lineSets.includes(l.set)), stations: data.places.filter(p => stationSets.includes(p.set)),
})

/** 站点 → 对应世界出口：优先用手动配对和同名地标，否则按配置比例换算。 */
export function portalExits(stations, landmarks, { portalIcon, pairs, scale = 8 }) {
  const exits = new Map()
  for (const s of stations) {
    if (s.icon !== portalIcon && !pairs[s.label]) continue
    const guess = { x: s.x * scale, y: 64, z: s.z * scale }
    const name = pairs[s.label] || s.label
    const same = name && landmarks.filter(l => l.label === name).sort((a, b) => hyp(a, guess) - hyp(b, guess))[0]
    exits.set(s.id, same && hyp(same, guess) < 400 ? { x: same.x, y: same.y, z: same.z, named: same.label } : guess)
  }
  return exits
}
