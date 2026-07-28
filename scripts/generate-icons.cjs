// Generates placeholder PWA icons (solid navy square with a lighter inset
// glyph square) as real PNG files using only Node's built-in zlib -- no
// image library dependency. These are functional placeholders satisfying
// PRD section 21's "app icons" requirement; swap them for real branded
// artwork whenever it's ready.
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

function crc32(buf) {
  let c
  const table = crc32.table || (crc32.table = (() => {
    const t = []
    for (let n = 0; n < 256; n++) {
      c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      t[n] = c >>> 0
    }
    return t
  })())
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function hexToRgb(hex) {
  const v = parseInt(hex.replace('#', ''), 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

function generatePng(size, bg, fg, marginRatio) {
  const [br, bg_, bb] = hexToRgb(bg)
  const [fr, fg_, fb] = hexToRgb(fg)
  const margin = Math.round(size * marginRatio)

  const raw = Buffer.alloc(size * (1 + size * 4))
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4)
    raw[rowStart] = 0 // filter type: none
    const insideInsetY = y >= margin && y < size - margin
    for (let x = 0; x < size; x++) {
      const insideInsetX = x >= margin && x < size - margin
      const useFg = insideInsetX && insideInsetY
      const px = rowStart + 1 + x * 4
      raw[px] = useFg ? fr : br
      raw[px + 1] = useFg ? fg_ : bg_
      raw[px + 2] = useFg ? fb : bb
      raw[px + 3] = 255
    }
  }

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = zlib.deflateSync(raw)

  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

const outDir = path.join(__dirname, '..', 'public')
fs.mkdirSync(outDir, { recursive: true })

const NAVY = '#0f172a'
const SKY = '#38bdf8'

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), generatePng(192, NAVY, SKY, 0.28))
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), generatePng(512, NAVY, SKY, 0.28))
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), generatePng(180, NAVY, SKY, 0.24))

console.log('Generated placeholder PWA icons in public/')
