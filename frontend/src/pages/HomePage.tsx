import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, ChevronDown } from 'lucide-react'
import { activitiesApi, categoriesApi } from '../api/endpoints'
import type { ActivityListItem, TaxonomyResponse } from '../api/types'
import ActivityCard from '../components/ActivityCard'
import { Empty, ErrorBox, Spinner } from '../components/State'
import { AddActivityButton } from '../components/Layout'

export default function HomePage() {
  const [taxonomies, setTaxonomies] = useState<TaxonomyResponse[]>([])
  const [items, setItems] = useState<ActivityListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [age, setAge] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const [hasTrial, setHasTrial] = useState(false)
  const [hasSeats, setHasSeats] = useState(false)
  const [when, setWhen] = useState('')
  const [sort, setSort] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const topCategories = useMemo(
    () => taxonomies.filter((t) => t.type === 'CATEGORY' && t.parentId == null),
    [taxonomies],
  )
  const subCategories = useMemo(
    () => taxonomies.filter((t) => t.type === 'CATEGORY' && t.parentId === categoryId),
    [taxonomies, categoryId],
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
        categoryId,
        age: age || undefined,
        freeOnly: freeOnly || undefined,
        hasTrial: hasTrial || undefined,
        hasSeats: hasSeats || undefined,
        when: when || undefined,
        sort: sort || undefined,
        size: 100,
      })
      .then((res) => {
        setItems(res.items)
        setTotal(res.total)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q, categoryId, age, freeOnly, hasTrial, hasSeats, when, sort])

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

      <div className="workspace">
        <aside className="sidebar">
          <div className="side-heading">
            НАПРАВЛЕНИЯ <span>Выбрать</span>
          </div>
          <button
            className={`category ${categoryId == null ? 'chosen' : ''}`}
            onClick={() => setCategoryId(undefined)}
          >
            <span className="cat-icon">✦</span>Все занятия
            <span className="cat-count">{total}</span>
          </button>
          {topCategories.map((c) => (
            <button
              key={c.id}
              className={`category ${categoryId === c.id ? 'chosen' : ''}`}
              onClick={() => setCategoryId(categoryId === c.id ? undefined : c.id)}
            >
              <span className="cat-icon">{c.icon ?? '✦'}</span>
              {c.name}
            </button>
          ))}

          {subCategories.length > 0 && (
            <>
              <div className="side-divider" />
              <div className="side-heading">ПОДКАТЕГОРИИ</div>
              {subCategories.map((c) => (
                <button
                  key={c.id}
                  className={`category ${categoryId === c.id ? 'chosen' : ''}`}
                  onClick={() => setCategoryId(c.id)}
                >
                  <span className="cat-icon">{c.icon ?? '•'}</span>
                  {c.name}
                </button>
              ))}
            </>
          )}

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

          <div className="side-heading price-heading">ВРЕМЯ</div>
          <select value={when} onChange={(e) => setWhen(e.target.value)}>
            <option value="">Любое время</option>
            <option value="today">Сегодня</option>
            <option value="tonight">Сегодня вечером</option>
            <option value="tomorrow">Завтра</option>
            <option value="weekend">На выходных</option>
          </select>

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
          <div className="results-head">
            <div>
              <strong>{total} занятий</strong>
              <span> рядом с вами</span>
            </div>
            <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">По умолчанию</option>
              <option value="distance">Сначала ближе</option>
              <option value="price">Сначала дешевле</option>
            </select>
          </div>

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
