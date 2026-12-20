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
  const request=useRef(0)
  const latest=useRef({value,change})
  latest.current={value,change}
  const [street,...numbers]=value.address.split(', ')
  const house=numbers.join(', ')
  function choose(h:House){
    const current=latest.current
    request.current++
    search('');list([])
    current.change({...current.value,city:h.city,address:[h.street,h.house].filter(Boolean).join(', '),
      lat:h.lat,lon:h.lon,confirmed:h.lat!=null})
    show(h.lat!=null)
    tell(h.lat!=null?'Проверьте выбранный дом на карте':'Уточните улицу и дом')
  }
  async function find(params:{text:string}|{lat:number,lon:number}){
    const id=++request.current
    tell('Ищем в Яндекс Картах…');list([])
    try{
      const data=await addresses.find(params)
      if(id!==request.current)return
      if('lat' in params&&data[0])choose(data[0])
      else {list(data);tell(data.length?'Выберите подсказку':'Дом не найден. Уточните адрес или точку.')}
    }catch(e){if(id===request.current)tell((e as Error).message)}
  }
  useEffect(()=>{
    if(query.trim().length<3)return
    const timer=setTimeout(()=>find({text:query}),450)
    return ()=>clearTimeout(timer)
  },[query])
  useEffect(()=>()=>{request.current++},[])
  function type(city:string,road:string,number:string,cityOnly=false){
    request.current++;list([]);tell('')
    const address=road+(number.length?', '+number:'')
    change({...value,city,address,lat:null,lon:null,confirmed:false,district:cityOnly?'':value.district})
    search(cityOnly?city:[city,address].join(', '))
  }
  return <div className="houseInput">
    <div className="row"><button aria-pressed={!map} onClick={()=>{request.current++;search('');tell('');show(false)}}>Ввести адрес</button>
      <button aria-pressed={map} onClick={()=>{request.current++;search('');list([]);tell('');show(true)}}>Указать на карте</button></div>
    {!map&&<>
      <label>Город<input value={value.city} onChange={e=>type(e.target.value,street,house,true)}/></label>
      <div className="fields"><label>Улица<input value={street} onChange={e=>type(value.city,e.target.value,house)}/></label>
        <label>Дом<input value={house} onChange={e=>type(value.city,street,e.target.value)}/></label></div>
      <button disabled={!street} onClick={()=>find({text:value.city+', '+value.address})}>Найти на Яндекс Картах</button>
      {choices.map((h,i)=><button className="wide" key={i} onClick={()=>choose(h)}>{[h.city,h.street,h.house].filter(Boolean).join(', ')}</button>)}
    </>}
    {map&&<div className="houseMap"><Places house ready hits={[]} selected="" select={()=>{}} locate={()=>{}}
      origin={([lat,lon])=>{search('');find({lat,lon})}}
      query={{categories:[],lat:value.lat??undefined,lon:value.lon??undefined}}/></div>}
    <small role="status">{message}</small>
    {value.confirmed&&<p>✓ {value.city}, {value.address}</p>}
    <label>Район<input list="districts" value={value.district??''} onChange={e=>change({...value,district:e.target.value})}/></label>
  </div>
}
