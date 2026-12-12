import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, FormEvent, MouseEvent as ReactMouseEvent } from 'react'
import {
  Search, MapPin, SlidersHorizontal, Clock3, ChevronDown, Heart, Users,
  CalendarDays, LocateFixed, Plus, Menu, X, Loader2,
} from 'lucide-react'
import { activitiesApi, authApi, categoriesApi, favoritesApi, usersApi } from './api/endpoints'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './api/client'
import type { ActivityListItem, TaxonomyResponse, UserResponse } from './api/types'
import {
  activityType, categoryColor, categoryIcon, formatAge, formatDistance,
  formatPrice, formatSeats, timelineHeight, timelineTop, toMinutes,
} from './utils/format'

const CITIES = ['Санкт-Петербург', 'Москва']
const DEFAULT_CITY = 'Санкт-Петербург'

const CITY_BOUNDS: Record<string, [number, number, number, number]> = {
  'Санкт-Петербург': [59.8, 60.2, 30.0, 30.6],
  'Москва': [55.6, 55.95, 37.35, 37.85],
}

const WHEN_OPTIONS = [
  { value: '', label: 'Любое время' },
  { value: 'today', label: 'Сегодня' },
  { value: 'tonight', label: 'Сегодня вечером' },
  { value: 'tomorrow', label: 'Завтра' },
  { value: 'weekend', label: 'На выходных' },
]

const AGE_OPTIONS = [
  { value: '', label: 'Любой возраст' },
  { value: 'adults', label: 'Для взрослых' },
  { value: 'kids', label: 'Для детей' },
]

const SORTS = [
  { value: '', label: 'По умолчанию' },
  { value: 'distance', label: 'Сначала ближе' },
  { value: 'price', label: 'Сначала дешевле' },
]

type PositionedActivity = ActivityListItem & { x: number; y: number }

function hashId(id: number): number {
  let h = 2166136261
  const s = String(id)
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function LoginModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (u: UserResponse) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const tokens = await authApi.login({ email, password })
      setTokens(tokens.accessToken, tokens.refreshToken)
      const user = await usersApi.me()
      onSuccess(user)
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Не удалось войти')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="auth-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть"><X size={16} /></button>
        <b>Вход</b>
        <small>Войдите, чтобы сохранять избранное и бронировать занятия.</small>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required autoFocus />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" type="password" required />
        {err && <div className="form-error">{err}</div>}
        <button type="submit" className="auth-submit" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
        <div className="auth-hint">Демо: demo@zanatiymore.ru / demo123</div>
      </form>
    </div>
  )
}

