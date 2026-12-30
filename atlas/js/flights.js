import {html,set,icon,num} from './ui.js'
import cfg from '../config.js'
import {listArt} from './art.js'
import {stations,destinations,stationOf} from './airports.js'

import {smallMark,largeMark,artChoice} from './air-art.js'

export function flightHeader(key=artChoice()[1],name=''){
  return html`${largeMark(key)}<div class="aw-title">${cfg.flights.title}</div>
       <label>出发站<strong><span>${name}</span>${icon('chev',18)}</strong>
        <select aria-label="切换出发站">${stations.map(s=>html`<option value="${s.id}">${s.name}</option>`)}</select></label>
       <button class="aw-locate" data-do="locate" aria-label="查看出发站" title="在卫星图上查看出发站">${icon('target',15)}<span>查看出发站</span></button>
      `
}
export function flightFare(){
  if (!cfg.flights.fare) return ''
  return html`<div class="aw-fare"><b>单程票</b><span>${cfg.flights.fare}</span></div>`
}
export function flightEntry(p,detail=false,key=artChoice()[0]) {
  const a=p?stationOf(p):stations[0]
  if(!a)return ''
  const kite=smallMark(key)
  if(detail)return html`<button class="row aw-entry" data-act="flights" data-station="${a.id}"><i class="glyph">${kite}</i><span><small>${cfg.flights.title}</small><b>${a.name}出发</b></span><em>${destinations(a).length} 个目的地</em>${icon('next',16)}</button>`
  return html`<button class="aw-entry" data-act="flights" data-station="${a.id}"><i>${kite}</i><span><b>${cfg.flights.title}</b><small>${p?a.name+'出发 · '+destinations(a).length+' 个目的地':'查看可达地点'}</small></span>${icon('next',16)}</button>`
}

