// 列表只绘制一个平面图标。详情单独拼接 SVG 动画分层。
import { raw } from './ui.js'
import { blocks, gift } from './nc-featured.js'
import { smallMark, largeMark, artChoice } from './air-art.js'
const white='#fffefa',black='#30242a',red='var(--nc-side,#cf5969)',pale='var(--nc-light,#ffd5d2)',shadow='var(--nc-depth,#9f4056)'
const layer=(name,content)=>'<g class="'+name+'">'+content+'</g>'
const path=(d,c=white,o=1)=>'<path fill="'+c+'" opacity="'+o+'" fill-rule="evenodd" d="'+d+'"/>'
const ln=(d,c=white,w=1,o=1)=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'" d="'+d+'"/>'
const g=(t,s)=>'<g transform="'+t+'">'+s+'</g>', at=(x,y,s,k=1)=>g('translate('+x+' '+y+') scale('+k+')',s)
const el=(x,y,rx,ry,c=white,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" opacity="'+o+'"/>'
const rect=(x,y,w,h,c=white,o=1)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c,o)
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const star=(x,y,k=1,c=white)=>at(x,y,layer('ncGlint',path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10',c)),k)
// 32 单位图标。保留大块负形，直接服务 28px 的列表。
const icons={
 pin: path('M16 2A11 11 0 0 0 5 13Q5 19 16 30Q27 19 27 13A11 11 0 0 0 16 2Z',black)+el(16,13,4.5,4.5,white),
 town: '<circle cx="16" cy="16" r="14" fill="#30242a"/><path fill="#fffefa" fill-rule="evenodd" d="M5 17L16 7 27 17H24V24H8V17Z"/><rect x="14" y="17" width="5" height="8" fill="#30242a" rx="0"/><path fill="#fffefa" fill-rule="evenodd" d="M18 11V7H21V14Z"/>',
 sight: '<g transform="rotate(-12 16 16)"><rect x="5" y="3" width="22" height="27" fill="#30242a" rx="2"/><rect x="8" y="6" width="16" height="16" fill="#fffefa" rx="0"/><path fill="#30242a" fill-rule="evenodd" d="M8 21L14 12 18 17 21 14 24 20V22H8Z"/><circle cx="20.7" cy="9.6" r="2.2" fill="#30242a"/><rect x="12" y="25" width="8" height="1.8" fill="#fffefa" rx="0.9"/></g><g transform="translate(27 7) scale(0.65)"><path fill="#fffefa" fill-rule="evenodd" d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z"/></g>',
 works: '<path fill="#30242a" fill-rule="evenodd" d="M16 1L29 8V24L16 31 3 24V8Z"/><path fill="#fffefa" fill-rule="evenodd" d="M19 5L8 18H15L13 27 24 13H17Z"/>',
 shop: '<path d="M1 4H6L10 22H26" fill="none" stroke="#30242a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path fill="#30242a" fill-rule="evenodd" d="M6 8H31L27 19H9Z"/><circle cx="13" cy="27" r="3" fill="#30242a"/><circle cx="24" cy="27" r="3" fill="#30242a"/><rect x="14" y="10" width="2.5" height="6" fill="#fffefa" rx="1"/><rect x="20" y="10" width="2.5" height="6" fill="#fffefa" rx="1"/>',
 castle: path('M5 3H8V27H5ZM1 27H13V30H1ZM9 5Q14 1 20 4Q25 6 30 3V18Q26 22 19 19Q14 17 9 20Z',black)+el(6.5,3,2,2,black)+at(19,11,path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z'),.74),
 portal: '<rect x="5" y="2" width="22" height="23" fill="#30242a" rx="5"/><rect x="8" y="7" width="16" height="9" fill="#fffefa" rx="2"/><rect x="13" y="4" width="6" height="1.5" fill="#fffefa" rx="0.75"/><circle cx="10" cy="20" r="1.8" fill="#fffefa"/><circle cx="22" cy="20" r="1.8" fill="#fffefa"/><path fill="#30242a" fill-rule="evenodd" d="M9 24H14L8 30H3ZM18 24H23L29 30H24Z"/><rect x="9" y="26" width="14" height="2" fill="#30242a" rx="0"/>',
 spawn: '<path fill="#30242a" fill-rule="evenodd" d="M16 1L25 11 16 22 7 11Z"/><path fill="#fffefa" fill-rule="evenodd" d="M16 5L16 16 10 11Z"/><path fill="#30242a" fill-rule="evenodd" d="M2 21Q2 17 10 16L12 19Q5 20 6 22Q16 26 26 22Q27 20 20 19L22 16Q30 17 30 21V24Q28 30 16 30Q4 30 2 24Z"/>',
}
export function listArt(kind,compact=false){
 if(kind==='flight')return smallMark(artChoice()[0])
 const k=Object.hasOwn(icons,kind)?kind:'pin'
 const shape=compact?icons[k].replaceAll(black,'currentColor').replaceAll(white,'var(--cut)'):icons[k]
 return raw('<svg aria-hidden="true" class="ncSymbol" data-k="'+k+'" viewBox="0 0 32 32">'+shape+'</svg>')
}

// 在投影之前转动齿圈，让轮毂与闪电保持正向。
function works(){
 const point=(r,t)=>[r*Math.cos(t*Math.PI/5),r*Math.sin(t*Math.PI/5)].map(n=>+n.toFixed(2)).join(' ')
 const ring='M'+rep(10,i=>[[40,-.5],[40,-.29],[50,-.22],[50,.22],[40,.29]].map(([r,u])=>point(r,i+u)).join(' ')+' ')+'ZM-27 0a27 27 0 1 0 54 0a27 27 0 1 0-54 0'
 const wheel=c=>layer('ncRotor',path(ring,c))
 // 细分轮齿侧面，避免在全屏海报上看到分层的台阶。
 const depth=rep(28,i=>{const d=-14+i*.5;return at(d,d*.84,wheel(i===0?black:i<17?shadow:red))})
 return star(32,43,.53)+star(132,80,.8)+
 g('matrix(.92 -.36 0 .93 87 59)',depth+wheel(white)+
 el(0,0,27,27,black)+layer('ncBolt',path('M8 -22L-15 3H-3L-10 22L16 -6H4Z')))}
// 快门收合，取景角对焦，镜头反光。
function sight(){
 const focus=layer('ncFocus',ln('M14 55V42L29 34M16 87V98L31 105M116 12L131 19V32M148 61V74L133 82',white,2.2))
 const body=path('M28 47L103 15 129 28V80L54 114 28 100Z',black)+
 path('M28 45L103 12 129 25 54 58Z',pale)+path('M28 45L54 58V112L28 99Z',red)+
 path('M28 59L54 72V99L28 86Z',shadow)+
 g('matrix(1 -.44 0 1 54 58)',rect(0,0,75,54)+rect(0,14,75,29,black)+
 path('M13 0L20-12H50L57 0Z')+path('M13 0L20-12 0-22-7-10Z',red)+path('M20-12H50L30-22H0Z',pale)+
 rect(25,-8,20,6,black)+rect(62,4,9,6,red)+rect(5,17,7,23,red,.75)+rect(64,18,6,3))
 const lens=g('matrix(.9 -.39 0 1 102 69)',
 el(-10,-9,27,27,shadow)+el(-6,-5,27,27,red)+el(-3,-2,27,27,black)+
 el(0,0,27,27)+el(0,0,23,23,black)+
 // 用一整圈光圈参与快门缩放，避免六片叶片旋转拼接时露出尖角。
 layer('ncIris',el(0,0,20,20,pale))+
 layer('ncGlass',el(0,0,15,15,red)+el(0,0,11.5,11.5,black)+el(-5,-5,4,4)+el(5,6,1.8,1.8,pale))+
 layer('ncFlash',el(0,0,21.5,21.5)))
 return focus+layer('ncShoot',body+el(44,44,7,3,black)+lens)+star(25,24,1.1)+star(40,16,.42)+star(137,86,.7)
}
// 两栋建筑共用同一个平行投影，x 沿店面向右，z 向左后方，h 为高度。
const pt=(x,z,h)=>[+(67+x-z).toFixed(2),+(112-(x+z)*.44-h).toFixed(2)]
const poly=(points,c)=>path('M'+points.map(p=>pt(...p).join(' ')).join(' ')+'Z',c)
const front=(x,z,h,s)=>g('matrix(1 -.44 0 1 '+pt(x,z,h).join(' ')+')',s)
const side=(x,z,h,s)=>g('matrix(-1 -.44 0 1 '+pt(x,z,h).join(' ')+')',s)
const slab=(x,z,w,d,h,a,f=white,l=red,t=pale)=>
 poly([[x,z,h],[x,z+d,h],[x+w,z+d,h],[x+w,z,h]],t)+
 side(x,z,h,rect(0,0,d,a,l))+front(x,z,h,rect(0,0,w,a,f))
const arch=(w,h,c=black)=>path('M0 '+h+'V'+w/2+'A'+w/2+' '+w/2+' 0 0 1 '+w+' '+w/2+'V'+h+'Z',c)
function castle(){
 const roof=(x,z,w,h,r)=>{
  const peak=[x+w/2,z+w/2,h+r]
  return slab(x-1,z-1,w+2,w+2,h,3,black,black)+
  poly([[x-2,z-2,h],[x-2,z+w+2,h],peak],red)+
  poly([[x-2,z-2,h],[x+w+2,z-2,h],peak],white)+
  poly([[x-2,z-2,h],[x+w*.18,z-2,h],peak],pale)
 }
 const window=(x,z,h)=>front(x,z,h,arch(3.6,8))
 const spire=(x,z,w,h,r)=>slab(x,z,w,w,h,h)+
   window(x+w/2-1.8,z,h-6)+side(x,z+w/2-1.7,h-6,arch(3.4,8,shadow))+roof(x,z,w,h,r)
 const clock=front(16,15,50,el(0,0,7.8,7.8,black)+el(0,0,5.9,5.9)+ln('M0-4.7V0L4 1.7',black,1.6))
 const mast=at(...pt(16,26,79),ln('M0 1V-12',black,1.5)+at(0,-12,layer('ncFlag',path('M0 0Q6-2 13 0T29 0L22 5 29 10Q21 13 14 10T0 10Z',black))))
 const central=at(8,-.3,slab(5,15,22,22,61,61)+side(5,19,54,arch(4,11,black))+side(5,27,54,arch(4,11,black))+
 clock+roof(5,15,22,61,18)+mast)
 const entrance=slab(8,0,32,1,29,29,pale,red)+
 front(14,0,24,arch(19,24,white))+front(16,0,22,arch(15,22))+
 front(22,0,13,rect(0,0,2,13,shadow))+front(8,0,28,rect(0,0,32,2,black))+
 rep(4,i=>slab(8+i*9,0,5,2,33,5,white,red,white))+
 rep(3,i=>slab(15-i,-2-i*2,17+2*i,2,2.4-i*.8,1.25,pale,red,white))
 const rear=spire(-6,25,13,38,17)+slab(-1,8,51,24,32,32,pale,shadow)+slab(-3,6,55,28,35,4,black,black,pale)
 return el(80,51,43,43,white,.32)+star(29,37,.9)+star(108,19,.58)+star(136,64,.64)+
 layer('ncBuild1',rear)+layer('ncBuild2',central)+
 layer('ncBuild3',front(10,2,33,rect(0,0,31,26,shadow))+spire(-5,0,16,35,16)+spire(39,0,15,35,17)+entrance)
}
function portal(){
 // 门面横向斜率 +1/2，门洞纵深、车身和行驶方向共用 -1/2。
 const arch=(depth,shape)=>g('matrix(1 .5 0 1 '+(99+depth)+' '+(83-depth/2)+')',shape)
 const shell='M-27 0V-29a27 27 0 0 1 54 0V0Z'
 const mouth='M-18 0V-29a18 18 0 0 1 36 0V0Z'
 const tunnel=arch(24,path(shell,pale))+path('M126 67.5l24-12v29l-24 12Z',red)+
   arch(17,path(shell,red))+arch(14,path(shell,pale))+arch(7,path(shell,red))+
   arch(0,path(shell,white)+path(mouth,black)+path('M-18 0V-29a18 18 0 0 1 10-16.12L-8-5Z',shadow))
 const train=path('M116 41L55 71Q38 82 30 99L29 104Q38 117 61 108L130 74V50Z',black)+
   path('M113 37L51 68Q38 77 26 99Q36 111 58 104L129 69V48Z')+
   path('M54 69L113 40 127 48 69 77Q64 82 60 91L36 88Q44 74 54 69Z',black)+
   path('M65 94L128 63V70L60 103 37 105Z',pale)+
   path('M75 77l6-3v9l-9 5Z M85 72l8-4v9l-8 4Z M97 66l8-4v9l-8 4Z M109 60l8-4v9l-8 4Z',black)+
   path('M31 94l7 2-2 3-7-3Z M49 97l10-3-5 5-8 1Z',red)
 // 固定在近侧门沿裁切，详情和游览卡可同时绘制，不共用 SVG id。
 return layer('ncRush',ln('M12 76l46-23M34 58l29-14.5',white,1.3))+star(44,34,.79)+tunnel+
   '<svg width="117" height="120" overflow="hidden">'+layer('ncTrain',train)+'</svg>'+
   path('M89 49L117 35V80L109 84V59Z',shadow,.38)+
   path('M106 34H118V47L106 36Z',red)+
   arch(0,path('M0-56a27 27 0 0 1 27 27V0H18V-29A18 18 0 0 0 0-47Z'))
}
function spawn(){
 let orbit=(r,y,h,c)=>g('translate(80 '+y+') scale(1 .36)',path('M-'+r+' 0a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 -'+2*r+' 0M-'+(r-h)+' 0a'+(r-h)+' '+(r-h)+' 0 1 0 '+2*(r-h)+' 0a'+(r-h)+' '+(r-h)+' 0 1 0 -'+2*(r-h)+' 0',c))
 return (layer('ncWave',orbit(66,90,2,white))+star(40,37,.76)+star(120,21,.54)+star(127,53,.8))+
 orbit(49,92,7,black)+orbit(49,89,7,white)+orbit(31,89,6,white)+el(80,89,13,4,red)+
 layer('ncGem',
  path('M80 6L104 42 80 84 56 42Z',black)+
  path('M80 6L104 42 80 81 56 42Z',red)+
  path('M80 6L104 42 83 51 56 42Z')+
  path('M80 6L83 51 56 42Z',pale)+
  path('M56 42L83 51 80 81Z')+
  path('M80 6L93 42 80 81 67 42Z',white)+
  path('M80 6L93 42 80 81 85 43Z',pale)+
  at(80,42,layer('ncGlint',path('M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11',red,.38)+path('M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9'))))
}

function pin(){
 return el(80,99,54,14,shadow)+el(80,95,54,14)+el(80,95,40,10,red)+el(80,95,22,5)+path('M80 6A33 33 0 0 0 47 39Q47 60 80 94Q113 60 113 39A33 33 0 0 0 80 6Z',black)+path('M80 6A33 33 0 0 0 47 39Q47 60 80 94V6Z',white)+el(80,39,15,15,red)+el(80,39,9,9)+star(37,32,.9)+star(121,63,.65)
}
const designers={pin,town:()=>blocks(true),sight,castle,works,portal,spawn,shop:gift}
const artCache=new Map()
export function art(kind){
 if(kind==='flight')return largeMark(artChoice()[1],true)
 const k=Object.hasOwn(designers,kind)?kind:'pin'
 if(!artCache.has(k)) artCache.set(k,raw('<svg class="art ncPlace" data-k="'+k+'" viewBox="0 0 160 120" aria-hidden="true">'+designers[k]()+'</svg>'))
 return artCache.get(k)
}
