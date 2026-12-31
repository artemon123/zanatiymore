// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useRef,useState} from 'react'
import {Invitation} from './Community'
import HouseInput from './HouseInput'
import {addresses} from './api/endpoints'
import PhotoEditor,{Avatar} from './PhotoEditor'
import DraftView from './DraftView'
import {Users,Eye,Save,Send,Plus,Trash2,X,Tags,FileText,MapPin,CalendarDays,Image,Link,SlidersHorizontal,ChevronDown} from 'lucide-react'
import type {Hit,UserResponse,DraftPreview,CardAccess,Card,CardDoc,Rule,Venue,Change} from './api/types'
import {authApi,cardsApi,usersApi} from './api/endpoints'
import {clearTokens,getAccessToken,getRefreshToken,setTokens,ApiError} from './api/client'
import {Cover,districts,formats,levels,priceKinds,categories,names} from './CardDisplay'

function GalleryExamples(){
  const [examples,setExamples]=useState<Hit[]>()
  const [loading,setLoading]=useState(false)
  const [failed,setFailed]=useState(false)
  async function load(){
    setLoading(true)
    setFailed(false)
    try{
      const hits=await cardsApi.map({slugs:['demo-masterclass','demo-hockey','demo-robotics'],categories:['potteryClass','hockey','robotics']})
      setExamples(['demo-masterclass','demo-hockey','demo-robotics'].flatMap(slug=>
        hits.filter(hit=>hit.slug===slug).slice(0,1)))
    }catch{setFailed(true)}finally{setLoading(false)}
  }
  if(!examples)return <>
    <button type="button" disabled={loading} onClick={load}>{loading?'Загрузка…':'Посмотреть примеры с фото'}</button>
    {failed&&<p role="alert">Не удалось загрузить примеры. Попробуйте ещё раз.</p>}
  </>
  if(!examples.length)return <p>Демокарточки недоступны.</p>
  return <div className="row">{examples.map(({slug,card})=>
    <a key={slug} href={'/spb/zanyatiya/'+slug} target="_blank" rel="noopener noreferrer">
      <img width="80" height="40" alt="" src={card.photos[0]}/> {card.title} ↗
    </a>)}</div>
}

