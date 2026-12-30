import { msg } from './i18n.js'
// 天气卡片：天色、日月、云、雨、雷和滚动时钟。结构只建一次，之后只改变量，动画交给 CSS
import { html, set, sky } from './ui.js'
const DIGITS = [...'01234567890'].join('\n')

export function weather(el) {
  set(el, html`<div class="air"><i class="stars"></i><i class="orb"></i><i class="cloud a"></i><i class="cloud b"></i><i class="cloud c"></i><i class="rain"></i><i class="flash"></i></div>
    <div class="read" aria-hidden="true"><b class="clock">${[0, 1].map(() => html`<span class="roll"><i>${DIGITS}</i></span>`)}<u>:</u>${[0, 1].map(() => html`<span class="roll"><i>${DIGITS}</i></span>`)}</b><small></small></div>`)
  const rolls = [...el.querySelectorAll('.roll i')], text = el.querySelector('small'), was = ['', '', '', '']
  let world, waitingSince
  const roll = (i, d) => {
    if (was[i] === d) return
    const s = rolls[i], wrap = was[i] === '9' && d === '0'
    s.style.setProperty('--n', wrap ? 10 : d); was[i] = d
    // 9 之后继续往下滚到 0，再悄悄换回开头
    if (wrap) setTimeout(() => { if (s.style.getPropertyValue('--n') !== '10') return; s.style.transition = 'none'; s.style.setProperty('--n', 0); s.offsetWidth; s.style.transition = '' }, 500)
  }
  /** c: {world, ticks, at, storm, thunder}，换世界时首包到达前为 null。 */
  return (c, online) => {
    if (online && !c) {
      waitingSince ??= performance.now()
      el.setAttribute('aria-busy', 'true')
      if (performance.now() - waitingSince < 900) return
    } else {
      waitingSince = undefined
      el.removeAttribute('aria-busy')
    }
    if (!online || !c) {
      world = undefined
      el.className = 'glass stale'
      text.textContent = online ? msg.sync : msg.disconnected
      el.setAttribute('aria-label', online ? msg.syncWeather : msg.weatherOffline)
      return
    }
    const s = sky(c.ticks + (Date.now() - c.at) / 50), kind = c.thunder && c.storm ? msg.thunder : c.storm ? msg.rain : msg.clearSky
    el.className = `glass ${s.isDay ? 'day' : 'night'}${c.storm ? ' wet' : ''}${c.thunder && c.storm ? ' thunder' : ''}`
    for (const [k, v] of [['--hi', s.high], ['--lo', s.low], ['--x', s.arc.toFixed(4)], ['--y', (1 - Math.sin(s.arc * Math.PI)).toFixed(4)]]) el.style.setProperty(k, v)
    const digits = s.clock.replace(':', '').split('')
    if (world !== c.world) {
      // 不同世界的时间彼此独立，直接定位数字，避免跨时区倒滚。
      world = c.world
      rolls.forEach((digit, i) => {
        digit.style.transition = 'none'
        digit.style.setProperty('--n', digits[i])
        was[i] = digits[i]
      })
      void el.offsetWidth
      rolls.forEach(digit => { digit.style.transition = '' })
    } else digits.forEach((d, i) => roll(i, d))
    const t = msg.weather(s.clock, kind)
    if (el.getAttribute('aria-label') !== t) { text.textContent = kind; el.setAttribute('aria-label', t) }
  }
}
