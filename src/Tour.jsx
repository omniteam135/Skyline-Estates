import { useCallback, useEffect, useRef, useState } from 'react'
import { ROOMS } from './consState.js'

const pad = (n) => String(n).padStart(2, '0')

export default function Tour() {
  const N = ROOMS.length
  const [i, setI] = useState(0)
  const [all, setAll] = useState(false)
  const [visible, setVisible] = useState(false)
  const [full, setFull] = useState(false)
  const root = useRef(null)
  const vids = useRef([])
  const bar = useRef(null)
  const strip = useRef(null)
  const touch = useRef(null)

  const go = useCallback((n) => setI(((n % N) + N) % N), [N])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio > 0.4), { threshold: [0, 0.4, 0.7] })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  // play only the active room, only while the tour is on screen
  useEffect(() => {
    vids.current.forEach((v, k) => {
      if (!v) return
      if (k === i && visible) {
        v.currentTime = 0
        const pr = v.play()
        if (pr && pr.catch) pr.catch(() => {})
      } else v.pause()
    })
  }, [i, visible])

  // progress line
  useEffect(() => {
    let raf
    const tick = () => {
      const v = vids.current[i]
      if (bar.current && v && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [i])

  // keep the active tab centred in the strip
  useEffect(() => {
    const nav = strip.current
    const on = nav && nav.querySelector('.is-on')
    if (on) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' })
  }, [i])

  useEffect(() => {
    const key = (e) => {
      if (!visible || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (e.key === 'ArrowRight') go(i + 1)
      if (e.key === 'ArrowLeft') go(i - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [visible, i, go])

  useEffect(() => {
    const fs = () => setFull(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', fs)
    return () => document.removeEventListener('fullscreenchange', fs)
  }, [])

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else if (root.current.requestFullscreen) root.current.requestFullscreen().catch(() => {})
  }

  const onEnd = (k) => {
    if (!all || k !== i) return
    if (i === N - 1) setAll(false)
    else go(i + 1)
  }

  const r = ROOMS[i]
  return (
    <section
      className={'tp' + (full ? ' is-full' : '')}
      id="tour"
      ref={root}
      aria-label="Interactive home tour"
      onTouchStart={(e) => (touch.current = [e.touches[0].clientX, e.touches[0].clientY])}
      onTouchEnd={(e) => {
        const t = touch.current
        if (!t) return
        const dx = e.changedTouches[0].clientX - t[0]
        const dy = e.changedTouches[0].clientY - t[1]
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? i + 1 : i - 1)
      }}
    >
      <div className="tp__stage" aria-hidden="true">
        {ROOMS.map((x, k) => (
          <video
            key={x.file}
            ref={(el) => (vids.current[k] = el)}
            className={'tp__v' + (k === i ? ' is-on' : '')}
            src={`videos/tour/${x.file}.mp4`}
            poster={`images/tour/${x.file}.jpg`}
            muted
            playsInline
            loop={!all}
            preload={k === i || k === (i + 1) % N ? 'auto' : 'metadata'}
            onEnded={() => onEnd(k)}
            tabIndex={-1}
          />
        ))}
      </div>
      <div className="tp__shade" />

      <header className="tp__head">
        <p className="eyebrow">Interactive tour</p>
        <div className="tp__head-r">
          <span className="tp__count">
            {pad(i + 1)} / {pad(N)}
          </span>
          <button className="tp__ghost" onClick={toggleFull}>
            {full ? 'Exit full screen' : 'Full screen'}
          </button>
        </div>
      </header>

      <div className="tp__info">
        <small>{r.cat}</small>
        <h2 key={i}>{r.name}</h2>
        <p key={'p' + i}>{r.text}</p>
        <div className="tp__ctrl">
          <button className="tp__btn" onClick={() => go(i - 1)}>
            <span aria-hidden="true">&lsaquo;</span> Back
          </button>
          <button className="tp__btn tp__btn--main" onClick={() => go(i + 1)}>
            Next room <span aria-hidden="true">&rsaquo;</span>
          </button>
          <button className={'tp__btn' + (all ? ' is-on' : '')} aria-pressed={all} onClick={() => setAll((v) => !v)}>
            {all ? 'Pause tour' : 'Play all'}
          </button>
        </div>
      </div>

      <nav className="tp__strip" ref={strip} aria-label="Rooms">
        {ROOMS.map((x, k) => (
          <button key={x.name} className={k === i ? 'is-on' : ''} aria-current={k === i} onClick={() => go(k)}>
            {x.name}
          </button>
        ))}
      </nav>
      <i className="tp__bar" ref={bar} />
    </section>
  )
}
