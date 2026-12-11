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

export interface OrganizationResponse {
  id: number
  slug: string
  name: string
  type: string | null
  description: string | null
  address: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  email: string | null
  website: string | null
  logoUrl: string | null
  photos: string[] | null
  verified: boolean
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

export interface TokenResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface ScheduleResponse {
  id: number
  activityId: number
  type: 'RECURRING' | 'ONE_TIME'
  weekday: number | null
  date: string | null
  startTime: string
  endTime: string
  seatsTotal: number
  seatsAvailable: number
  active: boolean
}

export interface BookingResponse {
  id: number
  userId: number
  activityId: number
  activityTitle: string
  organizationId: number
  scheduleId: number | null
  scheduleStartTime: string | null
  status: string
  comment: string | null
  createdAt: string
}

export interface SearchResponse {
  activities: ActivityListItem[]
  organizations: OrganizationResponse[]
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
