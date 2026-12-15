// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { api, qs } from './client'
import type {
  MediaKind, DraftPreview, CardAccess, CardDoc, Hit, Filters,
  ActivityDetail,
  ActivityFilter,
  ActivityListItem,
  PageResponse,
  TaxonomyResponse,
  TokenResponse,
  UserResponse,
} from './types'

export const authApi = {
  login: (body: { email: string; password: string }) => api.post<TokenResponse>('/api/v1/auth/login', body),
  register: (body: Record<string, unknown>) => api.post<UserResponse>('/api/v1/auth/register', body),
  logout: (refreshToken: string | null) => api.post<void>('/api/v1/auth/logout', { refreshToken }),
}

export const cardsApi = {
  map: (query:Filters) => api.get<Hit[]>('/api/v1/map'+qs(query)),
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
