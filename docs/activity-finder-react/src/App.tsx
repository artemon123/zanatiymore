// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { useMemo, useState } from 'react'
import { Search, MapPin, SlidersHorizontal, Clock3, ChevronDown, Heart, Users, CalendarDays, LocateFixed, Plus, Menu, X } from 'lucide-react'

type Place = { id:number; name:string; type:string; category:string; address:string; age:string; price:string; distance:string; color:string; x:number; y:number; times:string[]; seats:number }
const places: Place[] = [
  {id:1,name:'Гончарная мастерская «Круг»',type:'Гончарное дело',category:'Творчество',address:'ул. Марата, 22',age:'от 8 лет',price:'от 1 200 ₽',distance:'650 м',color:'#d97745',x:38,y:31,times:['10:00','13:30','18:00'],seats:3},
  {id:2,name:'Рисование для взрослых',type:'Живопись',category:'Творчество',address:'Лиговский пр-т, 74',age:'18+',price:'900 ₽',distance:'1,1 км',color:'#8b72c7',x:64,y:21,times:['12:00','17:30','19:00'],seats:5},
  {id:3,name:'Любительский хоккей',type:'Хоккей',category:'Спорт',address:'Невский пр-т, 128',age:'18+',price:'1 500 ₽',distance:'1,4 км',color:'#4388b8',x:76,y:56,times:['20:00','21:00'],seats:2},
  {id:4,name:'Клуб настольных игр',type:'Настольные игры',category:'Клубы',address:'ул. Некрасова, 31',age:'16+',price:'500 ₽',distance:'900 м',color:'#4c9a7a',x:24,y:64,times:['18:30','19:30'],seats:8},
  {id:5,name:'Студия керамики «Тёплая»',type:'Керамика',category:'Творчество',address:'ул. Жуковского, 10',age:'от 12 лет',price:'1 000 ₽',distance:'1,8 км',color:'#d97745',x:51,y:72,times:['11:00','16:00','18:30'],seats:1},
  {id:6,name:'Школа аргентинского танго',type:'Танцы',category:'Танцы',address:'ул. Рубинштейна, 8',age:'18+',price:'1 100 ₽',distance:'1,2 км',color:'#bd6a91',x:14,y:39,times:['19:00','20:00'],seats:4}
]
const categories = [{name:'Все занятия',icon:'✦'},{name:'Творчество',icon:'🎨'},{name:'Спорт',icon:'⚽'},{name:'Клубы',icon:'♟'},{name:'Танцы',icon:'💃'}]
function App() {
  const [category,setCategory] = useState('Все занятия')
  const [search,setSearch] = useState('')
  const [schedule,setSchedule] = useState(false)
  const [when,setWhen] = useState('Сегодня')
  const [age,setAge] = useState('Любой возраст')
  const [selected,setSelected] = useState(1)
  const [showFilters,setShowFilters] = useState(false)
  const [mobileList,setMobileList] = useState(false)
  const filtered = useMemo(()=>places.filter(p=>(category==='Все занятия'||p.category===category)&&(`${p.name} ${p.type} ${p.address}`).toLowerCase().includes(search.toLowerCase())&&(age==='Любой возраст'||(age==='Для взрослых'?p.age==='18+':p.age!=='18+'))&&( !schedule || p.times.length>0)),[category,search,age,schedule])
  const active = filtered.find(p=>p.id===selected) || filtered[0]
  return <div className="app">
    <header className="topbar"><div className="brand"><div className="brand-mark">✳</div><span>занятия<span className="brand-dot">.</span></span></div><div className="location"><MapPin size={16}/><span>Санкт-Петербург</span><ChevronDown size={14}/></div><div className="top-actions"><button className="text-button">Для организаторов</button><button className="login">Войти</button></div><button className="mobile-menu"><Menu/></button></header>
    <main>
      <section className="intro"><div><div className="eyebrow">НАЙДИ СВОЁ</div><h1>Чем займёмся сегодня?</h1><p>Кружки, тренировки и интересные люди рядом с тобой.</p></div><button className="organizer"><Plus size={17}/> Добавить занятие</button></section>
      <div className="searchbar"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Например, гончарное дело, хоккей, мафия..."/><button onClick={()=>setShowFilters(!showFilters)} className="filter-toggle"><SlidersHorizontal size={17}/> Фильтры</button></div>
      <div className="workspace">
        <aside className="sidebar">
          <div className="side-heading">НАПРАВЛЕНИЯ <span>Выбрать</span></div>
          {categories.map(c=><button key={c.name} onClick={()=>setCategory(c.name)} className={`category ${category===c.name?'chosen':''}`}><span className="cat-icon">{c.icon}</span>{c.name}<span className="cat-count">{c.name==='Все занятия'?'24':c.name==='Творчество'?'12':c.name==='Спорт'?'8':'4'}</span></button>)}
          <div className="side-divider"/>
          <div className="side-heading">ВОЗРАСТ</div>
          <select value={age} onChange={e=>setAge(e.target.value)}><option>Любой возраст</option><option>Для взрослых</option><option>Для детей</option></select>
          <div className="side-heading price-heading">СТОИМОСТЬ</div>
          <div className="price-row"><button className="chip active">Любая</button><button className="chip">Бесплатно</button></div>
          <button className="more-filters" onClick={()=>setShowFilters(!showFilters)}>Все фильтры <ChevronDown size={15}/></button>
          {showFilters&&<div className="extra-filters"><label><input type="checkbox"/> Есть пробное занятие</label><label><input type="checkbox"/> Можно разово</label><label><input type="checkbox"/> Есть свободные места</label></div>}
        </aside>
        <section className="results">
          <div className="results-head"><div><strong>{filtered.length} занятий</strong><span> рядом с вами</span></div><button className="sort">Сначала ближе <ChevronDown size={14}/></button></div>
          <div className="category-pills">{categories.slice(1).map(c=><button key={c.name} onClick={()=>setCategory(category===c.name?'Все занятия':c.name)} className={category===c.name?'pill selected':'pill'}>{c.name}</button>)}</div>
          <div className="map">
            <div className="map-label"><MapPin size={14}/> Центр Санкт-Петербурга</div>
            <div className="map-grid"/>
            <svg className="roads" viewBox="0 0 700 520" preserveAspectRatio="none"><path d="M-20 100 C150 130 210 30 380 90 S580 190 730 110 M-20 330 C120 280 230 360 360 290 S560 280 730 350 M170 -20 C210 100 160 210 250 300 S340 430 330 550 M500 -20 C460 100 530 180 480 280 S470 430 560 550" /><path d="M-20 220 C180 180 250 230 390 200 S560 180 730 230 M80 -20 C120 130 70 240 120 360 S180 450 170 550" className="minor-road"/></svg>
            <div className="river river-one"/><div className="river river-two"/>
            {filtered.map(p=><button key={p.id} style={{left:`${p.x}%`,top:`${p.y}%`,`--pin`:p.color} as React.CSSProperties} className={`map-pin ${selected===p.id?'pin-active':''}`} onClick={()=>setSelected(p.id)}><span className="pin-dot"/><span className="pin-price">{p.price}</span></button>)}
            {active&&<div className="map-popover" style={{left:`${Math.min(Math.max(active.x,20),70)}%`,top:`${Math.min(Math.max(active.y-13,12),65)}%`}}><button className="popover-close" onClick={()=>setSelected(0)}><X size={13}/></button><b>{active.name}</b><small>{active.address} · {active.distance}</small><div className="popover-times">{active.times.slice(0,3).map(t=><span key={t}>{t}</span>)}</div></div>}
            <button className="locate"><LocateFixed size={18}/></button><div className="map-zoom"><button>+</button><button>−</button></div>
            <div className="map-credit">Карта — демонстрационный макет</div>
          </div>
          <div className="list-heading"><strong>Подходящие занятия</strong><span>Показано на карте</span></div>
          <div className="cards">{filtered.map(p=><article key={p.id} onClick={()=>setSelected(p.id)} className={`place-card ${selected===p.id?'card-active':''}`}><div className="place-color" style={{background:p.color}}>{p.category==='Творчество'?'✳':p.category==='Спорт'?'◈':p.category==='Клубы'?'♟':'✦'}</div><div className="place-info"><div className="place-top"><span className="place-type">{p.type}</span><button className="heart" onClick={e=>e.stopPropagation()}><Heart size={16}/></button></div><b>{p.name}</b><div className="place-meta"><span><MapPin size={13}/>{p.address}</span><span><Users size={13}/>{p.age}</span></div><div className="place-bottom"><span className="place-price">{p.price}</span><span className="available">{p.seats} места</span></div></div></article>)}</div>
        </section>
        <aside className="schedule-panel"><div className="schedule-title"><div><strong>Расписание</strong><small>Проверить свободное время</small></div><button className={`switch ${schedule?'on':''}`} onClick={()=>setSchedule(!schedule)}><i/></button></div><div className="schedule-select"><CalendarDays size={15}/><select value={when} onChange={e=>setWhen(e.target.value)}><option>Сегодня</option><option>Сегодня вечером</option><option>Завтра</option><option>На выходных</option><option>Любое время</option></select><ChevronDown size={14}/></div><div className="timeline-heading"><span>ВРЕМЯ</span><span>ЗАНЯТИЯ</span></div><div className="timeline"><div className="hours">{['08:00','10:00','12:00','14:00','16:00','18:00','20:00','22:00'].map(t=><span key={t}>{t}</span>)}</div><div className="track"><div className="now-line"><i/>Сейчас</div><div className="event e1"><b>Гончарное дело</b><small>10:00 – 11:30</small></div><div className="event e2"><b>Рисование</b><small>17:30 – 19:00</small></div><div className="event e3"><b>Хоккей</b><small>20:00 – 21:30</small></div></div></div><div className="schedule-note"><Clock3 size={15}/><span>Включите фильтр, чтобы видеть только занятия в выбранное время.</span></div><div className="nearby-title">БЛИЖАЙШИЕ ЗАНЯТИЯ</div>{(active?.times||[]).slice(0,3).map((t,i)=><div className="upcoming" key={t}><div className="upcoming-time">{t}</div><div><b>{active?.type}</b><small>{i===0?'Ближайшее занятие':'Есть свободные места'}</small></div><span className="seat-dot"/></div>)}</aside>
      </div>
    </main>
    <nav className="mobile-nav"><button className="nav-active">⌕<span>Поиск</span></button><button>♡<span>Избранное</span></button><button>◷<span>Расписание</span></button><button>☻<span>Профиль</span></button></nav>
    <button className="mobile-results" onClick={()=>setMobileList(!mobileList)}>{mobileList?'Скрыть список':'Показать '+filtered.length+' занятий'} <ChevronDown size={16}/></button>
  </div>
}
export default App
