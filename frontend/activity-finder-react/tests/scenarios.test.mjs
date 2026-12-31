// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
// Выполнить после npm run build. Chrome/Edge открывает сборку с локальной заменой API.
import {test,after,before} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync,existsSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const browser=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p))
const root=resolve('dist')
let server,origin
before(async()=>{
  mkdirSync(resolve('../../build'),{recursive:true})
  server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname
    if(path==='/wait'){setTimeout(()=>res.end('ok'),50);return}
    if(/^\/assets\/[\w.-]+$/.test(path)||path==='/sea-media/day.js'){
      res.setHeader('content-type',path.endsWith('.js')?'application/javascript':'text/css')
      res.end(readFileSync(path.startsWith('/assets/')?root+path:'../../src/main/resources/static'+path));return
    }
    res.setHeader('content-type','text/html; charset=utf-8')
    res.setHeader('content-security-policy',"default-src 'self' 'unsafe-inline' data: blob:; frame-src 'none'")
    res.end(readFileSync(root+'/index.html','utf8').replace('<head>','<head><script>('+scenario.toString()+')()</script>'))
  })
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  origin='http://127.0.0.1:'+server.address().port
})
after(()=>server.close())

function scenario(){
  const url=location.pathname
  if(url!=='/'&&url!=='/support')localStorage.setItem('zanatiymore.access','test')
  const venue={id:'a',city:'Санкт-Петербург',address:'Невский проспект, 10',lat:59.9386,lon:30.324,confirmed:true}
  const card={title:'Пробный матч',organizer:'Спорт',category:'volleyball',photos:[],venues:[venue],rules:[],changes:[],contact:''}
  const slots=[8,9,10].map((n,i)=>({id:'s'+i,venue:'a',mode:'fixed_start',start:'2030-01-01T'+String(n).padStart(2,'0')+':00',end:'2030-01-01T'+String(n+1).padStart(2,'0')+':00'}))
  const doc={slug:'match',published:true,version:1,card,profileId:1}
  const log=[]
  const book=['?address','?point'].includes(location.search)?[]:[venue]
  const realFetch=window.fetch.bind(window)
  window.fetch=async(path,options={})=>{
    const route=path.split('?')[0].replace('/api/v1/','')
    const body=options.body&&typeof options.body==='string'?JSON.parse(options.body):null
    log.push({route,path,body,upload:options.body instanceof FormData?options.body.get('full')?.type:null})
    if(route==='addresses'&&options.method==='POST')book.push(body)
    const data={'media/photo':{url:'/api/v1/media/11111111-2222-3333-4444-555555555555'},map:[{slug:'match',card,venue,slots}],cards:[doc],addresses:book,
      'addresses/streets':[{city:venue.city,street:'Невский проспект',house:'',lat:null,lon:null}],
      'addresses/find':[{city:venue.city,street:'Невский проспект',house:'10',...(location.search==='?address'&&!path.includes('resolve=true')?{lat:null,lon:null}:{lat:venue.lat,lon:venue.lon})}],
      'users/me':{id:7,role:'ADMIN',email:'test@example.org'},'users/me/avatar':{url:''},
      'cards/save':body,'cards/match/owners':{canManage:true,team:[{role:'Владелец',email:'test@example.org',id:7}],coowners:[]},
      admin:{users:9,organizers:4,views:20,visits:10,events:[{kind:'search',label:'хоккей',hits:3}]},
      'admin/comments':[{id:1,body:'Текст отзыва',name:'Спорт'}],
      'profiles/1':{id:1,name:'Спорт',cards:[{slug:'match',title:card.title}],comments:[]}}
    return new Response(JSON.stringify(data[route]||{}))
  }
  const wait=()=>new Promise(ok=>setTimeout(ok,80))
  const one=s=>document.querySelector(s)
  const check=(v,name)=>{if(!v)throw Error(name)}
  function button(text){
    const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===text&&!x.disabled)
    check(b,'Нет кнопки '+text);b.click()
  }
  function change(el,value){
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value)
    el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))
  }
  addEventListener('load',async()=>{
    try{
      for(let i=0;i<6;i++)await wait()
      if(url==='/'){
        const requests=log.filter(x=>x.route==='map')
        check(requests.length&&requests.every(x=>{
          const coords=new URL(x.path,location.href).searchParams.get('bounds')?.split(',').map(Number)
          return coords?.length===4&&coords[0]<coords[2]&&coords[1]<coords[3]
        }),'Границы видимой области')
        const pin=one('.mapMarker')
        check(pin?.querySelector('svg path'),'Значок метки')
        const r=pin.getBoundingClientRect()
        check(pin.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'Метка перекрыта')
        pin.click();await wait()
        check(one('.preview .row a.active')?.href.endsWith('/match?session=s0'),'Ссылка на сеанс')
        check(one('.preview .intro strong')?.textContent==='Спорт'&&!one('.preview sea-day'),'Прежнее превью')
        one('.preview .close').click();await wait()
        if(innerWidth>800){
          one('[title="Приблизить"]').click()
          await new Promise(ok=>setTimeout(ok,450))
          const span=x=>{
            const b=new URL(x.path,location.href).searchParams.get('bounds').split(',').map(Number)
            return b[3]-b[1]
          }
          check(span(log.filter(x=>x.route==='map').at(-1))<span(requests.at(-1)),'Новые границы после приближения')
          const menu=one('.side .catalog')
          const top=menu.querySelector('.allCategories').getBoundingClientRect()
          const sections=menu.querySelector('[aria-label="Категории"]').getBoundingClientRect()
          const topics=menu.querySelector('[aria-label="Спорт"]').getBoundingClientRect()
          check(top.bottom<=sections.top&&top.width>=sections.width+topics.width-1,'Все категории над колонками')
          check(sections.width>0&&topics.width>0&&sections.right<=topics.left+1&&Math.abs(sections.top-topics.top)<1,'Разделы слева, подкатегории справа')
          button('Спорт');await wait()
          check(one('.catalog [aria-label="Спорт"]')?.textContent.includes('Волейбол'),'Спорт')
          button('Кружки');await wait()
          check(one('.catalog [aria-label="Кружки"]')?.textContent.includes('Рисование'),'Кружки')
          button('Кружки');await wait()
          check(one('.side .catalog [aria-label="Кружки"]')?.offsetWidth,'Повторное нажатие не скрывает подкатегории')
          change(one('.filters select'),'custom')
        }else change(one('.phoneBar select'),'custom')
        await wait()
        check([...document.querySelectorAll('[type=datetime-local]')].filter(el=>el.offsetWidth).length===2,'Даты и время')
      }
      if(url==='/editor'&&location.hash.startsWith('#invite')){
        button('Принять приглашение администратора организации');await wait()
        check(log.some(x=>x.route==='invitations/accept'&&x.body.token==='test'),'Подтверждение приглашения')
        check(!location.hash,'Ссылка очищена')
      }else if(url==='/editor'&&location.search==='?photo'){
        const source=document.createElement('canvas')
        const jpeg=await new Promise(ok=>source.toBlob(ok,'image/jpeg'))
        // Emulate a browser that falls back to PNG for unsupported WebP.
        HTMLCanvasElement.prototype.toBlob=function(cb,type,q){
          const mime=type==='image/webp'?'image/png':type
          const bytes=atob(this.toDataURL(mime,q).split(',')[1])
          cb(new Blob([Uint8Array.from(bytes,c=>c.charCodeAt(0))],{type:mime}))
        }
        const file=one('#pane4 input[type=file]')
        const files=new DataTransfer()
        files.items.add(new File([jpeg],'phone.jpg',{type:'image/jpeg'}))
        file.files=files.files
        file.dispatchEvent(new Event('change',{bubbles:true}))
        for(let i=0;i<15&&!log.some(x=>x.upload);i++)await realFetch('/wait')
        check(log.some(x=>x.upload==='image/jpeg'),'Резервный JPEG')
        await wait();button('Сохранить черновик');await wait()
        check(log.some(x=>x.route==='cards/save'&&x.body.card.photos.length===1),'Фото привязано к черновику')
      }else if(url==='/editor'&&location.search==='?point'){
        button('Добавить адрес');await wait()
        one('#addressBook .houseInput button[aria-pressed=false]').click();await wait()
        const layer=one('#addressBook .widgetDrag')
        check(layer,'Карта для выбора дома')
        const rect=layer.getBoundingClientRect()
        // Synthetic pointer events do not own a native pointer capture.
        layer.setPointerCapture=()=>{}
        for(const type of ['pointerdown','pointerup'])
          layer.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,button:0,
            clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}))
        await wait()
        const params=new URL(log.find(x=>x.route==='addresses/find').path,location.href).searchParams
        check(Number(params.get('lat'))>59&&Number(params.get('lon'))>30,'Координаты точки')
        check(one('#addressBook .houseInput p')?.textContent.includes(venue.address),'Адрес выбранного дома')
        button('Сохранить адрес');await wait()
        check(book.length===1&&book[0].confirmed&&book[0].lat===venue.lat&&book[0].lon===venue.lon,'Координаты сохранены')
      }else if(url==='/editor'&&location.search==='?address'){
        button('Добавить адрес');await wait()
        check(one('#addressBook').open&&one('#addressBook h3')===document.activeElement,'Переход к форме адреса')
        const fields=document.querySelectorAll('#addressBook .fields input')
        change(fields[0],'Нев');await new Promise(ok=>setTimeout(ok,600))
        one('#addressBook [role=group] button.wide').click();await wait()
        check(fields[0].value==='Невский проспект'&&!fields[1].value,'Автозаполнение улицы')
        change(fields[1],'10');await new Promise(ok=>setTimeout(ok,600))
        one('#addressBook button.wide').click();await wait()
        button('Сохранить адрес');await wait()
        check(log.some(x=>x.route==='addresses/find'&&x.path.includes('resolve=true')),'Уточнение координат')
        check(book.length===1&&book[0].confirmed&&book[0].address===venue.address,'Справочник')
        check(!log.some(x=>x.route==='cards/save')&&one('#addressBook .fields input').value==='','Адрес без создания карточки')
        button('Добавить расписание');await wait()
        check(one('.planner .fields select').textContent.includes(venue.address),'Адрес для расписания')
        change(one('#pane2 select'),book[0].id);await wait()
        check(one('#pane2 .houseInput p')?.textContent.includes(venue.address),'Адрес из справочника в карточке')
      }else if(url==='/editor'){
        button('Мои опубликованные занятия');await wait()
        button(card.title);await wait()
        check(one('.owners')?.textContent.includes('Владелец'),'Команда')
        check(!document.body.textContent.includes('Широта'),'Координаты скрыты')
        button('Добавить расписание');await wait()
        change(one('.planner .fields select'),'a');await wait()
        const times=document.querySelectorAll('.planner input[type=time]')
        change(times[0],'10:00');await wait();change(times[1],'11:00');await wait()
        button('Добавить в черновик');await wait()
        check(log.some(x=>x.route==='cards/save'&&x.body.card.rules[0].venue==='a')&&!log.some(x=>x.route==='cards/publish'),'Быстрое сохранение')
        button('Добавить новое занятие');await wait()
        const inputs=document.querySelectorAll('#pane2 .houseInput .fields input')
        change(inputs[0],'Невский проспект');await wait();change(inputs[1],'10');await wait()
        one('#pane2 .houseInput button:not([aria-pressed])').click();await wait()
        one('#pane2 .houseInput button.wide').click();await wait()
        check(one('#pane2 .houseMap')&&one('#pane2 .houseInput p').textContent.includes(venue.address),'Выбор дома')
      }
      if(url==='/support'||url==='/profile'){
        change(one('textarea'),'Спасибо');await wait()
        one('form').requestSubmit();await wait()
        check(log.some(x=>x.route===(url==='/support'?'support':'profiles/1/comments')&&x.body.body==='Спасибо'),'Отправка')
      }
      if(url==='/admin'){
        check(document.body.textContent.includes('хоккей'),'Метрики')
        window.confirm=()=>true
        button('Удалить комментарий');await wait()
        check(!document.body.textContent.includes('Текст отзыва')&&log.some(x=>x.route==='admin/comments/1'),'Модерация')
      }
      check(document.documentElement.scrollWidth<=innerWidth+2,'Горизонтальная прокрутка')
      document.title='PASS'
    }catch(e){document.title='FAIL '+e.message}
  })
}

