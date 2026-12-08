import { api, qs } from './client'
import type {
  ActivityDetail,
  ActivityFilter,
  ActivityListItem,
  BookingResponse,
  OrganizationResponse,
  PageResponse,
  ScheduleResponse,
  SearchResponse,
  TaxonomyResponse,
  TokenResponse,
  UserResponse,
} from './types'

export const authApi = {
  register: (body: Record<string, unknown>) => api.post<UserResponse>('/api/v1/auth/register', body),
  login: (body: { email: string; password: string }) => api.post<TokenResponse>('/api/v1/auth/login', body),
  logout: (refreshToken: string | null) => api.post<void>('/api/v1/auth/logout', { refreshToken }),
}

export const categoriesApi = {
  list: () => api.get<TaxonomyResponse[]>('/api/v1/categories'),
  taxonomies: (params?: { type?: string; parentId?: number }) =>
    api.get<TaxonomyResponse[]>(`/api/v1/taxonomies${qs(params ?? {})}`),
}

export const activitiesApi = {
  list: (f: ActivityFilter) => api.get<PageResponse<ActivityListItem>>(`/api/v1/activities${qs(f)}`),
  get: (id: number) => api.get<ActivityDetail>(`/api/v1/activities/${id}`),
  schedule: (id: number) => api.get<ScheduleResponse[]>(`/api/v1/activities/${id}/schedule`),
  create: (body: unknown) => api.post<ActivityDetail>('/api/v1/activities', body),
  update: (id: number, body: unknown) => api.patch<ActivityDetail>(`/api/v1/activities/${id}`, body),
  remove: (id: number) => api.delete<void>(`/api/v1/activities/${id}`),
}

export const organizationsApi = {
  list: (page = 0, size = 20) =>
    api.get<PageResponse<OrganizationResponse>>(`/api/v1/organizations${qs({ page, size })}`),
  mine: () => api.get<OrganizationResponse[]>('/api/v1/organizations/mine'),
  get: (slug: string) => api.get<OrganizationResponse>(`/api/v1/organizations/${slug}`),
  activities: (slug: string) => api.get<ActivityListItem[]>(`/api/v1/organizations/${slug}/activities`),
  bookings: (slug: string) => api.get<BookingResponse[]>(`/api/v1/organizations/${slug}/bookings`),
  create: (body: unknown) => api.post<OrganizationResponse>('/api/v1/organizations', body),
  update: (slug: string, body: unknown) => api.patch<OrganizationResponse>(`/api/v1/organizations/${slug}`, body),
}

export const schedulesApi = {
  list: (activityId: number) => api.get<ScheduleResponse[]>(`/api/v1/activities/${activityId}/schedule`),
  create: (activityId: number, body: unknown) =>
    api.post<ScheduleResponse>(`/api/v1/activities/${activityId}/schedule`, body),
  update: (id: number, body: unknown) => api.put<ScheduleResponse>(`/api/v1/schedule/${id}`, body),
  remove: (id: number) => api.delete<void>(`/api/v1/schedule/${id}`),
}

export const bookingsApi = {
  create: (body: { activityId: number; scheduleId?: number; comment?: string }) =>
    api.post<BookingResponse>('/api/v1/bookings', body),
  mine: () => api.get<BookingResponse[]>('/api/v1/bookings/me'),
  cancel: (id: number) => api.patch<BookingResponse>(`/api/v1/bookings/${id}/cancel`),
  updateStatus: (id: number, status: string) =>
    api.patch<BookingResponse>(`/api/v1/bookings/${id}/status`, { status }),
}

export const favoritesApi = {
  list: () => api.get<ActivityListItem[]>('/api/v1/favorites'),
  add: (activityId: number) => api.post<void>(`/api/v1/favorites/${activityId}`),
  remove: (activityId: number) => api.delete<void>(`/api/v1/favorites/${activityId}`),
}

export const usersApi = {
  me: () => api.get<UserResponse>('/api/v1/users/me'),
  update: (body: unknown) => api.patch<UserResponse>('/api/v1/users/me', body),
}

export const searchApi = {
  search: (params: Record<string, unknown>) => api.get<SearchResponse>(`/api/v1/search${qs(params)}`),
}
