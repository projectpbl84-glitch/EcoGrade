
import { useEffect, useRef, useState } from 'react'

import {
  ArrowLeft,
  Recycle,
  ScanLine,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Scale,
  History,
  Coins,
  RefreshCw,
  LoaderCircle
} from 'lucide-react'

import QRScanner from './QRScanner'

import {
  getStationByCode,
  getMaterials,
  getMyRecycling,
  submitRecycling,
  parseStationCode
} from '../lib/stationApi'

import type {
  Station,
  Material,
  RecyclingSubmission
} from '../lib/stationApi'

import './EcoStation.css'

type Props = {
  onClose: () => void
}

const statusNames = {
  pending: 'На проверке',
  approved: 'Принято',
  rejected: 'Отклонено'
}

export default function EcoStation({
  onClose
}: Props) {

  const [station, setStation] =
    useState<Station | null>(null)

  const [stationCode, setStationCode] =
    useState('')

  const [manualCode, setManualCode] =
    useState('')

  const [materials, setMaterials] =
    useState<Material[]>([])

  const [history, setHistory] =
    useState<RecyclingSubmission[]>([])

  const [materialId, setMaterialId] =
    useState('')

  const [weight, setWeight] = useState('')

  const [scannerOpen, setScannerOpen] =
    useState(false)

  const [loading, setLoading] =
    useState(true)

  const [checking, setChecking] =
    useState(false)

  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const operationLock = useRef(false)
  const stationLock = useRef(false)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      getMaterials(),
      getMyRecycling()
    ])
      .then(([materialData, historyData]) => {
        if (cancelled) return

        setMaterials(materialData)
        setHistory(historyData)
      })
      .catch(() => {
        if (!cancelled) {
          setError('Не удалось загрузить данные EcoStation')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const selectedMaterial = materials.find(
    material => material.id === materialId
  )

  const weightNumber = Number(
    weight.replace(',', '.')
  )

  const validWeight =
    /^\d+(?:[.,]\d{1,3})?$/.test(weight.trim()) &&
    Number.isFinite(weightNumber) &&
    weightNumber >= 0.1 &&
    weightNumber <= 50

  const estimatedPoints =
    selectedMaterial && validWeight
      ? Math.round(
          weightNumber *
          selectedMaterial.points_per_kg
        )
      : 0

  const totalWeight = history
    .filter(item => item.status === 'approved')
    .reduce(
      (sum, item) => sum + Number(item.weight_kg),
      0
    )

  const totalPoints = history
    .filter(item => item.status === 'approved')
    .reduce(
      (sum, item) => sum + Number(item.points_awarded),
      0
    )

  async function connectStation(raw: string) {
    if (stationLock.current || operationLock.current) {
      return
    }

    stationLock.current = true

    setScannerOpen(false)
    setChecking(true)
    setError('')
    setSuccess('')
    setStation(null)
    setStationCode('')

    try {
      const code = parseStationCode(raw)

      const result = await getStationByCode(code)

      setStation(result)
      setStationCode(code)
      setManualCode('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось проверить станцию'
      )
    } finally {
      stationLock.current = false
      setChecking(false)
    }
  }

  async function refreshHistory() {
    try {
      setHistory(await getMyRecycling())
    } catch {
      setError('Не удалось обновить историю')
    }
  }

  async function handleSubmit() {
    if (
      !station ||
      !stationCode ||
      !selectedMaterial ||
      !validWeight ||
      operationLock.current ||
      stationLock.current
    ) return

    operationLock.current = true

    setBusy(true)
    setError('')
    setSuccess('')

    try {
      await submitRecycling(
        stationCode,
        selectedMaterial.id,
        weightNumber
      )

      setSuccess(
        'Заявка отправлена! Баллы будут начислены после проверки учителем.'
      )

      setWeight('')
      setMaterialId('')

      await refreshHistory()

    } catch {
      setError(
        'Не удалось подтвердить отправку. Проверь историю перед повторной попыткой.'
      )
    } finally {
      operationLock.current = false
      setBusy(false)
    }
  }

  return (
    <main className="eco-station">

      <header className="eco-station-header">

        <button
          className="eco-icon-button"
          onClick={onClose}
          disabled={busy}
          aria-label="Назад"
        >
          <ArrowLeft size={24} />
        </button>

        <h1>EcoStation</h1>

        <Recycle size={25} />

      </header>

      <section className="eco-station-hero">

        <small>ECOGRADE · RECYCLING</small>

        <Recycle size={45} />

        <h2>Дай отходам вторую жизнь</h2>

        <p>
          Сдавай вторсырьё, помогай природе
          и получай EcoPoints.
        </p>

      </section>

      <div className="eco-station-stats">

        <article>
          <Scale size={23} />
          <strong>
            {Number(totalWeight.toFixed(3))} кг
          </strong>
          <span>Всего сдано</span>
        </article>

        <article>
          <Coins size={23} />
          <strong>{totalPoints} EP</strong>
          <span>Заработано за сдачу</span>
        </article>

      </div>

      {error && (
        <div className="eco-error" role="alert">
          <AlertCircle size={21} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="eco-success" role="status">
          <CheckCircle2 size={23} />
          <span>{success}</span>
        </div>
      )}

      <section className="eco-station-card">

        <h3>1. Подключи EcoStation</h3>

        {station ? (

          <div className="eco-connected">

            <CheckCircle2 size={28} />

            <div>
              <strong>{station.name}</strong>
              <p>
                {station.location || 'Пункт приёма'}
              </p>
            </div>

            <button
              disabled={busy}
              onClick={() => {
                setStation(null)
                setStationCode('')
              }}
            >
              Изменить
            </button>

          </div>

        ) : (

          <>

            <div className="eco-scan-preview">
              <ScanLine size={65} />
              <p>QR-код пункта приёма</p>
            </div>

            <button
              className="eco-primary-button"
              disabled={checking || busy}
              onClick={() => setScannerOpen(true)}
            >
              <ScanLine size={21} />
              Сканировать QR-код
            </button>

            <div className="eco-manual-code">

              <label htmlFor="station-code">
                Или введи код вручную
              </label>

              <input
                id="station-code"
                value={manualCode}
                disabled={checking || busy}
                onChange={e =>
                  setManualCode(e.target.value)
                }
                placeholder="Код EcoStation"
              />

              <button
                className="eco-secondary-button"
                disabled={
                  !manualCode.trim() ||
                  checking ||
                  busy
                }
                onClick={() =>
                  void connectStation(manualCode)
                }
              >
                {checking
                  ? 'Проверка...'
                  : 'Подключить станцию'}
              </button>

            </div>

          </>

        )}

      </section>

      <section className="eco-station-card">

        <h3>2. Выбери материал</h3>

        {loading && <p>Загрузка материалов...</p>}

        {!loading && materials.length === 0 && (
          <p>Нет доступных материалов</p>
        )}

        {materials.map(material => (

          <button
            key={material.id}
            disabled={busy}
            className={
              `eco-material ${
                materialId === material.id
                  ? 'selected'
                  : ''
              }`
            }
            onClick={() =>
              setMaterialId(material.id)
            }
          >

            <div className="eco-material-icon">
              <Recycle size={25} />
            </div>

            <div className="eco-material-info">
              <strong>{material.name}</strong>
              <span>
                {material.points_per_kg} EP / кг
              </span>
            </div>

            {materialId === material.id && (
              <CheckCircle2 size={23} />
            )}

          </button>

        ))}

      </section>

      <section className="eco-station-card">

        <h3>3. Укажи вес</h3>

        <div className="eco-weight-input">

          <Scale size={24} />

          <input
            aria-label="Вес вторсырья в килограммах"
            inputMode="decimal"
            placeholder="0,0"
            value={weight}
            disabled={busy}
            onChange={e => setWeight(e.target.value)}
          />

          <span>кг</span>

        </div>

        <p className="eco-hint">
          Допустимый вес: от 0,1 до 50 кг.
          Учитель проверит фактический вес.
        </p>

        <div className="eco-points-preview">

          <span>Предварительное начисление</span>

          <strong>+{estimatedPoints} EP</strong>

          <small>
            После подтверждения учителем
          </small>

        </div>

        <button
          className="eco-primary-button"
          disabled={
            !station ||
            !selectedMaterial ||
            !validWeight ||
            busy ||
            checking ||
            loading
          }
          onClick={() => void handleSubmit()}
        >

          {busy
            ? <LoaderCircle className="eco-spin" />
            : <CheckCircle2 size={21} />}

          {busy
            ? 'Отправка...'
            : 'Отправить на проверку'}

        </button>

      </section>

      <section className="eco-station-card">

        <div className="eco-history-heading">

          <History size={22} />

          <h3>История сдачи</h3>

          <button
            className="eco-icon-button"
            disabled={busy || loading}
            onClick={() => void refreshHistory()}
            aria-label="Обновить историю"
          >
            <RefreshCw size={20} />
          </button>

        </div>

        {!loading && history.length === 0 && (
          <div className="eco-empty">
            <Recycle size={35} />
            <p>Ты ещё не сдавал вторсырьё</p>
          </div>
        )}

        {history.map(item => (

          <article
            className="eco-history-item"
            key={item.id}
          >

            <div className="eco-history-top">

              <strong>{item.material_name}</strong>

              <span
                className={`eco-status ${item.status}`}
              >
                {statusNames[item.status]}
              </span>

            </div>

            <p>
              <MapPin size={14} />
              {item.station_name}
            </p>

            <div className="eco-history-bottom">

              <span>{item.weight_kg} кг</span>

              <strong>
                +{item.points_awarded} EP
              </strong>

            </div>

            <small>
              {new Date(
                item.created_at
              ).toLocaleString('ru-RU')}
            </small>

          </article>

        ))}

      </section>

      {scannerOpen && (

        <div className="eco-scanner-overlay">

          <QRScanner
            onScan={code => {
              void connectStation(code)
            }}
            onClose={() => setScannerOpen(false)}
          />

        </div>

      )}

    </main>
  )
}
