
import { useEffect, useRef, useState } from 'react'

import {
  ArrowLeft,
  Recycle,
  Clock,
  CheckCircle2,
  XCircle,
  Scale,
  Coins,
  Search,
  RefreshCw,
  MapPin,
  AlertCircle
} from 'lucide-react'

import {
  getTeacherRecycling,
  approveRecycling,
  rejectRecycling
} from '../lib/recyclingTeacherApi'

import type {
  TeacherRecyclingItem
} from '../lib/recyclingTeacherApi'

import './TeacherRecycling.css'

type Props = {
  onClose: () => void
}

type Filter =
  | 'all'
  | 'pending'
  | 'approved'
  | 'rejected'

const statusNames = {
  pending: 'На проверке',
  approved: 'Принято',
  rejected: 'Отклонено'
}

export default function TeacherRecycling({
  onClose
}: Props) {

  const [items, setItems] =
    useState<TeacherRecyclingItem[]>([])

  const [filter, setFilter] =
    useState<Filter>('pending')

  const [search, setSearch] = useState('')

  const [weights, setWeights] =
    useState<Record<string, string>>({})

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [rejectId, setRejectId] =
    useState<string | null>(null)

  const [reason, setReason] = useState('')

  const lock = useRef(false)

  useEffect(() => {
    let cancelled = false

    getTeacherRecycling()
      .then(data => {
        if (!cancelled) setItems(data)
      })
      .catch(() => {
        if (!cancelled) {
          setError('Не удалось загрузить заявки')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  async function refresh() {
    setLoading(true)
    setError('')

    try {
      setItems(await getTeacherRecycling())
    } catch {
      setError('Не удалось обновить заявки')
    } finally {
      setLoading(false)
    }
  }

  const pending = items.filter(
    item => item.status === 'pending'
  )

  const approved = items.filter(
    item => item.status === 'approved'
  )

  const rejected = items.filter(
    item => item.status === 'rejected'
  )

  const totalWeight = approved.reduce(
    (sum, item) => sum + Number(item.weight_kg),
    0
  )

  const totalPoints = approved.reduce(
    (sum, item) => sum + Number(item.points_awarded),
    0
  )

  const visibleItems = items.filter(item => {
    const matchesFilter =
      filter === 'all' || item.status === filter

    const text = [
      item.student_name,
      item.class_name,
      item.material_name,
      item.station_name
    ].join(' ').toLowerCase()

    return (
      matchesFilter &&
      text.includes(search.trim().toLowerCase())
    )
  })

  function getWeight(item: TeacherRecyclingItem) {
    return weights[item.id] ?? String(item.weight_kg)
  }

  function validWeight(raw: string) {
    const value = Number(raw.replace(',', '.'))

    return (
      /^\d+(?:[.,]\d{1,3})?$/.test(raw.trim()) &&
      Number.isFinite(value) &&
      value >= 0.1 &&
      value <= 50
    )
  }

  async function handleApprove(
    item: TeacherRecyclingItem
  ) {
    if (lock.current || loading) return

    const raw = getWeight(item)

    if (!validWeight(raw)) {
      setError('Допустимый вес: от 0,1 до 50 кг')
      return
    }

    const weight = Number(raw.replace(',', '.'))

    const confirmed = window.confirm(
      `Подтвердить приём ${weight} кг?`
    )

    if (!confirmed) return

    lock.current = true

    setBusy(true)
    setError('')
    setMessage('')

    try {
      const points = await approveRecycling(
        item.id,
        weight
      )

      setMessage(`Начислено ${points} EP ученику`)

    } catch {
      setError(
        'Не удалось подтвердить операцию. Проверь статус заявки.'
      )
    } finally {
      await refresh()

      lock.current = false
      setBusy(false)
    }
  }

  async function handleReject() {
    if (
      !rejectId ||
      lock.current ||
      reason.trim().length < 3 ||
      reason.trim().length > 500
    ) return

    lock.current = true

    setBusy(true)
    setError('')
    setMessage('')

    try {
      await rejectRecycling(
        rejectId,
        reason.trim()
      )

      setRejectId(null)
      setReason('')
      setMessage('Заявка отклонена')

    } catch {
      setError('Не удалось отклонить заявку')
    } finally {
      try {
        setItems(await getTeacherRecycling())
      } catch {
        setError('Не удалось обновить список')
      }

      lock.current = false
      setBusy(false)
    }
  }

  return (
    <main className="tr-dashboard">

      <header className="tr-header">

        <button
          className="tr-back"
          disabled={busy}
          onClick={onClose}
        >
          <ArrowLeft size={20} />
          Назад
        </button>

        <button
          className="tr-back"
          disabled={busy || loading}
          onClick={() => void refresh()}
        >
          <RefreshCw size={18} />
          Обновить
        </button>

      </header>

      <section className="tr-hero">

        <Recycle size={44} />

        <small>ECOGRADE · TEACHER</small>

        <h1>Управление EcoStation</h1>

        <p>
          Приём, взвешивание и подтверждение
          сдачи вторсырья.
        </p>

      </section>

      <section className="tr-stats">

        <article>
          <Clock size={23} />
          <strong>{pending.length}</strong>
          <span>На проверке</span>
        </article>

        <article>
          <CheckCircle2 size={23} />
          <strong>{approved.length}</strong>
          <span>Принято заявок</span>
        </article>

        <article>
          <Scale size={23} />
          <strong>
            {Number(totalWeight.toFixed(3))} кг
          </strong>
          <span>Всего собрано</span>
        </article>

        <article>
          <Coins size={23} />
          <strong>{totalPoints} EP</strong>
          <span>Начислено</span>
        </article>

      </section>

      {error && (
        <div className="tr-error" role="alert">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {message && (
        <div className="tr-success" role="status">
          <CheckCircle2 size={20} />
          {message}
        </div>
      )}

      <section className="tr-controls">

        <div className="tr-search">
          <Search size={20} />

          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Ученик, класс, материал..."
          />
        </div>

        <div className="tr-filters">

          {([
            ['all', 'Все', items.length],
            ['pending', 'На проверке', pending.length],
            ['approved', 'Принято', approved.length],
            ['rejected', 'Отклонено', rejected.length]
          ] as const).map(([id, label, count]) => (

            <button
              key={id}
              className={filter === id ? 'active' : ''}
              onClick={() => setFilter(id)}
            >
              {label} · {count}
            </button>

          ))}

        </div>

      </section>

      {loading && <p>Загрузка заявок...</p>}

      {!loading && visibleItems.length === 0 && (
        <div className="tr-empty">
          <Recycle size={42} />
          <h3>Нет заявок</h3>
          <p>Здесь появятся заявки учеников.</p>
        </div>
      )}

      {visibleItems.map(item => {

        const raw = getWeight(item)

        const points = validWeight(raw)
          ? Math.round(
              Number(raw.replace(',', '.')) *
              item.points_per_kg
            )
          : 0

        return (
          <article className="tr-card" key={item.id}>

            <div className="tr-card-top">

              <div>
                <h3>{item.student_name}</h3>
                <p>{item.class_name} класс</p>
              </div>

              <span className={`tr-status ${item.status}`}>
                {statusNames[item.status]}
              </span>

            </div>

            <div className="tr-material">

              <Recycle size={28} />

              <div>
                <strong>{item.material_name}</strong>
                <p>{item.points_per_kg} EP / кг</p>
              </div>

              <strong>{item.weight_kg} кг</strong>

            </div>

            <p className="tr-location">
              <MapPin size={15} />
              {item.station_name}
            </p>

            {item.status === 'pending' ? (

              <>

                <label className="tr-label">
                  Фактический вес (кг)

                  <input
                    inputMode="decimal"
                    value={raw}
                    disabled={busy || loading}
                    onChange={e => {
                      setWeights(old => ({
                        ...old,
                        [item.id]: e.target.value
                      }))
                    }}
                  />

                </label>

                <div className="tr-points">

                  <span>Будет начислено</span>

                  <strong>+{points} EP</strong>

                </div>

                <div className="tr-actions">

                  <button
                    className="tr-approve"
                    disabled={
                      busy ||
                      loading ||
                      !validWeight(raw) ||
                      points <= 0
                    }
                    onClick={() =>
                      void handleApprove(item)
                    }
                  >
                    <CheckCircle2 size={19} />
                    Подтвердить
                  </button>

                  <button
                    className="tr-reject"
                    disabled={busy || loading}
                    onClick={() => {
                      setRejectId(item.id)
                      setReason('')
                    }}
                  >
                    <XCircle size={19} />
                    Отклонить
                  </button>

                </div>

              </>

            ) : (

              <div className="tr-points">
                <span>Начислено</span>
                <strong>{item.points_awarded} EP</strong>
              </div>

            )}

            <small className="tr-date">
              {new Date(
                item.created_at
              ).toLocaleString('ru-RU')}
            </small>

          </article>
        )
      })}

      {rejectId && (

        <div className="tr-overlay">

          <section
            className="tr-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Отклонение заявки"
          >

            <h2>Отклонить заявку?</h2>

            <p>
              Укажи причину. Ученик получит уведомление.
            </p>

            <textarea
              value={reason}
              disabled={busy}
              maxLength={500}
              onChange={e => setReason(e.target.value)}
              placeholder="Причина отклонения..."
            />

            <small>{reason.length} / 500</small>

            {error && (
              <div className="tr-error">{error}</div>
            )}

            <button
              className="tr-reject"
              disabled={busy || reason.trim().length < 3}
              onClick={() => void handleReject()}
            >
              Отклонить заявку
            </button>

            <button
              className="tr-back"
              disabled={busy}
              onClick={() => setRejectId(null)}
            >
              Отмена
            </button>

          </section>

        </div>

      )}

    </main>
  )
}
