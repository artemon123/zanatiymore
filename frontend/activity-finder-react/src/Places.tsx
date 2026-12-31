// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import TopicIcon from './TopicIcon'
import {Navigation,MapPin, LocateFixed, Minus, Plus, ChevronRight, Moon, MapPinned} from 'lucide-react'
import {loadYandexMaps,YANDEX_MAPS_API_KEY,type YMap} from './utils/ymaps'
import type {Hit,Filters} from './api/types'

export type Point=[number,number]
export const center:Point=[59.9386,30.324]
export const keyOf=(h:Hit)=>h.slug+'/'+h.venue.id
type View={center:Point,zoom:number}
function saveSearchView(v:View){sessionStorage.setItem('sea.view',JSON.stringify(v))}

function localView(position:Point,radius:number,host:HTMLDivElement|null):View{
  const side=Math.min(host?.clientWidth||360,host?.clientHeight||420)
  const metersPerPixel=156543*Math.cos(position[0]*Math.PI/180)
  const zoom=Math.round(Math.log2(metersPerPixel*side/(2*radius)))
  return {center:position,zoom:Math.max(3,Math.min(18,zoom))}
}

function widgetUrl(view:View){
  const [lat,lon]=view.center
  const params=new URLSearchParams({ll:lon+','+lat,z:String(Math.round(view.zoom)),l:'map',lang:'ru_RU'})
  return 'https://yandex.ru/map-widget/v1/?'+params
}

// Yandex uses ellipsoidal Mercator. Offsets are measured in CSS pixels from the map centre.
const eccentricity=0.0818191908426
function projection({center,zoom}:View){
  const world=256*2**zoom
  function northing(lat:number){
    const sine=Math.sin(Math.max(-85,Math.min(85,lat))*Math.PI/180)
    return Math.atanh(sine)-eccentricity*Math.atanh(eccentricity*sine)
  }
  const base=northing(center[0])
  function offset(lat:number,lon:number){
    return {x:(lon-center[1])*world/360,y:(base-northing(lat))*world/(2*Math.PI)}
  }
  function point(x:number,y:number):Point{
    const n=base-y*2*Math.PI/world
    let sine=Math.tanh(n)
    for(let i=0;i<5;i++)sine=Math.tanh(n+eccentricity*Math.atanh(eccentricity*sine))
    return [Math.max(-85,Math.min(85,Math.asin(sine)*180/Math.PI)),((center[1]+x*360/world+540)%360)-180]
  }
  return {offset,point}
}

function position({x,y}:{x:number,y:number}){
  return {left:'calc(50% + '+x+'px)',top:'calc(50% + '+y+'px)'}
}

