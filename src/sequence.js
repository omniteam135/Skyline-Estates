// Image-sequence engine: frames are preloaded and painted on a canvas, which scrubs far more smoothly than seeking <video>.
export const FRAMES = 119
const imgs = {}
const queued = new Set()
const queue = []
let active = 0
const CONC = 6
const url = (n, i) => `frames/${n}/${String(i + 1).padStart(3, '0')}.webp`

function pump() {
  while (active < CONC && queue.length) {
    const [n, i] = queue.shift()
    const k = n + '-' + i
    if (imgs[k]) continue
    active++
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => {
      imgs[k] = im
      active--
      pump()
    }
    im.onerror = () => {
      active--
      pump()
    }
    im.src = url(n, i)
  }
}

// coarse frames first (every 4th) so scrubbing works immediately, then fill in
export function prefetch(n, priority = false) {
  const idx = [...Array(FRAMES).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b)
  const items = idx.filter((i) => !queued.has(n + '-' + i)).map((i) => {
    queued.add(n + '-' + i)
    return [n, i]
  })
  if (priority) queue.unshift(...items)
  else queue.push(...items)
  pump()
}

function nearest(n, i) {
  for (let j = i; j >= 0; j--) if (imgs[n + '-' + j]) return imgs[n + '-' + j]
  for (let j = i + 1; j < FRAMES; j++) if (imgs[n + '-' + j]) return imgs[n + '-' + j]
  return null
}

function cover(ctx, im, w, h, alpha) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight)
  const dw = im.naturalWidth * s
  const dh = im.naturalHeight * s
  ctx.globalAlpha = alpha
  ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh)
  ctx.globalAlpha = 1
}

// paint position f (0..FRAMES-1, fractional) of clip n; blends neighbouring frames for smooth motion
export function drawSeq(canvas, n, f) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const a = Math.min(FRAMES - 1, Math.max(0, Math.floor(f)))
  const t = f - a
  const A = nearest(n, a)
  if (!A) return false
  cover(ctx, A, w, h, 1)
  const B = a + 1 < FRAMES ? imgs[n + '-' + (a + 1)] : null
  if (t > 0.03 && B) cover(ctx, B, w, h, t)
  // true only when the exact frames were available, so callers repaint until loading catches up
  return !!imgs[n + '-' + a] && (t <= 0.03 || !!B || a + 1 >= FRAMES)
}

export function sizeCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  const w = Math.round(canvas.clientWidth * dpr)
  const h = Math.round(canvas.clientHeight * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
    return true
  }
  return false
}
