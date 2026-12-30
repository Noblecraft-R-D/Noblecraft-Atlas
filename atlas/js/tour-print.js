import { msg } from './i18n.js'
import { html, set } from './ui.js'
import { art } from './art.js'
import { placeStyle } from './place-colors.js'
import cfg from '../config.js'

// 一张海报只绘制一组路径。竖屏把同一块版面转到地图下沿。
const prints = {
  bolt: {
    edge: 'M-40-20H900L680 560 980 500 295 1020H-40Z',
    texture: 'dots',
    detail: html`<g clip-path="url(#tour-trim)" fill="none" stroke="white">
      <path class="bolt-line" d="M900-20 680 560 980 500 295 1020" stroke-width="25" stroke-dasharray="300 1510" stroke-linejoin="round" opacity="0"/>
      <path class="bolt-line bolt-echo" d="M854-20 634 560 934 500 249 1020" stroke-width="5" stroke-dasharray="300 1510" stroke-linejoin="round" opacity="0"/>
      <path class="bolt-swipe" d="M0 1060L840-60" stroke-width="95" opacity="0"/>
    </g>`
  },
  orbit: {
    edge: 'M-40-55H255A555 555 0 0 1 255 1055H-40Z',
    detail: html`<g fill="none" stroke="var(--print)">
      <circle cx="255" cy="500" r="515" stroke-width="3"/>
      <circle class="orbit-arc" cx="255" cy="500" r="493" pathLength="1000" stroke-width="11" stroke-dasharray="120 14 8 14 8 86" transform="rotate(51 255 500)"/>
      <circle cx="255" cy="500" r="460" stroke-width="2" opacity=".2"/>
      <circle cx="255" cy="500" r="405" stroke-width="2" opacity=".2"/>
    </g>
    <path class="paper-spark" fill="white" d="M590 51Q593 114 650 117Q593 120 590 183Q587 120 530 117Q587 114 590 51Z"/>
    <g class="orbit-bead"><circle cx="577" cy="902" r="16" fill="var(--print)"/><circle cx="577" cy="902" r="7" fill="white"/></g>`
  },
  sprint: {
    edge: 'M-40-10H895L368 1010H-40Z',
    texture: 'race',
    detail: html`<path fill="var(--print)" d="M890 0H968L451 1000H373Z"/>
      <path fill="white" d="M890 0H901L384 1000H373Z"/>
      <path fill="var(--nc-card)" d="M982 0H996L479 1000H465Z"/>
      <path class="speed-streak" d="M929 0L412 1000" pathLength="1000" stroke="white" stroke-width="12" stroke-dasharray="115 18 24 343" opacity="0"/>
      <path class="speed-tabs" fill="var(--nc-card)" d="M507 875H650L627 920H484ZM676 875H727L704 920H653Z"/>`
  },
  steps: {
    edge: 'M-40-20H710V159H822V326H934V493H789V660H644V827H499V1020H-40Z',
    texture: 'grid',
    detail: html`<path fill="var(--print)" d="M934 493v29H818v167H673v167H528v153h-29V827h145V660h145V493Z"/>
      <g class="step-panels" fill="white" opacity=".24">
        <path class="step-light" d="M710 159h112v167H710z"/>
        <path class="step-light" d="M789 493v167H644V493z"/>
        <path class="step-light" d="M499 827V660h145v167z"/>
      </g>
      <g class="step-chips" fill="var(--nc-card)">
        <path d="M743 50h68v68h-68z"/><path d="M853 233h56v56h-56z"/><path d="M701 720h60v60h-60z"/>
      </g>
      <path class="step-cross" fill="white" d="M674 532h78v14h-78zm32-32h14v78h-14z"/>`
  },
  ticket: {
    edge: 'M-40-20H773L754 119a53 53 0 0 0-14 105L680 716a53 53 0 0 0-14 105L641 1020H-40Z',
    detail: html`<g clip-path="url(#tour-trim)">
      <path fill="white" opacity=".32" d="M0 0H776L755 171H0ZM0 769H674L640 1000H0Z"/>
      <path fill="var(--print)" d="M742-20H810L678 1020H610Z"/>
      <path class="ticket-dashes" stroke="var(--print)" stroke-width="5" stroke-dasharray="13 12" d="M-5 171H747M-5 769H676"/>
      <g fill="var(--print)" transform="translate(502 811) skewX(-7)">
        <path d="M0 0h11v145H0zM17 0h4v145h-4zM26 0h6v145h-6zM40 0h14v145H40zM58 0h4v145h-4zM69 0h8v145h-8zM83 0h3v145h-3zM93 0h7v145h-7z"/>
        <path class="ticket-scan" fill="white" opacity="0" d="M-9 0H110V9H-9Z"/>
      </g>
      <path class="ticket-star" fill="var(--print)" d="M608 51l12 25 28 4-20 20 5 28-25-13-25 13 5-28-20-20 28-4z"/>
    </g>`
  },
  tide: {
    edge: 'M-40-30H827C437 202 1057 340 799 591S346 789 479 1040H-40Z',
    detail: html`<g clip-path="url(#tour-trim)">
      <path fill="none" stroke="white" stroke-width="23" d="M827-30C437 202 1057 340 799 591S346 789 479 1040"/>
      <path fill="none" stroke="white" stroke-width="6" d="M783-30C393 202 1013 340 755 591S302 789 435 1040"/>
      <path class="tide-swell" fill="var(--print)" opacity=".11" d="M-110 757Q87 689 208 780T480 775 831 576V1090H-110Z"/>
      <path class="tide-foam" fill="white" opacity=".4" d="M-110 828Q70 774 172 821T441 834Q305 918 150 854T-110 862Z"/>
      <g class="tide-bubbles" fill="white"><circle cx="559" cy="142" r="25"/><circle cx="604" cy="97" r="10"/><circle cx="359" cy="739" r="15"/></g>
    </g>
    <path class="tide-crest" fill="var(--nc-card)" d="M852 253Q993 417 903 500Q936 400 852 253Z"/>
    <circle cx="841" cy="178" r="29" fill="var(--nc-card)"/><circle cx="909" cy="212" r="13" fill="white"/>`
  },
  fold: {
    edge: 'M-40-10H651L945 464 453 1010H-40Z',
    detail: html`<path class="fold-top" d="M651-10L945 464 496 152Z" fill="white" opacity=".72"/>
      <path d="M945 464L496 152 621 478Z" fill="var(--print)" opacity=".16"/>
      <path d="M945 464L453 1010 561 666Z" fill="var(--print)" opacity=".29"/>
      <path class="fold-light" d="M945 464L561 666 307 861Z" fill="white" opacity=".65"/>
      <path d="M307 861L561 666 453 1010Z" fill="var(--print)" opacity=".1"/>
      <path d="M0 1000V696L307 861Z" fill="white" opacity=".24"/>
      <g transform="translate(688 44) rotate(-9)"><g class="fold-plane">
        <path class="plane-wake" d="M-68 81L12 66M-42 99L43 82" stroke="white" stroke-width="4" opacity="0"/>
        <path fill="white" d="M0 54L189 0 74 87Z"/>
        <path fill="var(--nc-card)" d="M74 87L189 0 103 152Z"/>
        <path fill="var(--print)" d="M74 87L143 36 86 99 103 152Z"/>
      </g></g>`
  },
  bloom: {
    edge: 'M-40-30H516C675-30 761 57 711 187C891 143 947 356 835 430C1011 478 941 707 767 662C840 838 624 912 538 802Q567 1031 313 1031H-40Z',
    texture: 'rays',
    detail: html`<g fill="white">
      <path class="paper-spark" d="M540 44Q545 106 601 110Q545 115 540 176Q535 115 479 110Q535 106 540 44Z"/>
      <path class="paper-spark" d="M637 109Q638 136 664 138Q638 140 637 167Q635 140 610 138Q635 136 637 109Z"/>
      <path class="paper-spark" d="M455 782Q461 857 529 862Q461 867 455 942Q449 867 381 862Q449 857 455 782Z"/>
    </g>`
  }
}
export const printNames = Object.keys(prints)
export function nextPrint(t) {
  if (!t.deck?.length) {
    const bag = t.deck = [...printNames]
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[bag[i], bag[j]] = [bag[j], bag[i]]
    }
    if (bag.at(-1) === t.print) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]]
  }
  return t.print = t.deck.pop()
}

