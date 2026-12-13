// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import {
  Search, MapPin, ChevronDown, Heart, UserRound, X, Plus, Minus, Navigation,
  LayoutGrid, List, LoaderCircle, Palette, Dumbbell, Dices, Music, PersonStanding, GraduationCap,
  Shapes, SlidersHorizontal, LogOut,
} from 'lucide-react'
import { activitiesApi, authApi, categoriesApi, favoritesApi, usersApi } from './api/endpoints'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './api/client'
import type { ActivityListItem, TaxonomyResponse, UserResponse } from './api/types'
import { activityType, formatAge, formatDistance, formatPrice, formatSeats } from './utils/format'
import MapView from './components/MapView'
import DirectionDialog from './components/DirectionDialog'
import type { MapApi } from './components/MapView'
import Thumb from './components/Thumb'
import { Illustration, Logo } from './components/Decor'

const CITIES = ['Санкт-Петербург', 'Москва']
const DEFAULT_CITY = 'Санкт-Петербург'

const WHEN_OPTIONS = [
  { value: 'today', label: 'Сегодня' },
  { value: 'tomorrow', label: 'Завтра' },
  { value: 'range', label: 'По времени' },
]
const cityDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' })

const AGE_OPTIONS = [
  { value: '', label: 'Любой' },
  { value: 'kids', label: 'Для детей' },
  { value: 'adults', label: 'Для взрослых (18+)' },
]

const SORTS = [
  { value: '', label: 'По умолчанию' },
  { value: 'distance', label: 'Сначала ближе' },
  { value: 'price', label: 'Сначала дешевле' },
]

const CATEGORY_ICONS: Record<string, ReactNode> = {
  tvorchestvo: <Palette size={22} />,
  sport: <Dumbbell size={22} />,
  kluby: <Dices size={22} />,
  tanci: <PersonStanding size={22} />,
  muzyka: <Music size={22} />,
  obrazovanie: <GraduationCap size={22} />,
}

function catIcon(slug: string, size = 22): ReactNode {
  const icon = CATEGORY_ICONS[slug]
  return icon ?? <Shapes size={size} />
}

function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few
  return many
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
        <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть"><X size={18} /></button>
        <b>Вход</b>
        <small>Войдите, чтобы сохранять избранное и бронировать занятия.</small>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required autoFocus />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" type="password" required />
        {err && <div className="form-error">{err}</div>}
        <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
        <div className="auth-hint">Демо: demo@zanatiymore.ru / demo123</div>
      </form>
    </div>
  )
}

/** Select, оформленный как в макете: рамка + шеврон справа. */
function SelectBox({ value, onChange, options, icon, disabled }: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  icon?: ReactNode
  disabled?: boolean
}) {
  return (
    <label className={`select-box ${icon ? 'with-icon' : ''} ${disabled ? 'disabled' : ''}`}>
      {icon}
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={18} className="select-chevron" />
    </label>
  )
}

