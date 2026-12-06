
import { useEffect, useState, useRef } from 'react'

import {
  GraduationCap,
  Recycle,
  Clock,
  CheckCircle2,
  XCircle,
  Coins,
  RefreshCw,
  User,
  Search,
  ClipboardList,
  X,
  LoaderCircle,
  AlertCircle
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import {
  getTeacherQuests,
  approveQuest,
  rejectQuest
} from '../lib/teacherApi'

import type {
  TeacherQuest
} from '../lib/teacherApi'

import TeacherStore from './TeacherStore'
import TeacherRecycling from './TeacherRecycling'
import './TeacherDashboard.css'

type Filter = 'all' | 'pending' | 'approved' | 'rejected'

const statusNames = {
  pending: 'На проверке',
  approved: 'Подтверждено',
  rejected: 'Отклонено'
}

export default function TeacherDashboard() {
  const { profile } = useAuth()
  const [storeOpen, setStoreOpen] = useState(false)
  const [recyclingOpen, setRecyclingOpen] = useState(false)

  const [quests, setQuests] = useState<TeacherQuest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState<Filter>('pending')
  const [search, setSearch] = useState('')

  const [selected, setSelected] =
    useState<TeacherQuest | null>(null)

  const [reason, setReason] = useState('')

  const operationLock = useRef(false)

  async function refresh() {
    setLoading(true)
    setError('')

    try {
      const data = await getTeacherQuests()
      setQuests(data)
    } catch {
      setError('Не удалось загрузить заявки.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    getTeacherQuests()
      .then(data => {
        if (!cancelled) setQuests(data)
      })
      .catch(() => {
        if (!cancelled) {
          setError('Не удалось загрузить заявки.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!message) return

    const timer = setTimeout(
      () => setMessage(''),
      4000
    )

    return () => clearTimeout(timer)
  }, [message])

  const pending = quests.filter(
    q => q.status === 'pending'
  ).length

  const approved = quests.filter(
    q => q.status === 'approved'
  ).length

  const rejected = quests.filter(
    q => q.status === 'rejected'
  ).length

  const totalPoints = quests
    .filter(q => q.status === 'approved')
    .reduce((sum, q) => sum + q.points, 0)

  const filtered = quests.filter(q => {
    const matchesFilter =
      filter === 'all' || q.status === filter

    const query = search.trim().toLowerCase()

    const matchesSearch = [
      q.student_name,
      q.class_name,
      q.quest_title
    ].some(value =>
      value.toLowerCase().includes(query)
    )

    return matchesFilter && matchesSearch
  })

  async function handleApprove(quest: TeacherQuest) {
    if (operationLock.current || loading) return

    const confirmed = window.confirm(
      `Подтвердить задание «${quest.quest_title}»?`
    )

    if (!confirmed) return

    operationLock.current = true
    setBusy(true)
    setError('')

    try {
      const points = await approveQuest(quest.id)

      setMessage(`Ученику начислено ${points} EP`)

      await refresh()
    } catch {
      await refresh()
      setError(
        'Не удалось подтвердить заявку. Проверь её текущий статус.'
      )
    } finally {
      operationLock.current = false
      setBusy(false)
    }
  }

  async function handleReject() {
    if (
      !selected ||
      reason.trim().length < 3 ||
      operationLock.current ||
      loading
    ) return

    operationLock.current = true
    setBusy(true)
    setError('')

    try {
      await rejectQuest(selected.id, reason)

      setSelected(null)
      setReason('')
      setMessage('Заявка отклонена')

      await refresh()
    } catch {
      await refresh()
      setError(
        'Не удалось отклонить заявку. Проверь её текущий статус.'
      )
    } finally {
      operationLock.current = false
      setBusy(false)
    }
  }

  if (storeOpen) return <TeacherStore onClose={() => setStoreOpen(false)} />

  if (recyclingOpen) {
    return <TeacherRecycling onClose={() => {
      setRecyclingOpen(false)
      void refresh()
    }} />
  }

  return (
    <main className="teacher-dashboard">

      <header className="teacher-hero">
        <div className="teacher-hero-icon">
          <GraduationCap size={32} />
        </div>

        <div>
          <small>ECOGRADE · TEACHER</small>
          <h1>Кабинет учителя</h1>
          <p>{profile?.full_name}</p>
        </div>
      </header>

      <button className="teacher-approve" disabled={busy || Boolean(selected)} onClick={() => setStoreOpen(true)}>EcoStore · Заявки на награды</button>

      <section className="teacher-heading" aria-label="Разделы кабинета">
        <div>
          <h2>EcoQuest</h2>
          <p>Проверка заданий учеников</p>
        </div>
        <button
          className="teacher-approve"
          disabled={busy || Boolean(selected)}
          onClick={() => setRecyclingOpen(true)}
        >
          <Recycle size={20} />
          EcoStation
        </button>
      </section>

      <section className="teacher-heading">
        <div>
          <h2>Обзор активности</h2>
          <p>Экологические задания школы</p>
        </div>

        <button
          className="teacher-refresh"
          onClick={() => void refresh()}
          disabled={loading || busy}
          aria-label="Обновить данные"
        >
          <RefreshCw size={20} />
        </button>
      </section>

      <div className="teacher-stats">

        <article className="teacher-stat">
          <Clock color="#c58a27" />
          <strong>{loading ? '—' : pending}</strong>
          <span>На проверке</span>
        </article>

        <article className="teacher-stat">
          <CheckCircle2 color="#21864a" />
          <strong>{loading ? '—' : approved}</strong>
          <span>Подтверждено</span>
        </article>

        <article className="teacher-stat">
          <Coins color="#21864a" />
          <strong>{loading ? '—' : totalPoints}</strong>
          <span>EP за задания</span>
        </article>

        <article className="teacher-stat">
          <XCircle color="#b84438" />
          <strong>{loading ? '—' : rejected}</strong>
          <span>Отклонено</span>
        </article>

      </div>

      <section className="teacher-heading">
        <div>
          <h2>Заявки учеников</h2>
          <p>Проверяй выполненные задания</p>
        </div>

        <ClipboardList size={24} />
      </section>

      <div className="teacher-search">
        <Search size={20} />

        <input
          placeholder="Поиск ученика, класса..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="teacher-filters">
        {([
          ['pending', 'На проверке'],
          ['approved', 'Принятые'],
          ['rejected', 'Отклонённые'],
          ['all', 'Все']
        ] as const).map(([value, label]) => (
          <button
            key={value}
            className={
              filter === value ? 'active' : ''
            }
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="teacher-error" role="alert">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="teacher-empty">
          <LoaderCircle
            className="teacher-spinner"
            size={32}
          />
          <p>Загрузка заявок...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="teacher-empty">
          <ClipboardList size={40} />
          <h3>Заявок пока нет</h3>
          <p>Здесь появятся задания учеников.</p>
        </div>
      ) : (
        filtered.map(quest => (
          <article
            className="teacher-quest"
            key={quest.id}
          >

            <div className="teacher-student">
              <div className="teacher-avatar">
                <User size={23} />
              </div>

              <div className="teacher-student-info">
                <h3>{quest.student_name}</h3>
                <p>{quest.class_name}</p>
              </div>

              <span
                className={`teacher-status ${quest.status}`}
              >
                {statusNames[quest.status]}
              </span>
            </div>

            <div className="teacher-quest-body">
              <h3>{quest.quest_title}</h3>
              <p>{quest.quest_description}</p>

              <div className="teacher-quest-meta">
                <strong>+{quest.points} EP</strong>

                <small>
                  {new Date(
                    quest.created_at
                  ).toLocaleString('ru-RU')}
                </small>
              </div>
            </div>

            {quest.status === 'pending' && (
              <div className="teacher-actions">

                <button
                  className="teacher-approve"
                  disabled={busy || loading}
                  onClick={() =>
                    void handleApprove(quest)
                  }
                >
                  <CheckCircle2 size={17} />
                  Подтвердить
                </button>

                <button
                  className="teacher-reject"
                  disabled={busy || loading}
                  onClick={() => {
                    setSelected(quest)
                    setReason('')
                  }}
                >
                  <XCircle size={17} />
                  Отклонить
                </button>

              </div>
            )}

          </article>
        ))
      )}

      {message && (
        <div className="teacher-toast" role="status">
          <CheckCircle2 size={21} />
          {message}
        </div>
      )}

      {selected && (
        <div className="teacher-overlay">

          <section
            className="teacher-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Отклонение задания"
          >

            <button
              className="teacher-close"
              disabled={busy}
              onClick={() => setSelected(null)}
              aria-label="Закрыть"
            >
              <X size={23} />
            </button>

            <XCircle
              size={40}
              color="#b84438"
            />

            <h2>Отклонить задание</h2>

            <p>{selected.quest_title}</p>

            <label htmlFor="reject-reason">
              Причина отклонения
            </label>

            <textarea
              id="reject-reason"
              placeholder="Объясни ученику причину..."
              value={reason}
              maxLength={500}
              disabled={busy}
              onChange={e => setReason(e.target.value)}
            />

            <small>{reason.length}/500</small>

            {error && (
              <p role="alert">{error}</p>
            )}

            <button
              className="teacher-reject"
              disabled={
                busy ||
                loading ||
                reason.trim().length < 3
              }
              onClick={() => void handleReject()}
            >
              {busy
                ? 'Обработка...'
                : 'Отклонить заявку'}
            </button>

          </section>
        </div>
      )}

    </main>
  )
}
