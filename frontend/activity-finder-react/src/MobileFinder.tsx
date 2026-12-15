// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useState} from 'react'
import {CalendarDays,ChevronDown,ChevronRight,Clock,Heart,MapPin,SlidersHorizontal,Ticket,UserRound,X,Zap} from 'lucide-react'
import {SectionIcon} from './SectionIcon'
import type {Filters,Hit} from './api/types'
import {categories,formats,priceKinds,time} from './CardDisplay'
import {ageLabel,periodChange,periods} from './SearchFilters'

type Update=(patch:Partial<Filters>)=>void
export type MobilePanel='filters'|'search'|'favorites'|'schedule'
const formatLabels=['Регулярные','Разовые','События']
const formatIcons=[CalendarDays,Zap,Ticket]
const plural=new Intl.PluralRules('ru')
export function activityCount(hits:Hit[]){
  const n=new Set(hits.map(h=>h.slug)).size
  const form=plural.select(n)
  return n+' '+(form==='one'?'занятие':form==='few'?'занятия':'занятий')
}

export function MobileBar({q,update,open,panel}:{q:Filters,update:Update,open:(p:MobilePanel,patch?:Partial<Filters>)=>void,panel?:MobilePanel}){
  const count=q.categories.length+[q.age,q.priceKind,q.format,q.text,q.district,q.direction,q.lat,q.level,q.mode,q.sort,q.maxPrice]
    .filter(x=>x!=null&&x!=='').length
  const evening=q.preset==='evening'
  const start=q.timeFrom||(evening?'18:00':'')
  return <div className="mobile phoneBar">
    <div className="phoneBrand">
      <a href="/"><img src="/sea-media/brand.svg" alt=""/>Занятия<br/>рядом</a>
      <small>Хобби, спорт и мероприятия<br/>в твоём городе</small>
      <button aria-label="Избранное" onClick={()=>open('favorites')}><Heart/></button>
      <a href="/editor" aria-label="Профиль"><UserRound/></a>
    </div>
    <button className="phoneCity" onClick={()=>open('search')} aria-label="Санкт-Петербург, выбрать район"><MapPin/>Санкт-Петербург<ChevronDown/></button>
    <div className="quick">
      <label><CalendarDays/><span>{periods[q.preset||'']||'Когда'}</span><ChevronDown/>
        <select aria-label="Когда" value={q.preset||''} onChange={e=>{
          if(e.target.value==='custom')open('search',periodChange('custom'))
          else update(periodChange(e.target.value))
        }}>
          <option value="">Все даты</option>
          {Object.entries(periods).map(([v,n])=><option key={v} value={v}>{n}</option>)}
        </select>
      </label>
      <label><Clock/><span>{start?'с '+start:'Время'}</span><ChevronDown/>
        {q.preset==='custom'?<button className="timeCustom" aria-label="Интервал" onClick={()=>open('search')}/>:
          <input type="time" aria-label="Начало по Москве" value={start} min={evening?'18:00':undefined}
            onChange={e=>update({...(!q.preset||q.preset==='hour'?periodChange('today'):{}),timeFrom:e.target.value||undefined})}/>}
      </label>
      <button className="filterKey" aria-label="Фильтры" aria-expanded={panel==='filters'} onClick={()=>open('filters')}>
        <SlidersHorizontal/>{count>0&&<b>{count}</b>}
      </button>
    </div>
  </div>
}

export function QuickFilters({q,update,all,group,chooseGroup,toggle}:{
  q:Filters,update:Update,all:()=>void,group:string,chooseGroup:(id:string)=>void,toggle:(id:string)=>void
}){
  const [more,expand]=useState(false)
  const section=categories[group]
  const ids=Object.keys(section.items)
  const shown=more?ids:ids.slice(0,3)
  return <div className="quickPanel">
    <div className="categoryTitle"><strong>Категории</strong><button onClick={all}>Все <ChevronRight/></button></div>
    <div className="shortcuts" role="group" aria-label="Категории">
      {Object.entries(categories).map(([id,{title}])=>
        <button key={id} aria-pressed={id===group} onClick={()=>{chooseGroup(id);expand(false)}}>
          <SectionIcon id={id}/>{title}
        </button>)}
    </div>
    <div key={group} className={'shortTopics'+(more?' expanded':'')}>
      <strong>{group==='sport'?'Виды спорта':section.title}</strong>
      {shown.map(id=><button key={id} aria-pressed={q.categories.includes(id)}
        onClick={()=>toggle(id)}>{section.items[id]}{q.categories.includes(id)&&<X/>}</button>)}
      {ids.length>3&&<button aria-expanded={more} onClick={()=>expand(!more)}>{more?'Свернуть':'Ещё'}<ChevronDown/></button>}
    </div>
    <div className="quickPair">
      <label>Возраст<select value={q.age??''} onChange={e=>update({age:e.target.value===''?undefined:+e.target.value})}>
        <option value="">Любой</option>{Array.from({length:121},(_,i)=><option key={i} value={i}>{ageLabel(i)}</option>)}
      </select></label>
      <label>Цена<select value={q.priceKind||''} onChange={e=>update({priceKind:e.target.value,maxPrice:undefined})}>
        <option value="">Любая</option>{Object.entries(priceKinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>
    </div>
    <strong>Формат</strong>
    <div className="quickFormats">{formats.map((f,i)=>{
      const Icon=formatIcons[i]
      return <button key={f} aria-pressed={q.format===f} onClick={()=>update({format:q.format===f?'':f})}><Icon/>{formatLabels[i]}</button>
    })}</div>
  </div>
}

export function MobileList({hits,favorites,schedule,toggle}:{hits:Hit[],favorites:string[],schedule:boolean,toggle:(slug:string)=>void}){
  if(schedule){
    const slots=hits.flatMap(h=>h.slots.map(slot=>({h,slot}))).sort((a,b)=>a.slot.start.localeCompare(b.slot.start))
    return <div className="phoneList">{slots.length?slots.map(({h,slot})=>
      <a key={h.slug+'/'+slot.id} href={'/spb/zanyatiya/'+h.slug+'?session='+encodeURIComponent(slot.id)}>
        <strong>{time(slot)}</strong>{h.card.title}<small>{h.venue.address}</small>
      </a>):<p>По выбранным фильтрам сеансов нет.</p>}</div>
  }
  const saved=Array.from(new Map(hits.filter(h=>favorites.includes(h.slug)).map(h=>[h.slug,h])).values())
  return <div className="phoneList">{saved.length?saved.map(h=><div key={h.slug}>
    <a href={'/spb/zanyatiya/'+h.slug}>{h.card.title}</a>
    <button aria-label={'Убрать из избранного '+h.card.title} onClick={()=>toggle(h.slug)}><Heart fill="currentColor"/></button>
  </div>):<p>Нажмите на сердце в карточке занятия, чтобы сохранить его здесь.</p>}</div>
}
