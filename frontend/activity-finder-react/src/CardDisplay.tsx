// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {ImageIcon} from 'lucide-react'
import MediaImage from './MediaImage'
import {managedPhoto} from './api/endpoints'
import type {Card,Slot} from './api/types'
type Category={title:string,items:Record<string,string>}
export const categories:Record<string,Category>={
  sport:{title:'Спорт',items:{volleyball:'Волейбол',hockey:'Хоккей',football:'Футбол',yoga:'Йога',
    basketball:'Баскетбол',swimming:'Плавание',tennis:'Теннис',climbing:'Скалолазание'}},
  clubs:{title:'Кружки',items:{club:'Клубы',drawing:'Рисование',music:'Музыка',
    chess:'Шахматы',photography:'Фотография',ceramics:'Керамика',cooking:'Кулинария'}},
  excursion:{title:'Экскурсии',items:{walkingTour:'Пешеходные',historyTour:'Исторические',boatTour:'Водные'}},
  exhibition:{title:'Выставки',items:{photoShow:'Фотовыставки',modernArt:'Современное искусство',paintingShow:'Живопись'}},
  theater:{title:'Театры',items:{dramaPlay:'Драма',comedyPlay:'Комедия',puppetPlay:'Кукольные'}},
  masterclass:{title:'Мастер-классы',items:{potteryClass:'Гончарные',artClass:'Художественные',cookingClass:'Кулинарные'}},
  children:{title:'Для детей',items:{kidsSport:'Детский спорт',kidsArt:'Творческие студии',
    robotics:'Робототехника',kidsDance:'Танцы',earlyLearning:'Раннее развитие',kidsScience:'Наука и опыты'}}
}

export const names:Record<string,string>={}
for(const [id,{title,items}] of Object.entries(categories)){
  const other=id+'Other'
  items[other]='Другие'
  names[id]=title
  Object.assign(names,items)
  names[other]=title+' · Другие'
}
export const formats=['Регулярно','Разовое','Событие']
export const levels=['Начальный','Средний','Продвинутый']
export const districts=['Адмиралтейский','Василеостровский','Выборгский','Калининский','Кировский',
  'Колпинский','Красногвардейский','Красносельский','Кронштадтский','Курортный','Московский',
  'Невский','Петроградский','Петродворцовый','Приморский','Пушкинский','Фрунзенский','Центральный']
export const priceKinds:Record<string,string>={free:'Бесплатно',fixed:'Фиксированная',from:'От'}
export function Cover({card,demo=false,privateView=false}:{card:Card,demo?:boolean,privateView?:boolean}){
  const photo=card.photos?.[0]
  return photo&&((demo&&photo.startsWith('/sea-media/'))||managedPhoto(photo)||/^https?:\/\//i.test(photo))
    ?<MediaImage className="cover" url={photo} alt={card.title} thumb privateView={privateView}/>
    :<div className="emptyCover"><ImageIcon size={42}/></div>
}
export function price(c:Card){
  if(c.priceKind==='free')return 'Бесплатно'
  if(c.priceKind==='unknown'||!c.amount)return ''
  return (c.priceKind==='from'?'от ':'')+c.amount+' ₽ / '+(c.unit==='person'?'чел.':c.unit==='group'?'группа':'посещение')
}
export function time(s:Slot){
  const date=(v:string)=>v.slice(8,10)+'.'+v.slice(5,7)
  const hour=(v:string)=>v.slice(11,16)
  return date(s.start)+' · '+(s.mode==='open_window'?'Открыто ':s.mode==='timed_entry'?'Вход ':'')+hour(s.start)+'–'+
    (date(s.end)!==date(s.start)?date(s.end)+' ':'')+hour(s.end)+(s.last?' · Вход до '+hour(s.last):'')
}