const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const venue=():Venue=>({id:uid(),city:'Санкт-Петербург',address:'',lat:null,lon:null,confirmed:false})
const blank=():CardDoc=>({slug:'',version:0,published:false,card:{
  category:'',title:'',organizer:'',format:formats[0],age:null,level:'',description:'',priceKind:'unknown',
  amount:null,unit:'person',contact:'',photos:[],venues:[venue()],rules:[],changes:[]
}})
function newRule(c:Card):Rule{
  return {id:uid(),venue:c.venues[0]?.id||'',date:'',through:'',days:[],start:'',end:'',mode:'fixed_start',overnight:false,last:''}
}
// API допускает черновик с одним названием, без площадок и расписания.
function editable(saved?:CardDoc):CardDoc{
  const defaults=blank()
  if(!saved)return defaults
  const fields=Object.entries(saved.card).filter(([,value])=>value!=null)
  const card:Card={...defaults.card,...Object.fromEntries(fields)}
  card.venues=card.venues.filter(Boolean).map(v=>({...v,address:v.address??'',city:v.city??''}))
  const normalize=(rule:Rule)=>({...rule,days:rule.days??[],through:rule.through??'',last:rule.last??''})
  card.rules=card.rules.filter(Boolean).map(normalize)
  card.changes=card.changes.filter(Boolean).map(x=>({...x,replacement:x.replacement?normalize(x.replacement):null}))
  return {...saved,card}
}
function replace<T>(items:T[],i:number,value:T){return items.map((item,k)=>k===i?value:item)}
function without<T>(items:T[],i:number){return items.filter((_,k)=>k!==i)}
function profileFields(form:FormData){
  const read=(key:string)=>String(form.get(key)??'').trim()
  return {firstName:read('firstName'),lastName:read('lastName'),phone:read('phone')}
}
function PersonalFields({user}:{user?:UserResponse}){
  return <>
    <label>Имя<input name="firstName" autoComplete="given-name" maxLength={100} defaultValue={user?.firstName??''}/></label>
    <label>Фамилия<input name="lastName" autoComplete="family-name" maxLength={100} defaultValue={user?.lastName??''}/></label>
    <label>Телефон<input type="tel" name="phone" autoComplete="tel" maxLength={32} defaultValue={user?.phone??''}/></label>
  </>
}
function Profile({user,update,uploadLock}:{uploadLock:(busy:boolean)=>void,user:UserResponse,update:(value:UserResponse)=>void}){
  const [message,tell]=useState('')
  const [pending,lock]=useState(false)
  return <details className="panel"><summary><Users/><span>Моя анкета<small>{user.email}</small></span><ChevronDown/></summary>
    <Avatar lock={uploadLock}/>
    <form onSubmit={async e=>{
      e.preventDefault()
      const fields=profileFields(new FormData(e.currentTarget))
      lock(true);tell('')
      try{update(await usersApi.update(fields));tell('Анкета сохранена')}
      catch(e){tell((e as Error).message)}
      finally{lock(false)}
    }}>
      <p>Имя, почта и телефон видны участникам команды ваших занятий. В карточке занятия отдельно укажите имя организатора и при желании ссылку для связи.</p>
      <PersonalFields user={user}/>
      <button disabled={pending}>Сохранить анкету</button>
      <span role="status">{message}</span>
    </form>
  </details>
}
export function Login({done}:{done:()=>void}){
  const [signup,register]=useState(location.hash==='#register')
  const [sending,setSending]=useState(false)
  const [error,setError]=useState('')
  return <form className="panel login" onSubmit={async e=>{
    e.preventDefault()
    if(sending)return
    setSending(true);setError('')
    const form=new FormData(e.currentTarget)
    const body={email:String(form.get('email')).trim(),password:String(form.get('password'))}
    try{
      if(signup){
        await authApi.register({...body,...profileFields(form),role:'ORGANIZER'})
        register(false)
      }
      const tokens=await authApi.login(body)
      setTokens(tokens.accessToken,tokens.refreshToken)
      if(location.hash==='#register')window.history.replaceState(null,'','/editor')
      const profile=new URLSearchParams(location.search).get('profile')
      if(profile&&/^\d+$/.test(profile)){location.assign('/profile?id='+profile);return}
      done()
    }catch(e){
      setError(e instanceof ApiError&&e.status===409?'Эта почта уже зарегистрирована. Войдите в аккаунт.':
        e instanceof ApiError&&e.status===401?'Неверная почта или пароль':(e as Error).message)
    }finally{setSending(false)}
  }}>
    <h2>{signup?'Регистрация':'Вход в аккаунт'}</h2>
    <p>Создавайте занятия и управляйте карточками, к которым вам дали доступ.</p>
    <label>Электронная почта<input type="email" name="email" autoComplete="email" maxLength={255} required/></label>
    <label>Пароль<input type="password" name="password" autoComplete={signup?'new-password':'current-password'} minLength={signup?8:1} maxLength={100} placeholder={signup?'От 8 символов':''} required/></label>
    {signup&&<details><summary>Анкета · необязательно</summary><PersonalFields/></details>}
    <p role="alert">{error}</p>
    <button className="active wide" disabled={sending}>{sending?'Подождите…':signup?'Зарегистрироваться':'Войти'}</button>
    <button className="wide" type="button" disabled={sending} onClick={()=>{register(!signup);setError('')}}>{signup?'Уже есть аккаунт':'Создать аккаунт'}</button>
    <div className="wide"><a href="/agreement.html" target="_blank" rel="noopener">Пользовательское соглашение</a></div>
  </form>
}

