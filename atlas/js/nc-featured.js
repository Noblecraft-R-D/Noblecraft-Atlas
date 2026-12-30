// 地点插画共用图形。动效由地图样式启用，选稿页显示静止造型。
const W='#fffefa', K='#30242a', P='var(--nc-light,#fff1e7)', M='var(--nc-side,#96827c)', D='var(--nc-depth,#664c4b)'
const p=(d,c=W,a=1)=>'<path d="'+d+'" fill="'+c+'" fill-rule="evenodd" opacity="'+a+'"/>'
const l=(d,c=K,w=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
const g=(tf,s)=>'<g transform="'+tf+'">'+s+'</g>'
const at=(x,y,s,k=1)=>g('translate('+x+' '+y+') scale('+k+')',s)
const rot=(deg,s)=>g('rotate('+deg+')',s)
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const e=(x,y,r,h=r,c=W,a=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'" opacity="'+a+'"/>'
const r=(x,y,w,h,c=W,t=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+t+'"/>'
const star=(x,y,k=1,c=W)=>at(x,y,p('M0-11Q1-1 10 0Q1 1 0 11Q-1 1-10 0Q-1-1 0-11Z',c),k)
const sun=(x,y,a)=>e(x,y,a,a,W,.37)
const flag=(x,y,k=1)=>at(x,y,l('M0 20V0',K,2.2)+p('M1 0Q7-2 14 0T28 0L22 6 28 11Q20 13 14 11T1 11Z',K),k)
const cloud=(x,y,k=1)=>at(x,y,p('M0 0Q0-7 7-7C10-21 29-19 30-8Q41-9 42 0Z'),k)
const tree=(x,y,k=1)=>at(x,y,r(-1.7,-12,3.4,13,K)+p('M-13-7L-6-20H-10L0-42 10-20H6L13-7Z',W)+p('M0-42V-7H13L6-20H10Z',D)+p('M-7-20H0V-16Z',M),k)
const stars=(x,y,u,v)=>star(x,y,.82)+star(x+10,y-9,.35)+star(u,v,.56)
// 斜投影。两面共用相同的斜率。
const f=(x,y,s)=>g('matrix(1 -.42 0 1 '+x+' '+y+')',s)
const side=(x,y,s)=>g('matrix(-1 -.42 0 1 '+x+' '+y+')',s)
const box=(x,y,w,d,h,front=W,left=M,top=P)=>f(x,y,r(0,-h,w,h,front))+side(x,y,r(0,-h,d,h,left))+g('matrix(1 -.42 -1 -.42 '+x+' '+(y-h)+')',r(0,0,w,d,top))
const arch=(x,y,w,h,c)=>at(x,y,p('M0 0V-'+(h-w/2)+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0V0Z',c))
const windowRows=(n,m,dx,dy,w,h,c)=>times(n,i=>times(m,j=>r(i*dx,j*dy,w,h,c)))
const house=(x,y,k=1)=>at(x,y,
 p('M0 0L-46-19V-50L-23-72 0-30Z')+f(0,0,r(0,-32,42,32,M)+at(7,-23,windowRows(3,1,10,0,6,12,W)))+
 side(0,0,r(18,-22,11,22,K)+r(5,-22,8,10,D)+r(34,-22,8,10,D)+e(23,-38,5,5,K))+
 p('M-51-48L-24-78 21-97 50-52 3-31Z',W)+p('M-52-48L-24-78 4-34 50-53 50-48 2-28 -24-69 -45-46Z',K)+
 p('M-24-78L21-97 50-53 4-34Z',P)+p('M-24-78L21-97 45-60 0-41Z')+
 box(21,-67,7,8,24,M,D,K)+box(21,-89,9,10,4,W,D,P),k)
// 正交投影与小屋共用 0.42 的坡度。叶片平行于塔楼左立面，轴向沿右立面的深度方向。
function mill(){
 const slope=.42
 const scale=1/Math.sqrt(2*(1-slope*slope))
 const plane=(x,y,s)=>g('matrix('+scale+' '+(scale*slope)+' 0 1 '+x+' '+y+')',s)
 const rotor=(angle)=>{
  const blade=p('M-2 0L-2-10 -7-16 -9-41 8-41 6-14 2-10 2 0Z',K)+p('M-3-18L-5-38H5L3-16 0-14Z')
  return rot(angle,times(4,i=>rot(90*i,blade)))
 }
 const tower=p('M40 93.4L51 47 70 55V106Z',M)+p('M70 106V55L89 47 100 93.4Z')+
  f(70,106,arch(5,0,10,18,K)+r(10,-36,6,9,D))+
  p('M47 44L70 11 93 44 70 54Z',D)+p('M70 11L70 54 93 44Z',W)+
  p('M47 44L70 54 93 44V47L70 57 47 47Z',K)
 const axle=l('M59 43.8L45 49.68',K,9)+l('M59 42.5L45 48.38',P,3)
 const wheel=plane(45,49.68,rotor(24)+e(0,0,9,9,K)+e(0,0,5,5,W)+e(0,0,2,2,M))
 return sun(82,49,39)+tree(22,98,.6)+cloud(104,27,.79)+tower+axle+wheel+
  tree(137,90,.72)+house(113,110,.57)+star(104,47,.52)
}

const layer=(name,s,style='')=>'<g class="'+name+'" style="'+style+'">'+s+'</g>'

let skylineId=0
function blocks(animated=false){
 const city='nc-city-'+(++skylineId)+'-'
 // 固定裁切线贴住两侧地基，楼顶和两面墙始终保持同一个投影角度。
 const tower=(x,y,w,d,h,n,order)=>{
  const edge='M0 0H160V'+(y-(160-x)*.42+.25)+'L'+x+' '+(y+.25)+' 0 '+(y-x*.42+.25)+'Z'
  const windows=(cols,step,color)=>times(cols,col=>times(n,row=>{
   const pane=r(col*step,row*9,4,5,color)
   if((row+2*col+order)%3!==0)return pane
   const delay=.6+order*.34+(n-1-row)*.19+col*.06
   return layer('ncOffice',pane,'--ink-off:'+color+';--lit:'+delay.toFixed(2)+'s')
  }))
  const roof=order===0?box(x+1,y-h-5,10,9,6,P,D,W)+l('M'+(x+1)+' '+(y-h-13)+'v-10',K,2):''
  const building=box(x,y,w,d,h,W,M,P)+f(x,y,at(4,-h+7,windows(3,(w-7)/3,K)))+
   side(x,y,at(4,-h+7,windows(2,(d-6)/2,D)))+roof
  if(!animated)return building
  const mask=city+order
  return '<defs><clipPath id="'+mask+'" clipPathUnits="userSpaceOnUse">'+p(edge)+'</clipPath></defs>'+
   layer('ncSite',layer('ncTower',building,'--start:'+order*85+'ms;--rise:'+(h+6)+'px'),'clip-path:url(#'+mask+')')
 }
 return sun(78,50,43)+layer('ncCloudNear',cloud(17,40,.73))+layer('ncCloudFar',cloud(111,26,.63))+
  tower(87,80,26,23,51,4,0)+tower(117,92,24,20,44,3,2)+tower(50,94,29,23,53,5,1)+tower(81,110,27,22,33,2,3)+
  layer('ncPine',tree(31,101,.7))+layer('ncPine',tree(117,105,.75),'--start:340ms')+layer('ncTwinkle',star(133,48,.8))
}

function gift(){
 const bow=p('M0 0Q-8-31-27-27C-54-18-41 1 0 0ZM-5-5Q-36-7-30-17Q-23-27-5-5Z',K)+p('M0-2Q-23-25-32-18Q-18-39 0-2Z',W)
 const base=box(77,113,49,44,52,W,M,P)+side(77,113,r(17,-52,11,52,K))+f(77,113,r(19,-52,11,52,K))
 const inside=layer('ncInside',g('matrix(1 -.42 -1 -.42 77 61)',r(2,2,45,40,D)+r(5,5,39,34,W)),'opacity:0')
 const lid=box(77,69,52,48,15,W,D,P)+side(77,69,r(18,-15,12,15,K))+f(77,69,r(20,-15,12,15,K))+
  g('matrix(1 -.42 -1 -.42 77 54)',r(20,0,12,48,W)+r(0,18,52,12,W))+
  at(79,34,layer('ncBow',bow+g('scale(-1 1)',bow))+p('M-2-2L-27 11 -16 12 -13 18 2 3 17 14 20 9 32 8 4-2Z',K)+e(0,0,9,7,W)+e(0,0,5,4,M))
 const sparks=[[-1,0],[1,0],[-1,1],[1,1]].map(([dir,small])=>
  at(79+dir*44,53+small*7,layer('ncConfetti',small?rot(dir*26,r(-1.6,-4,3.2,8,K,1)):star(0,0,.81),
   'opacity:0;--x:'+dir*(small?22:16)+'px;--y:'+(small?-16:-31)+'px;--lag:'+(small?90:0)+'ms'))).join('')
 return sun(80,57,43)+layer('ncParcel',base+inside+layer('ncLid',lid))+sparks+
  layer('ncTwinkle',star(24,41,.82)+star(34,32,.35))+layer('ncTwinkle',star(136,78,.56),'--start:1.3s')
}

export { W,K,P,M,D,p,l,g,at,rot,times,e,r,star,sun,flag,cloud,tree,stars,f,side,box,arch,windowRows,house,mill,blocks,gift }
