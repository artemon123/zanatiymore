import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, ChevronDown, Map, List, LocateFixed, X } from 'lucide-react'
import { activitiesApi, categoriesApi } from '../api/endpoints'
import type { ActivityListItem, TaxonomyResponse } from '../api/types'
import ActivityCard from '../components/ActivityCard'
import ActivityMap from '../components/ActivityMap'
import { Empty, ErrorBox, Spinner } from '../components/State'
import { AddActivityButton } from '../components/Layout'

const CITIES = [
  { name: 'Санкт-Петербург', lat: 59.9386, lng: 30.3141 },
  { name: 'Москва', lat: 55.7558, lng: 37.6173 },
] as const

const DEFAULT_CITY = 'Санкт-Петербург'

export default function HomePage() {
  const [taxonomies, setTaxonomies] = useState<TaxonomyResponse[]>([])
  const [items, setItems] = useState<ActivityListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [q, setQ] = useState('')
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([])
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [age, setAge] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const [hasTrial, setHasTrial] = useState(false)
  const [hasSeats, setHasSeats] = useState(false)
  const [when, setWhen] = useState('')
  const [timeFrom, setTimeFrom] = useState('')
  const [timeTo, setTimeTo] = useState('')
  const [sort, setSort] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const [mapMode, setMapMode] = useState(true)
  const [city, setCity] = useState(DEFAULT_CITY)
  const [userLat, setUserLat] = useState<number | null>(null)
  const [userLng, setUserLng] = useState<number | null>(null)
  const [radiusKm, setRadiusKm] = useState(5)
  const [geoError, setGeoError] = useState('')

  const hasLocation = userLat != null && userLng != null
  const cityCenter = CITIES.find((c) => c.name === city) ?? null

  const topCategories = useMemo(
    () => taxonomies.filter((t) => t.type === 'CATEGORY' && t.parentId == null),
    [taxonomies],
  )
  const categoryTree = useMemo(
    () =>
      topCategories.map((top) => ({
        ...top,
        children: taxonomies.filter((t) => t.type === 'CATEGORY' && t.parentId === top.id),
      })),
    [topCategories, taxonomies],
  )

  useEffect(() => {
    categoriesApi.taxonomies({ type: 'CATEGORY' }).then(setTaxonomies).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    activitiesApi
      .list({
        q: q || undefined,
        city: city || undefined,
        categoryIds: selectedCategoryIds.length ? selectedCategoryIds : undefined,
        age: age || undefined,
        freeOnly: freeOnly || undefined,
        hasTrial: hasTrial || undefined,
        hasSeats: hasSeats || undefined,
        when: when || undefined,
        timeFrom: timeFrom || undefined,
        timeTo: timeTo || undefined,
        sort: sort || undefined,
        lat: hasLocation ? userLat : undefined,
        lng: hasLocation ? userLng : undefined,
        radiusKm: hasLocation ? radiusKm : undefined,
        size: 100,
      })
      .then((res) => {
        setItems(res.items)
        setTotal(res.total)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [
    q,
    city,
    selectedCategoryIds,
    age,
    freeOnly,
    hasTrial,
    hasSeats,
    when,
    timeFrom,
    timeTo,
    sort,
    hasLocation,
    userLat,
    userLng,
    radiusKm,
  ])

  function locate() {
    if (!navigator.geolocation) {
      setGeoError('Геолокация не поддерживается в этом браузере')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(pos.coords.latitude)
        setUserLng(pos.coords.longitude)
        setRadiusKm(5)
        setSort('distance')
        setMapMode(true)
        setGeoError('')
      },
      () => setGeoError('Не удалось определить местоположение. Разрешите доступ к геолокации.'),
    )
  }

  function clearLocation() {
    setUserLat(null)
    setUserLng(null)
    setGeoError('')
    if (sort === 'distance') setSort('')
  }

  function toggleCategory(id: number) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  function toggleExpand(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function clearCategories() {
    setSelectedCategoryIds([])
  }

  return (
    <>
      <section className="intro">
        <div>
          <div className="eyebrow">НАЙДИ СВОЁ</div>
          <h1>Чем займёмся сегодня?</h1>
          <p>Кружки, тренировки и интересные люди рядом с тобой.</p>
        </div>
        <AddActivityButton />
      </section>

      <div className="searchbar">
        <Search size={19} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Например, гончарное дело, хоккей, мафия..."
        />
        <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={17} /> Фильтры
        </button>
      </div>

      <div className="map-toolbar">
        <select
          className="city-select"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setMapMode(true)
          }}
          aria-label="Город"
        >
          {CITIES.map((c) => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
        <button className="locate-btn" onClick={locate}>
          <LocateFixed size={15} /> Рядом со мной
        </button>
        {hasLocation && (
          <div className="radius-control">
            <span>Радиус</span>
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
            />
            <b>{radiusKm} км</b>
            <button className="clear-loc" onClick={clearLocation} title="Сбросить местоположение">
              <X size={13} />
            </button>
          </div>
        )}
        {geoError && <span className="geo-error">{geoError}</span>}
        <div className="view-toggle">
          <button className={!mapMode ? 'active' : ''} onClick={() => setMapMode(false)}>
            <List size={14} /> Список
          </button>
          <button className={mapMode ? 'active' : ''} onClick={() => setMapMode(true)}>
            <Map size={14} /> Карта
          </button>
        </div>
      </div>

      <div className="workspace">
        <aside className="sidebar">
          <div className="side-heading">НАПРАВЛЕНИЯ</div>
          <div className="cat-list">
            {categoryTree.map((top) => {
              const hasChildren = top.children.length > 0
              const isOpen = expanded.has(top.id)
              if (!hasChildren) {
                const selected = selectedCategoryIds.includes(top.id)
                return (
                  <button
                    key={top.id}
                    className={`cat-row ${selected ? 'chosen' : ''}`}
                    onClick={() => toggleCategory(top.id)}
                  >
                    <span className="cat-icon">{top.icon ?? '✦'}</span>
                    <span className="cat-row-name">{top.name}</span>
                  </button>
                )
              }
              return (
                <div className="cat-group" key={top.id}>
                  <button className="cat-row" onClick={() => toggleExpand(top.id)}>
                    <span className="cat-icon">{top.icon ?? '✦'}</span>
                    <span className="cat-row-name">{top.name}</span>
                    <ChevronDown size={15} className={`cat-chev ${isOpen ? 'rotate' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="cat-children">
                      {top.children.map((child) => {
                        const selected = selectedCategoryIds.includes(child.id)
                        return (
                          <button
                            key={child.id}
                            className={`cat-row cat-row-child ${selected ? 'chosen' : ''}`}
                            onClick={() => toggleCategory(child.id)}
                          >
                            <span className="cat-icon">{child.icon ?? '•'}</span>
                            <span className="cat-row-name">{child.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="side-divider" />
          <div className="side-heading">ВОЗРАСТ</div>
          <select value={age} onChange={(e) => setAge(e.target.value)}>
            <option value="">Любой возраст</option>
            <option value="adults">Для взрослых</option>
            <option value="kids">Для детей</option>
          </select>

          <div className="side-heading price-heading">СТОИМОСТЬ</div>
          <div className="price-row">
            <button
              className={`chip ${!freeOnly ? 'active' : ''}`}
              onClick={() => setFreeOnly(false)}
            >
              Любая
            </button>
            <button
              className={`chip ${freeOnly ? 'active' : ''}`}
              onClick={() => setFreeOnly(true)}
            >
              Бесплатно
            </button>
          </div>

          <div className="side-heading price-heading">ДЕНЬ</div>
          <select value={when} onChange={(e) => setWhen(e.target.value)}>
            <option value="">Любой день</option>
            <option value="today">Сегодня</option>
            <option value="tonight">Сегодня вечером</option>
            <option value="tomorrow">Завтра</option>
            <option value="weekend">На выходных</option>
          </select>

          <div className="side-heading price-heading">ВРЕМЯ ЗАНЯТИЯ</div>
          <div className="time-range">
            <input type="time" value={timeFrom} onChange={(e) => setTimeFrom(e.target.value)} />
            <span>–</span>
            <input type="time" value={timeTo} onChange={(e) => setTimeTo(e.target.value)} />
          </div>

          <button className="more-filters" onClick={() => setShowFilters(!showFilters)}>
            Все фильтры <ChevronDown size={15} />
          </button>
          {showFilters && (
            <div className="extra-filters">
              <label>
                <input type="checkbox" checked={hasTrial} onChange={(e) => setHasTrial(e.target.checked)} />{' '}
                Есть пробное занятие
              </label>
              <label>
                <input type="checkbox" checked={hasSeats} onChange={(e) => setHasSeats(e.target.checked)} />{' '}
                Есть свободные места
              </label>
            </div>
          )}
        </aside>

        <section className="results">
          {selectedCategoryIds.length > 0 && (
            <div className="active-filters">
              <span className="active-filters-label">Выбрано:</span>
              {selectedCategoryIds.map((id) => {
                const t = taxonomies.find((x) => x.id === id)
                return (
                  <span className="filter-chip" key={id}>
                    {t?.name ?? id}
                    <button type="button" onClick={() => toggleCategory(id)} aria-label={`Убрать ${t?.name ?? id}`}>
                      <X size={12} />
                    </button>
                  </span>
                )
              })}
              <button className="filter-clear" onClick={clearCategories}>
                Сбросить всё
              </button>
            </div>
          )}

          <div className="results-head">
            <div>
              <strong>{total} занятий</strong>
              <span> {hasLocation ? `в радиусе ${radiusKm} км` : 'рядом с вами'}</span>
            </div>
            <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">По умолчанию</option>
              <option value="distance">Сначала ближе</option>
              <option value="price">Сначала дешевле</option>
            </select>
          </div>

          {mapMode && (
            <ActivityMap
              activities={items}
              center={hasLocation ? { lat: userLat as number, lng: userLng as number } : null}
              cityCenter={cityCenter ? { lat: cityCenter.lat, lng: cityCenter.lng } : null}
              radiusKm={hasLocation ? radiusKm : null}
            />
          )}

          {error && <ErrorBox text={error} />}
          {loading ? (
            <Spinner />
          ) : items.length === 0 ? (
            <Empty text="Ничего не найдено. Попробуйте изменить фильтры." />
          ) : (
            <div className="cards">
              {items.map((a) => (
                <ActivityCard key={a.id} activity={a} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
