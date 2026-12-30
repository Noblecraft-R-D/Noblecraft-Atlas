import { msg } from './i18n.js'
import {flightCube} from './flight-cube.js'
export const looks={
 A:['破风','斜切标','破风飞带','折纸翼','CUT','var(--air-signal,#ff503c)'],
 B:['超频','竞速标','分段加速','穿梭机','RUSH','#d5ff38'],
 C:['飞燕','羽翼标','双弧气流','雨燕','GLIDE','#77dbff'],
 D:['星轨','星芒标','星尘轨迹','环星','ORBIT','#ffd677']
}
const ink='#191820',w='#fffefa',red='#ff4435',lime='#d3ff32',blue='#76dcff',gold='#ffd578'
const p=(d,f=w)=>`<path fill="${f}" d="${d}"/>`
const g=(tr,s)=>`<g transform="${tr}">${s}</g>`
const line=(d,f=w,sw=1)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${sw}"/>`
const star='M0 -17C2 -4 5 -2 15 0C4 2 2 5 0 17C-2 5 -4 2 -15 0C-5 -2 -2 -4 0 -17Z'
const flash=(x,y,s,f)=>g(`translate(${x} ${y})scale(${s})`,p(star,f))
export const cube=(x,y,c)=>`<g transform="translate(${x} ${y})" style="--cat:${c}">${flightCube}</g>`
const marks={
 A:p('M0 0 25 -4 15 14 11 7 3 12 6 5Z',ink)+p('M25 -4 6 5 3 12 11 7Z',red),
 B:p('M0 0H11L2 14H-9ZM14 0H20L11 14H5Z',ink),
 C:p('M-2 0Q11 0 19 5L28 -2Q26 4 16 9Q11 4 -2 0ZM16 11Q7 5 -2 5Q11 11 12 16Z',ink),
 D:flash(0,0,.85,ink)+flash(9,-8,.27,ink)
}
// 站名本身承担视觉重心，左侧图形随字数伸缩外框，字面大小不变。
export function label(k,name=msg.from){
 const t=String(name).replace(/[<>&]/g,''),z=t.length*19+55
 const txt=(x,f)=>`<text x="${x}" y="28" font-size="19" font-weight="950" font-family="Microsoft YaHei, sans-serif" letter-spacing="0" stroke="${f}" stroke-width=".5" fill="${f}">${t}</text>`
 let s=''
 if(k==='A')s=g('rotate(-4 55 22)',p(`M6 10H${z+4}L${z-1} 42H1Z`,ink)+p(`M7 4H${z+5}L${z-3} 37H2Z`)+
  p('M2 1H44L34 39H-3Z',red)+g('translate(6 15)',marks.A)+g('skewX(-8)',txt(45,ink))+p(`M${z-5} 4h8l-4 15Z`,red))
 if(k==='B')s=g('skewX(-17)translate(8 0)',p(`M0 4H${z-2}V37H0Z`,ink)+p('M-5 4H32V37H-5Z',lime)+g('translate(8 13)',marks.B)+
  g('skewX(7)',txt(34,w))+p(`M${z+1} 4h5v33h-5ZM${z+9} 4h2v33h-2Z`,lime))
 if(k==='C')s=p(`M14 3H${z+6}Q${z-2} 38 ${z-30} 38H0Z`,ink)+
  p(`M14 3H${z+4}Q${z-7} 34 ${z-26} 34H1Z`)+p('M-3 35Q2 3 24 3H47L32 35Z',blue)+g('translate(8 11)',marks.C)+g('skewX(-8)',txt(44,ink))
 if(k==='D')s=p(`M0 20 17 4H${z-3}L${z+6} 20 ${z-12} 36H15Z`,ink)+
  p('M-3 20 16 0 35 20 16 40Z',gold)+g('translate(16 20)',marks.D)+txt(38,w)+flash(z-4,6,.42,w)+line(`M32 37H${z-11}`,gold,2)
 return `<svg viewBox="-9 -5 ${z+29} 53" width="${z+29}" height="53" aria-hidden="true">${s}</svg>`
}
// 机身以面分色，阴影是背光切面，轮廓不再整圈包边。
const shape={
 A:'M43 -6 -27 -22 -15 -5 -32 7 -6 4 -10 25Z',
 B:'M49 0 8 -8 -18 -21 -30 -21 -14 -7 -36 -10 -26 0 -36 10 -14 7 -30 21 -18 21 8 8Z',
 C:'M37 -4 26 -10 17 -8Q-7 -30 -33 -28Q-17 -21 -9 -6L-40 -14 -23 0 -39 16 -8 7Q-12 22 -29 30Q-2 27 18 5L28 -2Z',
 D:'M1 -31Q6 -4 34 0Q6 3 1 31Q-4 4 -32 0Q-4 -4 1 -31Z'
}
export const silhouette=k=>shape[k]
export function plane(k){
 if(k==='A')return p('M43 -6 -14 -1 -32 10 -7 6 -10 26Z',ink)+
 p('M43 -6 -30 -23 -16 -4Z')+p('M-30 -23 -22 -12 43 -6Z',looks.A[5])+
 p('M-16 -4 -32 10 43 -6Z',ink)+p('M-32 10 43 -6 -8 2Z','var(--air-card,#ff8372)')+
 p('M43 -6 -5 0 -10 24Z')+p('M43 -6 -8 15 -10 24Z',looks.A[5])+
 p('M-19 -11 -16 -7 -4 -7Z',ink)
 if(k==='B')return p(shape.B,ink)+p('M49 0 -17 -21 -30 -21 0 -2 -30 17 -17 21Z',lime)+
 p('M49 0 -22 15 -30 21 -17 21Z')+p('M-34 -10 -4 -6 49 0 -4 7 -34 10 -21 0Z',ink)+
 p('M49 0 -6 -5 -18 0 0 4Z')+p('M30 0 -2 -3 -9 0 1 2Z',ink)+
 p('M-25 -5 -38 -6 -32 -1 -21 -1ZM-25 5 -38 6 -32 1 -21 1Z',lime)+p('M-12 -17 -8 -17 11 -8Z')
 if(k==='C')return `<g class="wing">${p('M17 -5Q-6 -32 -37 -30Q-18 -23 -10 -5L4 2Z')}${p('M-37 -30Q-13 -20 -10 -5L4 2 -8 -15Z',blue)}${p('M-13 -13 -5 -3 15 -5Z',ink)}</g>`+
 p('M38 -4 28 -10 16 -8 2 -4 -40 -14 -20 0 -39 16 -1 5 17 5 27 -2Z')+
 p('M38 -4 19 -5 6 1 -20 0 -39 16 0 5 17 5 27 -2Z',ink)+p('M20 -6 29 -7 24 -4Z',ink)+
 `<g class="wing">${p('M18 0Q-2 28 -32 31Q-15 22 -11 2Z',blue)}${p('M18 0Q-3 19 -32 31Q-15 22 -11 2Z')}${p('M-11 2 -19 19 -3 4Z',ink)}</g>`
 return g('rotate(-19)',`<ellipse rx="37" ry="11" fill="none" stroke="${gold}" stroke-width="3"/>`+p(shape.D,ink)+
 p('M1 -32Q5 -4 35 0Q5 3 1 32Q-4 3 -33 0Q-4 -4 1 -32Z')+flash(1,0,1.07,ink)+flash(1,0,.57,gold)+
 line('M-37 0C-37 14 37 14 37 0',gold,2.8)+flash(29,-11,.5,w)+flash(-23,16,.32,w))
}
const clamp=x=>Math.min(1,Math.max(0,x))
const num=x=>Math.round(x*10)/10
// 采样投影后的弧线，沿法向绘制宽窄不同的尾迹。远近和左右方向都沿用地图的投影。
export function spline([x,y,u,v,X,Y]){
 const a=2*(u-x),b=2*(v-y),c=X-x-a,d=Y-y-b
 const pos=t=>[x+(a+c*t)*t,y+(b+d*t)*t]
 const angle=t=>Math.atan2(b+2*d*t,a+2*c*t)
 const pt=(t,r=0)=>{
  const [i,j]=pos(t),s=angle(t)
  return num(i-r*Math.sin(s))+' '+num(j+r*Math.cos(s))
 }
 const length=Math.hypot(u-x,v-y)+Math.hypot(X-u,Y-v)
 function at(i,j){
  let best=Infinity,t=0
  for(let n=0;n<=20;n++){
   const [l,h]=pos(n/20),e=(l-i)**2+(h-j)**2
   if(e<best){t=n/20;best=e}
  }
  for(let n=0;n<3;n++){
   const [l,h]=pos(t),dx=a+2*c*t,dy=b+2*d*t
   t=clamp(t+((i-l)*dx+(j-h)*dy)/(dx*dx+dy*dy||1))
  }
  return t
 }
 return {pt,angle,at,length,d:`M${x} ${y}Q${u} ${v} ${X} ${Y}`}
}
function ribbon(curve,start,end,width,offset=0,tip=1){
 start=clamp(start);end=clamp(end)
 if(end-start<.001)return ''
 const left=[],right=[],n=8+Math.ceil((end-start)*28)
 for(let j=0;j<=n;j++){
  const f=j/n,t=start+(end-start)*f,mid=offset*(1-.45*f),h=width*(tip?Math.pow(f,.85):Math.sin(Math.PI*f))*.5
  left.push(curve.pt(t,mid-h));right.unshift(curve.pt(t,mid+h))
 }
 return 'M'+left.join('L')+'L'+right.join('L')+'Z'
}
export function pathArt(k,curve){
 const {d,pt}=curve
 let s=line(d,ink,3.6)+line(d,w,1.6)
 if(k==='A')s+=p(ribbon(curve,.02,.62,3,5,0),red)
 if(k==='B'){
  s=line(d,ink,5)+line(d,lime,2.2)
  for(let t of [.21,.74])s+=g(`translate(${pt(t)})rotate(${curve.angle(t)*180/Math.PI})`,p('M-10 -5H-6L-11 5H-15ZM-3 -5H1L-4 5H-8Z',ink)+p('M4 -5H8L3 5H-1Z',lime))
 }
 if(k==='C')s=line(d,'#152131',3)+line(d,w,1.55)+p(ribbon(curve,.06,.95,2.4,-12,0),blue)
 if(k==='D')s=line(d,ink,3.4)+line(d,gold,1.65)+[.19,.35,.68,.85].map((t,i)=>g(`translate(${pt(t)})`,flash(0,0,i%2 ? .28 : .42,w))).join('')
 return `<g opacity=".92">${s}</g>`
}
export function moving(k){
 return `<g class="mg-stream"><path fill="${looks[k][5]}"/><path fill="${w}"/><path fill="${k==='A'?ink:looks[k][5]}"/>${[0,1,2,3].map(()=>`<path d="${star}" fill="${w}"/>`).join('')}</g>`
}
export function fly(run,curve,k,t,phase){
 const [a,b,c,...flecks]=run.children
 const len=Math.min(.48,195/Math.max(90,curve.length))
 const f=t-len
 const spec={
  A:[[f,t,15,0],[f+.05,t,4,-5],[f-.05,t-.065,3,6]],
  B:[[f+.04,t,7,0],[f-.05,t-.04,3,-9],[f-.09,t-.025,2,10]],
  C:[[f,t,5,0],[f-.13,t,4,12],[f-.06,t-.05,3,-11]],
  D:[[f-.1,t,6,0],[f,t,3,-3],[f-.07,t-.06,2,9]]
 }[k]
 ;[a,b,c].forEach((el,i)=>el.setAttribute('d',ribbon(curve,...spec[i])))
 flecks.forEach((el,i)=>{
  const u=(phase*5+i*.251)%1,x=t-(.15+u*.93)*len
  const scale=Math.sin(Math.PI*u)*(k==='D' ? .61 : .36)
  const dx=(i%2?1:-1)*(7+u*(k==='D'?23:13))
  const tr=k==='B'||k==='A'?`rotate(${curve.angle(x)*180/Math.PI})scale(${scale*2} ${scale*.24})`:`scale(${scale})`
  el.setAttribute('transform',x<0?'scale(0)':`translate(${curve.pt(x,dx)})${tr}`)
 })
}
export function pulse(k){
 const form={A:'M-4 -28H4L1 -13H-1Z',B:'M-8 -23H9V-20H-8Z',C:'M-12 -20Q0 -27 12 -20Q0 -24 -12 -20Z',D:star}[k]
 return `<g class="burst">${Array.from({length:k==='D'?6:8},(_,i)=>g(`rotate(${i*(k==='D'?60:45)})${k==='D'?'translate(0 -21)scale(.42)':''}`,p(form,i%2?w:looks[k][5]))).join('')}</g>`
}
export function hit(el,u){
 const v=clamp(u)
 el.setAttribute('opacity',v===0?0:1-v*v)
 el.setAttribute('transform',`scale(${.4+1.4*(1-(1-v)**3)})`)
}
export function banner(k){
 const back={
 A:p('M-12 112 175 13 115 60 204 40 48 127 86 92Z',ink)+p('M10 105 107 70 82 88Z')+flash(52,30,.65),
 B:p('M9 116 130 5H169L50 116ZM60 116 181 5H201L85 116Z',ink)+p('M19 95 105 14H115L31 95Z'),
 C:p('M11 113Q50 -8 192 32Q69 12 24 113Z',ink)+p('M18 114Q85 58 197 78Q88 76 40 114Z',ink)+flash(68,19,.72),
 D:`<circle cx="112" cy="60" r="55" fill="${ink}"/>`+line('M18 118Q127 49 193 40',ink,3)+flash(49,30,.9,ink)
 }[k]
 return back+`<g class="aw-float">${g('translate(111 58)rotate(-19)scale(1.72)',plane(k))}</g>`+flash(170,85,.83)+flash(183,74,.32)+flash(22,68,.52)
}