for(const [name,path,width] of [
  ['Карта, метка, превью и фильтры','/',1366],
  ['Телефон, метка, панель дат','/',390],
  ['Редактор, команда, плюс, дом','/editor',390],
  ['Личный справочник на телефоне','/editor?address',390],
  ['Личный справочник на компьютере','/editor?address',1366],
  ['Выбор дома на карте телефона','/editor?point',390],
  ['Выбор дома на карте компьютера','/editor?point',1366],
  ['Приглашение администратора','/editor#invite=test',390],
  ['Телефон без экспорта WebP, привязка JPEG к черновику','/editor?photo',390],
  ['Обращение гостя','/support',390],
  ['Комментарий после входа','/profile?id=1',390],
  ['Посещения, поиск, модерация','/admin',1366]
]){
  test(name,{skip:browser?false:'Укажите CHROME_PATH'},async()=>{
    const dir=mkdtempSync(resolve('../../build/browser-test-'))
    try{
      const {stdout}=await promisify(execFile)(browser,['--headless','--disable-gpu','--disable-background-networking',
        '--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'--window-size='+width+',900',
        '--virtual-time-budget=4400','--dump-dom',origin+path],{timeout:25000,maxBuffer:4000000,windowsHide:true})
      assert.equal(stdout.match(/<title>(.*?)<\/title>/)?.[1],'PASS')
    }finally{
      if(dir.startsWith(join(resolve('../../build'),'browser-test-')))rmSync(dir,{recursive:true,force:true,maxRetries:3})
    }
  })
}
