
import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Leaf,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Sprout,
  Recycle
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import './Login.css'

export default function Login() {
  const { signIn } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (loading) return

    setError('')
    setLoading(true)

    try {
      await signIn(email, password)
    } catch {
      setError(
        'Не удалось войти. Проверь почту, пароль и подключение к интернету.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">

      <div className="login-decoration decoration-one" />
      <div className="login-decoration decoration-two" />

      <div className="login-container">

        <div className="login-brand">
          <div className="login-logo">
            <Leaf size={38} />
          </div>

          <h1>Eco<span>Grade</span></h1>

          <p>Твой вклад. Твоё будущее.</p>
        </div>

        <div className="login-card">

          <div className="login-heading">
            <span className="login-tag">
              SMART CITY & SUSTAINABILITY
            </span>

            <h2>С возвращением!</h2>

            <p>Войди в свой школьный аккаунт.</p>
          </div>

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >

            <label htmlFor="login-email">
              Электронная почта
            </label>

            <div className="login-input">
              <Mail size={20} />

              <input
                id="login-email"
                type="email"
                placeholder="name@school.kz"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>

            <label htmlFor="login-password">
              Пароль
            </label>

            <div className="login-input">
              <LockKeyhole size={20} />

              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Введите пароль"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={loading}
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showPassword
                    ? 'Скрыть пароль'
                    : 'Показать пароль'
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {error && (
              <div className="login-error" role="alert">
                <AlertCircle size={19} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={21}
                    className="login-spinner"
                  />
                  Выполняется вход...
                </>
              ) : (
                <>
                  Войти в аккаунт
                  <ArrowRight size={20} />
                </>
              )}
            </button>

          </form>

          <div className="login-help">
            Нет аккаунта или забыл пароль?
            <br />
            Обратись к администратору школы.
          </div>

          <div className="login-security">
            <ShieldCheck size={18} />
            Авторизация через Supabase
          </div>

        </div>

        <div className="login-values">
          <div>
            <Recycle size={21} />
            <span>Сортируй</span>
          </div>

          <div>
            <Sprout size={21} />
            <span>Развивайся</span>
          </div>

          <div>
            <Leaf size={21} />
            <span>Меняй мир</span>
          </div>
        </div>

        <p className="login-footer">
          EcoGrade © 2026 · Hackathon Edition
        </p>

      </div>
    </div>
  )
}
