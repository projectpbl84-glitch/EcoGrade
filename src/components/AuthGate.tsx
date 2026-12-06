
import { useState } from 'react'

import {
  LoaderCircle,
  LogOut,
  AlertCircle
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import Login from './Login'
import App from '../App'
import TeacherDashboard from './TeacherDashboard'
import AdminDashboard from './AdminDashboard'

const roleNames = {
  student: 'Ученик',
  teacher: 'Учитель',
  admin: 'Администратор'
}

export default function AuthGate() {
  const {
    session,
    profile,
    loading,
    profileError,
    signOut
  } = useAuth()

  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLogoutError('')
    setLoggingOut(true)

    try {
      await signOut()
    } catch {
      setLogoutError(
        'Не удалось выйти. Попробуй ещё раз.'
      )
    } finally {
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <div className="auth-loading">
        <LoaderCircle
          size={40}
          className="login-spinner"
        />
        <strong>EcoGrade</strong>
        <p>Загрузка аккаунта...</p>
      </div>
    )
  }

  if (!session) {
    return <Login />
  }

  if (!profile || profileError) {
    return (
      <div className="auth-loading">
        <AlertCircle size={40} />

        <h2>Ошибка доступа</h2>

        <p>
          {profileError || 'Профиль недоступен'}
        </p>

        {logoutError && (
          <p role="alert">{logoutError}</p>
        )}

        <button
          className="auth-logout"
          style={{ background: '#164e36' }}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          Выйти из аккаунта
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="auth-account-bar">

        <div className="auth-account-info">
          <strong>{profile.full_name}</strong>
          <small>{roleNames[profile.role]}</small>
        </div>

        <button
          className="auth-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />
          Выйти
        </button>

      </div>

      {logoutError && (
        <p className="login-error" role="alert">
          {logoutError}
        </p>
      )}

      {profile.role === 'student' && (
        <App key={profile.id} />
      )}

     {profile.role === 'teacher' && (
  <TeacherDashboard key={profile.id} />
)}

      {profile.role === 'admin' && (
        <AdminDashboard key={profile.id} />
      )}
    </>
  )
}
