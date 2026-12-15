// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { TaxonomyResponse } from '../api/types'

interface Props {
  category: TaxonomyResponse
  directions: TaxonomyResponse[]
  selected: number[]
  onChange: (ids: number[]) => void
  onClose: () => void
}

const alphabet = new Intl.Collator('ru', { sensitivity: 'base', numeric: true })

export default function DirectionDialog({ category, directions, selected, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const sorted = [...directions].sort((a, b) => alphabet.compare(a.name, b.name))

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  function toggle(id: number) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  return (
    <dialog
      className="direction-dialog"
      ref={dialog}
      aria-labelledby="direction-title"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="direction-panel">
        <header>
          <h2 id="direction-title">{category.name}</h2>
          <button className="icon-btn" aria-label="Закрыть" onClick={onClose}><X size={22} /></button>
        </header>
        <div className="direction-summary">
          <span aria-live="polite">{selected.length ? `Выбрано: ${selected.length}` : 'Все направления'}</span>
          {selected.length > 0 && <button className="link-btn" onClick={() => onChange([])}>Снять все</button>}
        </div>
        <div className="direction-list" role="group" aria-label="Направления">
          {sorted.map(({ id, name }) => (
            <label key={id}>
              <input type="checkbox" checked={selected.includes(id)} onChange={() => toggle(id)} />
              {name}
            </label>
          ))}
        </div>
        <footer><button className="primary-btn" onClick={onClose}>Готово</button></footer>
      </div>
    </dialog>
  )
}