function paper(name) {
  const {edge, texture, detail} = prints[name]
  const patterns = {
    dots: html`<pattern id="tour-dots" patternUnits="userSpaceOnUse" width="8" height="8"><circle cx="2" cy="2" r="1.35" fill="var(--print)" opacity=".32"/></pattern>
      <linearGradient id="tour-fade" x1=".2" y1=".42" x2="0" y2="1"><stop stop-color="var(--nc-card)"/><stop offset="1" stop-color="var(--nc-card)" stop-opacity="0"/></linearGradient>`,
    race: html`<pattern id="tour-race" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="skewX(-27.3)"><path d="M0 0h30v30H0zM30 30h30v30H30z" fill="var(--print)" opacity=".2"/></pattern>`,
    grid: html`<pattern id="tour-grid" width="106" height="54" patternUnits="userSpaceOnUse"><path d="M0 0L106 54M0 54L106 0" fill="none" stroke="var(--print)" stroke-width="1.8" opacity=".14"/></pattern>`,
    // 旋转时每个角度都能覆盖纸张，外端始终在裁切范围外。
    rays: texture === 'rays' && html`<g id="tour-rays" fill="white" opacity=".235">
      ${Array.from({length:14}, (_,i) => html`<path transform="rotate(${360*i/14} 200 526)" d="M200 526L1280 443V609Z"/>`)}
    </g>`
  }
  return html`<svg class="tour-paper" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <defs><clipPath id="tour-trim"><path d="${edge}"/></clipPath>${patterns[texture]}</defs>
    <g class="tour-sheet">
      ${name === 'bloom' ? html`<path d="${edge}" fill="none" stroke="white" stroke-width="28"/>` : ''}
      <path d="${edge}" fill="var(--nc-card)"/>
      ${texture === 'dots' ? html`<path d="${edge}" fill="url(#tour-dots)"/><path d="${edge}" fill="url(#tour-fade)"/>` : ''}
      ${texture === 'grid' ? html`<path d="${edge}" fill="url(#tour-grid)"/>` : ''}
      ${texture === 'race' ? html`<g clip-path="url(#tour-trim)"><path class="race-checks" d="M-80 780H760V840H-80Z" fill="url(#tour-race)"/></g>` : ''}
      ${texture === 'rays' ? html`<g clip-path="url(#tour-trim)"><use class="bloom-rays" href="#tour-rays"/></g>` : ''}
      ${detail}
    </g>
  </svg>`
}
const words = {pin:'ATLAS', town:'TOWNS', sight:'SIGHTS', castle:'CITY', works:'UTILITY', shop:'SHOPS', spawn:'SPAWN', portal:'TRANSIT', flight:'FLIGHT'}
const number = n => String(n).padStart(2, '0')
export function drawPrint(el, p, group, world, name, index, total, barHeight) {
  const k = group.model || 'pin'
  const length = Array.from(p.label).reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .61 : 1), 0)
  el.dataset.k = k
  el.dataset.print = name
  el.style.cssText = placeStyle(group)
  el.style.setProperty('--len', Math.max(3, length))
  el.style.setProperty('--bar-height', barHeight + 'px')
  // 插画独立于倾斜的标题层，按画面尺寸直接绘制 SVG，保留内部 MG 动画。
  set(el, html`${paper(name)}
    <div class="tour-issue"><b lang="en">${cfg.brand || document.title}</b><span>${world}　/　${p.group}</span></div>
    <div class="tour-echo" aria-hidden="true">${group.word || words[k] || 'ATLAS'}</div>
    <div class="tour-picture">${art(k)}</div>
    <div class="tour-poster">
      <h1>${p.label.split('_').map((part,i)=>i ? html`_<wbr>${part}` : part)}</h1>
      <div class="tour-xyz">${['x','y','z'].map(axis => html`<span>${axis.toUpperCase()} <b>${p[axis]}</b></span>`)}</div>
    </div>
    <div class="tour-edition">${msg.tour} <b>${number(index + 1)}</b><i></i>${number(total)}</div>`)
}
