#!/usr/bin/env node
/**
 * 生成 PWA 图标。不依赖任何图像库：直接写 RGBA 缓冲，再用 zlib 压成 PNG。
 * 用法：node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const iconsDir = resolve(root, 'public/icons')

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const BACKGROUND = [15, 23, 42]
const BAR = [94, 234, 212]

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) {
    c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  header[10] = 0
  header[11] = 0
  header[12] = 0

  return Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function insideRoundRect(px, py, x, y, width, height, radius) {
  if (px < x || px > x + width || py < y || py > y + height) {
    return false
  }
  const cx = Math.min(Math.max(px, x + radius), x + width - radius)
  const cy = Math.min(Math.max(py, y + radius), y + height - radius)
  const dx = px - cx
  const dy = py - cy
  return dx * dx + dy * dy <= radius * radius
}

/** 三根竖条，内容控制在中央 50% 宽度内，满足 maskable 的安全区要求。 */
const BARS = [
  { x: 0.25, y: 0.58, width: 0.13, height: 0.16 },
  { x: 0.435, y: 0.47, width: 0.13, height: 0.27 },
  { x: 0.62, y: 0.36, width: 0.13, height: 0.38 },
]
const BAR_RADIUS = 0.028

function barCoverage(px, py) {
  for (const bar of BARS) {
    if (insideRoundRect(px, py, bar.x, bar.y, bar.width, bar.height, BAR_RADIUS)) {
      return 1
    }
  }
  return 0
}

function renderIcon(size) {
  const buffer = Buffer.alloc(size * size * 4)
  const samples = 3
  const step = 1 / (samples * 2)

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let coverage = 0
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = (x + step + sx / samples) / size
          const py = (y + step + sy / samples) / size
          coverage += barCoverage(px, py)
        }
      }
      coverage /= samples * samples

      const offset = (y * size + x) * 4
      for (let channel = 0; channel < 3; channel += 1) {
        buffer[offset + channel] = Math.round(
          BACKGROUND[channel] + (BAR[channel] - BACKGROUND[channel]) * coverage,
        )
      }
      buffer[offset + 3] = 255
    }
  }

  return encodePng(size, size, buffer)
}

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
]

mkdirSync(iconsDir, { recursive: true })
for (const [name, size] of targets) {
  writeFileSync(resolve(iconsDir, name), renderIcon(size))
  console.log(`wrote public/icons/${name} (${size}x${size})`)
}
