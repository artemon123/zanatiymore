// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'

const chrome=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p))
if(!chrome) throw Error('Укажите CHROME_PATH')
const out=resolve('../../build/visual-current')
mkdirSync(out,{recursive:true})
const html=readFileSync('dist/index.html','utf8').replace('<head>','<head><style>iframe.widget{visibility:hidden!important}*{transition:none!important;animation:none!important;caret-color:transparent!important}</style>')
const venue={id:'a',city:'Санкт-Петербург',address:'Невский проспект, 10',lat:59.9386,lon:30.324,confirmed:true}
const card={title:'Волейбол для начинающих',organizer:'Спорт',category:'volleyball',photos:['/sea-media/volleyball.jpg'],venues:[venue],rules:[],changes:[],contact:''}
const slots=[{id:'s',venue:'a',mode:'fixed_start',start:'2030-01-01T18:00',end:'2030-01-01T19:00'}]
let empty=false
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  if(path==='/'){
    res.setHeader('content-type','text/html; charset=utf-8')
    res.setHeader('content-security-policy',"default-src 'self' 'unsafe-inline' data: blob:; frame-src 'none'")
    return res.end(html)
  }
  if(path.startsWith('/api/')){
    res.setHeader('content-type','application/json')
    return res.end(JSON.stringify(path==='/api/v1/map'?(empty?[]:[{slug:'demo-volleyball',card,venue,slots}]):{}))
  }
  const asset=path.match(/^\/(assets|sea-media)\/[\w.-]+\.(js|css|svg|jpg)$/)
  if(asset){
    const file=(asset[1]==='assets'?'dist':'../../src/main/resources/static')+path
    if(existsSync(file)){
      res.setHeader('content-type',({js:'application/javascript',css:'text/css',svg:'image/svg+xml',jpg:'image/jpeg'})[asset[2]])
      return res.end(readFileSync(file))
    }
  }
  res.writeHead(404).end()
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const profile=mkdtempSync(join(out,'profile-'))
const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--no-first-run',
  '--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
const exited=once(child,'exit')
async function until(fn,label){
  for(let i=0;i<100;i++){
    const value=await fn()
    if(value)return value
    await delay(100)
  }
  throw Error('Нет ответа: '+label)
}
async function connect(){
  const file=join(profile,'DevToolsActivePort')
  const port=await until(()=>existsSync(file)&&readFileSync(file,'utf8').split('\n')[0],'Chrome')
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
  await once(ws,'open')
  const pending=new Map()
  let seq=0
  ws.onmessage=({data})=>{
    const {id,result,error}=JSON.parse(data)
    pending.get(id)?.(result,error)
    pending.delete(id)
  }
  return (method,params={})=>new Promise((ok,fail)=>{
    const id=++seq
    const timeout=setTimeout(()=>fail(Error(method)),10000)
    pending.set(id,(result,error)=>{
      clearTimeout(timeout)
      if(error)fail(Error(error.message))
      else ok(result)
    })
    ws.send(JSON.stringify({id,method,params}))
  })
}

