import { Link } from 'react-router-dom'
import { MapPin, Users, Heart } from 'lucide-react'
import type { ActivityListItem } from '../api/types'
import { categoryColor, categoryIcon, formatAge, formatPrice } from '../utils/format'

export default function ActivityCard({ activity }: { activity: ActivityListItem }) {
  return (
    <Link to={`/activities/${activity.id}`} className="place-card">
      <div className="place-color" style={{ background: categoryColor(activity.color) }}>
        {categoryIcon(activity)}
      </div>
      <div className="place-info">
        <div className="place-top">
          <span className="place-type">{activity.type || activity.primaryCategory || 'Занятие'}</span>
          <button className="heart" aria-label="В избранное" onClick={(e) => e.preventDefault()}>
            <Heart size={16} />
          </button>
        </div>
        <b>{activity.title}</b>
        <div className="place-meta">
          {activity.address && (
            <span>
              <MapPin size={13} />
              {activity.address}
            </span>
          )}
          <span>
            <Users size={13} />
            {formatAge(activity)}
          </span>
        </div>
        <div className="place-bottom">
          <span className="place-price">{formatPrice(activity.price)}</span>
          {activity.seatsAvailable > 0 ? (
            <span className="available">{activity.seatsAvailable} места</span>
          ) : (
            <span className="available muted">мест нет</span>
          )}
        </div>
      </div>
    </Link>
  )
}
