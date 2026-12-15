// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

// Отступ карточки от точки пина: над пином (высота активного пина + зазор) и под ним
const POPUP_GAP_TOP = 64
const POPUP_GAP_BOTTOM = 18
import type { MouseEvent as ReactMouseEvent } from 'react'
import { Heart, MapPin, X } from 'lucide-react'
import type { ActivityListItem } from '../api/types'
import { activityType, formatAge, formatDistance, formatPrice } from '../utils/format'
import { loadYandexMaps, YANDEX_MAPS_API_KEY } from '../utils/ymaps'
import type { YMap, YMaps } from '../utils/ymaps'
import TodaySchedule from './TodaySchedule'
import Thumb from './Thumb'

export const CITY_CENTERS: Record<string, [number, number]> = {
  'Санкт-Петербург': [59.9386, 30.3141],
  'Москва': [55.7558, 37.6173],
}

/** Управление картой снаружи (кнопки зума, геолокация). */
export interface MapApi {
  zoomIn: () => void
  zoomOut: () => void
  setView: (center: [number, number], zoom: number) => void
}

// ---- Иконки пинов (SVG → data URI) ----
function pinDataUri(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
    <defs><filter id="s" x="-30%" y="-20%" width="160%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#28147a" flood-opacity=".38"/></filter></defs>
    <g filter="url(#s)" transform="translate(3 2)">
      <path d="M17 1.5C8.4 1.5 1.5 8.3 1.5 16.8 1.5 28.4 17 42.5 17 42.5s15.5-14.1 15.5-25.7C32.5 8.3 25.6 1.5 17 1.5z" fill="#5b3cf0" stroke="#fff" stroke-width="2.4"/>
      <circle cx="17" cy="16.6" r="6.2" fill="#fff"/>
    </g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
const PIN_HREF = pinDataUri()
// Остриё пина в SVG находится в точке (20, 46.5) при размере 40×50
const PIN = { size: [32, 40], offset: [-16, -37] }
const PIN_ACTIVE = { size: [44, 55], offset: [-22, -51] }
const USER_HREF = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34"><circle cx="17" cy="17" r="15" fill="#5b3cf0" fill-opacity=".2"/><circle cx="17" cy="17" r="8" fill="#5b3cf0" stroke="#fff" stroke-width="3"/></svg>',
)}`

function pinOptions(active: boolean) {
  const p = active ? PIN_ACTIVE : PIN
  return {
    iconLayout: 'default#image',
    iconImageHref: PIN_HREF,
    iconImageSize: p.size,
    iconImageOffset: p.offset,
    zIndex: active ? 1000 : 100,
    zIndexHover: 1100,
  }
}

interface Props {
  items: ActivityListItem[]
  selected: ActivityListItem | null
  onSelect: (id: number | null) => void
  city: string
  scheduleLabel?: string
  now: Date
  userLocation: [number, number] | null
  radiusKm: number
  isFavorite: (id: number) => boolean
  onToggleFavorite: (id: number, e: ReactMouseEvent) => void
  onReady: (api: MapApi) => void
}

export default function MapView({
  items, selected, onSelect, city, now, scheduleLabel, userLocation, radiusKm, isFavorite, onToggleFavorite, onReady,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const ymRef = useRef<YMaps>(null)
  const mapRef = useRef<YMap>(null)
  const pinsRef = useRef<YMap>(null) // GeoObjectCollection с пинами
  const userRef = useRef<YMap>(null) // GeoObjectCollection с геолокацией
  const placemarks = useRef(new Map<number, YMap>())
  const activePinId = useRef<number | null>(null)

  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [place, setPlace] = useState<'top' | 'bottom'>('top')

  // Актуальные значения для обработчиков событий карты
  const onSelectRef = useRef(onSelect)
  const selectedRef = useRef(selected)
  onSelectRef.current = onSelect
  selectedRef.current = selected

  const withCoords = useMemo(() => items.filter((i) => i.lat != null && i.lng != null), [items])
  const itemsKey = withCoords.map((i) => i.id).join(',')

  /** Пересчитывает экранную позицию карточки над выбранным пином. */
  function updatePos(tick?: { zoom: number; globalPixelCenter: [number, number] }) {
    const map = mapRef.current
    const s = selectedRef.current
    if (!map || !s || s.lat == null || s.lng == null) {
      setPos(null)
      return
    }
    const zoom = tick?.zoom ?? map.getZoom()
    const center = tick?.globalPixelCenter ?? map.getGlobalPixelCenter()
    const g = map.options.get('projection').toGlobalPixels([s.lat, s.lng], zoom)
    const size = map.container.getSize()
    setPos({ x: g[0] - center[0] + size[0] / 2, y: g[1] - center[1] + size[1] / 2 })
  }

  /** Сдвигает карту, если карточка вылезла за край контейнера. */
  function ensurePopupVisible() {
    const map = mapRef.current
    const el = popupRef.current
    const box = containerRef.current?.getBoundingClientRect()
    if (!map || !el || !box) return
    const r = el.getBoundingClientRect()
    const pad = 16
    let dx = 0
    let dy = 0
    if (r.top < box.top + pad) dy = r.top - box.top - pad
    else if (r.bottom > box.bottom - pad) dy = r.bottom - box.bottom + pad
    if (r.left < box.left + pad) dx = r.left - box.left - pad
    else if (r.right > box.right - 90) dx = r.right - box.right + 90 // справа кнопки зума
    if (dx || dy) {
      const c = map.getGlobalPixelCenter()
      map.setGlobalPixelCenter([c[0] + dx, c[1] + dy], map.getZoom(), { duration: 250 })
    }
  }

  // Инициализация карты
  useEffect(() => {
    let destroyed = false
    loadYandexMaps()
      .then((ym) => {
        if (destroyed || !containerRef.current) return
        ymRef.current = ym
        const map = new ym.Map(
          containerRef.current,
          { center: CITY_CENTERS[city] ?? CITY_CENTERS['Санкт-Петербург'], zoom: 11, controls: [] },
          { suppressMapOpenBlock: true, yandexMapDisablePoiInteractivity: true, avoidFractionalZoom: false },
        )
        mapRef.current = map
        pinsRef.current = new ym.GeoObjectCollection()
        userRef.current = new ym.GeoObjectCollection()
        map.geoObjects.add(userRef.current)
        map.geoObjects.add(pinsRef.current)

        map.events.add('click', () => onSelectRef.current(null))
        map.events.add('actiontick', (e: YMap) => updatePos(e.get('tick')))
        map.events.add(['actionend', 'boundschange', 'sizechange'], () => updatePos())

        onReady({
          zoomIn: () => map.setZoom(map.getZoom() + 1, { duration: 200, checkZoomRange: true }),
          zoomOut: () => map.setZoom(map.getZoom() - 1, { duration: 200, checkZoomRange: true }),
          setView: (c, z) => map.setCenter(c, z, { duration: 300 }),
        })
        setReady(true)
      })
      .catch((e) => {
        if (!destroyed) setLoadError(e instanceof Error ? e.message : 'Не удалось загрузить Яндекс Карты')
      })
    return () => {
      destroyed = true
      mapRef.current?.destroy()
      mapRef.current = null
      placemarks.current.clear()
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Пины + подгонка масштаба под найденные занятия
  useEffect(() => {
    const ym = ymRef.current
    const map = mapRef.current
    const coll = pinsRef.current
    if (!ready || !ym || !map || !coll) return
    coll.removeAll()
    placemarks.current.clear()
    const activeId = selectedRef.current?.id ?? null
    activePinId.current = activeId
    withCoords.forEach((a) => {
      const pm = new ym.Placemark([a.lat, a.lng], { hintContent: a.title }, pinOptions(a.id === activeId))
      pm.events.add('click', () => onSelectRef.current(a.id))
      coll.add(pm)
      placemarks.current.set(a.id, pm)
    })

    const done = () => {
      updatePos()
      setTimeout(ensurePopupVisible, 60)
    }
    if (withCoords.length === 0) {
      map.setCenter(CITY_CENTERS[city] ?? CITY_CENTERS['Санкт-Петербург'], 11)
      done()
    } else if (withCoords.length === 1) {
      map.setCenter([withCoords[0].lat, withCoords[0].lng], 14)
      done()
    } else {
      map.setBounds(coll.getBounds(), { checkZoomRange: true, preciseZoom: true, zoomMargin: [40, 100, 40, 40] }).then(() => {
        if (map.getZoom() > 15) map.setZoom(15)
        done()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, itemsKey, city])

  // Подсветка выбранного пина
  useEffect(() => {
    if (!ready) return
    const prev = activePinId.current
    const next = selected?.id ?? null
    if (prev != null && prev !== next) placemarks.current.get(prev)?.options.set(pinOptions(false))
    if (next != null) placemarks.current.get(next)?.options.set(pinOptions(true))
    activePinId.current = next
    updatePos()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selected?.id])

  // После того как карточка отрисовалась на новом месте — убеждаемся, что она видна целиком
  useLayoutEffect(() => {
    if (!selected) return
    const t = setTimeout(ensurePopupVisible, 30)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  // Карточка над пином, а если сверху не хватает места — под ним
  useLayoutEffect(() => {
    const el = popupRef.current
    const mapH = containerRef.current?.clientHeight ?? 0
    if (!el || !pos) return
    const h = el.offsetHeight
    const fitsTop = pos.y - POPUP_GAP_TOP - h >= 8
    const fitsBottom = pos.y + POPUP_GAP_BOTTOM + h <= mapH - 8
    const next = fitsTop || !fitsBottom ? 'top' : 'bottom'
    if (next !== place) setPlace(next)
  }, [pos, place, selected?.id])

  // Геолокация пользователя и радиус поиска
  useEffect(() => {
    const ym = ymRef.current
    const coll = userRef.current
    if (!ready || !ym || !coll) return
    coll.removeAll()
    if (!userLocation) return
    coll.add(new ym.Circle([userLocation, radiusKm * 1000], {}, {
      fillColor: '#7c62f51f', strokeColor: '#7c62f5', strokeOpacity: 0.6, strokeWidth: 1, interactivityModel: 'default#transparent',
    }))
    coll.add(new ym.Placemark(userLocation, {}, {
      iconLayout: 'default#image', iconImageHref: USER_HREF, iconImageSize: [34, 34], iconImageOffset: [-17, -17],
      interactivityModel: 'default#transparent',
    }))
  }, [ready, userLocation, radiusKm])

  return (
    <div className="ymap-root">
      <div ref={containerRef} className="ymap" />

      {loadError && (
        <div className="map-message" role="alert">
          <b>{loadError}</b>
          <span>{YANDEX_MAPS_API_KEY
            ? 'Проверьте соединение и ограничения ключа Яндекс Карт для этого адреса.'
            : 'Карта запрашивалась без ключа. Укажите ключ JavaScript API Яндекс Карт и пересоберите фронтенд.'}</span>
        </div>
      )}


      {selected && pos && (
        <div
          ref={popupRef}
          className={`map-popup ${place}`}
          style={{ left: pos.x, top: place === 'top' ? pos.y - POPUP_GAP_TOP : pos.y + POPUP_GAP_BOTTOM }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="popup-card">
            <div className="popup-head">
              <Thumb activity={selected} className="popup-thumb" />
              <div className="popup-info">
                <b className="popup-title">{selected.title}</b>
                <div className="popup-sub">{activityType(selected)} · {selected.organizationName}</div>
                <div className="popup-meta">
                  <span><MapPin size={14} />{formatDistance(selected.distanceKm) ?? selected.address ?? selected.city}</span>
                </div>
                <div className="popup-tags">
                  {formatPrice(selected.price) && <span>{formatPrice(selected.price)}</span>}
                  <span>{formatAge(selected)}</span>
                </div>
              </div>
              <div className="popup-actions">
                <button className="icon-btn" onClick={() => onSelect(null)} aria-label="Закрыть"><X size={20} /></button>
                <button
                  className={`icon-btn ${isFavorite(selected.id) ? 'fav' : ''}`}
                  onClick={(e) => onToggleFavorite(selected.id, e)}
                  aria-label="В избранное"
                >
                  <Heart size={20} fill={isFavorite(selected.id) ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <div className="popup-section-title">Расписание {scheduleLabel ?? 'на сегодня'}</div>
            {scheduleLabel ? (
              <div className="future-slots">
                {[...selected.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).map((slot) => (
                  <span key={slot.id}>{slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}</span>
                ))}
              </div>
            ) : <TodaySchedule activity={selected} now={now} />}
          </div>
        </div>
      )}
    </div>
  )
}
