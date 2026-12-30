import { msg } from './i18n.js'
import {html,raw} from './ui.js'

import {listArt} from './art.js'
import {looks} from './flight-motion.js'

export const stopColor=(s,hub=false)=>hub?looks.A[5]:s.card
export function signFace(station,hub){
 return html`<i>${listArt(hub?'flight':station.model)}</i><span>${station.shortName||station.name}</span>`
}
export function stationSign(s,hub,pair){
 const key=pair[hub?0:1]
 return html`<button class="fl-name ${hub?'fl-origin':''}" data-sign="${key}" data-stop="${s.id}" aria-label="${hub ? msg.originLabel(s.name) : msg.flyTo(s.name)}" style="--cat:${stopColor(s,hub)}">${signFace(s,hub,key)}</button>`
}
