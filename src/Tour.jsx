import { useCallback, useEffect, useRef, useState } from 'react'
import { ROOMS, tourState } from './consState.js'
import { FRAMES, drawSeq, prefetch, sizeCanvas } from './sequence.js'

const pad = (n) => String(n).padStart(2, '0')

// Scroll-driven tour: the pinned section scrubs each room's clip as you scroll.
export default function Tour() {
  const N = ROOMS.length
  const [room, setRoom] = useState(0)
  const [auto, setAuto] = useState(false)
  const roomRef = useRef(0)
  const vids = useRef([])
  const cur = useRef([])
  const last = useRef([])
  const bar = useRef(null)
  const strip = useRef(null)

  useEffect(() => {
    tourState.onRoom = (i) => {
      roomRef.current = i
      setRoom(i)
    }
    let raf
    const tick = () => {
      const st = tourState.st
      const p = tourState.p
      const idx = st ? Math.min(N - 1, Math.floor(p * N)) : roomRef.current
      const local = st ? Math.min(1, Math.max(0, p * N - idx)) : 0.5
      const c = vids.current[idx]
      if (c) {
        const target = local * (FRAMES - 1)
        const prev = cur.current[idx] === undefined ? target : cur.current[idx]
        const nx = prev + (target - prev) * 0.22
        cur.current[idx] = nx
        const resized = sizeCanvas(c)
        const key = nx.toFixed(2)
        if (resized || last.current[idx] !== key) {
          last.current[idx] = key
          if (!drawSeq(c, ROOMS[idx].file, nx)) last.current[idx] = ''
        }
      }
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      tourState.onRoom = null
    }
  }, [N])

  useEffect(() => {
    prefetch(ROOMS[room].file, true)
    if (ROOMS[room + 1]) prefetch(ROOMS[room + 1].file)
    ROOMS.forEach((x) => prefetch(x.file))
  }, [room])

  useEffect(() => {
    const nav = strip.current
    const on = nav && nav.querySelector('.is-on')
    if (on) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' })
  }, [room])

  const go = useCallback(
    (n) => {
      const k = ((n % N) + N) % N
      const st = tourState.st
      if (!st) {
        roomRef.current = k
        setRoom(k)
        return
      }
      const y = st.start + ((k + 0.02) / N) * (st.end - st.start)
      if (tourState.scrollTo) tourState.scrollTo(y)
      else window.scrollTo({ top: y, behavior: 'smooth' })
    },
    [N],
  )

  // "Play all": the page scrolls itself through the tour until the visitor takes over
  useEffect(() => {
    if (!auto) return
    const st = tourState.st
    if (!st) return setAuto(false)
    let raf
    let last = performance.now()
    const speed = (st.end - st.start) / (N * 5.5) // px per second
    const stop = () => setAuto(false)
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      const y = window.scrollY + speed * dt
      if (y >= st.end - 2) return stop()
      window.scrollTo(0, y)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const evs = ['wheel', 'touchstart', 'keydown', 'mousedown']
    evs.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    return () => {
      cancelAnimationFrame(raf)
      evs.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [auto, N])

  const r = ROOMS[room]
  return (
    <section className="tp" id="tour" aria-label="Interactive home tour">
      <div className="tp__stage" aria-hidden="true">
        {ROOMS.map((x, k) => (
          <canvas
            key={x.file}
            ref={(el) => (vids.current[k] = el)}
            className={'tp__v' + (k === room ? ' is-on' : '')}
          />
        ))}
      </div>
      <div className="tp__shade" />

      <header className="tp__head">
        <p className="eyebrow">Interactive tour</p>
        <span className="tp__count">
          {pad(room + 1)} / {pad(N)}
        </span>
      </header>

      <div className="tp__info">
        <small>{r.cat}</small>
        <h2 key={room}>{r.name}</h2>
        <p key={'p' + room}>{r.text}</p>
        <div className="tp__ctrl">
          <button className="tp__btn" onClick={() => go(room - 1)}>
            <span aria-hidden="true">&lsaquo;</span> Back
          </button>
          <button className="tp__btn tp__btn--main" onClick={() => go(room + 1)}>
            Next room <span aria-hidden="true">&rsaquo;</span>
          </button>
          <button className={'tp__btn' + (auto ? ' is-on' : '')} aria-pressed={auto} onClick={() => setAuto((v) => !v)}>
            {auto ? 'Pause' : 'Play all'}
          </button>
        </div>
        <p className="tp__hint">Scroll to move through the home</p>
      </div>

      <nav className="tp__strip" ref={strip} aria-label="Rooms">
        {ROOMS.map((x, k) => (
          <button key={x.name} className={k === room ? 'is-on' : ''} aria-current={k === room} onClick={() => go(k)}>
            {x.name}
          </button>
        ))}
      </nav>
      <i className="tp__bar" ref={bar} />
    </section>
  )
}
