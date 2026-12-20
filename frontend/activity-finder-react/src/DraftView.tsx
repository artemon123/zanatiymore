// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useRef} from 'react'
import {CalendarDays,ImageIcon,MapPin,X} from 'lucide-react'
import type {Card, DraftPreview, Venue} from './api/types'
import {managedPhoto} from './api/endpoints'
import MediaImage from './MediaImage'
import {names,price,time} from './CardDisplay'

function web(value:string){
  try{
    const url=new URL(value)
    return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password
  }catch{return false}
}
function address(v?:Venue){
  if(!v)return 'Площадка пока не выбрана'
  return [v.city,v.district&&v.district.replace(/\s+район$/iu,'')+' район',v.address?.trim()||'Адрес пока не указан'].filter(Boolean).join(', ')
}
function confirmed(v:Venue){
  return v.confirmed&&v.lat!=null&&v.lon!=null&&Math.abs(v.lat)<=90&&Math.abs(v.lon)<=180
}
function issues(c:Card,error:string){
  const missing:string[]=[]
  if(!names[c.category])missing.push('выберите категорию')
  if(!c.title.trim())missing.push('добавьте название')
  if(!c.organizer.trim())missing.push('укажите организатора')
  if(!c.description.trim())missing.push('добавьте описание')
  if(!c.venues.length)missing.push('добавьте площадку')
  c.venues.forEach((v,i)=>{
    if(!v.city.trim()||!v.address.trim())missing.push('укажите город и адрес площадки №'+(i+1))
    if(!confirmed(v))missing.push('выберите дом на карте для площадки №'+(i+1))
  })
  if(c.contact?.trim()&&!web(c.contact))missing.push('укажите ссылку для связи')
  if(c.photos.some(p=>!web(p)&&!managedPhoto(p)))missing.push('проверьте ссылки на фото')
  if(c.age!=null&&(!Number.isInteger(c.age)||c.age<0||c.age>120))missing.push('проверьте возраст')
  if(['fixed','from'].includes(c.priceKind)&&(!c.amount||c.amount<1||!Number.isInteger(c.amount)))missing.push('проверьте стоимость')
  if(error)missing.push(error)
  return missing
}

export default function DraftView({card:c,preview,close}:{card:Card,preview:DraftPreview,close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const node=dialog.current!
    if(typeof node.showModal!=='function'){
      node.setAttribute('open','')
      return
    }
    node.showModal()
    return ()=>node.close()
  },[])
  const {slots,scheduleError}=preview
  const venues=new Map(c.venues.map(v=>[v.id,v]))
  const place=venues.get(slots[0]?.venue)??c.venues[0]
  const photos=c.photos.filter(p=>web(p)||managedPhoto(p))
  const missing=issues(c,scheduleError)
  const days=[...new Set(slots.map(s=>s.start.slice(0,10)))]
  return <dialog ref={dialog} className="draftView" aria-label="Предпросмотр занятия" onCancel={close}>
    <div className="draftBar"><strong>Предпросмотр черновика</strong><button type="button" onClick={close}><X/> Закрыть</button></div>
    <div className="draftBody">
      {missing.length>0&&<div className="draftNotice"><strong>Перед публикацией</strong><p>{missing.join(' · ')}</p></div>}
      <div className="draftHero">
        <figure>{photos.length?photos.map((src,i)=><MediaImage key={i+src} privateView url={src} alt="Фото занятия"/>):<span><ImageIcon/>Фото пока нет</span>}</figure>
        <div><span className="topicTag">{names[c.category]||'Категория не выбрана'}</span>
          <h1>{c.title.trim()||'Занятие без названия'}</h1>
          <h2>{c.logo&&<MediaImage className="orgLogo" privateView thumb url={c.logo} alt="Логотип организатора"/>}{c.organizer.trim()||'Организатор не указан'}</h2>
          <p>{[c.age!=null?c.age+'+':'',c.level,c.format].filter(Boolean).join(' · ')}</p>
          <strong>{price(c)}</strong>
        </div>
        <div className="panel"><MapPin/> {address(place)}
          {place&&confirmed(place)&&<a className="wide" href={'https://yandex.ru/maps/?rtext=~'+place.lat+','+place.lon} target="_blank" rel="noreferrer">Маршрут ↗</a>}
          {web(c.contact)&&<a className="wide active" href={c.contact} target="_blank" rel="noreferrer">Связаться с организатором ↗</a>}
        </div>
      </div>
      <div className="draftInfo">
        <article className="panel"><h2><CalendarDays/> Расписание занятий</h2>
          {slots.length>0?<><small>Московское время</small>
            <nav>{days.map(day=><button key={day} onClick={()=>document.getElementById('draft-'+day)?.scrollIntoView({block:'nearest'})}>
              {day.slice(8)}.{day.slice(5,7)}</button>)}</nav>
            {slots.map((s,i)=><div key={s.id} className={i?'slot':'slot active'}
              id={!i||slots[i-1].start.slice(0,10)!==s.start.slice(0,10)?'draft-'+s.start.slice(0,10):undefined}>
              <strong>{time(s)}</strong><small>{address(venues.get(s.venue))}</small></div>)}</>:
            <p>{scheduleError||(c.rules.length?'Нет предстоящих сеансов':'Уточнить расписание')}</p>}
        </article>
        <article className="panel"><h2>О занятии</h2><p>{c.description.trim()||'Описание пока не добавлено'}</p></article>
      </div>
    </div>
  </dialog>
}
