// 卡片底色与普通标记相互独立。较深的底色上用不透明的深色字。
function luminance(hex) {
  return hex.slice(1).match(/../g).reduce((sum, pair, i) => {
    const x = parseInt(pair, 16) / 255
    return sum + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
  }, 0)
}
const normal = '#38211a', strong = '#241619'
export const cardInk = card => {
  if (!/^#[0-9a-f]{6}$/i.test(card)) return normal
  const lum = luminance(card)
  return lum >= .41 ? normal : lum >= .19 ? strong : '#fffefa'
}
export const cardContrast = card => {
  const fg = luminance(cardInk(card)), bg = luminance(card)
  return (Math.max(fg,bg) + .05) / (Math.min(fg,bg) + .05)
}
export function placeStyle({color, card}) {
  const ink = cardInk(card)
  const bg = card || 'color-mix(in oklab,var(--t) 66%,#fff4e6)'
  return `--t:${color};--nc-card:${bg};--nc-ink:${ink};--nc-sub:${ink === normal ? '#38211ac7' : ink}`
}