export default function App() {
  const [taxonomies, setTaxonomies] = useState<TaxonomyResponse[]>([])
  const [items, setItems] = useState<ActivityListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [city, setCity] = useState(DEFAULT_CITY)
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [selectedCats, setSelectedCats] = useState<number[]>([])
  const [subByCat, setSubByCat] = useState<Record<number, number[]>>({})
  const [dialogId, setDialogId] = useState<number | null>(null)
  const dialogCategory = taxonomies.find((item) => item.id === dialogId)
  const [levelTag, setLevelTag] = useState('')
  const [age, setAge] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const [hasTrial, setHasTrial] = useState(false)
  const [allowsSingle, setAllowsSingle] = useState(false)
  const [hasSeats, setHasSeats] = useState(false)
  const [scheduleOn, setScheduleOn] = useState(false)
  const [when, setWhen] = useState('today')
  const [date, setDate] = useState('')
  const [timeFrom, setTimeFrom] = useState('09:00')
  const [timeTo, setTimeTo] = useState('18:00')
  const [sort, setSort] = useState('')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [favoritesOnly, setFavoritesOnly] = useState(false)

  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [radiusKm] = useState(5)

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(() => window.innerWidth >= 1100)
  const [map, setMap] = useState<MapApi | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const autoSelected = useRef(false)

  const [user, setUser] = useState<UserResponse | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set())
  const [favBusy, setFavBusy] = useState<Set<number>>(new Set())

  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const topCategories = useMemo(
    () => taxonomies
      .filter((c) => c.type === 'CATEGORY' && c.parentId == null)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [taxonomies],
  )
  const childrenOf = (id: number) => taxonomies.filter((c) => c.type === 'CATEGORY' && c.parentId === id)
  const beginnerTag = taxonomies.find((t) => t.type === 'TAG' && t.slug === 'dlya-novichkov')

  useEffect(() => {
    categoriesApi.list().then(setTaxonomies).catch(() => {})
  }, [])

  useEffect(() => {
    if (!getAccessToken()) return
    usersApi.me().then(setUser).catch(() => clearTokens())
    loadFavorites()
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300)
    return () => clearTimeout(t)
  }, [q])

  // Если выбрана подкатегория — фильтруем по ней, иначе по всей категории (бэкенд включает потомков)
  const categoryIds = selectedCats.flatMap((id) => subByCat[id]?.length ? subByCat[id] : [id])
  const categoryKey = categoryIds.join(',')
  const sportOnly = selectedCats.length === 1 && topCategories.some(
    (category) => category.id === selectedCats[0] && category.slug === 'sport',
  )
  const today = cityDate.format(now)
  const byTime = scheduleOn && when === 'range'
  const rangeError = !byTime ? ''
    : !date || date < today ? 'Выберите сегодняшнюю или будущую дату'
    : !timeFrom || !timeTo ? 'Укажите начало и конец диапазона'
    : timeFrom >= timeTo ? 'Время окончания должно быть позже начала'
    : ''
  const scheduleDay = scheduleOn ? (byTime ? date : when) : undefined
  const from = byTime ? timeFrom : undefined
  const to = byTime ? timeTo : undefined

  useEffect(() => {
    if (rangeError) {
      setLoading(false)
      setItems([])
      setError('')
      return
    }
    let cancelled = false
    setLoading(true)
    setError('')
    activitiesApi.list({
      q: debouncedQ || undefined,
      city: city || undefined,
      categoryIds: categoryIds.length ? categoryIds : undefined,
      tagId: levelTag ? Number(levelTag) : undefined,
      age: age || undefined,
      freeOnly: freeOnly || undefined,
      hasTrial: hasTrial || undefined,
      allowsSingle: allowsSingle || undefined,
      hasSeats: hasSeats || undefined,
      when: scheduleDay,
      timeFrom: from,
      timeTo: to,
      sort: sort || undefined,
      lat: userLocation?.[0],
      lng: userLocation?.[1],
      radiusKm: userLocation ? radiusKm : undefined,
      size: 300,
    })
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        // При первой загрузке сразу показываем карточку занятия, у которого есть расписание на сегодня
        if (!autoSelected.current && res.items.length) {
          autoSelected.current = true
          const today = (new Date().getDay() + 6) % 7
          const withToday = res.items.find((i) => i.lat != null && i.schedule.some((s) => s.weekday === today))
          setSelectedId((withToday ?? res.items[0]).id)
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
  }, [debouncedQ, city, categoryKey, levelTag, age, freeOnly, hasTrial, allowsSingle, hasSeats, scheduleDay, from, to, rangeError, today, sort, userLocation, radiusKm])

  const filtered = useMemo(() => {
    let list = items
    if (scheduleOn) list = list.filter((i) => i.times.length > 0 || i.schedule.length > 0)
    if (favoritesOnly) list = list.filter((i) => favoriteIds.has(i.id))
    return list
  }, [items, scheduleOn, favoritesOnly, favoriteIds])

  const selected = filtered.find((i) => i.id === selectedId) ?? null

  function loadFavorites() {
    favoritesApi.list()
      .then((list) => setFavoriteIds(new Set(list.map((i) => i.id))))
      .catch(() => {})
  }

  function toggleCategory(id: number) {
    if (selectedCats.includes(id)) return removeCategory(id)
    setSelectedCats((prev) => [...prev, id])
    if (childrenOf(id).length) setDialogId(id)
    setFiltersOpen(true)
  }

  function removeCategory(id: number) {
    setSelectedCats((prev) => prev.filter((x) => x !== id))
    setSubByCat((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  function setDirections(id: number, values: number[]) {
    setSubByCat((prev) => ({ ...prev, [id]: values }))
  }

  function resetFilters() {
    setCity(DEFAULT_CITY)
    setSort('')
    setUserLocation(null)
    setSelectedCats([])
    setSubByCat({})
    setLevelTag('')
    setAge('')
    setFreeOnly(false)
    setHasTrial(false)
    setAllowsSingle(false)
    setHasSeats(false)
    setScheduleOn(false)
    setWhen('today')
    setDate('')
    setTimeFrom('09:00')
    setTimeTo('18:00')
    setQ('')
    setFavoritesOnly(false)
  }

  function locate() {
    if (!navigator.geolocation) {
      setError('Геолокация не поддерживается в этом браузере')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: [number, number] = [pos.coords.latitude, pos.coords.longitude]
        setUserLocation(loc)
        setSort('distance')
        setError('')
        map?.setView(loc, 13)
      },
      () => setError('Не удалось определить местоположение. Разрешите доступ к геолокации.'),
    )
  }

  function clearLocation() {
    setUserLocation(null)
    if (sort === 'distance') setSort('')
  }

  function showOnMap() {
    if (window.innerWidth < 1100) setFiltersOpen(false)
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function selectFromList(id: number) {
    setSelectedId(id)
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function toggleFavorite(id: number, e: ReactMouseEvent) {
    e.stopPropagation()
    if (!user) {
      setAuthOpen(true)
      return
    }
    if (favBusy.has(id)) return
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

  function toggleFavoritesOnly() {
    if (!user) {
      setAuthOpen(true)
      return
    }
    setFavoritesOnly((v) => !v)
  }

  function logout() {
    authApi.logout(getRefreshToken()).catch(() => {})
    clearTokens()
    setUser(null)
    setUserMenu(false)
    setFavoriteIds(new Set())
    setFavoritesOnly(false)
  }

  function openOrganizer() {
    if (user && (user.role === 'ORGANIZER' || user.role === 'ADMIN')) {
      alert('Раздел для организаторов находится в разработке.')
      return
    }
    setAuthOpen(true)
  }

  const count = filtered.length
  const foundLabel = `Найдено ${count} ${plural(count, 'занятие', 'занятия', 'занятий')}`
  const extraChips = [
    { label: 'Бесплатно', on: freeOnly, set: setFreeOnly },
    { label: 'Пробное занятие', on: hasTrial, set: setHasTrial },
    { label: 'Можно разово', on: allowsSingle, set: setAllowsSingle },
    { label: 'Есть места', on: hasSeats, set: setHasSeats },
  ]

  const activeFilters: { key: string; label: string; remove: () => void }[] = []
  for (const id of selectedCats) {
    const category = topCategories.find((item) => item.id === id)
    if (!category) continue
    activeFilters.push({ key: `category-${id}`, label: category.name, remove: () => removeCategory(id) })
    const values = subByCat[id] ?? []
    for (const child of childrenOf(id).filter((item) => values.includes(item.id))) {
      activeFilters.push({
        key: `direction-${child.id}`,
        label: child.name,
        remove: () => setDirections(id, values.filter((value) => value !== child.id)),
      })
    }
  }
  if (q.trim()) activeFilters.push({ key: 'query', label: `Поиск: ${q.trim()}`, remove: () => setQ('') })
  if (city !== DEFAULT_CITY) activeFilters.push({ key: 'city', label: city, remove: () => setCity(DEFAULT_CITY) })
  if (age) activeFilters.push({ key: 'age', label: AGE_OPTIONS.find((o) => o.value === age)!.label, remove: () => setAge('') })
  if (levelTag) activeFilters.push({ key: 'level', label: 'Для новичков', remove: () => setLevelTag('') })
  for (const chip of extraChips) {
    if (chip.on) activeFilters.push({ key: chip.label, label: chip.label, remove: () => chip.set(false) })
  }
  if (scheduleOn) {
    const label = byTime
      ? rangeError || `${date.split('-').reverse().join('.')} · ${timeFrom}–${timeTo}`
      : when === 'today' ? 'Сегодня' : 'Завтра'
    activeFilters.push({ key: 'schedule', label, remove: () => setScheduleOn(false) })
  }
  if (favoritesOnly) activeFilters.push({ key: 'favorites', label: 'Избранное', remove: () => setFavoritesOnly(false) })
  if (userLocation) activeFilters.push({ key: 'location', label: `Рядом · ${radiusKm} км`, remove: clearLocation })
  if (sort) activeFilters.push({ key: 'sort', label: SORTS.find((o) => o.value === sort)!.label, remove: () => setSort('') })

  return (
    <div className="app">
      {dialogCategory && (
        <DirectionDialog
          category={dialogCategory}
          directions={childrenOf(dialogCategory.id)}
          selected={subByCat[dialogCategory.id] ?? []}
          onChange={(ids) => setDirections(dialogCategory.id, ids)}
          onClose={() => setDialogId(null)}
        />
      )}
      <header className="topbar">
        <a className="brand" href="/" onClick={(e) => { e.preventDefault(); resetFilters() }}>
          <Logo />
          <span>Занятия<br />и кружки</span>
        </a>
        <label className="search">
          <Search size={22} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по занятиям, клубам и секциям..." />
          {q && <button className="search-clear" onClick={() => setQ('')} aria-label="Очистить"><X size={16} /></button>}
        </label>
        <label className="city">
          <MapPin size={20} fill="currentColor" stroke="#fff" />
          <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Город">
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={16} />
        </label>
        <button
          className={`round-btn ${favoritesOnly ? 'active' : ''}`}
          onClick={toggleFavoritesOnly}
          title="Избранное"
          aria-label="Избранное"
        >
          <Heart size={26} fill={favoritesOnly ? 'currentColor' : 'none'} />
        </button>
        <div className="user-wrap">
          <button
            className="avatar-btn"
            onClick={() => (user ? setUserMenu((v) => !v) : setAuthOpen(true))}
            title={user ? (user.firstName || user.email) : 'Войти'}
            aria-label="Профиль"
          >
            {user ? (user.firstName || user.email).charAt(0).toUpperCase() : <UserRound size={26} />}
          </button>
          {userMenu && user && (
            <div className="user-menu">
              <b>{user.firstName || user.email}</b>
              <small>{user.email}</small>
              <button onClick={logout}><LogOut size={15} /> Выйти</button>
            </div>
          )}
        </div>
      </header>

      <div className={`layout ${filtersOpen ? '' : 'no-filters'}`}>
        <nav className="sidenav">
          <button
            className={`nav-item ${selectedCats.length === 0 ? 'chosen' : ''}`}
            onClick={() => { setSelectedCats([]); setSubByCat({}) }}
          >
            <LayoutGrid size={22} /><span>Все категории</span>
          </button>
          {topCategories.map((c) => (
            <button
              key={c.id}
              className={`nav-item ${selectedCats.includes(c.id) ? 'chosen' : ''}`}
              onClick={() => toggleCategory(c.id)}
            >
              {catIcon(c.slug)}<span>{c.name}</span>
            </button>
          ))}
          <div className="nav-divider" />
          <div className="nav-links">
            <a href="#" onClick={(e) => e.preventDefault()}>О проекте</a>
            <a href="#" onClick={(e) => e.preventDefault()}>Помощь</a>
            <a href="#" onClick={(e) => { e.preventDefault(); openOrganizer() }}>Добавить секцию<br />или клуб</a>
          </div>
          <Illustration />
        </nav>

        {filtersOpen && <div className="filters-backdrop" onClick={() => setFiltersOpen(false)} />}
        <aside className={`filters ${filtersOpen ? 'open' : ''}`}>
          <div className="filters-head">
            <h2>Фильтры</h2>
            <button className="link-btn" onClick={resetFilters}>Сбросить</button>
            <button className="icon-btn" onClick={() => setFiltersOpen(false)} aria-label="Скрыть фильтры"><X size={22} /></button>
          </div>

          <div className="chips active-filters" role="group" aria-label="Применённые фильтры">
            {!activeFilters.length && <span className="muted">Фильтры не выбраны</span>}
            {activeFilters.map(({ key, label, remove }) => (
              <span key={key} className="chip">
                <span>{label}</span>
                <button onClick={remove} aria-label={`Убрать ${label}`}><X size={15} /></button>
              </span>
            ))}
          </div>

          <h3 className="section-title">{sportOnly ? 'Секции и фильтры' : 'Занятия и фильтры'}</h3>

          {selectedCats.map((id) => {
            const c = topCategories.find((x) => x.id === id)
            if (!c) return null
            const count = subByCat[id]?.length ?? 0
            if (!childrenOf(id).length) return null
            return (
              <button key={id} className="group-head direction-trigger" aria-haspopup="dialog" onClick={() => setDialogId(id)}>
                <span className="group-icon">{catIcon(c.slug, 20)}</span>
                <span>
                  <b>{c.name}</b>
                  <small>{count ? `Выбрано направлений: ${count}` : 'Все направления'}</small>
                </span>
                <ChevronDown size={18} />
              </button>
            )
          })}

          <div className="filter-group plain">
            <div className="field-label">Уровень подготовки</div>
            <SelectBox
              value={levelTag}
              onChange={setLevelTag}
              options={[{ value: '', label: 'Любой' }, ...(beginnerTag ? [{ value: String(beginnerTag.id), label: 'Для новичков' }] : [])]}
            />
            <div className="field-label">Возраст</div>
            <SelectBox value={age} onChange={setAge} options={AGE_OPTIONS} />
            <div className="field-label">Дополнительно</div>
            <div className="toggle-chips">
              {extraChips.map((ch) => (
                <button key={ch.label} className={ch.on ? 'on' : ''} onClick={() => ch.set(!ch.on)}>{ch.label}</button>
              ))}
            </div>
          </div>

          <div className="schedule-toggle">
            <button
              role="switch"
              aria-checked={scheduleOn}
              aria-labelledby="schedule-label"
              className={`switch ${scheduleOn ? 'on' : ''}`}
              onClick={() => setScheduleOn((v) => !v)}
              id="schedule-switch"
            ><i /></button>
            <label id="schedule-label" htmlFor="schedule-switch">Фильтровать по расписанию</label>
          </div>
          {scheduleOn && (
            <div className="schedule-options">
              <div className="toggle-chips" role="group" aria-label="Когда">
                {WHEN_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    aria-pressed={when === value}
                    className={when === value ? 'on' : ''}
                    onClick={() => {
                      if (value === 'range' && !date) setDate(today)
                      setWhen(value)
                    }}
                  >{label}</button>
                ))}
              </div>
              {byTime && (
                <div className="schedule-range">
                  <label>Дата<input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
                  <label>С<input type="time" value={timeFrom} onChange={(e) => setTimeFrom(e.target.value)} /></label>
                  <label>До<input type="time" value={timeTo} onChange={(e) => setTimeTo(e.target.value)} /></label>
                  {rangeError && <span role="alert">{rangeError}</span>}
                </div>
              )}
            </div>
          )}

          <button className="primary-btn show-btn" disabled={!!rangeError} onClick={showOnMap}>
            Показать на карте ({count})
          </button>
        </aside>

        <main className="content">
          {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError('')}><X size={16} /></button></div>}

          <div className="map-wrap" ref={mapRef}>
            <MapView
              items={filtered}
              selected={selected}
              onSelect={setSelectedId}
              city={city}
              now={now}
              scheduleLabel={scheduleDay === 'tomorrow' ? 'на завтра' : byTime && date !== today ? `на ${date.split('-').reverse().join('.')}` : undefined}
              userLocation={userLocation}
              radiusKm={radiusKm}
              isFavorite={(id) => favoriteIds.has(id)}
              onToggleFavorite={toggleFavorite}
              onReady={setMap}
            />
            {!filtersOpen && (
              <button className="filters-fab" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal size={18} /> Фильтры
              </button>
            )}
            {loading && <div className="map-loading"><LoaderCircle size={18} className="spin" /> Загружаем…</div>}
            {userLocation && (
              <button className="loc-chip" onClick={clearLocation}>Рядом со мной · {radiusKm} км <X size={14} /></button>
            )}
            <div className="map-controls">
              <div className="zoom">
                <button onClick={() => map?.zoomIn()} aria-label="Приблизить"><Plus size={28} /></button>
                <button onClick={() => map?.zoomOut()} aria-label="Отдалить"><Minus size={28} /></button>
              </div>
              <button className="locate" onClick={locate} aria-label="Моё местоположение"><Navigation size={24} fill="currentColor" /></button>
            </div>
          </div>

          <section className="results">
            <div className="results-head">
              <h2>{foundLabel}</h2>
              <label className="sort">
                <span>Сортировка:</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <ChevronDown size={16} />
              </label>
              <div className="view-toggle">
                <button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')} aria-label="Плиткой"><LayoutGrid size={22} /></button>
                <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} aria-label="Списком"><List size={22} /></button>
              </div>
            </div>

            {loading && filtered.length === 0 ? (
              <div className="empty"><LoaderCircle size={18} className="spin" /> Загружаем занятия…</div>
            ) : filtered.length === 0 ? (
              <div className="empty">Ничего не найдено. Попробуйте изменить фильтры.</div>
            ) : (
              <div className={view === 'grid' ? 'cards' : 'rows'}>
                {filtered.map((a) => (
                  <article
                    key={a.id}
                    className={`card ${selectedId === a.id ? 'active' : ''}`}
                    onClick={() => selectFromList(a.id)}
                  >
                    <div className="card-media">
                      <Thumb activity={a} />
                      <button
                        className={`card-heart ${favoriteIds.has(a.id) ? 'fav' : ''}`}
                        onClick={(e) => toggleFavorite(a.id, e)}
                        disabled={favBusy.has(a.id)}
                        aria-label="В избранное"
                      >
                        <Heart size={24} fill={favoriteIds.has(a.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <div className="card-body">
                      <div className="card-type">{activityType(a)}</div>
                      <b className="card-title">{a.title}</b>
                      <div className="card-meta">
                        <MapPin size={14} />
                        <span>{[formatDistance(a.distanceKm), a.address ?? a.organizationName].filter(Boolean).join(' · ')}</span>
                      </div>
                      <div className="card-foot">
                        <span className="price">{formatPrice(a.price)}</span>
                        <span className="tag">{formatAge(a)}</span>
                        {a.seatsAvailable > 0 && <span className="tag green">{formatSeats(a.seatsAvailable)}</span>}
                      </div>
                      {a.times.length > 0 && (
                        <div className="card-times">{a.times.slice(0, 4).map((t) => <span key={t}>{t}</span>)}</div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {authOpen && (
        <LoginModal
          onClose={() => setAuthOpen(false)}
          onSuccess={(u) => {
            setUser(u)
            setAuthOpen(false)
            loadFavorites()
          }}
        />
      )}
    </div>
  )
}
