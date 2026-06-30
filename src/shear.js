// Pure image-shearing logic — no React, no DOM events. Operates on canvases.

// Seeded RNG (mulberry32) so a given seed always produces the same offsets.
function rngFor(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const PATTERNS = [
  { value: 'progressive', label: 'Progressive (ramp)' },
  { value: 'alternating', label: 'Alternating (zig-zag)' },
  { value: 'sine', label: 'Sine wave' },
  { value: 'random', label: 'Random' },
  { value: 'center', label: 'From center' },
]

function computeOffset(i, n, maxOffset, pattern, freq, rng) {
  switch (pattern) {
    case 'progressive':
      return Math.round((n <= 1 ? 0 : i / (n - 1)) * maxOffset)
    case 'alternating':
      return i % 2 === 0 ? maxOffset : -maxOffset
    case 'sine':
      return Math.round(Math.sin(i * freq) * maxOffset)
    case 'center':
      return Math.round((n <= 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2)) * maxOffset)
    case 'random':
      return Math.round((rng() * 2 - 1) * maxOffset)
    default:
      return 0
  }
}

// Apply one shear pass to a source canvas, returning a new canvas.
// axis: per-axis settings { strip, offset, pattern, freq, seed, wrap }
export function shearPass(src, dir, axis) {
  const w = src.width
  const h = src.height
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const c = out.getContext('2d')
  const rng = rngFor(axis.seed)
  const stripSize = Math.max(1, axis.strip)
  const freq = axis.freq / 100 // 0.01 .. 1.0

  if (dir === 'horizontal') {
    const n = Math.ceil(h / stripSize)
    for (let i = 0; i < n; i++) {
      const y = i * stripSize
      const sh = Math.min(stripSize, h - y)
      const off = computeOffset(i, n, axis.offset, axis.pattern, freq, rng)
      const xs = axis.wrap ? [off - w, off, off + w] : [off]
      for (const dx of xs) c.drawImage(src, 0, y, w, sh, dx, y, w, sh)
    }
  } else {
    const n = Math.ceil(w / stripSize)
    for (let i = 0; i < n; i++) {
      const x = i * stripSize
      const sw = Math.min(stripSize, w - x)
      const off = computeOffset(i, n, axis.offset, axis.pattern, freq, rng)
      const ys = axis.wrap ? [off - h, off, off + h] : [off]
      for (const dy of ys) c.drawImage(src, x, 0, sw, h, x, dy, sw, h)
    }
  }
  return out
}

// Render the full effect into the target canvas.
// direction: 'horizontal' | 'vertical' | 'both'
// hAxis / vAxis: per-axis settings objects
export function renderShear(target, src, direction, hAxis, vAxis, bg) {
  let result
  if (direction === 'both') {
    const pass1 = shearPass(src, 'horizontal', hAxis)
    result = shearPass(pass1, 'vertical', vAxis)
  } else if (direction === 'horizontal') {
    result = shearPass(src, 'horizontal', hAxis)
  } else {
    result = shearPass(src, 'vertical', vAxis)
  }

  target.width = result.width
  target.height = result.height
  const ctx = target.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, target.width, target.height)
  ctx.drawImage(result, 0, 0)
}
