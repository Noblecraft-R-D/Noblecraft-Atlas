import {set} from './ui.js'
import {stations} from './airports.js'
import {stationSign,stopColor} from './station-signs.js'
import {flightCube} from './flight-cube.js'
import {moving,spline} from './flight-motion.js'
import {shineArt,bindShine,drawCut,OFF,ON} from './flight-cut.js'

const L=window.L
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const xy=p=>p.x+' '+p.y
// 在原始投影中定义二次曲线。镜头只改变投影比例和原点，拖动不改变飞行轨迹。
function trajectory(start,end){
  const v=end.subtract(start),len=Math.hypot(v.x,v.y)
  const steep=clamp((.64-Math.abs(v.x)/len)/.4,0,1)
  const height=len*(.22+.095*Math.abs(Math.sin(len/157)))
  const lift=L.point((v.x*v.y<0?-1:1)*height*steep*1.55,-2*height)
  const control=start.add(v.multiplyBy(.5)).add(lift)
  const point=t=>start.add(v.multiplyBy(t)).add(lift.multiplyBy(2*t*(1-t)))
  // 预采样弧长，爬升、转向和下降保持连续的速度。
  const lengths=[0]
  let last=start
  for(let i=1;i<=48;i++){
    const p=point(i/48)
    lengths.push(lengths[i-1]+last.distanceTo(p))
    last=p
  }
  const lenArc=lengths[48]
  function param(u){
    const d=clamp(u,0,1)*lenArc
    let i=1
    while(i<48&&lengths[i]<d)i++
    return (i-1+(d-lengths[i-1])/(lengths[i]-lengths[i-1]))/48
  }
  return {control,point,len,lenArc,param,flip:v.x<0?-1:1}
}

