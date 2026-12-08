import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { activitiesApi, bookingsApi, categoriesApi, organizationsApi } from '../api/endpoints'
import type { ActivityListItem, BookingResponse, OrganizationResponse, TaxonomyResponse } from '../api/types'
import { Empty, ErrorBox, Spinner } from '../components/State'
import { useAuth } from '../auth/AuthContext'

export default function OrganizerPage() {
  const { user } = useAuth()

  if (!user || (user.role !== 'ORGANIZER' && user.role !== 'ADMIN')) {
    return (
      <div className="profile-page">
        <h1>Кабинет организатора</h1>
        <ErrorBox text="Доступ только для организаторов. Зарегистрируйтесь в роли «Организатор»." />
        <div style={{ marginTop: 16 }}>
          <Link to="/register" className="btn-primary">
            Стать организатором
          </Link>
        </div>
      </div>
    )
  }

  return <OrganizerDashboard />
}

function OrganizerDashboard() {
  const [orgs, setOrgs] = useState<OrganizationResponse[]>([])
  const [selected, setSelected] = useState<OrganizationResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const loadOrgs = useCallback(() => {
    return organizationsApi
      .mine()
      .then((list) => {
        setOrgs(list)
        if (list.length > 0) setSelected((s) => s ?? list[0])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadOrgs().finally(() => setLoading(false))
  }, [loadOrgs])

  if (loading) return <Spinner />

  return (
    <div className="profile-page">
      <h1>Кабинет организатора</h1>

      <div className="orgs-tabs">
        {orgs.map((o) => (
          <button
            key={o.id}
            className={`chip ${selected?.id === o.id ? 'active' : ''}`}
            onClick={() => setSelected(o)}
          >
            {o.name}
          </button>
        ))}
        <CreateOrgButton onCreated={loadOrgs} />
      </div>

      {orgs.length === 0 && <CreateOrgForm onCreated={loadOrgs} />}

      {selected && <OrgPanel org={selected} />}
    </div>
  )
}

function CreateOrgButton({ onCreated }: { onCreated: () => Promise<void> }) {
  const [show, setShow] = useState(false)
  if (show) return <CreateOrgForm onCreated={onCreated} onDone={() => setShow(false)} />
  return (
    <button className="btn-secondary" onClick={() => setShow(true)}>
      + Новая организация
    </button>
  )
}

function CreateOrgForm({ onCreated, onDone }: { onCreated: () => Promise<void>; onDone?: () => void }) {
  const [form, setForm] = useState({ name: '', type: '', description: '', address: '', phone: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await organizationsApi.create({
        name: form.name,
        type: form.type || null,
        description: form.description || null,
        address: form.address || null,
        phone: form.phone || null,
      })
      await onCreated()
      setForm({ name: '', type: '', description: '', address: '', phone: '' })
      onDone?.()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="panel-form" onSubmit={submit}>
      <h3>Новая организация</h3>
      <input placeholder="Название *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      <input placeholder="Тип (студия, секция, клуб…)" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
      <textarea placeholder="Описание" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <input placeholder="Адрес" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      <input placeholder="Телефон" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      {error && <div className="error-box">{error}</div>}
      <button className="btn-primary" disabled={saving}>
        {saving ? 'Создаём…' : 'Создать организацию'}
      </button>
    </form>
  )
}

function OrgPanel({ org }: { org: OrganizationResponse }) {
  const [activities, setActivities] = useState<ActivityListItem[]>([])
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [taxonomies, setTaxonomies] = useState<TaxonomyResponse[]>([])
  const [tab, setTab] = useState<'activities' | 'bookings'>('activities')

  useEffect(() => {
    organizationsApi.activities(org.slug).then(setActivities).catch(() => {})
    organizationsApi.bookings(org.slug).then(setBookings).catch(() => {})
    categoriesApi.taxonomies({}).then(setTaxonomies).catch(() => {})
  }, [org.slug])

  function onActivityCreated() {
    organizationsApi.activities(org.slug).then(setActivities).catch(() => {})
  }

  async function setBookingStatus(id: number, status: string) {
    await bookingsApi.updateStatus(id, status)
    organizationsApi.bookings(org.slug).then(setBookings).catch(() => {})
  }

  const statusLabel: Record<string, string> = {
    PENDING: 'Ожидает',
    CONFIRMED: 'Подтверждена',
    CANCELLED: 'Отменена',
    COMPLETED: 'Завершена',
  }

  return (
    <div className="org-panel">
      <div className="org-panel-head">
        <h2>{org.name}</h2>
        <Link to={`/organizations/${org.slug}`} className="text-button">
          Публичная страница →
        </Link>
      </div>

      <div className="orgs-tabs">
        <button className={`chip ${tab === 'activities' ? 'active' : ''}`} onClick={() => setTab('activities')}>
          Занятия
        </button>
        <button className={`chip ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
          Заявки ({bookings.filter((b) => b.status === 'PENDING').length})
        </button>
      </div>

      {tab === 'activities' && (
        <div>
          <CreateActivityForm org={org} taxonomies={taxonomies} onCreated={onActivityCreated} />
          {activities.length === 0 ? (
            <Empty text="Занятий пока нет" />
          ) : (
            <div className="cards">
              {activities.map((a) => (
                <div key={a.id} className="org-activity-row">
                  <Link to={`/activities/${a.id}`}>{a.title}</Link>
                  <span className="muted">{a.primaryCategory ?? ''}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'bookings' && (
        <div>
          {bookings.length === 0 ? (
            <Empty text="Заявок пока нет" />
          ) : (
            <div className="bookings-list">
              {bookings.map((b) => (
                <div key={b.id} className="booking-row">
                  <div className="booking-info">
                    <div className="booking-title">{b.activityTitle}</div>
                    <div className="muted">
                      {b.scheduleStartTime ? `${b.scheduleStartTime} · ` : ''}
                      {statusLabel[b.status] ?? b.status}
                    </div>
                    {b.comment && <div className="muted">Комментарий: {b.comment}</div>}
                  </div>
                  <div className="booking-actions">
                    {b.status === 'PENDING' && (
                      <>
                        <button className="btn-primary small" onClick={() => setBookingStatus(b.id, 'CONFIRMED')}>
                          Подтвердить
                        </button>
                        <button className="btn-secondary small" onClick={() => setBookingStatus(b.id, 'CANCELLED')}>
                          Отклонить
                        </button>
                      </>
                    )}
                    {b.status === 'CONFIRMED' && (
                      <button className="btn-secondary small" onClick={() => setBookingStatus(b.id, 'COMPLETED')}>
                        Завершить
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function CreateActivityForm({
  org,
  taxonomies,
  onCreated,
}: {
  org: OrganizationResponse
  taxonomies: TaxonomyResponse[]
  onCreated: () => void
}) {
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({
    title: '',
    type: '',
    description: '',
    address: '',
    priceFrom: '',
    minAge: '',
    adultOnly: false,
    free: false,
    hasTrial: false,
    canComeAlone: false,
  })
  const [taxonomyIds, setTaxonomyIds] = useState<number[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const categories = taxonomies.filter((t) => t.type === 'CATEGORY')

  function toggleTaxonomy(id: number) {
    setTaxonomyIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await activitiesApi.create({
        organizationId: org.id,
        taxonomyIds,
        title: form.title,
        type: form.type || null,
        description: form.description || null,
        address: form.address || null,
        priceFrom: form.priceFrom ? Number(form.priceFrom) : null,
        minAge: form.minAge ? Number(form.minAge) : null,
        adultOnly: form.adultOnly,
        free: form.free,
        hasTrial: form.hasTrial,
        allowsSingle: true,
        canComeAlone: form.canComeAlone,
      })
      onCreated()
      setForm({ title: '', type: '', description: '', address: '', priceFrom: '', minAge: '', adultOnly: false, free: false, hasTrial: false, canComeAlone: false })
      setTaxonomyIds([])
      setShow(false)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (!show) {
    return (
      <button className="btn-primary" onClick={() => setShow(true)}>
        + Добавить занятие
      </button>
    )
  }

  return (
    <form className="panel-form" onSubmit={submit}>
      <h3>Новое занятие</h3>
      <input placeholder="Название *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      <input placeholder="Вид (гончарное дело, хоккей…)" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
      <textarea placeholder="Описание" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <input placeholder="Адрес" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      <div className="auth-row">
        <label>
          Цена от (₽)
          <input type="number" min="0" value={form.priceFrom} onChange={(e) => setForm({ ...form, priceFrom: e.target.value })} />
        </label>
        <label>
          Возраст от
          <input type="number" min="0" value={form.minAge} onChange={(e) => setForm({ ...form, minAge: e.target.value })} />
        </label>
      </div>

      <div className="check-row">
        <label>
          <input type="checkbox" checked={form.free} onChange={(e) => setForm({ ...form, free: e.target.checked })} /> Бесплатно
        </label>
        <label>
          <input type="checkbox" checked={form.adultOnly} onChange={(e) => setForm({ ...form, adultOnly: e.target.checked })} /> Только взрослые
        </label>
        <label>
          <input type="checkbox" checked={form.hasTrial} onChange={(e) => setForm({ ...form, hasTrial: e.target.checked })} /> Есть пробное
        </label>
        <label>
          <input type="checkbox" checked={form.canComeAlone} onChange={(e) => setForm({ ...form, canComeAlone: e.target.checked })} /> Можно одному
        </label>
      </div>

      <div className="taxonomy-picker">
        <div className="muted">Категории и теги (выберите хотя бы одну):</div>
        <div className="taxonomy-chips">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip ${taxonomyIds.includes(c.id) ? 'active' : ''}`}
              onClick={() => toggleTaxonomy(c.id)}
            >
              {c.icon ?? ''} {c.name}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}
      <div className="form-actions">
        <button className="btn-primary" disabled={saving || taxonomyIds.length === 0}>
          {saving ? 'Создаём…' : 'Создать занятие'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setShow(false)}>
          Отмена
        </button>
      </div>
    </form>
  )
}
