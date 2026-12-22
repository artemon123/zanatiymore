// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
export interface VisitorCount {
  total: number
}

export interface TaxonomyResponse {
  id: number
  name: string
  slug: string
  icon: string | null
  type: 'CATEGORY' | 'TAG'
  parentId: number | null
  sortOrder: number | null
}

export interface AgeDto {
  minAge: number | null
  adultOnly: boolean
}

export interface PriceDto {
  from: number | null
  currency: string
  unit: string | null
  free: boolean
}

export interface ScheduleSlot {
  id: number
  type: 'RECURRING' | 'ONE_TIME'
  weekday: number | null
  date: string | null
  startTime: string
  endTime: string
  seatsTotal: number
  seatsAvailable: number
}

export interface ActivityListItem {
  id: number
  organizationId: number
  organizationSlug: string
  organizationName: string
  title: string
  type: string | null
  address: string | null
  city: string | null
  lat: number | null
  lng: number | null
  taxonomies: TaxonomyResponse[]
  primaryCategory: string | null
  age: AgeDto
  price: PriceDto
  distanceKm: number | null
  times: string[]
  schedule: ScheduleSlot[]
  seatsAvailable: number
  color: string | null
}

export interface ActivityDetail extends ActivityListItem {
  description: string | null
  hasTrial: boolean
  allowsSingle: boolean
  canComeAlone: boolean
  status: string
}

export interface PageResponse<T> {
  items: T[]
  page: number
  size: number
  total: number
  totalPages: number
}

export interface UserResponse {
  id: number
  email: string
  role: 'USER' | 'ORGANIZER' | 'ADMIN'
  firstName: string | null
  lastName: string | null
  phone: string | null
}

export type Venue = {id:string,city:string,district?:string|null,address:string,lat:number|null,lon:number|null,confirmed:boolean}
export type Rule = {id:string,venue:string,mode:string,date:string,through:string,days:number[],start:string,end:string,overnight:boolean,last:string}
export type Change = {source:string,replacement:Rule|null}
export type Card = {
  title:string,organizer:string,category:string,format:string,description:string,age:number|null,level:string,
  priceKind:string,amount:number|null,unit:string,contact:string,logo?:string|null,photos:string[],venues:Venue[],rules:Rule[],changes:Change[]
}
export type CardDoc = {slug:string,version:number,published:boolean,card:Card,profileId?:number|null}
export type Slot = {id:string,venue:string,mode:string,start:string,end:string,last:string|null}
export type Hit = {slug:string,card:Card,venue:Venue,distance:number|null,slots:Slot[],timeline?:Slot[]}
export type Filters = {
  categories:string[],lat?:number,lon?:number,radius?:number,from?:string,until?:string,
  age?:number,priceKind?:string,format?:string,level?:string,maxPrice?:number,preset?:string
  text?:string,district?:string,timeFrom?:string,timeTo?:string,city?:string,
  mode?:string,unit?:string,sort?:string,direction?:string
}

export interface TokenResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface ActivityFilter {
  categoryIds?: number[]
  tagId?: number
  q?: string
  city?: string
  age?: string
  priceMin?: number
  priceMax?: number
  freeOnly?: boolean
  hasTrial?: boolean
  allowsSingle?: boolean
  hasSeats?: boolean
  when?: string
  timeFrom?: string
  timeTo?: string
  lat?: number
  lng?: number
  radiusKm?: number
  sort?: string
  page?: number
  size?: number
}
export type CardAccess={canManage:boolean,team:{id:number,email:string,name:string,phone:string|null,role:string}[],coowners:{id:number,email:string}[]}
export type DraftPreview={version:number,slots:Slot[],scheduleError:string,html:string}
export type MediaKind='avatar'|'photo'|'logo'
export type Remark={id:number,body:string,name:string,created:string}
export type PublicProfile={id:number,name:string,cards:{slug:string,title:string}[],comments:Remark[]}
export type Metrics={users:number,organizers:number,profiles:number,published:number,views:number,visits:number,
  events:{kind:string,label:string,hits:number}[]}