export function satelliteAir({map,cam,ll,layers,still,finish,glide=true}){
  const saved={center:cam.goal?.c||map.getCenter(),zoom:Math.round(cam.goal?.z??map.getZoom()),snap:map.options.zoomSnap,min:map.options.minZoom}
  const project=s=>map.project(ll(s),0)
  let root,field,svg,names,board,events,craft,plane,trail,arc,frame,source,rows=[],nodes=[],chosen=null,lit=null,featured,epoch=0,limits
  let stopped=false,resizeFrame,active=false,approach=null
  const pair='CB'
  const mobile=()=>matchMedia('(max-width:760px) and (min-height:501px)').matches
  function area(){
    const rect=board.getBoundingClientRect(),s=map.getSize(),small=mobile()
    const short=s.y<=500
    const left=small?0:rect.right+6,top=short?46:small?54:70
    const right=s.x-(small?0:10),bottom=s.y-(short?52:small?64:82)
    return {left,top,right,bottom,w:right-left,h:bottom-top,small}
  }
  function middle(){
    if(!board)return map.getSize().divideBy(2)
    const r=area()
    return L.point(r.left+r.w*.5,r.top+r.h*.5)
  }
  function frameOf(routes){
    const bounds=L.bounds([project(source)])
    for(const r of routes)for(let i=1;i<=20;i++)bounds.extend(r.curve.point(i/20))
    const a=area(),size=bounds.getSize()
    const k=Math.min(Math.max(a.w-(a.small?58:130),118)/size.x,Math.max(a.h-(a.small||a.h<320?35:70),96)/size.y)
    return {center:bounds.getCenter(),zoom:clamp(Math.log2(k),-3.75,4)}
  }
  function fit(){
    if(stopped||!rows.length)return
    const route=rows.find(r=>r.s.id===chosen)
    const all=frameOf(rows)
    const target=route?frameOf([route]):all
    // 比例适合一整张航线网时保留小数，其余时候尽量落在清晰的原生瓦片级别。
    const min=frameOf(stations.filter(s=>s.id!==source.id).map(s=>({curve:trajectory(project(source),project(s))}))).zoom
    map.options.minZoom=Math.min(0,min)
    const z=Math.max(map.getMinZoom(),Math.floor(target.zoom+.001))
    const delta=middle().subtract(map.getSize().divideBy(2))
    const center=map.unproject(target.center.subtract(delta.divideBy(2**z)),0)
    if(!active){
      active=true
      if(!glide||still())map.setView(center,z,{animate:false})
      else{
        layers[0].route(map.getCenter(),center,map.getSize())
        approach=z
        cam.fly(center,z,{overview:true}).then(()=>{
          if(stopped)return
          approach=null
          svg.style.opacity=names.style.opacity=''
        })
      }
    }else cam.fly(center,z)
    render()
  }
  function resize(){
    cancelAnimationFrame(resizeFrame)
    resizeFrame=requestAnimationFrame(()=>{
      if(stopped)return
      map.invalidateSize({animate:false,pan:false})
      for(const n of nodes){
        n.label.hidden=false
        n.w=n.label.offsetWidth
        n.h=n.label.offsetHeight
      }
      fit()
    })
  }
  function mount(ui,layer,callbacks){
    cam.stop()
    root=ui;field=layer;events=callbacks
    board=root.querySelector('.aw-board')
    svg=field.querySelector('svg');names=field.querySelector('.aw-names')
    field.classList.add('flight-field')
    map.getContainer().append(field)
    document.body.classList.add('sailing')
    map.options.zoomSnap=0
    map.invalidateSize({animate:false,pan:false})
    svg.innerHTML=`<g class="fl-lines"></g><g class="fl-leaders"></g>
      <g class="fl-craft" display="none" pointer-events="none">${moving('A')}
        <g class="fl-plane"><path fill="#fff" d="M43 -6 -29 -22 -15 -5 28 -6 -12 1 -9 24ZM-15 -1 9 -4 -30 10Z"/></g>
      </g><g class="fl-stops"></g>`
    craft=svg.querySelector('.fl-craft')
    plane=svg.querySelector('.fl-plane')
    trail=svg.querySelector('.mg-stream')
    map.on('move moveend',render)
    map.on('resize',resize)
    map.on('click',hit)
    field.onpointerover=field.onpointermove=e=>{
      if(e.pointerType!=='touch'&&!e.buttons&&approach===null)preview(e.target)
    }
    field.onpointerdown=field.onpointercancel=field.onpointerleave=clearPreview
    field.onfocusin=e=>{if(e.target.matches(':focus-visible'))preview(e.target)}
    field.onfocusout=clearPreview
    field.onkeydown=e=>{
      if(e.target.closest('button')&&['Enter',' '].includes(e.key)){e.preventDefault();callbacks.select(+e.target.closest('button').dataset.stop)}
    }
    addEventListener('resize',resize)
    addEventListener('blur',clearPreview)
  }
  function clearPreview(){events.hover(null)}
  function preview(el){
    const id=+el.closest('[data-stop]')?.dataset.stop
    events.hover(id&&id!==source.id?id:null)
  }
  function hit(e){
    const node=e.originalEvent.target.closest('[data-stop]')
    if(node)events.select(+node.dataset.stop)
    else events.clear()
  }
  function show(origin,list,dest){
    stopFlight()
    source=origin;lit=null;chosen=dest
    const start=project(source)
    rows=list.map(s=>({s,curve:trajectory(start,project(s))}))
    nodes=[source,...list].map(s=>({s,p:project(s),hub:s.id===origin.id}))
    // 流光和底线始终共用同一条弧，按站点错开相位，缩放时保留进度。
    svg.querySelector('.fl-lines').innerHTML=rows.map(({s,curve})=>{
      const period=Math.round(clamp(3400+curve.lenArc*.95,3600,6800))
      const delay=-Math.round((s.id*.618034%1)*period)
      return `<g data-stop="${s.id}" class="fl-line" style="--cat:${stopColor(s)};--period:${period}ms;--phase:${delay}ms">
        <path class="fl-ink"/>
        <path class="fl-light fl-tail" pathLength="100"/>
        <path class="fl-light" pathLength="100"/>
        <path class="fl-hit"/>
      </g>`
    }).join('')
    svg.querySelector('.fl-leaders').innerHTML=nodes.map(({s,hub})=>`<path stroke="${stopColor(s,hub)}"/>`).join('')
    svg.querySelector('.fl-stops').innerHTML=nodes.map(({s,hub})=>
      `<g data-stop="${s.id}" class="fl-stop${hub?' fl-origin':''}" style="--cat:${stopColor(s,hub)}">
       <g class="fl-cube">${flightCube}<g class="fl-shine" opacity="0">${shineArt()}</g></g>
       <circle class="fl-hitpoint" r="13"/></g>`).join('')
    const lines=svg.querySelector('.fl-lines'),stops=svg.querySelector('.fl-stops'),leaders=svg.querySelector('.fl-leaders')
    rows.forEach((row,i)=>{row.end=nodes[i+1];row.el=lines.children[i];row.paths=[...row.el.children]})
    nodes.forEach((node,i)=>{
      node.el=stops.children[i];node.leader=leaders.children[i]
      node.shine=bindShine(node.el.querySelector('.fl-shine'))
    })
    paintNames()
    fit()
  }
  function paintNames(){
    set(names,nodes.map(({s,hub})=>stationSign(s,hub,pair)))
    nodes.forEach((n,i)=>{
      n.label=names.children[i]
      n.w=n.label.offsetWidth;n.h=n.label.offsetHeight
    })
  }
  function highlight(id,to,hover=null){
    const change=to!==chosen
    if(featured?.s.id!==hover)stopFlight()
    chosen=to;lit=id
    field.classList.toggle('fl-picked',!!id)
    for(const r of rows)r.el.classList.toggle('fl-on',r.s.id===id)
    for(const n of nodes){
      const on=n.s.id===id
      n.el.classList.toggle('fl-on',on)
      n.label.classList.toggle('fl-on',on)
      n.label.setAttribute('aria-pressed',String(n.s.id===to))
    }
    if(change)fit()
    render()
    // 航线、终点和左侧航班共用同一个悬停状态，锁定选中本身不启动飞机。
    if(hover&&!featured){
      featured=rows.find(r=>r.s.id===hover)
      if(!featured)return
      featured.el.classList.add('fl-boarding')
      craft.removeAttribute('display')
      epoch=performance.now()
      updateArc()
      animate(epoch)
    }
  }
  function layout(){
    const {left,top,right,bottom,small}=limits
    const ordered=[...nodes].sort((a,b)=>priority(b)-priority(a))
    function priority(n){return n.hub?3:n.s.id===chosen?2:1}
    const blocks=[]
    const flight=rows.find(r=>r.s.id===chosen)?.curve
    const corridor=flight?Array.from({length:21},(_,i)=>screen(flight.point(flight.param((i+1)/22)))):[]
    if(small&&chosen)blocks.push({a:right-110,b:bottom-50,c:right,d:bottom})
    if(innerHeight<=500)blocks.push({a:right-88,b:bottom-34,c:right,d:bottom})
    for(const n of ordered){
      const {x,y}=n.pos,w=n.w,h=n.h,big=n.hub||n.s.id===chosen
      const pad=small?(big?14:11):(big?21:16)
      const slots=[]
      if(x>=left-12&&x<=right+12&&y>=top-35&&y<=bottom+45){
        for(const gap of [0,1,2,3]){
          if(!gap&&n.hub)slots.push([x-w*.5,y+pad])
          const side=x>(left+right)/2?1:-1
          for(const sign of [side,-side]){
            const l=sign===1?x+pad:x-pad-w
            for(const dy of (gap?[gap,-gap]:[0]))slots.push([l,y-h*.5+dy*(h+3)])
          }
          for(const sign of [1,-1])slots.push([clamp(x-w*.5,left+3,right-w-3),sign===1?y+pad+gap*(h+1):y-pad-h-gap*(h+1)])
          if(small||limits.h<320)for(const side of [-1,1])for(const sign of [-1,1]){
            slots.push([clamp(x+(side===1?pad:-w-pad),left+2,right-w-2),y+sign*(gap+1)*(h+4)-h/2])
          }
        }
      }
      if(limits.h<320)for(let gap=1;gap<=4;gap++)for(const dir of [1,-1])for(const sign of [0,-1,1,-2,2]){
        slots.push([x-w/2+dir*(w*.5+12*gap),y-h*.5+sign*(h+4)])
      }
      const valid=([a,b])=>a>=left&&a+w<=right&&b>=top-7&&b+h<=bottom+10&&
        !blocks.some(r=>a+w>r.a-3&&a<r.c+3&&b+h>r.b-3&&b<r.d+3)&&
        !nodes.some(k=>k!==n&&k.pos.x>a-12&&k.pos.x<a+w+12&&k.pos.y>b-8&&k.pos.y<b+h+8)
      // 优先在航迹旁放置文字，给机翼留宽度，实在放不下时保证两站仍可见。
      let slot=slots.find(s=>valid(s)&&!corridor.some(p=>p.x>s[0]-13&&p.x<s[0]+w+13&&p.y>s[1]-12&&p.y<s[1]+h+12))||slots.find(valid)
      // 小屏上，常用位置都被占用时沿相邻站牌的边缘找最近的空位。
      if(!slot&&!chosen&&slots.length&&limits.h<320&&x>=left&&x<=right&&y>=top&&y<=bottom){
        let best=165
        const ys=[top,bottom-h,...blocks.flatMap(r=>[r.b-h-4,r.d+4])]
        for(const b of ys)for(let a=left+2;a<=right-w;a+=6){
          const dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h)
          if(Math.abs(dx)<12&&Math.abs(dy)<10)continue
          const cost=Math.hypot(dx,dy)
          if(cost<best&&valid([a,b])){slot=[a,b];best=cost}
        }
      }
      n.label.hidden=!slot
      n.leader.setAttribute('d','')
      if(!slot)continue
      const [a,b]=slot
      blocks.push({a,b,c:a+w,d:b+h})
      n.label.style.transform='translate3d('+Math.round(a)+'px,'+Math.round(b)+'px,0)'
      const tx=clamp(x,a+2,a+w-2),ty=clamp(y,b+2,b+h-2)
      if(Math.hypot(tx-x,ty-y)>pad+5)n.leader.setAttribute('d','M'+x+' '+y+' L'+tx+' '+ty)
    }
  }
  function screen(p){return L.point(p.x*view.k+view.x,p.y*view.k+view.y)}
  let view
  function render(){
    if(!rows.length||stopped)return
    const o=map.layerPointToContainerPoint(L.point(0,0)).subtract(map.getPixelOrigin())
    view={k:map.getZoomScale(map.getZoom(),0),x:o.x,y:o.y}
    if(approach!==null){
      const diff=map.getZoom()-approach
      svg.style.opacity=clamp(1-diff/1.8,0,1)
      names.style.opacity=clamp(1-diff/.55,0,1)
    }
    limits=area()
    for(const n of nodes){
      n.pos=screen(n.p)
      n.el.setAttribute('transform','translate('+xy(n.pos)+')')
    }
    const start=nodes[0].pos
    for(const [i,r] of rows.entries()){
      const end=nodes[i+1].pos
      const d='M'+xy(start)+' Q'+xy(screen(r.curve.control))+' '+xy(end)
      for(const path of r.paths)path.setAttribute('d',d)
    }
    layout()
    root.querySelector('[data-do=minus]').disabled=map.getZoom()<=map.getMinZoom()+.001
    root.querySelector('[data-do=plus]').disabled=map.getZoom()>=map.getMaxZoom()
    if(featured){updateArc();aircraft(performance.now())}
  }
  function updateArc(){
    const start=nodes[0].pos,end=featured.end.pos,control=screen(featured.curve.control)
    arc=spline([start.x,start.y,control.x,control.y,end.x,end.y])
  }
  function stopFlight(){
    if(!featured)return
    cancelAnimationFrame(frame)
    craft.setAttribute('display','none')
    nodes[0].shine(false,0)
    featured.end.shine(true,0)
    featured.el.classList.remove('fl-boarding')
    featured=null
  }
  function aircraft(now){
    if(!featured)return
    const c=featured.curve
    const small=limits.small||limits.h<320
    const length=c.lenArc*view.k
    // 只收小航线上的白色折纸与尾迹，短航线也按原来的八成显示。
    const size=.8*Math.min(small ? .67 : .99,length/160)
    const duration=clamp(1900+c.lenArc*.75,2150,4000)
    const f=still() ? 80 : OFF+(ON-OFF)*(Math.max(0,now-epoch)%duration)/duration
    nodes[0].shine(false,f)
    featured.end.shine(true,f)
    drawCut(plane,trail,arc,length,c.param,c.flip,size,f,.62)
  }
  function animate(now){
    if(stopped||!featured)return
    aircraft(now)
    if(!still())frame=requestAnimationFrame(animate)
  }
  function destroy(returnView=false){
    stopped=true
    stopFlight();cancelAnimationFrame(resizeFrame)
    map.off('move moveend',render);map.off('resize',resize);map.off('click',hit)
    removeEventListener('resize',resize)
    removeEventListener('blur',clearPreview)
    cam.stop()
    field.remove()
    document.body.classList.remove('sailing')
    map.options.minZoom=saved.min;map.options.zoomSnap=saved.snap
    map.invalidateSize({animate:false,pan:false})
    // 只在真正离开时飞回原取景。切换投影、查看地点等操作有自己的镜头目标。
    if(returnView&&!still()){
      layers[0].route(map.getCenter(),saved.center,map.getSize())
      cam.fly(saved.center,saved.zoom,{returning:true})
    }else map.setView(saved.center,saved.zoom,{animate:false})
    finish()
  }
  return {mount,show,highlight,fit,middle,zoom:n=>cam.zoomBy(n),destroy}
}
