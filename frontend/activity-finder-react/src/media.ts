// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import type {MediaKind} from './api/types'
import {mediaApi} from './api/endpoints'

export type Crop={zoom:number,x:number,y:number}
export const centered:Crop={zoom:1,x:50,y:50}

export function sourceRect(width:number,height:number,aspect:number,crop:Crop){
  const w=Math.min(width,height*aspect)/crop.zoom
  const h=w/aspect
  return {x:(width-w)*crop.x/100,y:(height-h)*crop.y/100,w,h}
}

export async function decodeImage(file:Blob){
  if(file.size>20*1024*1024)throw new Error('Исходное фото должно быть не больше 20 МБ')
  if(file.type&&!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))
    throw new Error('Выберите JPEG, PNG, WebP или поддерживаемое телефоном фото HEIC')
  const url=URL.createObjectURL(file)
  const image=new Image()
  try{
    image.src=url
    await image.decode()
    if(image.naturalWidth*image.naturalHeight>50000000)throw new Error('Выберите фото до 50 мегапикселей')
    return image
  }catch(e){
    if(e instanceof DOMException)throw new Error('Не удалось прочитать фото. Попробуйте экспортировать его в JPEG')
    throw e
  }finally{URL.revokeObjectURL(url)}
}

export function draw(canvas:HTMLCanvasElement,image:HTMLImageElement,max:number,aspect:number,crop:Crop){
  const {x,y,w,h}=sourceRect(image.naturalWidth,image.naturalHeight,aspect,crop)
  const factor=Math.min(1,max/Math.max(w,h))
  canvas.width=Math.max(1,Math.round(w*factor))
  canvas.height=Math.max(1,Math.round(h*factor))
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw new Error('Обработка фотографий недоступна')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height)
}

async function encode(image:HTMLImageElement,edge:number,aspect:number,crop:Crop,quality:number){
  const canvas=document.createElement('canvas')
  draw(canvas,image,edge,aspect,crop)
  const exportAs=(mime:string,q:number)=>new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,mime,q))
  try{
    const webp=await exportAs('image/webp',quality).catch(()=>null)
    if(webp?.type==='image/webp')return webp
    const jpeg=await exportAs('image/jpeg',quality)
    if(jpeg?.type==='image/jpeg')return jpeg
    throw new Error('Не удалось сжать фото. Выберите изображение меньшего размера')
  }finally{canvas.width=canvas.height=1}
}

export async function uploadImage(image:HTMLImageElement,kind:MediaKind,crop?:Crop){
  const aspect=kind!=='photo'?1:crop?2:image.naturalWidth/image.naturalHeight
  const full=await encode(image,kind==='photo'?1920:768,aspect,crop||centered,.84)
  const thumb=await encode(image,480,aspect,crop||centered,.76)
  if(full.size>4194304||thumb.size>524288)throw new Error('После сжатия файл слишком большой')
  return (await mediaApi.upload(kind,full,thumb)).url
}