let send
// Сглаживание иконок Chrome может менять несколько пикселей между запусками.
async function pixelDiff(a,b){
  async function pixels(src){
    const img=new Image()
    img.src='data:image/png;base64,'+src
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return {width:img.width,data:ctx.getImageData(0,0,img.width,img.height).data}
  }
  const left=await pixels(a),right=await pixels(b)
  if(left.width!==right.width||left.data.length!==right.data.length)return 'размер'
  let count=0
  for(let i=0;i<left.data.length;i+=4){
    for(let k=i;k<i+4;k++)if(left.data[k]!==right.data[k]){count++;break}
  }
  return count
}
const remaining=new Set(Object.keys(JSON.parse(readFileSync('../../docs/ui/manifest.json','utf8'))).filter(k=>k.endsWith('.png')))
try{
  send=await connect()
  console.log((await send('Browser.getVersion')).product)
  async function run(expression){
    const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(exceptionDetails)throw Error(result.description||expression)
    return result.value
  }
  const element=selector=>'document.querySelector('+JSON.stringify(selector)+')'
  const click=selector=>run(element(selector)+'.click()')
  for(const [width,height] of [[1920,1080],[1366,768],[390,844],[360,800]]){
    empty=false
    const mobile=width<600
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
    await send('Storage.clearDataForOrigin',{origin,storageTypes:'all'})
    await send('Page.navigate',{url:origin+'/?visual='+width})
    await until(()=>run('location.search==="?visual='+width+'" && document.readyState==="complete" && !!document.querySelector(".mapMarker")'),'карта')
    await run('document.fonts.ready.then(()=>true)')
    async function shot(name,selector){
      await run('Promise.all([...document.images].map(img=>img.decode())).then(()=>true)')
      await run('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
      const box=selector?await run('('+element(selector)+')?.getBoundingClientRect().toJSON()'):{width,height,x:0,y:0,right:width,bottom:height}
      if(!box?.width||!box.height||box.x< -1||box.y< -1||box.right>width+1||box.bottom>height+1)
        throw Error(selector+' '+JSON.stringify(box))
      const x=Math.max(0,Math.floor(box.x)),y=Math.max(0,Math.floor(box.y))
      const clip={x,y,width:Math.min(width,Math.ceil(box.right))-x,height:Math.min(height,Math.ceil(box.bottom))-y,scale:1}
      const {data}=await send('Page.captureScreenshot',{format:'png',clip})
      const file=name+'-'+width+'.png'
      const png=Buffer.from(data,'base64')
      writeFileSync(join(out,file),png)
      const reference=resolve('../../docs/ui',file)
      const expected=existsSync(reference)&&readFileSync(reference)
      const diff=!expected?'нет файла':png.equals(expected)?0:await run('('+pixelDiff.toString()+')("'+data+'","'+expected.toString('base64')+'")')
      if(diff)console.log(file,'разница',diff)
      if(!remaining.delete(file)||typeof diff!=='number'||diff>16){
        console.error('Нет эталона или отличается '+file)
        process.exitCode=1
      }
    }
    await until(()=>run('!!document.querySelector(".widget")'),'подложка карты')
    await shot('home')
    await click('.results>button')
    await shot('results')
    await click('.results>button')
    await click('.mapMarker')
    await until(()=>run('document.querySelector(".preview img")?.naturalWidth'),'фото')
    await shot('activity')
    if(mobile)await click('.saveHeart')
    else await shot('preview','.preview')
    await click('.preview .close')
    if(mobile){
      await shot('nav','.dock')
      await shot('phone','.phoneBar')
      for(const [name,button,ready] of [
        ['favorites','.dock button:nth-child(4)','.phoneList'],
        ['schedule','.dock button:nth-child(5)','.phoneList'],
        ['quick','.filterKey','.quickPanel']
      ]){
        await click(button)
        await until(()=>run('!!document.querySelector("'+ready+'") && !document.querySelector(".sheet button.wide:disabled")'),name)
        await shot(name)
        await click('.sheetHeading button')
      }
      await click('.dock button:nth-child(2)')
      await until(()=>run('!!document.querySelector(".sheet-search button.wide:enabled")'),'поиск')
      await shot('search')
    }else{
      await shot('header','.finderHeader')
      await shot('filters','.workspace .filters')
      await click('.advancedToggle')
      await shot('advanced')
      await click('.advancedToggle')
    }
    const menu=mobile?'.searchBody .catalog':'.side .catalog'
    await shot('menu',menu)
    await click(menu+' [aria-label="Категории"] button:nth-child(2)')
    await shot('section',menu)
    await run('sessionStorage.clear();localStorage.setItem("zanatiymore.access","demo")')
    empty=true
    await send('Page.navigate',{url:origin+'/?empty='+width})
    await until(()=>run('location.search==="?empty='+width+'" && !!document.querySelector(".notice") && !!document.querySelector(".widget") && document.querySelector(".notice").innerText.includes("Ничего")'),'нет результатов')
    await shot('empty')
    console.log(width,height)
  }
  if(remaining.size)throw Error('Не сняты '+[...remaining].join(', '))
}finally{
  server.close()
  await send?.('Browser.close').catch(()=>{})
  await Promise.race([exited,delay(1500)])
  if(child.exitCode===null){child.kill();await exited}
  if(profile.startsWith(join(out,'profile-')))rmSync(profile,{recursive:true,force:true,maxRetries:4})
}
