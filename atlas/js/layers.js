import cfg from '../config.js'

const palette = [
  ['#65bd78', '#99dfaa'], ['#ffa43a', '#ffd08a'], ['#dc5252', '#ee8885'],
  ['#a273df', '#c9a7ed'], ['#42a9ef', '#8ecdf9'], ['#aa8676', '#cdb3a2'],
  ['#00bdbd', '#8ae3df'], ['#df7baf', '#f5b3cf'],
]

// 同一 ID 的颜色不会随世界、载入顺序或显隐状态变化。
export function group(id) {
  let hash = 0
  for (const c of String(id)) hash = (Math.imul(hash, 31) + c.codePointAt(0)) >>> 0
  const [color, card] = palette[hash % palette.length]
  const style = Object.hasOwn(cfg.groups, id) ? cfg.groups[id] : {}
  return { color, card, model: 'pin', rank: 2, ...style }
}

export function orderOf(id) {
  return group(id).order ?? Infinity
}

export function inTour(p) {
  return !!p.label && !p.hidden && (!cfg.tour.groups.length || cfg.tour.groups.includes(p.set))
}
