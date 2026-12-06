
import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, X, AlertCircle } from 'lucide-react'

type Props = {
  onScan: (code: string) => void
  onClose: () => void
}

export default function QRScanner({
  onScan,
  onClose
}: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const readerId = `eco-reader-${id}`

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const callback = useRef(onScan)

  useEffect(() => {
    callback.current = onScan
  }, [onScan])

  useEffect(() => {
    let cancelled = false
    let detected = false

    const scanner = new Html5Qrcode(readerId)

    async function start() {
      try {
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 }
          },
          decodedText => {
            if (cancelled || detected) return

            detected = true
            callback.current(decodedText)
          },
          () => {}
        )

        if (!cancelled) {
          setLoading(false)
        }
      } catch {
        if (!cancelled) {
          setError(
            'Не удалось открыть камеру. Проверь разрешения или введи код вручную.'
          )
          setLoading(false)
        }
      }
    }

    const starting = start()

    return () => {
      cancelled = true

      void starting.then(async () => {
        try {
          if (scanner.isScanning) {
            await scanner.stop()
          }

          scanner.clear()
        } catch {
          // Камера уже остановлена
        }
      })
    }
  }, [readerId])

  return (
    <div className="eco-scanner">

      <div className="eco-scanner-heading">
        <Camera size={22} />
        <h3>Сканирование QR-кода</h3>

        <button
          className="eco-icon-button"
          onClick={onClose}
          aria-label="Закрыть камеру"
        >
          <X size={22} />
        </button>
      </div>

      {loading && (
        <p>Подключение камеры...</p>
      )}

      <div id={readerId} />

      {error ? (
        <div className="eco-error" role="alert">
          <AlertCircle size={20} />
          {error}
        </div>
      ) : (
        <p>
          Наведи камеру на QR-код EcoStation
        </p>
      )}

      <button
        className="eco-secondary-button"
        onClick={onClose}
      >
        Закрыть сканер
      </button>

    </div>
  )
}
