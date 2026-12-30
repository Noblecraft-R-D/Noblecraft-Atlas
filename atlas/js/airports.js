import cfg from '../config.js'
import { group } from './layers.js'

export let stations = []
export let origin = null

// 只引用本服已公开的标记。站名、分组和坐标以当前地图数据为准。
export function loadStations(data) {
  const { world, stations: keys } = cfg.flights
  const places = new Map(data.places.filter(p => !p.hidden && p.label).map(p => [p.id, p]))
  const used = new Set()
  const next = []
  for (const [index, key] of keys.entries()) {
    const p = places.get(world + '/' + key)
    if (!p || used.has(p.id)) continue
    used.add(p.id)
    const { color, card, model } = group(p.set)
    next.push({ id: index + 1, name: p.label, type: p.group, set: p.set,
      key: p.id, world, x: p.x, y: p.y, z: p.z, color, card, model })
  }
  stations = next.length >= 2 && next[0].id === 1 ? next : []
  origin = stations[0] || null
}

export function stationOf(p) {
  return stations.find(s => s.key === p?.id)
}

export function destinations(from, filter = '') {
  return stations.filter(s => s.id !== from.id && (!filter || s.set === filter))
    .map(s => ({ ...s, dist: Math.round(Math.hypot(s.x - from.x, s.z - from.z)) }))
    .sort((a, b) => a.dist - b.dist)
}
