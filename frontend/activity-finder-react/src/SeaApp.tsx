// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useState} from 'react'
import {MobileBar,MobileList,QuickFilters,activityCount,type MobilePanel} from './MobileFinder'
import {Heart,CalendarCheck,SquarePlus,Zap,LayoutGrid,MapPin, X, CalendarDays, ChevronRight, Navigation, UserRound,
  GraduationCap,Users,Coins,Search,House} from 'lucide-react'
import type {Card,Filters,Hit,Slot} from './api/types'
import {getAccessToken} from './api/client'
import {cardsApi} from './api/endpoints'
import Places,{keyOf,type Point} from './Places'
import MediaImage from './MediaImage'
import TopicIcon from './TopicIcon'
import Community from './Community'
import {registerVisit,track} from './api/endpoints'
import './visitor-count.css'
import Editor,{Login} from './Editor'

import {Cover,price,time,priceKinds,categories,names} from './CardDisplay'
import SearchFilters,{ageLabel,clearPoint,directions,modes,periodChange,periods,pointName,sorts,units} from './SearchFilters'
import {SectionIcon} from './SectionIcon'
const legacyEvents=['excursion','exhibition','theater','masterclass']
function restoreQuery():Filters{
  const saved:Filters=JSON.parse(sessionStorage.getItem('sea.query.v2')||'null')||reset
  if(!saved.categories.includes('events'))return saved
  const ids=saved.categories.flatMap(id=>id==='events'?legacyEvents:[id])
  return {...saved,categories:[...new Set(ids)]}
}
const reset:Filters={categories:[]}
function useResults(query:Filters|null,reload:number,bounds:string,favorites?:string[]){
  const [data,set]=useState<{query:Filters,hits:Hit[],error?:string}>()
  useEffect(()=>{
    if(!query||(!bounds&&!favorites))return
    const load=async()=>{
      if(!favorites)return cardsApi.map({...query,bounds})
      const hits:Hit[]=[]
      for(let i=0;i<favorites.length&&!cancelled;i+=50)
        hits.push(...await cardsApi.map({...query,slugs:favorites.slice(i,i+50)}))
      return hits
    }
    set(previous=>previous?.query===query&&!previous.error?previous:undefined)
    let cancelled=false
    const timer=setTimeout(()=>load().then(hits=>{if(!cancelled)set({query,hits})})
      .catch(error=>{if(!cancelled)set({query,hits:[],error:error.status===400?error.message:'Не удалось загрузить занятия'})}),150)
    return ()=>{clearTimeout(timer);cancelled=true}
  },[query,reload,bounds,favorites])
  return data?.query===query?data:undefined
}
function Preview({hit,close,nearby,select,saved,save}:{saved:boolean,save:()=>void,hit:Hit,close:()=>void,nearby:string[],select:(key:string)=>void}){
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')close()}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[close])
  const index=nearby.indexOf(keyOf(hit))
  const {card,venue,distance,slots,slug}=hit
  const path='/spb/zanyatiya/'+slug
  const link=(s?:Slot)=>path+(s?'?session='+encodeURIComponent(s.id):'?venue='+encodeURIComponent(venue.id))
  return <article className="preview panel" role="dialog" aria-label={card.title}>
    <button className="close" aria-label="Закрыть" onClick={close}><X/></button>
    <button className="mobile saveHeart" aria-label="В избранное" aria-pressed={saved} onClick={save}><Heart fill={saved?'currentColor':'none'}/></button>
    <div className="intro"><Cover card={card} demo={slug.startsWith('demo-')}/><div><span className="topicTag"><TopicIcon category={card.category}/>{names[card.category]||'Занятие'}</span><h2>{card.title}</h2><strong>{card.logo?<MediaImage url={card.logo} alt="Логотип организатора" thumb className="orgLogo"/>:<i className="orgMark"><Zap fill="currentColor"/></i>}{card.organizer}</strong></div></div>
    {nearby.length>1&&<button className="nextPlace" onClick={()=>select(nearby[(index+1)%nearby.length])}>
      Рядом · {index+1} из {nearby.length} <ChevronRight/></button>}
    <p className="summaryText">{card.description}</p>
    <div className="facts">{card.age!=null&&<span><Users/>{card.age}+</span>}
      {card.level&&<span><GraduationCap/>{card.level}</span>}
      {price(card)&&<span><Coins/>{price(card)}</span>}</div>
    <h4><CalendarDays/> Расписание</h4>
    {slots.length?slots.slice(0,2).map((s,i)=><a key={s.id} className={i?'slot':'slot active'} href={link(s)}>{time(s)}</a>):'Уточнить расписание'}
    <p><MapPin/> {venue.district&&venue.district.trim().replace(/\s+район$/iu,'')+' район, '}{venue.address} {distance!=null?' · '+(distance/1000).toFixed(1)+' км по прямой':''}</p>
    <div className="row"><a className="active" href={link(slots[0])}>Подробнее <ChevronRight/></a>
    {!slug.startsWith('demo-')&&<a href={'https://yandex.ru/maps/?rtext=~'+venue.lat+','+venue.lon} target="_blank" rel="noreferrer"><Navigation/> Маршрут</a>}</div>
  </article>
}
function Finder(){
  const [query,apply]=useState<Filters>(restoreQuery)
  const [draft,edit]=useState<Filters|null>(null)
  const [savedGroup,setGroup]=useState(()=>{
    const saved=sessionStorage.getItem('sea.group')||'sport'
    return categories[saved]?.items?saved:saved==='events'?'excursion':'sport'
  })
  const [draftGroup,setDraftGroup]=useState<string>()
  const group=draftGroup??savedGroup
  const section=categories[group].items
  const [panel,setPanel]=useState<MobilePanel>()
  const [favorites,setFavorites]=useState<string[]>(()=>{
    try{
      const items=JSON.parse(localStorage.getItem('sea.favorites')||'[]')
      return Array.isArray(items)?items.filter(id=>typeof id==='string'):[]
    }catch{return []}
  })
  function toggleFavorite(slug:string){
    const next=favorites.includes(slug)?favorites.filter(id=>id!==slug):[...favorites,slug]
    setFavorites(next)
    try{localStorage.setItem('sea.favorites',JSON.stringify(next))}catch{notify('Не удалось сохранить избранное на устройстве')}
  }
  function openPanel(next:MobilePanel,patch?:Partial<Filters>){
    if(panel===next&&next!=='search'){finishDraft();return}
    select('')
    if(next==='filters'||next==='search'){
      if(!draft)setDraftGroup(savedGroup)
      if(!draft||patch)edit({...q,...patch})
    }else{setDraftGroup(undefined);edit(null)}
    track('tab',next)
    setPanel(next)
  }
  function finishDraft(){
    setPanel(undefined)
    setDraftGroup(undefined)
    edit(null)
  }
  useEffect(()=>{
    if(!panel)return
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')finishDraft()}
    const resize=()=>{if(window.innerWidth>800)finishDraft()}
    window.addEventListener('keydown',escape)
    window.addEventListener('resize',resize)
    return ()=>{window.removeEventListener('keydown',escape);window.removeEventListener('resize',resize)}
  },[panel])
  const [selected,select]=useState('')
  const [nearby,setNearby]=useState<string[]>([])
  const [message,notify]=useState('')
  const [reload,retry]=useState(0)
  const term=query.text?.trim()||''
  const selectedCategories=query.categories.join(',')
  useEffect(()=>{
    const timer=setTimeout(()=>{
      if(term)track('search',term)
      for(const id of selectedCategories.split(','))if(names[id])track('category',names[id])
    },800)
    return ()=>clearTimeout(timer)
  },[term,selectedCategories])
  const [bounds,setBounds]=useState('')
  const data=useResults(query,reload,bounds),pending=useResults(draft,reload,bounds)
  const savedData=useResults(panel==='favorites'?reset:null,reload,'',favorites)
  const listData=panel==='favorites'?savedData:data
  const q=draft||query
  const active=data?.hits.find(h=>keyOf(h)===selected)
  useEffect(()=>{sessionStorage.setItem('sea.group',savedGroup)},[savedGroup])
  useEffect(()=>{sessionStorage.setItem('sea.query.v2',JSON.stringify(query))},[query])
  useEffect(()=>{
    if(!data)return
    if(!active)select('')
  },[data])
  useEffect(()=>{
    const refresh=()=>{
      apply(prev=>({...prev}))
      edit(prev=>prev?{...prev}:null)
    }
    const timer=setInterval(refresh,60000)
    window.addEventListener('pageshow',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('pageshow',refresh)}
  },[])
  function update(p:Partial<Filters>,clear=false){
    notify('')
    const next=clear?reset:{...q,...p}
    if(draft)edit(next);else apply(next)
  }
  function removeCategory(id:string){
    update({categories:q.categories.filter(x=>x!==id)})
  }
  function chooseGroup(id:string,whole=false){
    if(draft)setDraftGroup(id);else setGroup(id)
    const children=categories[id].items
    const leaves=q.categories.filter(x=>!categories[x])
    // Keep explicit subcategories from other sections in a mixed search.
    const others=leaves.filter(x=>!children[x])
    update({categories:!whole&&others.length!==leaves.length?leaves:[...others,id]})
  }
  function toggle(id:string){
    if(q.categories.includes(id))return removeCategory(id)
    update({categories:[...q.categories.filter(x=>!categories[x]),id]})
  }
  function origin([lat,lon]:Point){update({lat,lon,radius:q.radius??1000})}
  function locate(){
    const fail=()=>notify('Геопозиция недоступна. Выберите станцию или укажите координаты в фильтрах.')
    if(!navigator.geolocation)return fail()
    navigator.geolocation.getCurrentPosition(p=>{
      apply(current=>({...current,lat:p.coords.latitude,lon:p.coords.longitude,radius:current.radius??1000}))
      notify('')
    },fail)
  }
  const catalog=<div className="catalog panel">
    <button className={'allCategories'+(!q.categories.length?' active':'')} aria-pressed={!q.categories.length}
      onClick={()=>update({categories:[]})}><LayoutGrid/>Все категории</button>
    <div aria-label="Категории" role="group">
      {Object.entries(categories).map(([id,{title,items}])=>{
        const included=q.categories.some(x=>x===id||items[x])
        return <button key={id} aria-pressed={included} aria-expanded={id===group}
          className={id===group&&included?'active':''} onClick={()=>chooseGroup(id)}>
          <SectionIcon id={id}/>{title}<ChevronRight/></button>
      })}
    </div>
    <div key={group} aria-label={categories[group].title} role="group">
      <button aria-pressed={q.categories.includes(group)} onClick={()=>chooseGroup(group,true)}>Все в разделе</button>
      {Object.entries(section).map(([id,name])=>
        <button key={id} aria-pressed={q.categories.includes(id)} onClick={()=>toggle(id)}><TopicIcon category={id}/>{name}</button>)}
    </div>
  </div>
  const extraFilters=[
    ['text',q.text],['age',q.age!=null?ageLabel(q.age):''],['level',q.level],['format',q.format],
    ['district',q.district],['direction',directions[q.direction||'']],['mode',modes[q.mode||'']],
    ['sort',sorts[q.sort||'']],['priceKind',priceKinds[q.priceKind||'']],
    ['maxPrice',q.maxPrice!=null?'до '+q.maxPrice+' ₽ за '+units[q.unit||'person']:'']
  ] as const
  const chips=<div className="chips">{q.categories.map(id=><button key={id} onClick={()=>removeCategory(id)}>{categories[id]?.title||names[id]} <X size={15}/></button>)}
    {extraFilters.map(([key,label])=>label&&<button key={key} onClick={()=>update({[key]:undefined})}>{label} <X size={15}/></button>)}
    {q.lat!=null&&<button onClick={()=>update(clearPoint(q))}>{pointName(q)}{q.radius?' · '+q.radius/1000+' км':''}<X/></button>}
    {q.preset&&<button onClick={()=>update(periodChange(''))}>{periods[q.preset]} {q.from?.replace('T',' ')||q.timeFrom}{(q.until||q.timeTo)&&' – '+(q.until?.replace('T',' ')||q.timeTo)}<X/></button>}
  </div>
  const filters=<SearchFilters q={q} update={update} reset={()=>update({},true)}/>
  return <main className={'finder'+(panel?' panelOpen':'')}>
    <aside className="desktop side">{catalog}
      <button className="evening" onClick={()=>update(periodChange('evening'))}>
        <strong>Чем заняться сегодня вечером?</strong><small>Показать занятия на карте</small><ChevronRight/>
      </button>
    </aside>
    <section className="workspace">
      <div className="desktop">{filters}{chips}</div>
      <MobileBar panel={panel} q={q} update={update} open={openPanel}/>
      <div className="stage">
        <Places onBounds={setBounds} hits={data?.hits||[]} ready={!!data&&!data.error} query={query} selected={selected} select={(key,keys=[])=>{if(key)track('tab','preview');select(key);setNearby(keys)}} origin={origin} locate={locate}/>
        {active&&!panel&&<Preview saved={favorites.includes(active.slug)} save={()=>toggleFavorite(active.slug)} key={selected} hit={active} nearby={nearby.filter(id=>data?.hits.some(h=>keyOf(h)===id))} select={select} close={()=>select('')}/>}
        {(message||!data?.hits.length)&&<div className="notice panel" role="status">{message||(!data?'Ищем занятия…':data.error||'Ничего не найдено')}
          {message?<button onClick={()=>notify('')}>ОК</button>:data?.error?<button onClick={()=>retry(reload+1)}>Повторить</button>:data&&<button onClick={()=>apply(reset)}>Сбросить</button>}</div>}
      </div>
    </section>
    {panel&&<section className={'sheet panel mobile sheet-'+panel} role="dialog" aria-label={panel==='filters'?'Фильтры':panel==='search'?'Поиск':panel==='favorites'?'Избранное':'Расписание'}>
      <div className="sheetHeading">
        <button aria-label="Закрыть без применения" onClick={finishDraft}><X/></button>
        <h3>{panel==='filters'?'Фильтры':panel==='search'?'Поиск':panel==='favorites'?'Избранное':'Расписание'}</h3>
        {draft&&<button onClick={()=>update({},true)}>Сбросить</button>}
      </div>
      {draft?<>{panel==='filters'?<QuickFilters group={group} chooseGroup={chooseGroup} toggle={toggle} q={draft} update={update} all={()=>openPanel('search')}/>:
        <div className="searchBody">{catalog}{chips}<SearchFilters q={draft} update={update} reset={()=>update({},true)} detailed/></div>}
        <button className="active wide" disabled={!pending} onClick={()=>{
          if(pending?.error)return retry(reload+1)
          setGroup(group);apply(draft);finishDraft()
        }}>{pending?.error?pending.error+' · Повторить':pending?'Показать '+activityCount(pending.hits):'Ищем…'}</button>
      </>:listData?.error?<button onClick={()=>retry(reload+1)}>Повторить</button>:!listData?<p>Загрузка…</p>:
        <MobileList hits={listData.hits} favorites={favorites} schedule={panel==='schedule'} toggle={toggleFavorite}/>}
    </section>}
    <nav className="mobile dock" aria-label="Навигация">
      <button aria-current={!panel||panel==='filters'?'page':undefined} onClick={()=>{track('tab','home');finishDraft();select('');apply(reset)}}><House/>Главная</button>
      <button aria-current={panel==='search'?'page':undefined} onClick={()=>openPanel('search')}><Search/>Поиск</button>
      <a href="/editor"><SquarePlus/>Добавить</a>
      <button aria-current={panel==='favorites'?'page':undefined} onClick={()=>openPanel('favorites')}><Heart/>Избранное</button>
      <button aria-current={panel==='schedule'?'page':undefined} onClick={()=>openPanel('schedule')}><CalendarCheck/>Расписание</button>
    </nav>
  </main>
}
export default function SeaApp(){
  return <><Page/><VisitorCounter/></>
}

