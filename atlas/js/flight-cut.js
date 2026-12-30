// 航线 · 破风。地图和慢放选稿共用起降时序、折纸翼和受方块轮廓约束的掠光。
import {fly} from './flight-motion.js'

export const OFF=24, ON=137, LAST=179
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const out=t=>1-Math.pow(1-clamp(t),3)
let count=0
export function shineArt(){
 const id='flight-gloss-'+(++count)
 return `<clipPath id="${id}"><path d="M0 -10 9 -5V5L0 10 -9 5V-5Z"/></clipPath>
 <g clip-path="url(#${id})"><g class="gloss" opacity=".62"><path fill="#fffefa" d="M-2 -11H5L-3 11H-10ZM8 -11H10L2 11H0Z"/></g></g>
 <g class="gleam"><path fill="#fffefa" d="M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12"/></g>`
}
export function bindShine(fx){
 const gloss=fx.querySelector('.gloss'),star=fx.querySelector('.gleam')
 let hidden=false
 return (to,frame)=>{
  const u=to?(frame-ON+11)/39:(frame-OFF+16)/37
  const a=ease(u/.26)*(1-ease((u-.59)/.41))
  if(!a&&hidden)return
  hidden=!a
  fx.setAttribute('opacity',a)
  if(!a)return
  gloss.setAttribute('transform',`translate(${-16+36*ease((u-.12)/.62)} 0)`)
  star.setAttribute('transform',`translate(8 -5)scale(${Math.sin(Math.PI*clamp((u-.29)/.65))})`)
 }
}

// 地图按航程调节巡航段，起降前后的 60 帧/秒时序保持原速。
export function timeline(ms,duration){
 const elapsed=ms*.06
 const extra=Math.max(0,duration*.06-LAST-1)
 const f=elapsed%(LAST+1+extra),a=OFF+16,b=ON-16
 if(f<=a)return f
 if(f>=b+extra)return f-extra
 return a+(f-a)*(b-a)/(b-a+extra)
}

export function drawCut(craft,run,curve,len,param,flip,size,frame,minScale=0){
 const u=clamp((frame-OFF)/(ON-OFF))
 const v=u-.2*Math.sin(2*Math.PI*u)/(2*Math.PI)
 size=Math.min(size,len/160)
 const scale=size*(minScale+(1-minScale)*Math.min(out((frame-OFF)/17),out((ON-frame)/17)))
 // 机头先抵达，机尾最后收起，避免机头穿过目的地方块。
 const offset=minScale ? 32-77*v : 26-67*v
 const t=param(clamp(v+offset*scale/Math.max(1,len)))
 const tail=ease((frame-OFF)/13)*(1-ease((frame-ON+7)/14))
 craft.setAttribute('transform',`translate(${curve.pt(t)})rotate(${curve.angle(t)*180/Math.PI})scale(${scale} ${scale*flip})`)
 run.setAttribute('opacity',tail)
 if(tail){
  const drain=ease((frame-ON+22)/29)
  const base=t*drain
  fly(run,{length:curve.length,pt:(x,r)=>curve.pt(base+x*(1-drain),r*(1-drain)*size),angle:curve.angle},'A',t,u)
 }
}
