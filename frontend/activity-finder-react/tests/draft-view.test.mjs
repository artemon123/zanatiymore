// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {after, before, test} from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

let server, DraftView
before(async()=>{
  server=await createServer({configFile:false,esbuild:{jsx:'automatic'},
    server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  DraftView=(await server.ssrLoadModule('/src/DraftView.tsx')).default
})
after(async()=>server?.close())

const empty={title:'',organizer:'',description:'',category:'',contact:'',format:'Регулярно',
  age:null,priceKind:'unknown',level:'',photos:[],venues:[],rules:[],changes:[]}
function render(card,preview={}){
  return renderToStaticMarkup(createElement(DraftView,{card:{...empty,...card},
    preview:{slots:[],scheduleError:'',...preview},close(){}}))
}

test('Пустой черновик показывает подсказки и кнопку закрытия',()=>{
  const html=render({})
  assert.match(html,/<dialog/)
  assert.doesNotMatch(html,/<iframe/)
  for(const label of ['Закрыть','Занятие без названия','Перед публикацией','Фото пока нет','Уточнить расписание'])
    assert.ok(html.includes(label),label)
})

test('Ошибка незавершённого расписания не скрывает заполненные поля',()=>{
  const html=render({title:'Чай & книги',description:'<пример>',photos:['неверная ссылка']},
    {scheduleError:'Проверьте даты и время расписания'})
  assert.match(html,/Чай &amp; книги/)
  assert.match(html,/&lt;пример&gt;/)
  assert.match(html,/Проверьте даты и время расписания/)
  assert.match(html,/проверьте ссылки на фото/)
})

test('Заполненная карточка использует сеансы и площадки из черновика',()=>{
  const card={title:'Вечер музыки',category:'music',organizer:'Студия',description:'Концерт',
    contact:'https://example.org',photos:['https://example.org/cover.jpg'],age:0,priceKind:'free',
    venues:[{id:'one',address:'Первый зал',city:'СПб',lat:59,lon:30,confirmed:true}]}
  const html=render(card,{slots:[{id:'a',mode:'fixed_start',venue:'one',
    start:'2027-01-03T17:00:00',end:'2027-01-03T18:30:00'}]})
  for(const label of ['Музыка','0+','Бесплатно','cover.jpg','Первый зал','17:00–18:30','Связаться'])
    assert.ok(html.includes(label),label)
  assert.doesNotMatch(html,/Перед публикацией/)
})

test('Обрезка сохраняет пропорции и не выходит за края исходника',async()=>{
  const {sourceRect,centered}=await server.ssrLoadModule('/src/media.ts')
  assert.deepEqual(sourceRect(1200,900,2,centered),{x:0,y:150,w:1200,h:600})
  assert.deepEqual(sourceRect(900,1200,1,centered),{x:0,y:150,w:900,h:900})
  assert.deepEqual(sourceRect(800,1200,2,{zoom:2,x:100,y:100}),{x:400,y:1000,w:400,h:200})
})

test('Карта использует миниатюру, приватный просмотр не вставляет адрес файла без токена',async()=>{
  const {Cover}=await server.ssrLoadModule('/src/CardDisplay.tsx')
  const url='/api/v1/media/00000000-0000-0000-0000-000000000001'
  const card={...empty,photos:[url]}
  assert.ok(renderToStaticMarkup(createElement(Cover,{card})).includes(url+'/thumb'))
  assert.ok(!render(card).includes(url))
  assert.doesNotMatch(render(card),/проверьте ссылки на фото/)
})