export default function App() {
  const [categories, setCategories] = useState<TaxonomyResponse[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [items, setItems] = useState<ActivityListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [city, setCity] = useState(DEFAULT_CITY)
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [age, setAge] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const [hasTrial, setHasTrial] = useState(false)
  const [allowsSingle, setAllowsSingle] = useState(false)
  const [hasSeats, setHasSeats] = useState(false)
  const [when, setWhen] = useState('')
  const [scheduleOnly, setScheduleOnly] = useState(false)
  const [sort, setSort] = useState('')

  const [userLat, setUserLat] = useState<number | null>(null)
  const [userLng, setUserLng] = useState<number | null>(null)
  const [radiusKm, setRadiusKm] = useState(5)
  const hasLocation = userLat != null && userLng != null

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [mobileList, setMobileList] = useState(false)

  const [user, setUser] = useState<UserResponse | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set())
  const [favBusy, setFavBusy] = useState<Set<number>>(new Set())

  const topCategories = useMemo(
    () => categories.filter((c) => c.type === 'CATEGORY' && c.parentId == null),
    [categories],
  )

  // Загружаем категории
  useEffect(() => {
    categoriesApi.list()
      .then((all) => setCategories(all.filter((c) => c.type === 'CATEGORY')))
      .catch(() => {})
  }, [])

  // Восстанавливаем сессию
  useEffect(() => {
    if (!getAccessToken()) return
    usersApi.me().then(setUser).catch(() => clearTokens())
    favoritesApi.list()
      .then((list) => setFavoriteIds(new Set(list.map((i) => i.id))))
      .catch(() => {})
  }, [])

  // Дебаунс поиска
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300)
    return () => clearTimeout(t)
  }, [q])

  // Загружаем занятия по фильтрам
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    activitiesApi.list({
      q: debouncedQ || undefined,
      city: city || undefined,
      categoryIds: categoryId != null ? [categoryId] : undefined,
      age: age || undefined,
      freeOnly: freeOnly || undefined,
      hasTrial: hasTrial || undefined,
      allowsSingle: allowsSingle || undefined,
      hasSeats: hasSeats || undefined,
      when: when || undefined,
      sort: sort || undefined,
      lat: hasLocation ? userLat : undefined,
      lng: hasLocation ? userLng : undefined,
      radiusKm: hasLocation ? radiusKm : undefined,
      size: 300,
    })
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        if (!res.items.some((i) => i.id === selectedId)) {
          setSelectedId(res.items[0]?.id ?? null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Не удалось загрузить занятия')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, city, categoryId, age, freeOnly, hasTrial, allowsSingle, hasSeats, when, sort, hasLocation, userLat, userLng, radiusKm])

  // Считаем количество занятий по категориям (только в рамках города)
  useEffect(() => {
    if (!topCategories.length) return
    let cancelled = false
    Promise.all([
      activitiesApi.list({ city, size: 0 }),
      ...topCategories.map((c) => activitiesApi.list({ city, categoryIds: [c.id], size: 0 })),
    ])
      .then(([all, ...cats]) => {
        if (cancelled) return
        const next: Record<string, number> = { all: all.total }
        topCategories.forEach((c, i) => {
          next[String(c.id)] = cats[i]?.total ?? 0
        })
        setCounts(next)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [city, topCategories])

  // Клиентский фильтр "только с расписанием" (нет отдельного параметра в API)
  const filtered = useMemo(
    () => (scheduleOnly ? items.filter((i) => i.times.length > 0) : items),
    [items, scheduleOnly],
  )

  // Проецируем lat/lng в проценты для макета карты
  const positioned = useMemo<PositionedActivity[]>(() => {
    const withCoords = filtered.filter((i) => i.lat != null && i.lng != null)
    let minLat: number, maxLat: number, minLng: number, maxLng: number
    if (withCoords.length) {
      minLat = Math.min(...withCoords.map((i) => i.lat as number))
      maxLat = Math.max(...withCoords.map((i) => i.lat as number))
      minLng = Math.min(...withCoords.map((i) => i.lng as number))
      maxLng = Math.max(...withCoords.map((i) => i.lng as number))
    } else {
      ;[minLat, maxLat, minLng, maxLng] = CITY_BOUNDS[city] ?? CITY_BOUNDS[DEFAULT_CITY]
    }
    const padLat = (maxLat - minLat) * 0.12 || 0.01
    const padLng = (maxLng - minLng) * 0.12 || 0.01
    minLat -= padLat
    maxLat += padLat
    minLng -= padLng
    maxLng += padLng
    const spanLat = maxLat - minLat
    const spanLng = maxLng - minLng

    return filtered.map((i) => {
      let x: number, y: number
      if (i.lat != null && i.lng != null) {
        x = ((i.lng - minLng) / spanLng) * 100
        y = ((maxLat - i.lat) / spanLat) * 100
      } else {
        const h = hashId(i.id)
        x = 15 + (h % 70)
        y = 15 + (Math.floor(h / 70) % 70)
      }
      return { ...i, x: Math.max(8, Math.min(92, x)), y: Math.max(8, Math.min(92, y)) }
    })
  }, [filtered, city])

  const active = positioned.find((p) => p.id === selectedId) ?? positioned[0]

  function locate() {
    if (!navigator.geolocation) {
      setError('Геолокация не поддерживается в этом браузере')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(pos.coords.latitude)
        setUserLng(pos.coords.longitude)
        setRadiusKm(5)
        setSort('distance')
        setError('')
      },
      () => setError('Не удалось определить местоположение. Разрешите доступ к геолокации.'),
    )
  }

  function clearLocation() {
    setUserLat(null)
    setUserLng(null)
    if (sort === 'distance') setSort('')
  }

  async function toggleFavorite(id: number, e: ReactMouseEvent) {
    e.stopPropagation()
    if (!user) {
      setAuthOpen(true)
      return
    }
    setFavBusy((prev) => new Set(prev).add(id))
    try {
      if (favoriteIds.has(id)) {
        await favoritesApi.remove(id)
        setFavoriteIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      } else {
        await favoritesApi.add(id)
        setFavoriteIds((prev) => new Set(prev).add(id))
      }
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Не удалось обновить избранное')
    } finally {
      setFavBusy((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  function logout() {
    authApi.logout(getRefreshToken()).catch(() => {})
    clearTokens()
    setUser(null)
    setFavoriteIds(new Set())
  }

  const isOrganizer = user != null && (user.role === 'ORGANIZER' || user.role === 'ADMIN')

  function openOrganizer() {
    if (isOrganizer) {
      alert('Раздел для организаторов находится в разработке.')
      return
    }
    setAuthOpen(true)
  }

  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nowVisible = nowMinutes >= 8 * 60 && nowMinutes <= 22 * 60
  const nowTop = ((nowMinutes - 8 * 60) / (14 * 60)) * 100

  const timelineSlots = useMemo(() => {
    if (!active) return []
    const slots = active.schedule.length
      ? active.schedule
      : active.times.map((t) => ({ id: 0, type: 'RECURRING' as const, weekday: null, date: null, startTime: t, endTime: '', seatsTotal: 0, seatsAvailable: 0 }))
    return slots
      .slice()
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
      .slice(0, 5)
  }, [active])

  const upcoming = active ? active.times.slice(0, 3) : []

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><div className="brand-mark">✳</div><span>занятия<span className="brand-dot">.</span></span></div>
        <div className="location">
          <MapPin size={16} />
          <select className="location-select" value={city} onChange={(e) => setCity(e.target.value)} aria-label="Город">
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={14} />
        </div>
        <div className="top-actions">
          <button className="text-button" onClick={openOrganizer}>Для организаторов</button>
          {user ? (
            <div className="user-actions">
              <span className="user-name">{user.firstName || user.email}</span>
              <button className="login" onClick={logout}>Выйти</button>
            </div>
          ) : (
            <button className="login" onClick={() => setAuthOpen(true)}>Войти</button>
          )}
        </div>
        <button className="mobile-menu" onClick={() => setAuthOpen(true)} aria-label="Меню"><Menu /></button>
      </header>

      <main>
        <section className="intro">
          <div>
            <div className="eyebrow">НАЙДИ СВОЁ</div>
            <h1>Чем займёмся сегодня?</h1>
            <p>Кружки, тренировки и интересные люди рядом с тобой.</p>
          </div>
          <button className="organizer" onClick={openOrganizer}><Plus size={17} /> Добавить занятие</button>
        </section>

        <div className="searchbar">
          <Search size={19} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Например, гончарное дело, хоккей, мафия..." />
          <button onClick={() => setShowFilters(!showFilters)} className="filter-toggle"><SlidersHorizontal size={17} /> Фильтры</button>
        </div>

        {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}

        <div className="workspace">
          <aside className="sidebar">
            <div className="side-heading">НАПРАВЛЕНИЯ <span>Выбрать</span></div>
            <button
              className={`category ${categoryId == null ? 'chosen' : ''}`}
              onClick={() => setCategoryId(null)}
            >
              <span className="cat-icon">✦</span>Все занятия
              <span className="cat-count">{counts.all ?? '…'}</span>
            </button>
            {topCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(categoryId === c.id ? null : c.id)}
                className={`category ${categoryId === c.id ? 'chosen' : ''}`}
              >
                <span className="cat-icon">{c.icon ?? '✦'}</span>{c.name}
                <span className="cat-count">{counts[String(c.id)] ?? '…'}</span>
              </button>
            ))}
            <div className="side-divider" />
            <div className="side-heading">ВОЗРАСТ</div>
            <select value={age} onChange={(e) => setAge(e.target.value)}>
              {AGE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="side-heading price-heading">СТОИМОСТЬ</div>
            <div className="price-row">
              <button className={`chip ${!freeOnly ? 'active' : ''}`} onClick={() => setFreeOnly(false)}>Любая</button>
              <button className={`chip ${freeOnly ? 'active' : ''}`} onClick={() => setFreeOnly(true)}>Бесплатно</button>
            </div>
            <button className="more-filters" onClick={() => setShowFilters(!showFilters)}>Все фильтры <ChevronDown size={15} /></button>
            {showFilters && (
              <div className="extra-filters">
                <label><input type="checkbox" checked={hasTrial} onChange={(e) => setHasTrial(e.target.checked)} /> Есть пробное занятие</label>
                <label><input type="checkbox" checked={allowsSingle} onChange={(e) => setAllowsSingle(e.target.checked)} /> Можно разово</label>
                <label><input type="checkbox" checked={hasSeats} onChange={(e) => setHasSeats(e.target.checked)} /> Есть свободные места</label>
              </div>
            )}
          </aside>

          <section className="results">
            <div className="results-head">
              <div>
                <strong>{filtered.length} занятий</strong>
                <span> {hasLocation ? `рядом с вами · ${radiusKm} км` : 'рядом с вами'}</span>
                {hasLocation && <button className="clear-loc" onClick={clearLocation} title="Сбросить местоположение">×</button>}
              </div>
              <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            <div className="category-pills">
              {topCategories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoryId(categoryId === c.id ? null : c.id)}
                  className={categoryId === c.id ? 'pill selected' : 'pill'}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="map">
              <div className="map-label"><MapPin size={14} /> {hasLocation ? 'Рядом со мной' : `Центр ${city === 'Москва' ? 'Москвы' : 'Санкт-Петербурга'}`}</div>
              <div className="map-grid" />
              <svg className="roads" viewBox="0 0 700 520" preserveAspectRatio="none"><path d="M-20 100 C150 130 210 30 380 90 S580 190 730 110 M-20 330 C120 280 230 360 360 290 S560 280 730 350 M170 -20 C210 100 160 210 250 300 S340 430 330 550 M500 -20 C460 100 530 180 480 280 S470 430 560 550" /><path d="M-20 220 C180 180 250 230 390 200 S560 180 730 230 M80 -20 C120 130 70 240 120 360 S180 450 170 550" className="minor-road" /></svg>
              <div className="river river-one" /><div className="river river-two" />
              {loading && <div className="map-loading"><Loader2 size={18} className="spin" /> Загружаем…</div>}
              {positioned.map((p) => (
                <button
                  key={p.id}
                  style={{ left: `${p.x}%`, top: `${p.y}%`, '--pin': categoryColor(p.color) } as CSSProperties}
                  className={`map-pin ${selectedId === p.id ? 'pin-active' : ''}`}
                  onClick={() => setSelectedId(p.id)}
                >
                  <span className="pin-dot" />
                  <span className="pin-price">{formatPrice(p.price)}</span>
                </button>
              ))}
              {active && (
                <div className="map-popover" style={{ left: `${Math.min(Math.max(active.x, 20), 70)}%`, top: `${Math.min(Math.max(active.y - 13, 12), 65)}%` }}>
                  <button className="popover-close" onClick={() => setSelectedId(null)}><X size={13} /></button>
                  <b>{active.title}</b>
                  <small>{active.address ? `${active.address} · ` : ''}{formatDistance(active.distanceKm) ?? city}</small>
                  <div className="popover-times">{active.times.slice(0, 3).map((t) => <span key={t}>{t}</span>)}</div>
                </div>
              )}
              <button className="locate" onClick={locate} title="Рядом со мной"><LocateFixed size={18} /></button>
              <div className="map-zoom"><button>+</button><button>−</button></div>
              <div className="map-credit">Карта — демонстрационный макет</div>
            </div>

            <div className="list-heading"><strong>Подходящие занятия</strong><span>Показано на карте</span></div>
            {loading && filtered.length === 0 ? (
              <div className="loading"><Loader2 size={18} className="spin" /> Загружаем занятия…</div>
            ) : filtered.length === 0 ? (
              <div className="loading">Ничего не найдено. Попробуйте изменить фильтры.</div>
            ) : (
              <div className="cards">
                {filtered.map((p) => (
                  <article key={p.id} onClick={() => setSelectedId(p.id)} className={`place-card ${selectedId === p.id ? 'card-active' : ''}`}>
                    <div className="place-color" style={{ background: categoryColor(p.color) }}>{categoryIcon(p)}</div>
                    <div className="place-info">
                      <div className="place-top">
                        <span className="place-type">{activityType(p)}</span>
                        <button className={`heart ${favoriteIds.has(p.id) ? 'fav' : ''}`} onClick={(e) => toggleFavorite(p.id, e)} disabled={favBusy.has(p.id)} aria-label="В избранное">
                          <Heart size={16} fill={favoriteIds.has(p.id) ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <b>{p.title}</b>
                      <div className="place-meta">
                        <span><MapPin size={13} />{p.address ?? p.organizationName}</span>
                        <span><Users size={13} />{formatAge(p)}</span>
                      </div>
                      <div className="place-bottom">
                        <span className="place-price">{formatPrice(p.price)}</span>
                        <span className="available">{formatSeats(p.seatsAvailable)}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <aside className="schedule-panel">
            <div className="schedule-title">
              <div><strong>Расписание</strong><small>Проверить свободное время</small></div>
              <button className={`switch ${scheduleOnly ? 'on' : ''}`} onClick={() => setScheduleOnly(!scheduleOnly)}><i /></button>
            </div>
            <div className="schedule-select">
              <CalendarDays size={15} />
              <select value={when} onChange={(e) => setWhen(e.target.value)}>
                {WHEN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown size={14} />
            </div>
            <div className="timeline-heading"><span>ВРЕМЯ</span><span>ЗАНЯТИЯ</span></div>
            <div className="timeline">
              <div className="hours">{['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'].map((t) => <span key={t}>{t}</span>)}</div>
              <div className="track">
                {nowVisible && <div className="now-line" style={{ top: `${nowTop}%` }}><i />Сейчас</div>}
                {active ? (
                  timelineSlots.map((s, idx) => {
                    const color = categoryColor(active.color)
                    return (
                      <div
                        key={`${s.id}-${idx}`}
                        className="event"
                        style={{
                          top: `${timelineTop(s.startTime)}%`,
                          height: `${timelineHeight(s.startTime, s.endTime || s.startTime)}%`,
                          backgroundColor: `${color}1f`,
                          color,
                        }}
                      >
                        <b>{activityType(active)}</b>
                        <small>{s.startTime}{s.endTime ? ` – ${s.endTime}` : ''}</small>
                      </div>
                    )
                  })
                ) : (
                  <div className="timeline-empty">Нет данных</div>
                )}
              </div>
            </div>
            <div className="schedule-note"><Clock3 size={15} /><span>Включите фильтр, чтобы видеть только занятия в выбранное время.</span></div>
            <div className="nearby-title">БЛИЖАЙШИЕ ЗАНЯТИЯ</div>
            {active ? (
              upcoming.length ? upcoming.map((t, i) => (
                <div className="upcoming" key={t}>
                  <div className="upcoming-time">{t}</div>
                  <div><b>{activityType(active)}</b><small>{i === 0 ? 'Ближайшее занятие' : 'Есть свободные места'}</small></div>
                  <span className="seat-dot" />
                </div>
              )) : (
                <div className="empty-note">Расписание не заполнено</div>
              )
            ) : (
              <div className="empty-note">Выберите занятие</div>
            )}
          </aside>
        </div>
      </main>

      <nav className="mobile-nav">
        <button className="nav-active">⌕<span>Поиск</span></button>
        <button onClick={() => setAuthOpen(true)}>♡<span>Избранное</span></button>
        <button>◷<span>Расписание</span></button>
        <button onClick={() => setAuthOpen(true)}>☻<span>Профиль</span></button>
      </nav>
      <button className="mobile-results" onClick={() => setMobileList(!mobileList)}>{mobileList ? 'Скрыть список' : `Показать ${filtered.length} занятий`} <ChevronDown size={16} /></button>

      {authOpen && (
        <LoginModal
          onClose={() => setAuthOpen(false)}
          onSuccess={(u) => {
            setUser(u)
            setAuthOpen(false)
            favoritesApi.list()
              .then((list) => setFavoriteIds(new Set(list.map((i) => i.id))))
              .catch(() => {})
          }}
        />
      )}
    </div>
  )
}
