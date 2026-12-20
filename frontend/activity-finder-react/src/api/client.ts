// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
const TOKEN_KEY = 'zanatiymore.access'
const REFRESH_KEY = 'zanatiymore.refresh'

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem(TOKEN_KEY, access)
  localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let refreshPromise: Promise<boolean> | null = null

async function refreshTokens(): Promise<boolean> {
  const refresh = getRefreshToken()
  if (!refresh) return false
  try {
    const res = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    })
    if (getRefreshToken() !== refresh) return false
    if (!res.ok) {
      clearTokens()
      return false
    }
    const data = (await res.json()) as { accessToken: string; refreshToken: string }
    if (getRefreshToken() !== refresh) return false
    setTokens(data.accessToken, data.refreshToken)
    return true
  } catch {
    return false
  }
}

async function request<T>(path: string, options: RequestInit = {}, retry = true, blob = false): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),
    ...(options.headers as Record<string, string>),
  }
  const token = getAccessToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(path, { ...options, headers })

  const expiredSession = res.status === 401 || (res.status === 403 && ['/api/v1/cards','/api/v1/addresses','/api/v1/profiles/','/api/v1/invitations','/api/v1/admin','/api/v1/media/'].some(prefix=>path.startsWith(prefix)))
  if (expiredSession && retry && !path.startsWith('/api/v1/auth/') && getRefreshToken()) {
    if (!refreshPromise) {
      refreshPromise = refreshTokens().finally(() => {
        refreshPromise = null
      })
    }
    const ok = await refreshPromise
    if (ok) return request<T>(path, options, false, blob)
  }

  if (!res.ok) {
    let message = `Ошибка запроса (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
      if (body?.fieldErrors && Object.keys(body.fieldErrors).length) message = Object.values(body.fieldErrors).join(', ')
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message)
  }

  if (res.status === 204) return undefined as T
  return (blob ? await res.blob() : await res.json()) as T
}

export const api = {
  upload: <T>(path:string,body:FormData)=>request<T>(path,{method:'POST',body}),
  blob: (path:string)=>request<Blob>(path,{},true,true),
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export function qs(params: object): string {
  const search = new URLSearchParams()
  Object.entries(params as Record<string, unknown>).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return
    if (Array.isArray(v)) {
      v.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') search.append(k, String(item))
      })
    } else {
      search.set(k, String(v))
    }
  })
  const s = search.toString()
  return s ? `?${s}` : ''
}
