// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import {Baby,Palette,GraduationCap,UsersRound} from 'lucide-react'
import TopicIcon from './TopicIcon'

export function SectionIcon({id}:{id:string}){
  if(id==='sport')return <>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="17.5" cy="4" r="2"/>
      <path d="m5 10 5-4 5 2-4 6 4 2-1 6M2 19h5l4-5M15 8l2 4 5-3"/>
    </svg>
  </>
  if(id==='clubs')return <Palette/>
  if(id==='children')return <><UsersRound className="desktop"/><Baby className="mobile"/></>
  if(id==='masterclass')return <><GraduationCap className="desktop"/><span className="mobile"><TopicIcon category={id}/></span></>
  return <TopicIcon category={id}/>
}
