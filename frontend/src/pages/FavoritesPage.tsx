import { useEffect, useState } from 'react'
import { favoritesApi } from '../api/endpoints'
import type { ActivityListItem } from '../api/types'
import ActivityCard from '../components/ActivityCard'
import { Empty, ErrorBox, Spinner } from '../components/State'

export default function FavoritesPage() {
  const [items, setItems] = useState<ActivityListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    favoritesApi
      .list()
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />
  if (error) return <ErrorBox text={error} />

  return (
    <div className="profile-page">
      <h1>Избранное</h1>
      {items.length === 0 ? (
        <Empty text="В избранном пусто — отмечайте занятия сердечком" />
      ) : (
        <div className="cards">
          {items.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}
    </div>
  )
}
