// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { api, qs } from './client'
import type {
  Remark, PublicProfile, Metrics, MediaKind, DraftPreview, CardAccess, CardDoc, Venue, Hit, Filters,
  ActivityDetail,
  VisitorCount,
  ActivityFilter,
  ActivityListItem,
  PageResponse,
  TaxonomyResponse,
  TokenResponse,
  UserResponse,
} from './types'

export const registerVisit = () => api.post<VisitorCount>('/api/v1/visitors')

export const authApi = {
  login: (body: { email: string; password: string }) => api.post<TokenResponse>('/api/v1/auth/login', body),
  register: (body: Record<string, unknown>) => api.post<UserResponse>('/api/v1/auth/register', body),
  logout: (refreshToken: string | null) => api.post<void>('/api/v1/auth/logout', { refreshToken }),
}

export const cardsApi = {
  map: (query:Filters & {bounds?:string,slugs?:string[]}) => api.get<Hit[]>('/api/v1/map'+qs(query)),
  owners: (slug:string) => api.get<CardAccess>('/api/v1/cards/'+slug+'/owners'),
  addOwner: (slug:string,email:string) => api.post<CardAccess>('/api/v1/cards/'+slug+'/owners',{email}),
  removeOwner: (slug:string,id:number) => api.delete<CardAccess>('/api/v1/cards/'+slug+'/owners/'+id),
  mine: () => api.get<CardDoc[]>('/api/v1/cards'),
  save: (doc:CardDoc,action:string) => api.post<CardDoc>('/api/v1/cards/'+action,doc),
  preview: (slug:string) => api.get<DraftPreview>('/api/v1/cards/'+slug+'/preview'),
}

export const managedPhoto=(url:string)=>/^\/api\/v1\/media\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(url)
export const mediaApi={
  upload:(kind:MediaKind,full:Blob,thumb:Blob)=>{
    const data=new FormData()
    data.append('full',full,'image.webp')
    data.append('thumb',thumb,'thumb.webp')
    return api.upload<{url:string}>('/api/v1/media/'+kind,data)
  },
  read:(url:string,thumb=false)=>{
    if(!managedPhoto(url))throw new Error('Неверный адрес фотографии')
    return api.blob(url+(thumb?'/thumb':''))
  },
  avatar:()=>api.get<{url:string}>('/api/v1/users/me/avatar'),
  clearAvatar:()=>api.delete<void>('/api/v1/users/me/avatar'),
}

export const categoriesApi = {
  list: () => api.get<TaxonomyResponse[]>('/api/v1/categories'),
}

export const activitiesApi = {
  list: (f: ActivityFilter) => api.get<PageResponse<ActivityListItem>>(`/api/v1/activities${qs(f)}`),
  get: (id: number) => api.get<ActivityDetail>(`/api/v1/activities/${id}`),
}

export const favoritesApi = {
  list: () => api.get<ActivityListItem[]>('/api/v1/favorites'),
  add: (activityId: number) => api.post<void>(`/api/v1/favorites/${activityId}`),
  remove: (activityId: number) => api.delete<void>(`/api/v1/favorites/${activityId}`),
}

export const usersApi = {
  update: (profile:Pick<UserResponse,'firstName'|'lastName'|'phone'>) => api.patch<UserResponse>('/api/v1/users/me',profile),
  me: () => api.get<UserResponse>('/api/v1/users/me'),
}

export type House={city:string,street:string,house:string,lat:number|null,lon:number|null}
export const addresses={
  list:()=>api.get<Venue[]>('/api/v1/addresses'),
  save:(v:Venue)=>api.post<Venue[]>('/api/v1/addresses',v),
  remove:(id:string)=>api.delete<Venue[]>('/api/v1/addresses/'+id),
  streets:(text:string)=>api.get<House[]>('/api/v1/addresses/streets'+qs({text})),
  find:(query:{text:string,resolve?:boolean}|{lat:number,lon:number})=>api.get<House[]>('/api/v1/addresses/find'+qs(query))
}
export const community={
  accept:(token:string)=>api.post<void>('/api/v1/invitations/accept',{token}),
  feedback:(body:string,email:string)=>api.post<void>('/api/v1/support',{body,email}),
  profile:(id:number)=>api.get<PublicProfile>('/api/v1/profiles/'+id),
  comment:(id:number,body:string)=>api.post<void>('/api/v1/profiles/'+id+'/comments',{body}),
  stats:()=>api.get<Metrics>('/api/v1/admin'),
  comments:(before?:number)=>api.get<Remark[]>('/api/v1/admin/comments'+qs({before})),
  remove:(id:number)=>api.delete<void>('/api/v1/admin/comments/'+id)
}
export function track(kind:string,label:string){
  fetch('/api/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({kind,label}),keepalive:true}).catch(()=>{})
}
