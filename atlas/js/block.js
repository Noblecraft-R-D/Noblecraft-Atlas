import { msg } from './i18n.js'
// 「一格」：地图是 2:1 斜视角，一格方块的顶面正好是扁菱形。模型底座、标记、方位和进度都从这个形状来
import cfg from '../config.js'
import { raw } from './ui.js'

/** 只在配置了换乘中心时显示方向。 */
export const WAYS = { 北: '#86d92b', 东: '#35b8ee', 南: '#f8513e', 西: '#ffd52e' }
const CARDINALS = { N: '北', E: '东', S: '南', W: '西', North: '北', East: '东', South: '南', West: '西' }
for (const [name, key] of Object.entries(CARDINALS)) WAYS[name] = WAYS[key]
const NETHER_HUB = cfg.transit.hub
export function way(p, line) {
  if (!NETHER_HUB || p.world !== cfg.transit.nether) return null
  const x = p.x - NETHER_HUB.x, z = p.z - NETHER_HUB.z, d = Math.round(Math.hypot(x, z))
  return d < 40 ? { d: 0 } : { d, k: line || (Math.abs(x) > Math.abs(z) ? x > 0 ? msg.directions[0] : msg.directions[4] : z > 0 ? msg.directions[2] : msg.directions[6]) }
}
/** 四方菱：按画面上的真实朝向摆，北在右上、东在右下、南在左下、西在左上。没有方向时四面全亮 */
const QUAD = { 北: 'M41 1.5 77 19.5 41 19.5z', 东: 'M77 21.5 41 39.5 41 21.5z', 南: 'M39 39.5 3 21.5 39 21.5z', 西: 'M3 19.5 39 1.5 39 19.5z' }
export const compass = (k, s = 40) => raw(`<svg class="quad" width="${s}" height="${s / 2}" viewBox="0 0 80 41" aria-hidden="true">${Object.entries(QUAD).map(([n, d]) => `<path d="${d}" ${!k || k === n || CARDINALS[k] === n ? `style="fill:${WAYS[n]};opacity:1"` : ''}/>`).join('')}</svg>`)

export const cube = c => raw(`<svg class="cube" style="--c:${c}" width="24" height="26" viewBox="-1 -1 26 28" aria-hidden="true"><path class="o" d="M12 0 24 6V19L12 25 0 19V6z"/><path class="l" d="M0 6 12 12V25L0 19z"/><path class="r" d="M24 6 12 12V25L24 19z"/><path class="t" d="M12 0 24 6 12 12 0 6z"/></svg>`)
export const mapNode = c => raw(`<svg class="node" style="--c:${c}" width="24" height="12" viewBox="0 0 24 12" aria-hidden="true"><path d="M12 1 22 6 12 11 2 6z"/></svg>`)
export const listNode = c => raw(`<svg class="node" style="--c:${c}" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1H15V15H1Z"/></svg>`)