function TimeFields({r,venues,update,single=false}:{r:Rule,venues:Venue[],update:(r:Rule)=>void,single?:boolean}){
  const change=(p:Partial<Rule>)=>update({...r,...p})
  return <>
    <div className="fields">
      <label>Площадка<select value={r.venue} onChange={e=>change({venue:e.target.value})}><option value="">Выберите</option>
        {venues.map((v,i)=><option key={v.id} value={v.id}>{v.address||'Площадка '+(i+1)}</option>)}</select></label>
      <label>Режим<select value={r.mode} onChange={e=>change({mode:e.target.value})}>
        <option value="fixed_start">Фиксированное начало</option><option value="open_window">Свободное посещение</option><option value="timed_entry">Вход по времени</option>
      </select></label>
    </div>
    {!single&&<><p>Дни повторения · оставьте пустыми для одной даты</p><div className="days">
      {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((day,i)=><button key={day} className={r.days.includes(i+1)?'active':''}
        onClick={()=>change({days:r.days.includes(i+1)?r.days.filter(d=>d!==i+1):[...r.days,i+1]})}>{day}</button>)}
    </div></>}
    <div className="fields">
      <label>{r.days.length?'Первая дата':'Дата'}<input type="date" value={r.date} onChange={e=>change({date:e.target.value})}/></label>
      {!!r.days.length&&<label>По включительно<input type="date" value={r.through} onChange={e=>change({through:e.target.value})}/></label>}
      <label>Начало<input type="time" value={r.start} onChange={e=>change({start:e.target.value})}/></label>
      <label>Конец<input type="time" value={r.end} onChange={e=>change({end:e.target.value})}/></label>
      {r.mode==='open_window'&&<label>Последний вход<input type="time" value={r.last} onChange={e=>change({last:e.target.value})}/></label>}
    </div>
    <label><input type="checkbox" checked={r.overnight} onChange={e=>change({overnight:e.target.checked})}/> Конец на следующий день</label>
  </>
}

function Schedule({c,patch}:{c:Card,patch:(p:Partial<Card>)=>void}){
  const [dates,setDates]=useState<Record<string,string>>({})
  function change(r:Rule,move:boolean){
    const date=r.days.length?dates[r.id]:r.date
    const source=r.id+'_'+date
    const replacement=move?{...r,id:uid(),days:[],date}:null
    patch({changes:[...c.changes.filter(x=>x.source!==source),{source,replacement}]})
  }
  return <>
    {!c.rules.length&&<p>Расписание уточняется</p>}
    {c.rules.map((r,i)=><div className="block" key={r.id}>
      <TimeFields r={r} venues={c.venues} update={v=>patch({rules:replace(c.rules,i,v)})}/>
      <h4>Исключение для одной даты</h4>
      {r.days.length>0&&<input type="date" min={r.date} max={r.through} value={dates[r.id]||''} onChange={e=>setDates({...dates,[r.id]:e.target.value})}/>}
      <div className="row">
        <button disabled={!(r.days.length?dates[r.id]:r.date)} onClick={()=>change(r,false)}>Отменить сеанс</button>
        <button disabled={!(r.days.length?dates[r.id]:r.date)} onClick={()=>change(r,true)}>Перенести</button>
        <button title="Удалить правило" onClick={()=>patch({rules:without(c.rules,i),changes:c.changes.filter(x=>!x.source.startsWith(r.id+'_'))})}><Trash2/></button>
      </div>
    </div>)}
    {c.changes.map((x:Change,i)=><div className="block" key={x.source}>
      <h4>{x.replacement?'Перенос':'Отмена'} · {x.source.slice(-10)}</h4>
      {x.replacement&&<TimeFields single r={x.replacement} venues={c.venues} update={replacement=>patch({changes:replace(c.changes,i,{...x,replacement})})}/>}
      <button onClick={()=>patch({changes:without(c.changes,i)})}>Вернуть исходный сеанс</button>
    </div>)}
    <button onClick={()=>patch({rules:[...c.rules,newRule(c)]})}><Plus/> Добавить занятие</button>
  </>
}