export default function Places({hits,ready,query,select,selected,origin,locate,house=false,onBounds}:{
  hits:Hit[],ready:boolean,query:Filters,select:(id:string,group?:string[])=>void,selected:string,origin:(point:Point)=>void,locate:()=>void,house?:boolean,onBounds?:(bounds:string)=>void
}){
  const remember=(v:View)=>{if(!house)saveSearchView(v)}
  const host=useRef<HTMLDivElement>(null)
  const pins=useRef<HTMLDivElement>(null)
  const sheet=useRef<HTMLDivElement>(null)
  const [loaded,setLoaded]=useState<View|null>(null)
  const [map,setMap]=useState<YMap>(null)
  const [widget,setWidget]=useState(!YANDEX_MAPS_API_KEY)
  const [startNearby]=useState(()=>{
    const navigation=performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming|undefined
    return !house&&query.lat==null&&query.lon==null&&(!sessionStorage.getItem('sea.view')||navigation?.type==='reload')
  })
  const [view,setView]=useState<View>(()=>startNearby?{center,zoom:12}:JSON.parse(sessionStorage.getItem('sea.view')||'null')||{center,zoom:12})
  const nativeMap=useRef<YMap>(null)
  const [pick,setPick]=useState(house)
  const [list,setList]=useState(false)
  const searchKey=JSON.stringify(query)
  const previousSearch=useRef(startNearby?searchKey:sessionStorage.getItem('sea.view')?sessionStorage.getItem('sea.query.v2'):null)
  const latestView=useRef(view)
  const pendingView=useRef<View|null>(null)
  useLayoutEffect(()=>{
    latestView.current=view
    if(pins.current){
      pins.current.style.transition='none'
      pins.current.style.transform=''
    }
    if(sheet.current)sheet.current.style.transform=''
  },[view])
  useLayoutEffect(()=>{
    const node=host.current
    if(!node||!onBounds)return
    const update=()=>{
      const w=node.clientWidth/2,h=node.clientHeight/2
      if(!w||!h)return
      const {point}=projection(view)
      const [south,west]=point(-w,h),[north,east]=point(w,-h)
      const world=2*w>=256*2**view.zoom
      onBounds([south,world?-180:west,north,world?180:east].join(','))
    }
    update()
    const observer=new ResizeObserver(update)
    observer.observe(node)
    return ()=>observer.disconnect()
  },[view,onBounds])
  const initialSearch=useRef(searchKey)
  useLayoutEffect(()=>{
    if(!startNearby)return
    if(initialSearch.current!==searchKey){
      initialSearch.current=''
      return
    }
    const node=host.current!
    let cancelled=false
    const cancel=()=>{cancelled=true}
    const area=node.parentElement!
    area.addEventListener('pointerdown',cancel,true)
    area.addEventListener('wheel',cancel,true)
    area.addEventListener('keydown',cancel,true)
    function show(position:Point,radius:number){
      if(cancelled)return
      const next=localView(position,radius,node)
      if(nativeMap.current)nativeMap.current.setCenter(position,next.zoom)
      else{
        latestView.current=next
        setView(next)
        remember(next)
      }
    }
    show(center,6000)
    // Defer the permission request so StrictMode's trial mount cannot prompt twice.
    const timer=window.setTimeout(()=>{
      navigator.geolocation?.getCurrentPosition(
        ({coords})=>show([coords.latitude,coords.longitude],4000),
        ()=>{}, {timeout:10000,maximumAge:60000}
      )
    },0)
    return ()=>{
      cancel()
      clearTimeout(timer)
      area.removeEventListener('pointerdown',cancel,true)
      area.removeEventListener('wheel',cancel,true)
      area.removeEventListener('keydown',cancel,true)
    }
  },[startNearby,searchKey])
  const handlers=useRef({origin,select})
  handlers.current={origin,select}
  function move(next:View){
    if(map){
      map.setCenter(next.center,next.zoom)
      return
    }
    setView(next);remember(next)
  }
  useEffect(()=>{
    if(widget)return
    let disposed=false,instance:YMap,moving=false,timer=0
    function commit(){
      const next=pendingView.current
      if(!next)return
      pendingView.current=null
      setView(next)
      remember(next)
    }
    function sync(centerPixels:Point,zoom:number,duration=0,timing?:string|number[]){
      if(!pins.current)return
      const base=latestView.current
      const [x,y]=instance.options.get('projection').toGlobalPixels(base.center,zoom)
      const scale=2**(zoom-base.zoom)
      const easing=Array.isArray(timing)?'cubic-bezier('+timing.join(',')+')':timing||'linear'
      const style=pins.current.style
      style.transition=duration>0?'transform '+duration+'ms '+easing:'none'
      style.transform='translate3d('+(x-centerPixels[0])+'px,'+(y-centerPixels[1])+'px,0) scale('+scale+')'
    }
    function settle(){
      if(moving)return
      const zoom=instance.getZoom()
      sync(instance.getGlobalPixelCenter(),zoom)
      pendingView.current={center:instance.getCenter(),zoom}
      clearTimeout(timer)
      timer=window.setTimeout(commit,120)
    }
    loadYandexMaps().then(ym=>{
      if(disposed)return
      instance=new ym.Map(host.current,{...latestView.current,controls:[],type:'yandex#map'})
      // boundschange can arrive after a drag. Follow each Yandex animation step directly.
      instance.events.add('actionbegin',()=>{
        moving=true
        clearTimeout(timer)
      })
      instance.events.add('actiontick',(event:YMap)=>{
        const tick=event.get('tick')
        sync(tick.globalPixelCenter,tick.zoom,tick.duration,tick.timingFunction)
      })
      const finish=()=>{
        moving=false
        settle()
      }
      instance.events.add('actionend',finish)
      instance.events.add('actionbreak',finish)
      instance.events.add('boundschange',settle)
      nativeMap.current=instance
      setMap(instance)
    }).catch(()=>{if(!disposed)setWidget(true)})
    return ()=>{
      disposed=true
      clearTimeout(timer)
      if(pendingView.current)remember(pendingView.current)
      pendingView.current=null
      nativeMap.current=null
      instance?.destroy()
    }
  },[widget])
  useEffect(()=>{
    if(!ready||previousSearch.current===searchKey)return
    previousSearch.current=searchKey
    if(onBounds&&!query.radius)return
    const size=host.current?.getBoundingClientRect?.()
    const width=Math.max(100,(size?.width||360)-94),height=Math.max(100,(size?.height||420)-108)
    let position:Point=center
    let scale=0
    if(query.lat!=null&&query.lon!=null&&query.radius){
      position=[query.lat,query.lon]
      scale=query.radius/Math.min(width,height)
    }else if(hits.length){
      const ys=hits.map(h=>h.venue.lat!),xs=hits.map(h=>h.venue.lon!)
      const north=Math.max(...ys),south=Math.min(...ys),east=Math.max(...xs),west=Math.min(...xs)
      position=[(north+south)/2,(east+west)/2]
      scale=Math.max((north-south)/height,(east-west)*Math.cos(position[0]*Math.PI/180)/width)*111195/2
    }else if(query.lat!=null&&query.lon!=null)position=[query.lat,query.lon]
    const zoom=house&&query.lat!=null?17:scale?Math.floor(Math.log2(0.5*156543*Math.cos(position[0]*Math.PI/180)/scale)):hits.length?14:12
    move({center:position,zoom:Math.max(3,Math.min(house?18:16,zoom))})
  },[ready,searchKey,hits])
  useEffect(()=>{
    if(!map)return
    const click=(e:YMap)=>{
      if(pick){handlers.current.origin(e.get('coords'));setPick(house)}
      else handlers.current.select('')
    }
    map.events.add('click',click)
    return ()=>{map.events.remove('click',click)}
  },[map,pick])
  useEffect(()=>{
    if(!map)return
    const ym=window.ymaps
    if(query.lat!=null && query.lon!=null){
      const xy=[query.lat,query.lon]
      if(query.radius)map.geoObjects.add(new ym.Circle([xy,query.radius],{},
        {fillColor:'#5363ef18',strokeColor:'#6358f5',strokeWidth:2,interactivityModel:'default#transparent'}))
      map.geoObjects.add(new ym.Placemark(xy,{}, {preset:'islands#redDotIcon'}))
    }
    return ()=>{map.geoObjects.removeAll()}
  },[map,query.lat,query.lon,query.radius])
  useEffect(()=>{
    if(!map||!host.current||typeof ResizeObserver==='undefined')return
    const resize=new ResizeObserver(()=>map.container.fitToViewport())
    resize.observe(host.current)
    return ()=>resize.disconnect()
  },[map])
  const drag=useRef<Point|null>(null)
  const {offset,point}=projection(view)
  const groups:{x:number,y:number,items:Hit[]}[]=[]
  for(const hit of hits){
    const {x,y}=offset(hit.venue.lat!,hit.venue.lon!)
    const near=groups.find(g=>Math.hypot(g.x-x,g.y-y)<(view.zoom<=11?33:40))
    if(near)near.items.push(hit)
    else groups.push({x,y,items:[hit]})
  }
  const count=new Set(hits.map(h=>h.slug)).size
  const noun=new Intl.PluralRules('ru').select(count)
  const period=query.preset==='evening'?'Сегодня вечером':query.preset==='hour'?'В ближайший час':'Найдено на карте'
  const url=widget?widgetUrl(view):''
  const previous=widget&&loaded&&loaded.zoom===view.zoom&&widgetUrl(loaded)!==url?loaded:null
  const shift=previous?offset(...previous.center):null
  function zoomBy(step:number){
    const current=pendingView.current||view
    move({...current,zoom:Math.max(3,Math.min(18,current.zoom+step))})
  }
  return <div className="places">
    <div ref={host} className="canvas"/>
    <div className="mapSheet" ref={sheet}>
    {widget&&<>
      {previous&&shift&&<iframe key={widgetUrl(previous)} className="canvas widget" aria-hidden="true" tabIndex={-1}
        style={{transform:'translate3d('+shift.x+'px,'+shift.y+'px,0)'}} src={widgetUrl(previous)}/>}
      <iframe key={url} className="canvas widget" title="Яндекс Карты" tabIndex={-1}
        style={{opacity:previous?0:1}} onLoad={()=>setLoaded(view)} src={url}/>
      <div className="widgetDrag" onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current=[e.clientX,e.clientY]
      }} onPointerMove={e=>{
        if(!drag.current||!e.isPrimary||!sheet.current)return
        const dx=e.clientX-drag.current[0],dy=e.clientY-drag.current[1]
        sheet.current.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
      }} onPointerCancel={()=>{drag.current=null;if(sheet.current)sheet.current.style.transform=''}} onPointerUp={e=>{
        if(!drag.current||!e.isPrimary)return
        const dx=drag.current[0]-e.clientX,dy=drag.current[1]-e.clientY
        drag.current=null
        if(sheet.current)sheet.current.style.transform=''
        if(Math.hypot(dx,dy)>5)move({...view,center:point(dx,dy)})
        else if(pick){
          const rect=host.current!.getBoundingClientRect()
          origin(point(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2));setPick(house)
        }else select('')
      }}/>
      {query.lat!=null&&query.lon!=null&&<span className="originDot" style={position(offset(query.lat,query.lon))}/>}
    </>}
    <div ref={pins} className={view.zoom<=11?'pinLayer compact':'pinLayer'}>
      {groups.map(g=>{
        const current=g.items.find(h=>keyOf(h)===selected)
        const hit=current||g.items[0]
        const title=hit.card.title+(g.items.length>1?' и ещё '+(g.items.length-1):'')
        return <button key={keyOf(g.items[0])} className="mapMarker" style={position(offset(hit.venue.lat!,hit.venue.lon!))}
          aria-pressed={!!current} title={title} aria-label={title} onClick={()=>{
            setList(false)
            if(pick){origin([hit.venue.lat!,hit.venue.lon!]);setPick(house)}
            else select(keyOf(hit),g.items.map(keyOf))
          }}>
          <span><TopicIcon category={hit.card.category}/></span>
          {g.items.length>1&&<b>{g.items.length}</b>}
        </button>
      })}
    </div>
    </div>
    <a className="mobile yandexLink" target="_blank" rel="noopener noreferrer"
      href={'https://yandex.ru/maps/?ll='+view.center[1]+','+view.center[0]+'&z='+Math.round(view.zoom)}
      aria-label="Открыть эту область в Яндекс Картах"><MapPin/>Яндекс Карты ↗</a>
    <aside className="tools">
      {(widget||map)&&<>
        <button title="Приблизить" onClick={()=>zoomBy(1)}><Plus/></button>
        <button title="Отдалить" onClick={()=>zoomBy(-1)}><Minus/></button>
        {!house&&<button title="Выбрать точку" className={pick?'pickPoint active':'pickPoint'} onClick={()=>setPick(!pick)}><MapPin/></button>}
      </>}
      {!house&&<button title="Моя геопозиция" onClick={locate}><LocateFixed className="desktop"/><Navigation className="mobile"/></button>}
    </aside>
    <div className="mapNote">{pick?'Укажите точку на карте':!widget&&!map?'Загрузка Яндекс Карт…':''}</div>
    {ready&&count>0&&<div className="results">
      {list&&<div>{hits.map(h=><button key={keyOf(h)} onClick={()=>{
        move({center:[h.venue.lat!,h.venue.lon!],zoom:view.zoom});select(keyOf(h));setList(false)
      }}><TopicIcon category={h.card.category}/><span>{h.card.title}<small>{h.venue.address}</small></span></button>)}</div>}
      <button aria-expanded={list} onClick={()=>{select('');setList(!list)}}>
        {query.preset==='evening'?<Moon/>:<MapPinned/>}
        <span><small>{period}</small>{count} {noun==='one'?'занятие':noun==='few'?'занятия':'занятий'}</span>
        <ChevronRight/>
      </button>
    </div>}
  </div>
}
