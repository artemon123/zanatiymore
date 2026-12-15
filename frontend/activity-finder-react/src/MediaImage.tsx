// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useState} from 'react'
import {ImageIcon} from 'lucide-react'
import {managedPhoto,mediaApi} from './api/endpoints'

export default function MediaImage({url,alt,thumb=false,className,privateView=false}:{
  url:string,alt:string,thumb?:boolean,className?:string,privateView?:boolean
}){
  const [blob,setBlob]=useState<{path:string,src:string}>()
  const [failed,fail]=useState('')
  const local=managedPhoto(url)
  const path=url+(local&&thumb?'/thumb':'')
  useEffect(()=>{
    if(!local||!privateView)return
    let disposed=false,src=''
    mediaApi.read(url,thumb).then(data=>{
      if(disposed)return
      src=URL.createObjectURL(data)
      setBlob({path,src})
    }).catch(()=>{if(!disposed)fail(path)})
    return ()=>{disposed=true;if(src)URL.revokeObjectURL(src)}
  },[url,thumb,privateView,local,path])
  const src=local&&privateView?(blob?.path===path?blob.src:''):path
  if(!src||path===failed||(!local&&!/^https?:\/\//i.test(url)&&!url.startsWith('/sea-media/')))return <span className={className||'emptyCover'} role="img"
    aria-label={failed?'Фото не загрузилось':'Загрузка фото'}><ImageIcon/>{failed&&'Фото недоступно'}</span>
  return <img src={src} className={className} alt={alt} referrerPolicy="no-referrer" onError={()=>fail(path)}/>
}