function Owners({slug}:{slug:string}){
  const [access,setAccess]=useState<CardAccess>()
  const [email,setEmail]=useState('')
  const [pending,setPending]=useState(false)
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    if(!slug)return
    let active=true
    cardsApi.owners(slug).then(result=>{if(active)setAccess(result)})
      .catch(e=>{if(active)setNotice(e.message)})
    return ()=>{active=false}
  },[slug])
  async function change(remove?:{id:number,email:string}){
    if(pending)return
    if(remove&&!confirm('Закрыть доступ для '+remove.email+'?'))return
    setPending(true);setNotice('')
    try{
      const updated=remove?await cardsApi.removeOwner(slug,remove.id):await cardsApi.addOwner(slug,email.trim())
      setAccess(updated)
      setNotice(remove?'Доступ закрыт':'Приглашение отправлено. Доступ откроется после подтверждения.')
      if(!remove)setEmail('')
    }catch(e){setNotice((e as Error).message)}
    finally{setPending(false)}
  }
  return <div className="owners">
    {access?.team.map(member=><div key={member.id} className="block">
      <strong>{member.role} · {member.name}</strong>
      <p>{member.email} {member.phone}</p>
      {access.canManage&&member.role!=='Владелец'&&<button type="button" disabled={pending} onClick={()=>change(member)}>Отозвать доступ</button>}
    </div>)}
    {!slug?<p>Сначала сохраните черновик с названием организации.</p>:
      access?.canManage?<><p>Вы создатель и владелец. Совладельцы могут редактировать, публиковать и снимать занятие с публикации. Только вы управляете доступом.</p>
        <p>Приглашённый администратор получит доступ ко всем занятиям этой организации. Участники команды видят имена, почту и телефоны друг друга.</p>
        <form onSubmit={e=>{e.preventDefault();change()}}>
          <label>Почта зарегистрированного аккаунта<input type="email" required maxLength={255} value={email}
            disabled={pending} onChange={e=>setEmail(e.target.value)} placeholder="name@example.org"/></label>
          <button type="submit" disabled={pending||!email.trim()}><Plus/> Пригласить администратора</button>
        </form></>:access?<p>Вы участник команды. Вам доступны редактирование и публикация. Доступом управляет создатель карточки.</p>:
        !notice&&<p>Загружаем права доступа…</p>}
    <p role="status">{notice}</p>
  </div>
}