let visitRequest: ReturnType<typeof registerVisit> | undefined

function VisitorCounter(){
  const [total,setTotal]=useState<number>()
  useEffect(()=>{
    visitRequest ??= registerVisit()
    visitRequest.then(({total})=>{
      if(Number.isSafeInteger(total)&&total>0)setTotal(total)
    }).catch(()=>{/* При недоступной статистике скрываем счётчик. */})
  },[])
  return total===undefined?null:<span className="visitorCount">
    <Users size={14} aria-hidden="true"/>Посещений: {total.toLocaleString('ru-RU')}
  </span>
}

function Page(){
  const path=location.pathname
  const editor=path==='/editor'
  const [logged,setLogged]=useState(!!getAccessToken())
  useEffect(()=>{
    const timer=setTimeout(()=>{
      track('page',path.slice(1)||'map')
      if(!sessionStorage.getItem('sea.visit')){
        sessionStorage.setItem('sea.visit','1');track('visit','site')
      }
    },0)
    return ()=>clearTimeout(timer)
  },[path])
  if(path==='/admin'&&!logged)return <Login done={()=>setLogged(true)}/>
  if(['/support','/profile','/admin'].includes(path))return <Community/>
  return <><header className={editor?'':'finderHeader desktop'}>
    <a className="brand" href="/"><img src="/sea-media/brand.svg" alt=""/>{editor?<>Море<br/>занятий</>:<>Занятия<br/>рядом</>}</a>
    <small>{editor?<>Найди, чем заняться рядом<br/> и в удобное время</>:<>Хобби, спорт и мероприятия<br/>в твоём городе</>}</small>
    <a href="/" className={editor?'desktop':'active desktop'}>Найти занятие</a>
    {editor?<a className="mobile" href="/">К карте</a>:getAccessToken()?<a href="/editor"><UserRound/> Мои занятия</a>:<>
      <a href="/editor"><UserRound/> Войти</a>
      <a className="signupLink" href="/editor#register">Регистрация</a>
    </>}
    <span className="desktop"><MapPin/> Санкт-Петербург</span>
  </header>{editor?<Editor/>:<Finder/>}</>
}
