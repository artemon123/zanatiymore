import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    role: 'USER',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        role: form.role,
      })
      navigate(form.role === 'ORGANIZER' ? '/organizer' : '/')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h1>Регистрация</h1>
        <p className="auth-sub">Создайте аккаунт посетителя или организатора</p>

        <label>
          Роль
          <select value={form.role} onChange={(e) => set('role', e.target.value)}>
            <option value="USER">Посетитель</option>
            <option value="ORGANIZER">Организатор</option>
          </select>
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
        </label>
        <label>
          Пароль (мин. 8 символов)
          <input
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            minLength={8}
            required
          />
        </label>
        <div className="auth-row">
          <label>
            Имя
            <input value={form.firstName} onChange={(e) => set('firstName', e.target.value)} />
          </label>
          <label>
            Фамилия
            <input value={form.lastName} onChange={(e) => set('lastName', e.target.value)} />
          </label>
        </div>
        <label>
          Телефон
          <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+79990000000" />
        </label>
        {error && <div className="error-box">{error}</div>}
        <button className="btn-primary" disabled={loading}>
          {loading ? 'Создаём…' : 'Зарегистрироваться'}
        </button>
        <div className="auth-alt">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </div>
      </form>
    </div>
  )
}
