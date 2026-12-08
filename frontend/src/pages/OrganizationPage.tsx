import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Phone, Globe, Mail, CheckCircle2 } from 'lucide-react'
import { organizationsApi } from '../api/endpoints'
import type { ActivityListItem, OrganizationResponse } from '../api/types'
import ActivityCard from '../components/ActivityCard'
import { Empty, ErrorBox, Spinner } from '../components/State'

export default function OrganizationPage() {
  const { slug } = useParams()
  const [org, setOrg] = useState<OrganizationResponse | null>(null)
  const [activities, setActivities] = useState<ActivityListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    organizationsApi
      .get(slug)
      .then(setOrg)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    organizationsApi.activities(slug).then(setActivities).catch(() => {})
  }, [slug])

  if (loading) return <Spinner />
  if (error) return <ErrorBox text={error} />
  if (!org) return <ErrorBox text="Организация не найдена" />

  return (
    <div className="org-page">
      <div className="org-header">
        <div className="org-logo">{org.name.slice(0, 1).toUpperCase()}</div>
        <div className="org-title">
          <h1>
            {org.name}{' '}
            {org.verified && (
              <span title="Проверенная организация">
                <CheckCircle2 size={18} color="#4d9b7c" />
              </span>
            )}
          </h1>
          {org.type && <div className="org-type">{org.type}</div>}
        </div>
      </div>

      {org.description && <p className="org-desc">{org.description}</p>}

      <div className="org-contacts">
        {org.address && (
          <span>
            <MapPin size={14} />
            {org.address}
          </span>
        )}
        {org.phone && (
          <a href={`tel:${org.phone}`}>
            <Phone size={14} />
            {org.phone}
          </a>
        )}
        {org.email && (
          <a href={`mailto:${org.email}`}>
            <Mail size={14} />
            {org.email}
          </a>
        )}
        {org.website && (
          <a href={org.website} target="_blank" rel="noreferrer">
            <Globe size={14} />
            Сайт
          </a>
        )}
      </div>

      <h2 className="section-title">Занятия</h2>
      {activities.length === 0 ? (
        <Empty text="Пока нет опубликованных занятий" />
      ) : (
        <div className="cards org-cards">
          {activities.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}

      <div className="org-back">
        <Link to="/">← Вернуться к поиску</Link>
      </div>
    </div>
  )
}
