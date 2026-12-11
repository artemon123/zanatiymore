import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Users, Clock3, Heart, CheckCircle2, ExternalLink, Navigation } from 'lucide-react'
import { activitiesApi, bookingsApi, favoritesApi, organizationsApi } from '../api/endpoints'
import type { ActivityDetail, OrganizationResponse, ScheduleResponse } from '../api/types'
import { ErrorBox, Spinner } from '../components/State'
import ScheduleTimeline from '../components/ScheduleTimeline'
import { categoryIcon, formatAge, formatPrice } from '../utils/format'
import { yandexMapsPointUrl, yandexNaviRouteUrl } from '../utils/mapLinks'
import { useAuth } from '../auth/AuthContext'

export default function ActivityPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [activity, setActivity] = useState<ActivityDetail | null>(null)
  const [org, setOrg] = useState<OrganizationResponse | null>(null)
  const [schedules, setSchedules] = useState<ScheduleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingMessage, setBookingMessage] = useState('')
  const [favorited, setFavorited] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    activitiesApi
      .get(Number(id))
      .then((a) => {
        setActivity(a)
        return organizationsApi.get(a.organizationSlug).then(setOrg).catch(() => {})
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    activitiesApi.schedule(Number(id)).then(setSchedules).catch(() => {})
    if (user) {
      favoritesApi
        .list()
        .then((list) => setFavorited(list.some((a) => a.id === Number(id))))
        .catch(() => {})
    }
  }, [id, user])

  async function book(scheduleId?: number) {
    if (!activity) return
    try {
      await bookingsApi.create({ activityId: activity.id, scheduleId })
      setBookingMessage('Заявка отправлена! Организатор свяжется с вами.')
    } catch (e) {
      setBookingMessage((e as Error).message)
    }
  }

  async function toggleFavorite() {
    if (!activity) return
    try {
      if (favorited) {
        await favoritesApi.remove(activity.id)
        setFavorited(false)
      } else {
        await favoritesApi.add(activity.id)
        setFavorited(true)
      }
    } catch (e) {
      setBookingMessage((e as Error).message)
    }
  }

  if (loading) return <Spinner />
  if (error) return <ErrorBox text={error} />
  if (!activity) return <ErrorBox text="Занятие не найдено" />

  const orgName = org?.name ?? activity.organizationName
  const orgInitial = (orgName || '?').slice(0, 1).toUpperCase()

  const addresses: { label: string; address: string | null; lat: number | null; lng: number | null }[] = [
    { label: 'Адрес занятия', address: activity.address, lat: activity.lat, lng: activity.lng },
  ]
  if (org && org.address && org.address !== activity.address) {
    addresses.push({ label: 'Адрес организации', address: org.address, lat: org.lat, lng: org.lng })
  }

  return (
    <div className="detail-page">
      <div className="detail-card">
        {/* Шапка: организация / владелец занятия */}
        <header className="detail-org-head">
          <div className="org-logo">{orgInitial}</div>
          <div className="detail-org-info">
            <span className="detail-org-eyebrow">Организация</span>
            <Link to={`/organizations/${activity.organizationSlug}`} className="detail-org-name">
              {orgName}
              {org?.verified && <CheckCircle2 size={16} color="#4d9b7c" />}
            </Link>
            {org?.type && <div className="org-type">{org.type}</div>}
            <Link to={`/organizations/${activity.organizationSlug}`} className="org-link">
              Страница организации →
            </Link>
          </div>
          <button className="heart" onClick={toggleFavorite} aria-label="В избранное">
            <Heart size={18} fill={favorited ? '#397e65' : 'none'} color={favorited ? '#397e65' : '#aab0b7'} />
          </button>
        </header>

        {/* Занятие */}
        <div className="detail-activity">
          <span className="detail-type">
            {categoryIcon(activity)} {activity.type || activity.primaryCategory || 'Занятие'}
          </span>
          <h1>{activity.title}</h1>
          <div className="detail-meta">
            <span>
              <Users size={14} />
              {formatAge(activity)}
            </span>
          </div>
          <div className="detail-price">{formatPrice(activity.price)}</div>
          {activity.description && <p className="detail-desc">{activity.description}</p>}
          <div className="detail-tags">
            {activity.taxonomies.map((t) => (
              <span key={t.id} className="tag">
                {t.icon ?? ''} {t.name}
              </span>
            ))}
          </div>
        </div>

        {/* Раздел: адреса и график */}
        <section className="detail-section">
          <h2 className="detail-section-title">Адреса и график</h2>
          <div className="detail-addresses">
            {addresses.map((a) => (
              <div className="address-item" key={a.label}>
                <MapPin size={14} />
                <div className="address-body">
                  <span className="address-label">{a.label}</span>
                  <span className="address-text">{a.address || 'Адрес уточняется'}</span>
                  {a.lat != null && a.lng != null && (
                    <div className="place-actions">
                      <a
                        href={yandexMapsPointUrl(a.lat, a.lng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="place-action-link"
                      >
                        <ExternalLink size={13} /> Открыть в Яндекс.Картах
                      </a>
                      <a href={yandexNaviRouteUrl(a.lat, a.lng)} className="place-action-link">
                        <Navigation size={13} /> Маршрут в Навигаторе
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {schedules.length > 0 ? (
            <div className="schedule-block">
              <h3>
                <Clock3 size={15} /> Расписание
              </h3>
              <ScheduleTimeline
                schedules={schedules}
                canBook={!!user}
                onBook={(scheduleId) => book(scheduleId)}
              />
              <div className="timeline-legend">
                <span>
                  <i style={{ background: '#f0f7f3', border: '1px solid #b6d8c8' }} /> занятие
                </span>
                <span>
                  <i style={{ background: '#e4f2ec', border: '1px solid #b6d8c8' }} /> сегодня
                </span>
                <span>
                  <i style={{ background: '#e0533d' }} /> текущее время
                </span>
              </div>
            </div>
          ) : (
            <p className="tl-empty">Расписание уточняется</p>
          )}
        </section>

        <div className="booking-actions">
          <button className="btn-primary" disabled={!user} onClick={() => book()}>
            Оставить заявку
          </button>
          {!user && (
            <Link to="/login" className="btn-secondary">
              Войти, чтобы записаться
            </Link>
          )}
        </div>
        {bookingMessage && <div className="booking-message">{bookingMessage}</div>}
      </div>
    </div>
  )
}
