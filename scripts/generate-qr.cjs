
const QRCode = require('qrcode')
const fs = require('node:fs')
const path = require('node:path')

async function main() {
  const stationCode = process.argv[2]?.trim()

  if (
    !stationCode ||
    !/^ecograde:station:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(stationCode)
  ) {
    console.error('Укажи корректный код EcoStation')
    process.exitCode = 1
    return
  }

  const folder = path.join(__dirname, '..', 'qr-codes')

  fs.mkdirSync(folder, { recursive: true })

  const file = path.join(folder, 'ecostation-01.png')

  await QRCode.toFile(file, stationCode, {
    width: 1200,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#164E36',
      light: '#FFFFFF'
    }
  })

  console.log('QR-код успешно создан!')
  console.log('Файл:', file)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