export default function Editor(){
  const [auth,login]=useState(!!getAccessToken())
  const [account,setAccount]=useState<UserResponse>()
  const [docs,list]=useState<CardDoc[]>([])
  const [doc,load]=useState<CardDoc>(blank)
  const [dirty,mark]=useState(false)
  const [busy,lock]=useState(false)
  const [message,tell]=useState('')
  const [preview,show]=useState<DraftPreview>()
  const [conflict,setConflict]=useState(false)
  const [book,setBook]=useState<Venue[]>([])
  const [place,setPlace]=useState(venue)
  const addressBook=useRef<HTMLDetailsElement>(null)
  const addressHeading=useRef<HTMLHeadingElement>(null)
  const [quick,setQuick]=useState<Rule>()
  const [target,setTarget]=useState('')
  const [published,showPublished]=useState(false)
  const c=doc.card
  useEffect(()=>{
    let active=true
    if(auth)addresses.list().then(items=>{if(active)setBook(items)}).catch(e=>{if(active)tell(e.message)})
    else {setBook([]);setPlace(venue());setQuick(undefined);setTarget('')}
    return ()=>{active=false}
  },[auth])
  async function updateBook(promise:Promise<Venue[]>,reset=false){
    lock(true)
    try{setBook(await promise);if(reset)setPlace(venue());tell('Справочник обновлён')}
    catch(e){tell((e as Error).message)}finally{lock(false)}
  }
  function open(item?:CardDoc){
    if(!leave())return
    load(editable(item));mark(false);tell('');setConflict(false);setQuick(undefined)
  }
  function patch(p:Partial<Card>){mark(true);tell('');load({...doc,card:{...c,...p}})}
  function leave(){return !dirty||confirm('Уйти без сохранения изменений?')}
  function fail(e:unknown){
    if(e instanceof ApiError&&[401,403].includes(e.status)){
      if(dirty&&!confirm('Сеанс завершён. Перейти ко входу и потерять несохранённые изменения?')){
        tell('Скопируйте изменения перед повторным входом.')
        return
      }
      clearTokens();login(false);list([]);load(blank());mark(false);show(undefined);setConflict(false)
    }
    if(e instanceof ApiError&&e.status===404){
      list(current=>current.filter(item=>item.slug!==doc.slug))
      tell('Доступ к карточке закрыт. Скопируйте нужные изменения перед переходом к другой карточке.')
      return
    }
    if(e instanceof ApiError&&e.status===409)setConflict(true)
    tell((e as Error).message)
  }
  useEffect(()=>{
    let active=true
    if(auth)usersApi.me().then(me=>{if(active)setAccount(me)}).catch(()=>{if(active)setAccount(undefined)})
    else setAccount(undefined)
    if(auth)cardsApi.mine().then(items=>{if(active)list(items)}).catch(e=>{if(active)fail(e)})
    return ()=>{active=false}
  },[auth])
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    if(dirty)window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
  async function save(action:string,source=doc){
    const c=source.card
    if(busy)return
    lock(true);tell(action==='preview'?'Готовим предпросмотр…':'Сохраняем…')
    try{
      const normalized={...source,card:{...c,contact:c.contact.trim(),photos:c.photos.map(p=>p.trim()).filter(Boolean)}}
      const updated=action==='preview'&&doc.slug&&!dirty?doc:await cardsApi.save(normalized,action==='preview'?'save':action)
      list(prev=>[updated,...prev.filter(x=>x.slug!==updated.slug)])
      setQuick(undefined)
      load(editable(updated));mark(false);setConflict(false)
      tell(action==='publish'?'Опубликовано':action==='hide'?'Снято с публикации':'Черновик сохранён')
      if(action==='preview'){
        const data=await cardsApi.preview(updated.slug)
        if(!Array.isArray(data.slots))throw new Error('Сервер не поддерживает новый предпросмотр. Черновик сохранён.')
        if(data.version!==updated.version)throw new ApiError(409,'Черновик изменился. Загрузите свежую версию.')
        show(data)
      }
    }catch(e){fail(e)}finally{lock(false)}
  }
  if(!auth)return <Login done={()=>login(true)}/>
  const panes:Record<string,React.ReactNode>={
    'Тип и категория':<>
      <div className="row">{formats.map(format=><button key={format} className={format===c.format?'active':''} onClick={()=>patch({format})}>{format}</button>)}</div>
      <label>Категория<select value={c.category} onChange={e=>patch({category:e.target.value})}><option value="">Выберите</option>
        {Object.entries(categories).map(([id,{title,items}])=><optgroup label={title} key={id}>
          {c.category===id&&<option value={id}>{title} (без уточнения)</option>}
          {Object.keys(items).map(key=><option key={key} value={key}>{names[key]}</option>)}
        </optgroup>)}</select></label>
    </>,
    'Основная информация':<>
      <label>Название<input value={c.title} onChange={e=>patch({title:e.target.value})}/></label>
      {!doc.slug&&<label>Организация<select value={doc.profileId||''} onChange={e=>{
        const profileId=Number(e.target.value)||null
        const organizer=docs.find(d=>profileId&&d.profileId===profileId)?.card.organizer||''
        mark(true);load({...doc,profileId,card:{...c,organizer}})
      }}><option value="">Своя организация</option>
      {docs.filter((d,i)=>d.profileId&&docs.findIndex(p=>p.profileId===d.profileId)===i).map(d=>
        <option key={d.profileId} value={d.profileId!}>{d.card.organizer} · №{d.profileId}</option>)}</select></label>}
      <label>Организация или имя организатора<input readOnly={!doc.slug&&!!doc.profileId} value={c.organizer} onChange={e=>patch({organizer:e.target.value})}/></label>
      <small>Занятия одного владельца с одинаковым названием организации объединяются. При смене организации изменится доступ всей команды.</small>
      <label>Описание<textarea rows={5} value={c.description} onChange={e=>patch({description:e.target.value})}/></label>
    </>,
    'Площадки':<>
      {c.venues.map((v,i)=>{
        return <div key={v.id} className="block">
          {!!book.length&&<label>Из справочника<select value="" onChange={e=>{
            const item=book.find(p=>p.id===e.target.value)
            if(item)patch({venues:replace(c.venues,i,{...item,id:v.id})})
          }}><option value="">Выберите адрес</option>{book.map(p=><option key={p.id} value={p.id}>{p.city}, {p.address}</option>)}</select></label>}
          <HouseInput value={v} change={item=>patch({venues:replace(c.venues,i,item)})}/>
          <button disabled={!v.confirmed} onClick={()=>updateBook(addresses.save(v))}>В справочник</button>
          {c.venues.length>1&&<button onClick={()=>{
            if(c.rules.some(r=>r.venue===v.id)||c.changes.some(x=>x.replacement?.venue===v.id)){
              tell('Сначала выберите другую площадку в расписании и переносах.');return
            }
            patch({venues:without(c.venues,i)})
          }}>Удалить площадку</button>}
        </div>
      })}
      <button onClick={()=>patch({venues:[...c.venues,venue()]})}><Plus/> Ещё площадка</button>
      <datalist id="districts">{districts.map(d=><option key={d}>{d}</option>)}</datalist>
    </>,
    'Расписание':<Schedule c={c} patch={patch}/>,
    'Фото и медиа':<>
      <GalleryExamples/>
      <PhotoEditor key={doc.slug+'-photos'} kind="photo" photos={c.photos} change={photos=>patch({photos})} lock={lock}/>
      <PhotoEditor key={doc.slug+'-logo'} kind="logo" photos={c.logo?[c.logo]:[]} change={urls=>patch({logo:urls[0]||null})} lock={lock}/>
    </>,
    'Контакты и ссылки':<label>Сайт или страница организатора (необязательно)<input type="url" placeholder="https://" value={c.contact} onChange={e=>patch({contact:e.target.value})}/></label>,
    'Дополнительно':<div className="fields">
      <label>Возраст от<input type="number" min="0" max="120" value={c.age??''} onChange={e=>patch({age:e.target.value===''?null:+e.target.value})}/></label>
      <label>Уровень<select value={c.level} onChange={e=>patch({level:e.target.value})}><option value="">Не указан</option>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
      <label>Цена<select value={c.priceKind} onChange={e=>patch({priceKind:e.target.value})}><option value="unknown">Не указана</option>{Object.entries(priceKinds).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
      {['fixed','from'].includes(c.priceKind)&&<>
        <label>Сумма ₽<input type="number" value={c.amount??''} onChange={e=>patch({amount:+e.target.value||null})}/></label>
        <label>Единица<select value={c.unit} onChange={e=>patch({unit:e.target.value})}><option value="person">За человека</option><option value="group">За группу</option><option value="visit">За посещение</option></select></label>
      </>}
    </div>,
    'Владельцы':<Owners key={doc.slug+'-'+doc.profileId} slug={doc.slug}/>
  }
  const chosen=docs.find(d=>d.slug===target)
  const options=chosen?editable(chosen).card.venues.filter(v=>v.confirmed):[]
  const locations=[...options,...book.filter(v=>!options.some(p=>v.city===p.city&&v.address===p.address))]
  async function addSlot(){
    if(!chosen||!quick)return
    const v=locations.find(p=>p.id===quick.venue)
    if(!v||!quick.date||!quick.start||!quick.end||
       (quick.mode==='open_window'&&quick.last&&!quick.overnight&&(quick.last<quick.start||quick.last>=quick.end))||(!quick.overnight&&quick.end<=quick.start)||
       (quick.days.length&&quick.through<quick.date)){
      tell('Проверьте адрес, дату и время занятия');return
    }
    if(quick.days.length){
      const start=new Date(quick.date+'T00:00:00Z')
      const limit=new Date(quick.through+'T00:00:00Z')
      let matches=false
      for(let i=0;i<7&&start<=limit;i++){
        if(quick.days.includes(start.getUTCDay()||7))matches=true
        start.setUTCDate(start.getUTCDate()+1)
      }
      if(!matches){tell('В выбранном диапазоне нет указанных дней недели');return}
    }
    const source=editable(chosen)
    const card=source.card
    if(!card.venues.some(p=>p.id===v.id)){
      card.venues=card.venues.filter(p=>p.address||card.rules.some(r=>r.venue===p.id))
      card.venues.push(v)
    }
    card.rules.push(quick)
    await save('save',source)
  }
  const sectionsUI=[Tags,FileText,MapPin,CalendarDays,Image,Link,SlidersHorizontal,Users]
  const hints=['Что вы предлагаете?','Название, описание, возраст и уровень','Выберите дом или укажите точку','Регулярные занятия и особые даты','Фотографии и обложка','Сайт или страница организатора (необязательно)','Уровень, возраст и стоимость','Кто может редактировать и публиковать']
  return <main className="editor">
    <aside><h3>Мои карточки</h3>
      <select disabled={busy} value={doc.slug} onChange={e=>{
        if(!leave())return
        setQuick(undefined);load(editable(docs.find(d=>d.slug===e.target.value)));mark(false);tell('');setConflict(false)
      }}><option value="">＋ Новая карточка</option>{docs.map(d=><option key={d.slug} value={d.slug}>{d.card.title||'Без названия'} · {d.published?'на карте':'черновик'}</option>)}</select>
      <div className="desktop">{Object.keys(panes).map((title,i)=>{
        const Icon=sectionsUI[i]
        return <button key={title} onClick={()=>{
          const el=document.getElementById('pane'+i) as HTMLDetailsElement
          el.open=true
          el.scrollIntoView()
        }}><Icon aria-hidden="true"/>{title}</button>
      })}</div>
      <button type="button" disabled={busy} onClick={()=>{
        if(!leave())return
        authApi.logout(getRefreshToken()).catch(()=>{});clearTokens();login(false);mark(false);load(blank());list([]);show(undefined);tell('');setConflict(false)
      }}>Выйти</button>
    </aside>
    <fieldset disabled={busy}>
      <Invitation reload={()=>cardsApi.mine().then(list).catch(fail)}/>
      <div className="row"><a href="/support">Поддержка</a>{account?.role==='ADMIN'&&<a href="/admin">Управление сайтом</a>}</div>
      {account&&<Profile key={account.id} user={account} update={setAccount} uploadLock={lock}/>}
      <div className="planner panel">
        <div className="row">
          <button onClick={()=>showPublished(!published)} aria-expanded={published}>Мои опубликованные занятия</button>
          <button onClick={()=>open()}><Plus/> Добавить новое занятие</button>
          <button type="button" aria-controls="addressBook" onClick={()=>{
            if(addressBook.current)addressBook.current.open=true
            addressHeading.current?.focus({preventScroll:true})
            addressHeading.current?.scrollIntoView({block:'start'})
          }}><Plus/> Добавить адрес</button>
          <button className="active" onClick={()=>{
            if(quick){setQuick(undefined);return}
            if(dirty){tell('Сохраните изменения перед добавлением расписания');return}
            setTarget(doc.slug||docs[0]?.slug||'')
            setQuick({...newRule(c),venue:'',date:new Date(Date.now()+10800000).toISOString().slice(0,10)})
          }}><Plus/> Добавить расписание</button>
        </div>
        {published&&<div>{!docs.some(d=>d.published)&&<p>Пока нет опубликованных занятий</p>}
          {docs.filter(d=>d.published).map(d=><button key={d.slug} onClick={()=>open(d)}>{d.card.title||d.slug}</button>)}</div>}
        <details id="addressBook" ref={addressBook}><summary>Мои адреса · {book.length}</summary>
          {book.map(v=><p key={v.id}>{v.city}, {v.address} <button onClick={()=>updateBook(addresses.remove(v.id))}>Убрать из справочника</button></p>)}
          <h3 ref={addressHeading} tabIndex={-1}>Новый адрес</h3>
          <HouseInput key={place.id} value={place} change={setPlace}/>
          <button disabled={!place.confirmed} onClick={()=>updateBook(addresses.save(place),true)}>Сохранить адрес</button>
        </details>
        {quick&&<div className="block">
          {!docs.length?<p>Сначала сохраните карточку занятия и адрес.</p>:<>
            <label>Занятие<select value={target} onChange={e=>{setTarget(e.target.value);setQuick({...quick,venue:''})}}>
              {docs.map(d=><option key={d.slug} value={d.slug}>{d.card.title||d.slug}</option>)}</select></label>
            {!locations.length&&<p>Добавьте дом в «Мои адреса»</p>}
            <TimeFields r={quick} venues={locations} update={setQuick}/>
            <button disabled={dirty||!quick.venue} onClick={addSlot}>Добавить в черновик</button>
            <small>{dirty?'Сначала сохраните изменения':'Для обновления на карте нажмите «Опубликовать»'}</small>
          </>}
        </div>}
        {message&&<p role="status">{message}</p>}
      </div>
      <h2>{c.title||'Создание карточки'} {dirty?'•':''}</h2>
      {Object.entries(panes).map(([title,body],i)=>{
        const Icon=sectionsUI[i]
        return <details className="panel" id={'pane'+i} key={title} open={i===0}>
          <summary><Icon/><span>{title}<small>{hints[i]}</small></span><ChevronDown/></summary>{body}</details>
      })}
      <footer className="panel">
        <div role="status">{message}</div>
        {conflict&&<button onClick={async()=>{
          if(!leave())return
          lock(true)
          try{
            const items=await cardsApi.mine()
            list(items);load(editable(items.find(item=>item.slug===doc.slug)))
            mark(false);setConflict(false);tell('Загружена последняя версия')
          }catch(e){fail(e)}finally{lock(false)}
        }}>Загрузить свежий черновик</button>}
        <div className="row"><button onClick={()=>save('preview')}><Eye/> Предпросмотр</button>
        <button onClick={()=>save('save')}><Save/> Сохранить черновик</button>
        <button className="active" onClick={()=>save('publish')}><Send/> Опубликовать</button></div>
        {doc.published&&<div className="row"><a href={'/spb/zanyatiya/'+doc.slug}>Открыть страницу</a><button onClick={()=>save('hide')}>Снять с публикации</button></div>}
      </footer>
    </fieldset>
    <aside className="panel desktop"><h3>Карточка на карте</h3><Cover card={c} privateView/><h2>{c.title||'Занятие без названия'}</h2>{names[c.category]||'Категория не выбрана'}<p>{c.organizer||'Организатор не указан'}</p>{c.venues[0]?.address||'Адрес пока не указан'}</aside>
    {preview&&<DraftView card={c} preview={preview} close={()=>show(undefined)}/>}
  </main>
}
