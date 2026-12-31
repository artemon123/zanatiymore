// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useRef,useState} from 'react'
import {addresses,type House} from './api/endpoints'
import type {Venue} from './api/types'
import Places from './Places'

export default function HouseInput({value,change}:{value:Venue,change:(v:Venue)=>void}){
  const [map,show]=useState(false)
  const [choices,list]=useState<House[]>([])
  const [message,tell]=useState('')
  const [query,search]=useState('')
  const streetSearch=useRef(false)
  const request=useRef(0)
  const latest=useRef({value,change})
  latest.current={value,change}
  const [street,...numbers]=value.address.split(', ')
  const house=numbers.join(', ')
  async function choose(h:House){
    if(h.house&&h.lat==null){
      const id=++request.current
      search('');list([]);tell('Уточняем координаты дома…')
      try{
        const [exact]=await addresses.find({text:[h.city,h.street,h.house].join(', '),resolve:true})
        if(id!==request.current)return
        if(exact?.lat!=null&&exact.city===h.city&&exact.street===h.street&&exact.house===h.house)h=exact
      }catch(e){if(id===request.current)tell((e as Error).message);return}
    }
    const current=latest.current
    request.current++
    search('');list([])
    current.change({...current.value,city:h.city,address:[h.street,h.house].filter(Boolean).join(', '),
      lat:h.lat,lon:h.lon,confirmed:h.lat!=null})
    show(h.lat!=null)
    tell(h.lat!=null?'Проверьте выбранный дом на карте':h.house?'Точных координат нет. Уточните адрес или выберите дом на карте':'Уточните улицу и дом')
  }
  async function find(params:{text:string}|{lat:number,lon:number},streets=false){
    const id=++request.current
    tell('Ищем адрес…');list([])
    try{
      const data=await (streets&&'text' in params?addresses.streets(params.text):addresses.find(params))
      if(id!==request.current)return
      if('lat' in params&&data[0])choose(data[0])
      else {list(data);tell(data.length?'Выберите подсказку':'Дом не найден. Уточните адрес или точку.')}
    }catch(e){if(id===request.current)tell((e as Error).message)}
  }
  useEffect(()=>{
    if(query.trim().length<3)return
    const timer=setTimeout(()=>find({text:query},streetSearch.current),300)
    return ()=>clearTimeout(timer)
  },[query])
  useEffect(()=>()=>{request.current++},[])
  function type(city:string,road:string,number:string,cityOnly=false){
    request.current++;list([]);tell('')
    const address=road+(number.length?', '+number:'')
    change({...value,city,address,lat:null,lon:null,confirmed:false,district:cityOnly?'':value.district})
    streetSearch.current=!cityOnly&&!number&&!!road.trim()
    search(cityOnly?city:[city,address].filter(Boolean).join(', '))
  }
  return <div className="houseInput">
    <div className="row"><button aria-pressed={!map} onClick={()=>{request.current++;search('');tell('');show(false)}}>Ввести адрес</button>
      <button aria-pressed={map} onClick={()=>{request.current++;search('');list([]);tell('');show(true)}}>Указать на карте</button></div>
    {!map&&<>
      <label>Город<input value={value.city} onChange={e=>type(e.target.value,street,house,true)}/></label>
      <div className="fields"><label>Улица<input value={street} onChange={e=>type(value.city,e.target.value,house)}/></label>
        <label>Дом<input value={house} onChange={e=>type(value.city,street,e.target.value)}/></label></div>
      {choices.length>0&&<div role="group" aria-label="Подсказки адреса" style={{display:"grid",gap:4,maxHeight:210,overflowY:"auto",padding:4,background:"#eeeafa"}}>
        {choices.map((h,i)=><button className="wide" key={i} onClick={()=>choose(h)}>{[h.city,h.street,h.house].filter(Boolean).join(', ')}</button>)}
      </div>}
      <button disabled={!street} onClick={()=>{search('');find({text:value.city+', '+value.address})}}>Найти адрес</button>
    </>}
    {map&&<div className="houseMap"><Places house ready hits={[]} selected="" select={()=>{}} locate={()=>{}}
      origin={([lat,lon])=>{search('');if(value.confirmed)change({...value,confirmed:false});find({lat,lon})}}
      query={{categories:[],lat:value.lat??undefined,lon:value.lon??undefined}}/></div>}
    <small role="status">{message}</small>
    {value.confirmed&&<p>✓ {value.city}, {value.address}</p>}
    <label>Район<input list="districts" value={value.district??''} onChange={e=>change({...value,district:e.target.value})}/></label>
  </div>
}
