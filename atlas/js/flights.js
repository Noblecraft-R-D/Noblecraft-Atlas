import { msg } from './i18n.js'
import {html,set,icon,num} from './ui.js'
import cfg from '../config.js'
import {listArt} from './art.js'
import {stations,destinations,stationOf} from './airports.js'

import {smallMark,largeMark,artChoice} from './air-art.js'

export function flightHeader(key=artChoice()[1],name=''){
  return html`${largeMark(key)}<div class="aw-title">${cfg.flights.title || msg.routes}</div>
       <label>${msg.from}<strong><span>${name}</span>${icon('chev',18)}</strong>
        <select aria-label="${msg.changeOrigin}">${stations.map(s=>html`<option value="${s.id}">${s.name}</option>`)}</select></label>
       <button class="aw-locate" data-do="locate" aria-label="${msg.locate}" title="${msg.locateHint}">${icon('target',15)}<span>${msg.locate}</span></button>
      `
}
export function flightFare(){
  if (!cfg.flights.fare) return ''
  return html`<div class="aw-fare"><b>${msg.fare}</b><span>${cfg.flights.fare}</span></div>`
}
export function flightEntry(p,detail=false,key=artChoice()[0]) {
  const a=p?stationOf(p):stations[0]
  if(!a)return ''
  const kite=smallMark(key)
  if(detail)return html`<button class="row aw-entry" data-act="flights" data-station="${a.id}"><i class="glyph">${kite}</i><span><small>${cfg.flights.title || msg.routes}</small><b>${msg.fromStation(a.name)}</b></span><em>${msg.destinationCount(destinations(a).length)}</em>${icon('next',16)}</button>`
  return html`<button class="aw-entry" data-act="flights" data-station="${a.id}"><i>${kite}</i><span><b>${cfg.flights.title || msg.routes}</b><small>${p?msg.fromStation(a.name)+' · '+msg.destinationCount(destinations(a).length):msg.destinations}</small></span>${icon('next',16)}</button>`
}

const byId=id=>stations.find(a=>a.id===+id)
const dots=s=>s.card
export function openFlights(id,{locate,details,target,geo,initialFilter='',flat,canSwitch,changeView}) {
  if(document.getElementById('airways'))return
  const dlg=document.createElement('section')
  dlg.id='airways'
  dlg.className='aw-live'
  dlg.setAttribute('aria-label',msg.flightMap)
  document.body.append(dlg)
  const el=s=>dlg.querySelector(s)
  let from=byId(id)||stations[0],filter=initialFilter,to=null,hover=null,routes=[]
  const prior=document.activeElement
  set(dlg,html`
    <div class="aw-chart">
      <div class="aw-field"><svg class="aw-vector" aria-hidden="true"></svg><div class="aw-names"></div></div>
      <button class="aw-close" data-do="exit" aria-label="${msg.closeFlights}">${icon('x',18)}<span>${msg.exitFlights}</span></button>
      <div class="aw-controls">
        <button data-do="plus" aria-label="${msg.airZoomIn}">${icon('plus',18)}</button>
        <button data-do="reset" title="${msg.overview}" aria-label="${msg.resetFlights}">${icon('target',18)}</button>
        <button data-do="minus" aria-label="${msg.airZoomOut}">${icon('minus',18)}</button>
      </div>
      <div class="aw-ctrl-angle" role="group" aria-label="${msg.baseView}"><button data-do="terrain" aria-pressed="${String(!flat)}">${msg.terrain}</button><button data-do="flat" aria-pressed="${String(flat)}">${msg.flat}</button></div>
      <div class="aw-focus" hidden></div>
    </div>
    <section class="aw-board" aria-label="${msg.routeList}">
      <header>${flightHeader()}</header>
      ${flightFare()}
      <div class="aw-tabs"></div>
      <div class="aw-items"></div>
      <footer>${msg.routeLength}</footer>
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
    const tabs = new Map([['', msg.all], ...stations.filter(s => s.id !== from.id).map(s => [s.set, s.type])])
    set(el('.aw-tabs'), [...tabs].map(([id, label])=>html`<button data-filter="${id}" aria-pressed="${id===filter?'true':'false'}">${label}<b>${destinations(from,id).length}</b></button>`))
    set(el('.aw-items'),routes.map(s=>html`<button data-dest="${s.id}" aria-label="${msg.flyTo(s.name)}${msg.separator}${msg.blocks(s.dist)}" style="--node:${dots(s)}"><i>${listArt(s.model)}</i><b>${s.name}</b><span data-unit=" ${msg.blockUnit(s.dist)}">${num(s.dist)}</span>${icon('next',15)}</button>`))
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
      set(focus,html`<div><b>${from.name} → ${dest.name}</b><small>${dest.type} · ${msg.direct(dest.dist)}</small></div>
        <button data-do="here">${msg.departHere}</button><button data-do="view">${msg.showPlace}</button><button data-do="cancel" aria-label="${msg.cancel}">${icon('x',16)}</button>`)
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
