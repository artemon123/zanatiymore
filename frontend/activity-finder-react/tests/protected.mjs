// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const src=file=>readFileSync('src/'+file,'utf8').replace(/\r\n/g,'\n')
function block(file,start,end){
  const text=src(file)
  const from=text.indexOf(start),to=text.indexOf(end,from+start.length)
  if(from<0||to<0||text.lastIndexOf(start)!==from)throw Error('Проверьте границы блока в '+file+' '+start)
  return text.slice(from,to)
}
const parts={
  'SeaApp.tsx / поиск':block('SeaApp.tsx','const legacyEvents=','export default function SeaApp()'),
  'SeaApp.tsx / шапка':block('SeaApp.tsx','  return <><header','</header>'),
  'finder.css / главная':block('finder.css','\n.finder,.finderHeader{','.houseMap{height:'),
  'sea.css / основа':block('sea.css','*{box-sizing:border-box}', '.login{max-width:'),
  'sea.css / адаптивность':block('sea.css','@media(max-width:1050px){','.login .wide+.wide'),
  'sea.css / узкий экран':block('sea.css','@media(max-width:420px){','.login summary{')
}
for(const file of ['main.tsx','SectionIcon.tsx','TopicIcon.tsx','MobileFinder.tsx','Places.tsx','SearchFilters.tsx','CardDisplay.tsx','MediaImage.tsx']){
  parts[file]=src(file)
}
const media='../../src/main/resources/static/sea-media/'
parts['brand.svg']=readFileSync(media+'brand.svg','utf8').replace(/\r\n/g,'\n')
parts['evening.jpg']=readFileSync(media+'evening.jpg')
const common=['home','menu','section','activity','results','empty']
for(const width of [1920,1366,390,360]){
  const extra=width>800?['advanced','filters','header','preview']:['phone','nav','quick','search','favorites','schedule']
  for(const name of [...common,...extra]){
    const file=name+'-'+width+'.png'
    parts[file]=readFileSync('../../docs/ui/'+file)
  }
}
const actual=Object.fromEntries(Object.entries(parts).map(([key,value])=>[key,createHash('sha256').update(value).digest('hex')]))
if(process.argv.includes('--print')){
  console.log(JSON.stringify(actual,null,2))
}else{
  const expected=JSON.parse(readFileSync('../../docs/ui/manifest.json','utf8'))
  const changed=[...new Set([...Object.keys(expected),...Object.keys(actual)])].filter(k=>expected[k]!==actual[k])
  if(changed.length)throw Error('Изменена защищённая главная страница (см. PROTECTED.md)\n'+changed.join('\n'))
  console.log('Главная страница — проверены исходники, ресурсы и 44 эталона.')
}
