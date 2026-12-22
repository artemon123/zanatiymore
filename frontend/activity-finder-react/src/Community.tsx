// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useState} from 'react'
import {community} from './api/endpoints'
import {getAccessToken} from './api/client'
import type {Metrics,PublicProfile,Remark} from './api/types'

export function Invitation({reload}:{reload:()=>void}){
  const [message,tell]=useState('')
  const [pending,set]=useState(false)
  const token=location.hash.match(/^#invite=([\w-]+)$/)?.[1]
  if(!token&&!message)return null
  return <div className="panel">{token&&<button disabled={pending} onClick={async()=>{
    set(true)
    try{
      await community.accept(token)
      history.replaceState(null,'','/editor')
      tell('Доступ подтверждён. Выберите занятие в списке.');reload()
    }catch(e){tell((e as Error).message)}finally{set(false)}
  }}>Принять приглашение администратора организации</button>}<p role="status">{message}</p></div>
}

function Remarks({items,remove}:{items:Remark[],remove?:(id:number)=>void}){
  return <>{items.map(r=><article className="block" key={r.id}>
    <strong>{r.name}</strong> · {new Date(r.created).toLocaleString('ru')}
    <p>{r.body}</p>
    {remove&&<button onClick={()=>remove(r.id)}>Удалить комментарий</button>}
  </article>)}</>
}
function Message({profile,reload}:{profile?:number,reload?:()=>void}){
  const [body,write]=useState(''),[email,reply]=useState(''),[status,tell]=useState('')
  const [pending,set]=useState(false)
  return <form onSubmit={async e=>{
    e.preventDefault();set(true);tell('')
    try{
      if(profile)await community.comment(profile,body)
      else await community.feedback(body,email)
      write('');tell(profile?'Опубликовано':'Письмо отправлено в поддержку');reload?.()
    }catch(e){tell((e as Error).message)}finally{set(false)}
  }}>
    {!profile&&<>
      <label>Почта для ответа (необязательно)<input value={email} type="email" maxLength={255} onChange={e=>reply(e.target.value)}/></label>
      {getAccessToken()&&<small>К обращению приложим ваш ID, почту и роль в приложении.</small>}
    </>}
    <label>{profile?'Комментарий об организации':'Ваше сообщение'}<textarea rows={5} value={body} required maxLength={profile?1500:3000} onChange={e=>write(e.target.value)}/></label>
    <button className="active" disabled={pending||!body.trim()}>{profile?'Опубликовать':'Отправить'}</button>
    <p role="status">{status}</p>
  </form>
}

function Organization(){
  const id=Number(new URLSearchParams(location.search).get('id'))
  const [data,set]=useState<PublicProfile>(),[error,tell]=useState('')
  function load(){community.profile(id).then(set).catch(e=>tell(e.message))}
  useEffect(load,[id])
  if(!data)return <p>{error||'Загружаем организацию…'}</p>
  return <><h1>{data.name}</h1>
    <h2>Занятия организации</h2>
    {data.cards.map(c=><a className="block" key={c.slug} href={'/spb/zanyatiya/'+c.slug}>{c.title} ↗</a>)}
    <h2>Комментарии</h2>
    {getAccessToken()?<Message profile={id} reload={load}/>:<a href={'/editor?profile='+id}>Войдите, чтобы оставить комментарий</a>}
    <Remarks items={data.comments}/>
  </>
}

const titles:Record<string,string>={users:'Аккаунты',organizers:'Организаторы',published:'Опубликовано',profiles:'Организации',
  views:'Просмотры',visits:'Визиты',page:'Страницы',tab:'Вкладки',category:'Категории',search:'Поиск',map:'Карта',
  editor:'Редактор',profile:'Организация',card:'Карточка',support:'Поддержка',admin:'Управление',filters:'Фильтры',
  favorites:'Избранное',schedule:'Расписание',preview:'Превью',home:'Главная'}
function Admin(){
  const [stats,set]=useState<Metrics>(),[items,list]=useState<Remark[]>([]),[error,tell]=useState('')
  const [more,next]=useState(false)
  async function load(before?:number){
    try{
      const data=await community.comments(before)
      list(prev=>before?[...prev,...data]:data);next(data.length===50)
    }catch(e){tell((e as Error).message)}
  }
  useEffect(()=>{community.stats().then(s=>{set(s);load()}).catch(()=>tell('Доступ только администратору сайта'))},[])
  return <><h1>Управление сайтом</h1><p role="alert">{error}</p>
    {stats&&<>
      <div className="stats">{(['visits','views','users','organizers','profiles','published'] as const).map(k=>
        <div className="block" key={k}>{titles[k]}<h2>{stats[k]}</h2></div>)}</div>
      <small>За всё время · визит учитывается один раз на вкладку браузера</small>
      {['page','tab','category','search'].map(kind=><div key={kind}><h3>{titles[kind]}</h3>
        {stats.events.filter(e=>e.kind===kind).map(e=><p key={e.label}>{['tab','page'].includes(kind)?titles[e.label]:e.label} · {e.hits}</p>)}</div>)}
      <h2>Модерация комментариев</h2>
      <Remarks items={items} remove={async id=>{
        if(!confirm('Удалить комментарий?'))return
        try{await community.remove(id);list(prev=>prev.filter(c=>c.id!==id))}catch(e){tell((e as Error).message)}
      }}/>
      {more&&<button onClick={()=>load(items[items.length-1]?.id)}>Показать ещё</button>}
    </>}
  </>
}
export default function Community(){
  return <main className="panel community">
    <div className="row"><a href="/">← На карту</a><a href="/editor">Мои занятия</a><a href="/support">Поддержка</a></div>
    {location.pathname==='/support'?<><h1>Поддержка</h1><Message/><p><a href="/agreement.html" target="_blank" rel="noopener">Пользовательское соглашение</a></p></>:location.pathname==='/admin'?<Admin/>:<Organization/>}
  </main>
}
