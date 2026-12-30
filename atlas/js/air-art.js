import {raw} from './ui.js'
export function artChoice(){return 'AA'}
export function smallMark(key){
 return raw(`<svg class="air-icon ncSymbol" data-k="flight" viewBox="0 0 32 32" aria-hidden="true">${symbols[key]}</svg>`)
}
export function largeMark(key,place=false){
 const frame=place?'class="art ncPlace" data-k="flight" viewBox="0 -16 200 150"':'class="aw-paper" viewBox="0 0 200 118"'
 return raw(`<svg ${frame} aria-hidden="true">${pictures[key]()}</svg>`)
}
const k='#30242a',w='#fffefa',r='var(--air-card)',s='var(--air-fold)',pale='var(--air-light)'
const shape=(d,fill=k)=>`<path fill="${fill}" fill-rule="evenodd" d="${d}"/>`
const line=(d,c=k,n=2)=>`<path fill="none" stroke="${c}" stroke-width="${n}" stroke-linecap="round" d="${d}"/>`
const dot=(x,y,a,c=w,b=a)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`
const group=(transform,body)=>`<g transform="${transform}">${body}</g>`
const fx=(name,body)=>`<g class="air-${name}">${body}</g>`
const glint=(x,y,n,c=w)=>group(`translate(${x} ${y})scale(${n/10})`,shape('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z',c))
const flight='M2 14 8 11 8 3Q8 0 10 0Q12 0 12 3V11L20 14V17L12 15V21L15 23V25L10 24 5 25V23L8 21V15L0 17V14Z'
const cloud=(x,y,z,c=w)=>group(`translate(${x} ${y})scale(${z})`,shape('M0 0A7 7 0 0 1 7-7A12 12 0 0 1 30-8Q42-10 43 0Z',c))
const symbols={
 A:shape('M0 13 31 2 20 30 13 19 6 25 8 17Z')+shape('M8 17 31 2 13 19 6 25Z',w)
}
// 各插画独立构图，固定在航线页签的 200 × 118 画布上。
const shine=(x,y,z)=>group(`translate(${x} ${y})`,fx('twinkle',glint(0,0,z)))
const arc=(d,c=w,n=2)=>line(d,c,n)
const disk=(x,y,n)=>`<circle cx="${x}" cy="${y}" r="${n}" fill="white" opacity=".26"/>`
const jet=group('rotate(51)translate(-10 -12)',shape(flight))
const pictures={
 A:()=>disk(106,58,52)+
   fx('drift',shape('M8 84 95 46 62 69ZM35 89 106 51 80 78Z',s)+shape('M33 68 112 38 65 64Z',w))+
   fx('float',shape('M45 45 183 12 121 109 97 75 66 100 76 64Z')+
    shape('M45 45 183 12 76 64Z',w)+shape('M45 45 183 12 67 48Z',pale)+
    shape('M76 64 183 12 94 74 66 100Z',s)+shape('M66 100 81 68 183 12Z',k)+
    shape('M94 74 183 12 126 101Z',w)+shape('M121 109 183 12 126 101Z',pale)+shape('M94 74 121 109 126 101Z',s))+
   shine(58,24,11)+shine(70,13,4)+shine(160,76,9)
}
