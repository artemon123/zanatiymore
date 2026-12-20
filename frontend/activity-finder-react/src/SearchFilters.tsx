// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useState} from 'react'
import {CalendarDays,Clock,Compass,MapPin,Radius,Search,SlidersHorizontal,TrainFront,Users} from 'lucide-react'
import type {Filters} from './api/types'
import {districts,formats,levels,priceKinds} from './CardDisplay'
import {center} from './Places'
import {metroAt,metroNames,stations} from './metro'

export const periods:Record<string,string>={today:'Сегодня',tomorrow:'Завтра',hour:'Ближайший час',evening:'Сегодня вечером',custom:'Свой интервал'}
export const directions:Record<string,string>={N:'Север',NE:'Северо-восток',E:'Восток',SE:'Юго-восток',S:'Юг',SW:'Юго-запад',W:'Запад',NW:'Северо-запад'}
export const modes:Record<string,string>={fixed_start:'Фиксированное начало',timed_entry:'Вход по времени',open_window:'Свободное посещение'}
export const sorts:Record<string,string>={distance:'Сначала ближе',time:'Раньше по времени',price:'Сначала дешевле'}
export const units:Record<string,string>={person:'человека',group:'группу',visit:'посещение'}
const plural=new Intl.PluralRules('ru')
export function ageLabel(age:number){
  const form=plural.select(age)
  return age+' '+(form==='one'?'год':form==='few'?'года':'лет')
}
export function periodChange(preset:string){
  return {preset,from:undefined,until:undefined,timeFrom:undefined,timeTo:undefined}
}
export function clearPoint(q:Filters){
  return {lat:undefined,lon:undefined,radius:undefined,sort:q.sort==='distance'?undefined:q.sort}
}
export function pointName(q:Filters){
  return metroAt(q.lat,q.lon) || (q.lat===center[0]&&q.lon===center[1]?'Центр Петербурга':q.lat!=null?'Своя точка':'')
}
function options(values:Record<string,string>){
  return Object.entries(values).map(([v,n])=><option key={v} value={v}>{n}</option>)
}
type Props={q:Filters,update:(patch:Partial<Filters>)=>void,reset:()=>void,detailed?:boolean}
export default function SearchFilters({q,update,reset,detailed=false}:Props){
  const [more,expand]=useState(false)
  const [manual,setManual]=useState(false)
  const [coords,setCoords]=useState('')
  const [error,setError]=useState('')
  const point=pointName(q)
  const forDay=['today','tomorrow','evening'].includes(q.preset||'')
  function choosePoint(name:string){
    setManual(name==='manual')
    setError('')
    if(name==='manual')return
    if(!name)return update(clearPoint(q))
    const [lat,lon]=stations[name]||center
    update({lat,lon,radius:q.radius??1000})
  }
  function applyPoint(){
    const pair=coords.trim().split(/[,;\s]+/).map(Number)
    const [lat,lon]=pair
    if(pair.length!==2||!pair.every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180)
      return setError('Введите широту и долготу, например 59.9386, 30.324')
    update({lat,lon,radius:q.radius??1000})
    setManual(false)
    setError('')
  }
  const search=<label className="queryField"><Search/>Поиск<input type="search" placeholder="Все занятия" value={q.text||''}
      onChange={e=>update({text:e.target.value})}/></label>
  const district=<label><MapPin/>Район<select value={q.district||''} onChange={e=>update({district:e.target.value})}>
        <option value="">Все</option>{districts.map(d=><option key={d}>{d}</option>)}</select></label>
  const evening=q.preset==='evening'
  const start=q.timeFrom||(evening?'18:00':'')
  return <div className="filters">
    {detailed&&search}
    <label><CalendarDays/>Когда<select value={q.preset||''} onChange={e=>{
      if(e.target.value==='custom')expand(true)
      update(periodChange(e.target.value))
    }}>
      <option value="">Все</option>{options(periods)}</select></label>
    {!detailed&&<label className="startField"><Clock/>Время
      {q.preset==='custom'?<button onClick={()=>expand(true)}>Интервал</button>:
        <><span aria-hidden="true">{start?'с '+start:'Любое'}</span>
        <input type="time" aria-label="Начало по Москве" value={start} min={evening?'18:00':undefined}
          onChange={e=>update({...(!forDay&&e.target.value?periodChange('today'):{}),timeFrom:e.target.value||undefined})}/></>}
    </label>}
    <label><Users/>Возраст<select value={q.age??''} onChange={e=>update({age:e.target.value===''?undefined:+e.target.value})}>
      <option value="">{detailed?'Все':'Любой возраст'}</option>{Array.from({length:121},(_,i)=><option key={i} value={i}>{ageLabel(i)}</option>)}
    </select></label>
    {!detailed&&<>{district}<button className="advancedToggle" aria-expanded={more} onClick={()=>expand(!more)}><SlidersHorizontal/>Ещё фильтры</button>
    <button className="resetBtn" onClick={()=>{setManual(false);reset()}}>Сбросить</button></>}
    {(more||detailed)&&<div className="advancedFields">
    {!detailed&&search}
    {forDay&&(['timeFrom','timeTo'] as const).map(k=>(detailed||k==='timeTo')&&<label className="timeField" key={k}>{k==='timeFrom'?'С (МСК)':'До (МСК)'}
      <input type="time" value={q[k]||(k==='timeFrom'&&q.preset==='evening'?'18:00':'')} min={q.preset==='evening'?'18:00':undefined}
        onChange={e=>update({[k]:e.target.value})}/></label>)}
    {q.preset==='custom'&&(['from','until'] as const).map(k=><label className="timeField" key={k}>{k==='from'?'С (МСК)':'До (МСК)'}
      <input type="datetime-local" value={q[k]||''} onChange={e=>update({[k]:e.target.value})}/></label>)}
    <div className="locationFields">
      <label><TrainFront/>Метро или точка<select value={manual?'manual':point} onChange={e=>choosePoint(e.target.value)}>
        <option value="">Все</option><option>Центр Петербурга</option>
        <option value="manual">Ввести координаты</option>{point==='Своя точка'&&<option disabled>Своя точка</option>}
        <optgroup label="Метро Санкт-Петербурга">{metroNames.map(name=><option key={name}>{name}</option>)}</optgroup>
      </select></label>
      <label><Radius/>Радиус<select value={q.radius??''} onChange={e=>update({radius:+e.target.value||undefined,
        ...(!point&&e.target.value?{lat:center[0],lon:center[1]}:{})})}>
        <option value="">Все</option>{[250,500,750,1000,1200,1500,2000,3000,5000,10000,15000,25000].map(r=>
          <option key={r} value={r}>{r<1000?r+' м':r/1000+' км'}{!point?' от центра':''}</option>)}
      </select></label>
      {detailed&&district}
      <label className="directionField"><Compass/>Направление<select value={q.direction||''} onChange={e=>update({direction:e.target.value})}>
        <option value="">Все</option>{options(directions)}</select></label>
      {manual&&<div className="row coords"><label>Широта, долгота<input placeholder="59.9386, 30.324" value={coords} onChange={e=>setCoords(e.target.value)}/></label>
        <button onClick={applyPoint}>Выбрать точку</button>{error&&<span role="alert">{error}</span>}</div>}
    </div>
      <label>Уровень<select value={q.level||''} onChange={e=>update({level:e.target.value})}>
        <option value="">Все</option>{levels.map(l=><option key={l} value={l}>{l==='Начальный'?'Для новичков':l}</option>)}</select></label>
      <label>Цена<select value={q.priceKind||''} onChange={e=>update({priceKind:e.target.value,maxPrice:undefined})}>
        <option value="">Все</option>{options(priceKinds)}</select></label>
      <label>До ₽<input type="number" min="0" placeholder="Все" value={q.maxPrice??''} onChange={e=>update({maxPrice:e.target.value?+e.target.value:undefined,
        priceKind:q.priceKind==='from'?undefined:q.priceKind})}/></label>
      {(q.maxPrice!=null||q.sort==='price')&&<label>Сравнивать за<select value={q.unit||'person'} onChange={e=>update({unit:e.target.value})}>{options(units)}</select></label>}
      <label>Режим входа<select value={q.mode||''} onChange={e=>update({mode:e.target.value})}><option value="">Все</option>{options(modes)}</select></label>
      <label>Сортировка<select value={q.sort||''} onChange={e=>update({sort:e.target.value,
        ...(e.target.value==='distance'&&!point?{lat:center[0],lon:center[1]}:{})})}>
        <option value="">По умолчанию</option>{options(sorts)}</select></label>
      <div className="formatOptions"><small>Формат</small><div className="row">{['',...formats].map(f=>
        <button key={f} aria-pressed={(q.format||'')===f} className={(q.format||'')===f?'active':''} onClick={()=>update({format:f})}>{f||'Все'}</button>)}</div></div>
    </div>}
  </div>
}
