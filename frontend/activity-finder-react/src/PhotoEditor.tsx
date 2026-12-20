// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Camera,Crop as CropIcon,ImagePlus,Trash2} from 'lucide-react'
import {managedPhoto,mediaApi} from './api/endpoints'
import type {MediaKind} from './api/types'
import {centered,decodeImage,draw,uploadImage} from './media'
import MediaImage from './MediaImage'

type Lock=(value:boolean)=>void
type Props={kind:MediaKind,photos:string[],change:(urls:string[])=>void,lock:Lock}

export function Avatar({lock}:{lock:Lock}){
  const [url,set]=useState('')
  const [error,fail]=useState('')
  const [loaded,ready]=useState(false)
  useEffect(()=>{
    let active=true
    mediaApi.avatar().then(result=>{if(active){set(result.url);ready(true)}})
      .catch(()=>{if(active)fail('Не удалось получить аватар')})
    return ()=>{active=false}
  },[])
  return loaded?<PhotoEditor kind="avatar" photos={url?[url]:[]} change={urls=>set(urls[0]||'')} lock={lock}/>:<p>{error}</p>
}

function Cropper({image,apply,cancel}:{image:HTMLImageElement,apply:(crop:typeof centered)=>void,cancel:()=>void}){
  const [crop,set]=useState(centered)
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{if(canvas.current)draw(canvas.current,image,640,2,crop)},[image,crop])
  return <div className="cropper">
    <strong>Кадр обложки</strong>
    <canvas ref={canvas}/>
    {(['zoom','x','y'] as const).map((field,i)=><label key={field}>{['Масштаб','По горизонтали','По вертикали'][i]}
      <input type="range" min={i?0:1} max={i?100:4} step={i?1:.05} value={crop[field]}
        onChange={e=>set({...crop,[field]:Number(e.target.value)})}/></label>)}
    <p>Обрезанная версия заменит первое фото после сохранения карточки.</p>
    <div className="row"><button type="button" onClick={cancel}>Отмена</button>
    <button type="button" className="active" onClick={()=>apply(crop)}>Применить</button></div>
  </div>
}

export default function PhotoEditor({kind,photos,change,lock}:Props){
  const [external,link]=useState('')
  const [message,tell]=useState('')
  const [crop,setCrop]=useState<HTMLImageElement>()
  const gallery=kind==='photo'
  const title=gallery?'Фотографии занятия':kind==='avatar'?'Аватар профиля':'Логотип организатора'
  function update(urls:string[]){
    setCrop(undefined)
    change(urls)
    tell(kind==='avatar'?'Аватар обновлён':'Сохраните изменения в карточке')
  }
  async function run(work:()=>Promise<void>){
    lock(true)
    try{await work()}
    catch(e){tell((e as Error).message)}
    finally{lock(false)}
  }
  function upload(files:File[],index?:number){
    if(!files.length)return
    if(gallery&&index==null&&files.length+photos.length>10){tell('В галерее может быть до 10 фотографий');return}
    run(async()=>{
      const next=[...photos]
      for(const [i,file] of files.entries()){
        tell('Загружаем '+(i+1)+' из '+files.length+'…')
        const url=await uploadImage(await decodeImage(file),kind)
        if(!gallery)next[0]=url
        else if(index!=null)next[index]=url
        else next.push(url)
        update([...next])
      }
    })
  }
  function picker(label:string,camera=false,index?:number){
    return <label className="pickFile">{camera?<Camera/>:<ImagePlus/>}{label}
      <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple={gallery&&!camera&&index==null}
        capture={camera?'environment':undefined} aria-label={label} onChange={e=>{
          const files=Array.from(e.target.files||[])
          e.target.value=''
          upload(files,index)
        }}/></label>
  }
  function move(i:number,to:number){
    const next=[...photos]
    next.splice(to,0,...next.splice(i,1))
    update(next)
  }
  function remove(i:number){
    if(kind==='avatar'){
      run(async()=>{await mediaApi.clearAvatar();update([])})
    }else update(photos.filter((_,k)=>i!==k))
  }
  return <section className="photoEditor">
    <h4>{title} {gallery&&<small>{photos.length} / 10</small>}</h4>
    <small>{gallery?'Первое фото — обложка. ':'Квадрат по центру. '}JPEG, PNG, WebP или HEIC (если поддерживается) до 20 МБ</small>
    {photos.map((url,i)=><div key={i+url} className={'photoItem '+kind}>
      <MediaImage privateView thumb url={url} alt={title+' '+(i+1)}/>
      <div>
        {gallery&&<strong>{i===0?'Обложка':'Фото '+(i+1)}</strong>}
        <div className="photoActions">
          {gallery&&i>0&&<button type="button" onClick={()=>move(i,0)}>На обложку</button>}
          {gallery&&i>0&&<button type="button" aria-label="Передвинуть раньше" onClick={()=>move(i,i-1)}><ArrowLeft/></button>}
          {i<photos.length-1&&<button type="button" aria-label="Передвинуть позже" onClick={()=>move(i,i+1)}><ArrowRight/></button>}
          {gallery&&i===0&&managedPhoto(url)&&<button type="button" onClick={()=>run(async()=>{
            tell('');setCrop(await decodeImage(await mediaApi.read(url)))
          })}><CropIcon/> Кадрировать</button>}
          {picker('Заменить',false,i)}
          <button type="button" aria-label={'Удалить '+title+' '+(i+1)} onClick={()=>remove(i)}><Trash2/> Удалить</button>
        </div>
      </div>
    </div>)}
    {crop&&<Cropper image={crop} cancel={()=>setCrop(undefined)}
      apply={settings=>run(async()=>update([await uploadImage(crop,'photo',settings),...photos.slice(1)]))}/>}
    {(gallery?photos.length<10:!photos.length)&&<div className="photoActions">
      {picker(gallery?'Добавить фото':'Загрузить')}{picker('Камера',true)}
    </div>}
    {gallery&&photos.length<10&&<details><summary>Добавить по ссылке</summary>
      <label>Ссылка на фотографию<input type="url" value={external} placeholder="https://" onChange={e=>link(e.target.value)}/></label>
      <button type="button" onClick={()=>{
        try{
          const url=new URL(external)
          if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error()
          update([...photos,url.href]);link('')
        }catch{tell('Укажите ссылку с http:// или https://')}
      }}>Добавить ссылку</button>
    </details>}
    <div role="status">{message}</div>
  </section>
}