const byId=id=>stations.find(a=>a.id===+id)
const dots=s=>s.card
export function openFlights(id,{locate,details,target,geo,initialFilter='',flat,canSwitch,changeView}) {
  if(document.getElementById('airways'))return
  const dlg=document.createElement('section')
  dlg.id='airways'
  dlg.className='aw-live'
  dlg.setAttribute('aria-label','卫星图航线')
  document.body.append(dlg)
  const el=s=>dlg.querySelector(s)
  let from=byId(id)||stations[0],filter=initialFilter,to=null,hover=null,routes=[]
  const prior=document.activeElement
  set(dlg,html`
    <div class="aw-chart">
      <div class="aw-field"><svg class="aw-vector" aria-hidden="true"></svg><div class="aw-names"></div></div>
      <button class="aw-close" data-do="exit" aria-label="关闭航线图">${icon('x',18)}<span>退出航线</span></button>
      <div class="aw-controls">
        <button data-do="plus" aria-label="放大航线图">${icon('plus',18)}</button>
        <button data-do="reset" title="航线全览" aria-label="复位航线图">${icon('target',18)}</button>
        <button data-do="minus" aria-label="缩小航线图">${icon('minus',18)}</button>
      </div>
      <div class="aw-ctrl-angle" role="group" aria-label="底图视角"><button data-do="terrain" aria-pressed="${String(!flat)}">立体</button><button data-do="flat" aria-pressed="${String(flat)}">平面</button></div>
      <div class="aw-focus" hidden></div>
    </div>
    <section class="aw-board" aria-label="航线列表">
      <header>${flightHeader()}</header>
      ${flightFare()}
      <div class="aw-tabs"></div>
      <div class="aw-items"></div>
      <footer>站间直线距离 · 单位为格</footer>
    </section>`)
  const field=el('.aw-field'),select=el('select'),focus=el('.aw-focus')
  el('.aw-ctrl-angle').hidden = !canSwitch
  function rebuild(){
    hover=null;to=null
    if(filter && !destinations(from,filter).length)filter=""
    routes=destinations(from,filter)
    select.value=from.id
    el('.aw-board header').classList.toggle('long-name',from.name.length>5)
    el('label strong span').textContent=from.name
    const tabs = new Map([['', '全部'], ...stations.filter(s => s.id !== from.id).map(s => [s.set, s.type])])
    set(el('.aw-tabs'), [...tabs].map(([id, label])=>html`<button data-filter="${id}" aria-pressed="${id===filter?'true':'false'}">${label}<b>${destinations(from,id).length}</b></button>`))
    set(el('.aw-items'),routes.map(s=>html`<button data-dest="${s.id}" aria-label="飞往${s.name}，${s.dist} 格" style="--node:${dots(s)}"><i>${listArt(s.model)}</i><b>${s.name}</b><span>${num(s.dist)}</span>${icon('next',15)}</button>`))
    el('.aw-items').scrollTop=0
    to=routes.find(s=>s.id===+target)?.id||null;target=null
    geo.show(from,routes,to)
    highlight()
    if(to)el('.aw-items [data-dest="'+to+'"]').scrollIntoView({block:'nearest'})
  }
  function highlight(){
    const id=to||hover
    for(const b of dlg.querySelectorAll('button[data-dest]')){
      b.classList.toggle('aw-on',+b.dataset.dest===id)
      b.setAttribute('aria-pressed',String(+b.dataset.dest===to))
    }
    geo.highlight(id,to,hover)
    const dest=routes.find(s=>s.id===to)
    focus.hidden=!dest
    if(dest&&focus.dataset.id!==String(to)){
      focus.dataset.id=to
      set(focus,html`<div><b>${from.name} → ${dest.name}</b><small>${dest.type} · 直线 ${num(dest.dist)} 格</small></div>
        <button data-do="here">从此出发</button><button data-do="view">查看地点</button><button data-do="cancel" aria-label="取消选择">${icon('x',16)}</button>`)
    }
  }
  function exit(returnView=false){
    geo.destroy(returnView)
    dlg.remove()
    prior?.focus({preventScroll:true})
  }
  function choose(s){
    from=s;filter='';focus.dataset.id='';rebuild()
  }
  select.addEventListener('change',()=>choose(byId(select.value)))
  function preview(id){
    const next=(!to||id===to)&&routes.some(r=>r.id===id)?id:null
    if(hover!==next){hover=next;highlight()}
  }
  function light(e){
    if(e.pointerType!=='touch'&&!e.buttons)preview(+e.target.closest('[data-dest]')?.dataset.dest)
  }
  dlg.addEventListener('pointerover',light)
  dlg.addEventListener('pointermove',light)
  dlg.addEventListener('pointerleave',()=>{if(hover){hover=null;highlight()}})
  dlg.addEventListener('focusin',e=>{if(e.target.matches('[data-dest]')&&e.target.matches(':focus-visible')) light(e)})
  dlg.addEventListener('focusout',()=>preview(null))
  dlg.addEventListener('click',e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.filter !== undefined){filter=b.dataset.filter;rebuild();return}
    const dest=+b.dataset.dest
    if(dest&&dest!==from.id){
      hover=null;to=to===dest?null:dest
      highlight();return
    }
    switch(dest===from.id?'locate':b.dataset.do){
      case 'exit':exit(true);break
      case 'flat':
      case 'terrain':
        if((b.dataset.do==='flat')!==flat){exit();changeView(from.id,to,filter,!flat)}
        break
      case 'locate':exit();locate(from);break
      case 'view':exit();details(byId(to));break
      case 'here':choose(byId(to));break
      case 'plus':geo.zoom(1);break
      case 'minus':geo.zoom(-1);break
      case 'reset':hover=to=null;highlight();geo.fit();break
      case 'cancel':hover=to=null;highlight();break
    }
  })
  geo.dismiss=exit
  geo.back=()=>{if(to){hover=to=null;highlight()}else exit(true)}
  geo.mount(dlg,field,{
    select(id){
      if(from.id===id){hover=to=null;highlight();geo.fit();return}
      const row=el('.aw-items [data-dest="'+id+'"]')
      row?.click();row?.scrollIntoView({block:'nearest'})
    },
    hover:preview,
    clear(){if(to){hover=to=null;highlight()}}
  })
  rebuild()
}
