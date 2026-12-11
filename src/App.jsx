import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { consState, STAGES, stageOf, tourState, heroState, ROOMS } from './consState.js'
import Tour from './Tour.jsx'
import { FRAMES, drawSeq, prefetch, sizeCanvas } from './sequence.js'
import { properties, src, srcSet, credits, localSrc, areas, WHY } from './data.js'

gsap.registerPlugin(ScrollTrigger)

const money = (n) => '$' + n.toLocaleString('en-US')
const seenIntro = () => {
  try {
    return sessionStorage.getItem('se-seen') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}
const lenisRef = { current: null }

const pinStarts = {}
const goTo = (id) => {
  const el = document.querySelector(id)
  if (!el) return
  if (pinStarts[id] !== undefined) {
    if (lenisRef.current) lenisRef.current.scrollTo(pinStarts[id], { duration: 1.7 })
    else window.scrollTo({ top: pinStarts[id], behavior: 'smooth' })
    return
  }
  if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -30, duration: 1.7 })
  else el.scrollIntoView({ behavior: 'smooth' })
}

/* ---------- Wavy band edges (morphing clip paths) ---------- */
const WAVES = {
  wHero: [
    'M0,0 C0.3,0 0.7,0 1,0 L1,0.935 C0.84,0.99 0.68,0.9 0.5,0.945 C0.32,0.99 0.16,0.9 0,0.95 Z',
    'M0,0 C0.3,0 0.7,0 1,0 L1,0.95 C0.86,0.9 0.7,0.99 0.52,0.935 C0.34,0.9 0.18,0.99 0,0.935 Z',
  ],
  wMid: [
    'M0,0.06 C0.18,0 0.34,0.1 0.52,0.05 C0.7,0 0.86,0.09 1,0.04 L1,0.935 C0.84,0.99 0.68,0.9 0.5,0.945 C0.32,0.99 0.16,0.9 0,0.95 Z',
    'M0,0.03 C0.2,0.09 0.36,0 0.54,0.06 C0.72,0.1 0.88,0 1,0.06 L1,0.95 C0.86,0.9 0.7,0.99 0.52,0.935 C0.34,0.9 0.18,0.99 0,0.935 Z',
  ],
}

function WaveDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(WAVES).map(([id, [d]]) => (
          <clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
            <path d={d} />
          </clipPath>
        ))}
      </defs>
    </svg>
  )
}

/* ---------- Foreground olive foliage (depth-of-field blur) ---------- */
function seeded(seed) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

const bez = (t, p0, p1, p2, p3) => {
  const u = 1 - t
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
}
const dbez = (t, p0, p1, p2, p3) => {
  const u = 1 - t
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2)
}

const LEAF_COLORS = ['#3b4a2a', '#51613a', '#687a4e', '#7f9360', '#2f3a22']

function Foliage({ seed = 1, count = 30, blur = 0, depth = 1, className = '' }) {
  const parts = useMemo(() => {
    const r = seeded(seed * 9973 + 7)
    const X = [0, 150, 260, 440]
    const Y = [330, 300, 120, 40]
    const leaves = []
    for (let i = 0; i < count; i++) {
      const t = 0.08 + (i / count) * 0.92
      const x = bez(t, ...X)
      const y = bez(t, ...Y)
      const base = (Math.atan2(dbez(t, ...Y), dbez(t, ...X)) * 180) / Math.PI
      const side = i % 2 ? 1 : -1
      const angle = base + 90 + side * (48 + r() * 24)
      const len = 22 + r() * 22 + (1 - t) * 14
      leaves.push({
        x,
        y,
        angle,
        len,
        w: 4.5 + r() * 3,
        color: LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)],
        o: 0.78 + r() * 0.22,
      })
    }
    return leaves
  }, [seed, count])

  return (
    <div className={`fol ${className}`} aria-hidden="true">
      <div className="fol__in" data-depth={depth}>
        <div className="fol__o">
          <svg viewBox="0 0 460 360" style={{ filter: `blur(${blur}px)` }}>
            <path d="M0,330 C150,300 260,120 440,40" fill="none" stroke="#3a2c20" strokeWidth="3.2" strokeLinecap="round" />
            {parts.map((l, i) => (
              <ellipse
                key={i}
                cx="0"
                cy={-l.len}
                rx={l.w}
                ry={l.len}
                fill={l.color}
                opacity={l.o}
                transform={`translate(${l.x} ${l.y}) rotate(${l.angle})`}
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  )
}

/* ---------- Floating golden dust (canvas 2D) ---------- */
function Dust() {
  const ref = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    const ctx = c.getContext('2d')
    let w = 0
    let h = 0
    let raf = 0
    const resize = () => {
      w = c.width = window.innerWidth
      h = c.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const N = window.innerWidth < 700 ? 22 : 46
    const ps = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 1.8,
      vx: -0.05 - Math.random() * 0.18,
      vy: -0.04 - Math.random() * 0.14,
      a: 0.15 + Math.random() * 0.45,
      ph: Math.random() * 6.28,
    }))
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (const p of ps) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < -10) p.x = w + 10
        if (p.y < -10) p.y = h + 10
        const tw = 0.6 + 0.4 * Math.sin(t * 0.0012 + p.ph)
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5)
        g.addColorStop(0, `rgba(255,222,170,${p.a * tw})`)
        g.addColorStop(1, 'rgba(255,222,170,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 5, 0, 6.283)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])
  return <canvas ref={ref} className="dust" aria-hidden="true" />
}

/* ---------- Small pieces ---------- */
const Icon = ({ name }) => {
  const paths = {
    cube: 'M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3zM12 12l8.5-4.7M12 12v9.5M12 12L3.5 7.3',
    layers: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
    build: 'M3 21h18M5 21V10.5l7-6 7 6V21M10 21v-6h4v6',
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[name]} />
    </svg>
  )
}

function Title({ as: Tag = 'h2', lines }) {
  return (
    <Tag className="title">
      {lines.map((l, i) => (
        <span className="line" key={i}>
          <span>{l}</span>
        </span>
      ))}
    </Tag>
  )
}

// Card/modal photo: curated crops from the project's own imagery, branded fallback if missing
function Photo({ k, alt }) {
  const [bad, setBad] = useState(false)
  if (bad)
    return (
      <div className="photo-fallback" role="img" aria-label={alt}>
        <span>Skyline</span>
      </div>
    )
  return <img src={`images/listings/${k}.jpg`} alt={alt} loading="lazy" decoding="async" onError={() => setBad(true)} />
}

// Uses your own HD photo from public/images when present, else the Unsplash fallback
function BandPhoto({ img, alt, eager }) {
  const local = localSrc(img)
  const [useLocal, setUseLocal] = useState(!!local)
  return useLocal ? (
    <img
      src={local}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      onError={() => setUseLocal(false)}
    />
  ) : (
    <img
      src={src(img, 1800, 82)}
      srcSet={srcSet(img)}
      sizes="100vw"
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
    />
  )
}

function Band({ id, img, alt, n, align = 'left', pos = '50% 50%', children }) {
  return (
    <section id={id} className={`band band--mid band--${align}`}>
      <div className="band__media">
        <BandPhoto img={img} alt={alt} />
      </div>
      <div className="band__shade" />
      <div className="band__inner">
        <p className="chapter__n">
          <b>{String(n).padStart(2, '0')}</b> <i /> 04
        </p>
        {children}
      </div>
    </section>
  )
}

const STEPS = [
  { icon: 'cube', title: 'Concept' },
  { icon: 'layers', title: 'Design' },
  { icon: 'build', title: 'Build' },
]

const SERVICES = [
  { title: 'Buy', img: 'l2', text: 'Hand-picked residences matched to how you live, with honest guidance from first viewing to the keys.', tags: ['Search', 'Negotiation', 'Handover'] },
  { title: 'Sell', img: 'l1', text: 'Cinematic presentation, considered pricing and a global network of qualified buyers.', tags: ['Valuation', 'Styling', 'Marketing'] },
  { title: 'Design & Build', img: 'l7', text: 'Architecture, interiors and construction, managed under one roof.', tags: ['Architecture', 'Interiors', 'Construction'] },
  { title: 'Manage', img: 'l6', text: 'Lettings, maintenance and reporting so your investment simply performs.', tags: ['Lettings', 'Care', 'Reporting'] },
]

const STATS = [
  { to: 250, suffix: '+', label: 'Homes delivered' },
  { to: 18, suffix: '', label: 'Years of craft' },
  { to: 12, suffix: '', label: 'Design awards' },
  { to: 98, suffix: '%', label: 'Client satisfaction' },
]

const NAV = [
  ['#top', 'Home'],
  ['#tour', 'Tour'],
  ['#construction', 'Build'],
  ['#properties', 'Properties'],
  ['#contact', 'Contact'],
]

function Nav({ favCount, menuOpen, setMenuOpen, solid }) {
  const go = (e, href) => {
    e.preventDefault()
    setMenuOpen(false)
    setTimeout(() => (href === '#top' ? (lenisRef.current ? lenisRef.current.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' })) : goTo(href)), 60)
  }
  return (
    <>
      <header className={'nav' + (solid ? ' is-solid' : '')}>
        <a
          className="nav__logo"
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            setMenuOpen(false)
            lenisRef.current ? lenisRef.current.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <span className="nav__logo-main">Skyline</span>
          <span className="nav__logo-sub">Estates &amp; Architecture</span>
        </a>
        <nav className="nav__links" aria-label="Main">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} onClick={(e) => go(e, href)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="nav__right">
          <span className="nav__fav" title="Saved properties">
            &#9825; {favCount}
          </span>
          <a className="btn btn--ghost" href="#contact" onClick={(e) => go(e, '#contact')}>
            Book a Viewing <span aria-hidden="true">&rarr;</span>
          </a>
          <button
            className={'burger' + (menuOpen ? ' is-open' : '')}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={menuOpen}
          >
            <i />
            <i />
          </button>
        </div>
      </header>
      <div className={'menu' + (menuOpen ? ' is-open' : '')} data-lenis-prevent aria-hidden={!menuOpen}>
        {NAV.map(([href, label], i) => (
          <a key={href} href={href} onClick={(e) => go(e, href)} style={{ transitionDelay: `${0.08 * i}s` }}>
            <small>0{i + 1}</small> {label}
          </a>
        ))}
      </div>
    </>
  )
}

function Bands() {
  return (
    <div className="bands">
      <Band id="story" n={1} img="sketch" alt="Architectural sketch of a modern stone and glass house">
        <p className="eyebrow">Concept</p>
        <Title lines={['Every home', 'starts as a', <em key="r">sketch</em>]} />
        <p className="lead">We listen first, then draw: light, proportion and the way you live shape every line.</p>
        <button className="btn btn--cream" onClick={() => goTo('#contact')}>
          Start a project
        </button>
      </Band>

      <Band id="process" n={2} img="model" align="right" alt="Architectural scale model of a modern house with olive trees">
        <p className="eyebrow">Design</p>
        <Title lines={['Design', '& Develop']} />
        <p className="lead">A collaborative journey from concept and planning to refined, build-ready design.</p>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.title}>
              <span className="steps__icon">
                <Icon name={s.icon} />
              </span>
              <span>{s.title}</span>
            </li>
          ))}
        </ol>
      </Band>

      <Band id="build" n={3} img="roof" alt="A luxury home under construction with scaffolding">
        <p className="eyebrow">Build</p>
        <Title lines={['Bringing', 'Design to', <em key="l">Life</em>]} />
        <p className="lead">Precision, quality and attention to every detail at every stage of construction.</p>
        <button className="btn btn--ghost" onClick={() => goTo('#services')}>
          Our Services <span aria-hidden="true">&rarr;</span>
        </button>
      </Band>

      <Band id="result" n={4} img="dusk" align="right" alt="A modern luxury house glowing at dusk">
        <p className="eyebrow">Result</p>
        <Title lines={['Spaces', 'That ', <em key="i">Inspire</em>]} />
        <p className="lead">Timeless architecture for modern living.</p>
        <button className="btn btn--cream" onClick={() => goTo('#properties')}>
          View Properties
        </button>
      </Band>
    </div>
  )
}

function Construction() {
  const ref = useRef(null)
  const [stage, setStage] = useState(0)
  useEffect(() => {
    consState.onStage = setStage
    const el = ref.current
    const lines = el.querySelector('.bp__lines')
    const rend = el.querySelector('.bp__render')
    const scan = el.querySelector('.bp__scan')
    const clamp = (x) => Math.min(1, Math.max(0, x))
    const ease = (x) => 1 - Math.pow(1 - x, 2.2)
    let raf
    let cur = 0
    const tick = () => {
      cur += (consState.p - cur) * 0.12
      const draw = ease(clamp(cur / 0.18))
      const rise = clamp((cur - 0.18) / 0.72)
      const light = clamp((cur - 0.6) / 0.35)
      lines.style.clipPath = `inset(${(1 - draw) * 100}% 0 0 0)`
      lines.style.opacity = 1 - rise * 0.7
      rend.style.clipPath = `inset(${(1 - rise) * 100}% 0 0 0)`
      rend.style.filter = `brightness(${0.5 + 0.55 * light}) saturate(${0.3 + 0.85 * light})`
      const y = cur < 0.18 ? 1 - draw : 1 - rise
      scan.style.top = `${y * 100}%`
      scan.style.opacity = cur > 0.002 && cur < 0.985 ? 1 : 0
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      consState.onStage = null
    }
  }, [])
  const st = STAGES[stage]
  return (
    <section className="cons bp" id="construction" ref={ref} aria-label="From blueprint to home">
      <div className="bp__grid" aria-hidden="true" />
      <img className="bp__render" src="frames/7/060.webp" alt="" aria-hidden="true" />
      <img className="bp__lines" src="images/blueprint.webp" alt="" aria-hidden="true" />
      <i className="bp__scan" aria-hidden="true" />
      <div className="cons__shade" />
      <div className="cons__caption">
        <p className="eyebrow">
          Build &middot; {String(stage + 1).padStart(2, '0')} / {String(STAGES.length).padStart(2, '0')}
        </p>
        <h2 key={stage} className="cons__title">
          {st.title}
        </h2>
        <p key={'t' + stage} className="cons__text">
          {st.text}
        </p>
        <p className="cons__hint">Scroll to build</p>
      </div>
      <ol className="cons__rail" aria-hidden="true">
        {STAGES.map((x, i) => (
          <li key={x.title} className={i <= stage ? 'is-on' : ''}>
            <span>{x.title}</span>
          </li>
        ))}
        <i className="cons__fill" />
      </ol>
    </section>
  )
}

function Hero() {
  const vid = useRef(null)
  const inner = useRef(null)
  useEffect(() => {
    prefetch(7, true)
    let raf
    let cur = 0
    let last = ''
    const tick = () => {
      const c = vid.current
      const p = heroState.p
      if (c) {
        cur += (p * (FRAMES - 1) - cur) * 0.22
        const resized = sizeCanvas(c)
        const key = cur.toFixed(2)
        if (resized || key !== last) {
          last = key
          if (!drawSeq(c, 7, cur)) last = ''
        }
      }
      if (inner.current) {
        inner.current.style.opacity = Math.max(0, 1 - p * 2.4)
        inner.current.style.transform = `translateY(${-p * 70}px)`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <section className="home" id="top">
      <canvas ref={vid} className="home__video" aria-hidden="true" />
      <div className="home__shade" />
      <div className="home__inner" ref={inner}>
        <p className="eyebrow">Skyline Estates &amp; Architecture</p>
        <Title as="h1" lines={['Walk through', <em key="n">your next home</em>]} />
        <p className="lead">Scroll, and step inside our residences room by room, then watch one rise from an empty plot.</p>
        <div className="cta-row">
          <button className="btn btn--cream" onClick={() => goTo('#tour')}>
            Start the tour
          </button>
          <button className="btn btn--ghost" onClick={() => goTo('#properties')}>
            View properties <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>
      <p className="home__scroll" aria-hidden="true">
        Scroll
      </p>
    </section>
  )
}

function Stats() {
  return (
    <section className="stats">
      {STATS.map((s) => (
        <div key={s.label} className="stats__item reveal">
          <div className="stats__num">
            <span className="count" data-to={s.to} data-suffix={s.suffix}>
              0{s.suffix}
            </span>
          </div>
          <p>{s.label}</p>
        </div>
      ))}
    </section>
  )
}

function Services() {
  return (
    <section className="section" id="services">
      <div className="section__head reveal">
        <div>
          <p className="eyebrow">What we do</p>
          <Title lines={['One team,', <em key="s">start to finish</em>]} />
        </div>
        <p className="section__aside">
          Buying, selling, designing and building, handled by one accountable team so nothing is lost between hand-offs.
        </p>
      </div>
      <div className="services">
        {SERVICES.map((s, i) => (
          <article key={s.title} className="service reveal">
            <div className="service__media">
              <img src={`images/listings/${s.img}.jpg`} alt="" loading="lazy" decoding="async" />
            </div>
            <div className="service__body">
              <span className="service__n">0{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <ul className="service__tags">
                {s.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <button className="service__link" onClick={() => goTo('#contact')}>
                Enquire <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function PropertyCard({ p, fav, onFav, onOpen }) {
  const tilt = (e) => {
    if (window.matchMedia('(hover: none)').matches) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-6px)`
  }
  const untilt = (e) => {
    e.currentTarget.style.transform = ''
  }
  return (
    <article className="card" onPointerMove={tilt} onPointerLeave={untilt}>
      <button className="card__media" onClick={() => onOpen(p)} aria-label={`View ${p.name}`}>
        <Photo k={p.img} alt={`${p.name} in ${p.area}`} sizes="(max-width: 700px) 100vw, 25vw" />
        <span className="card__tag">{p.tag}</span>
        <span className="card__view">View residence</span>
      </button>
      <button
        className={'card__fav' + (fav ? ' is-on' : '')}
        onClick={() => onFav(p.id)}
        aria-pressed={fav}
        aria-label={fav ? 'Remove from saved' : 'Save property'}
      >
        {fav ? '♥' : '♡'}
      </button>
      <div className="card__body">
        <p className="card__area">{p.area}</p>
        <h3>{p.name}</h3>
        <p className="card__specs">
          {p.beds} bd &middot; {p.baths} ba &middot; {p.sqft.toLocaleString('en-US')} sqft
        </p>
        <p className="card__price">{money(p.price)}</p>
      </div>
    </article>
  )
}

const FILTERS = [
  ['all', 'All'],
  ['villa', 'Villas'],
  ['apartment', 'Apartments'],
  ['off-plan', 'Off-plan'],
]

const BUDGETS = [
  [0, 'Any budget'],
  [1000000, 'Up to $1M'],
  [2000000, 'Up to $2M'],
  [3000000, 'Up to $3M'],
]

function Search({ q, setQ, onSearch }) {
  return (
    <section className="search" aria-label="Find a property">
      <form
        className="search__form reveal"
        onSubmit={(e) => {
          e.preventDefault()
          onSearch()
        }}
      >
        <label>
          <span>Location</span>
          <select value={q.area} onChange={(e) => setQ({ ...q, area: e.target.value })}>
            <option value="all">All areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Property type</span>
          <select value={q.type} onChange={(e) => setQ({ ...q, type: e.target.value })}>
            {FILTERS.map(([k, l]) => (
              <option key={k} value={k}>
                {l === 'All' ? 'All types' : l}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Budget</span>
          <select value={q.max} onChange={(e) => setQ({ ...q, max: Number(e.target.value) })}>
            {BUDGETS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn--cream">Search homes</button>
      </form>
    </section>
  )
}

function Cta() {
  return (
    <section className="cta">
      <div className="cta__media">
        <img src="images/result-villa.jpg" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="cta__inner reveal">
        <p className="eyebrow">Your next chapter</p>
        <Title lines={['Ready to find', <em key="c">your home?</em>]} />
        <p className="lead">Tell us how you want to live. We will bring the right residences to you.</p>
        <button className="btn btn--cream" onClick={() => goTo('#contact')}>
          Book a private viewing
        </button>
      </div>
    </section>
  )
}

function Why() {
  return (
    <section className="why2" id="why">
      <div className="why2__img reveal">
        <img src="images/listings/l5.jpg" alt="A calm living room with soft linen and olive tones" loading="lazy" decoding="async" />
        <span className="why2__tag">Living room &middot; Ground floor</span>
      </div>
      <div className="why2__body">
        <p className="eyebrow">Why Skyline</p>
        <Title lines={['A calmer way', <em key="w">to find home</em>]} />
        <p className="why2__lead">Property is personal. We keep the process simple, honest and beautifully run.</p>
        <ol className="why2__list">
          {WHY.map((w, i) => (
            <li key={w.title} className="reveal">
              <span>0{i + 1}</span>
              <div>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Quote() {
  return (
    <section className="quote" aria-label="Our approach">
      <p className="quote__mark" aria-hidden="true">&ldquo;</p>
      <blockquote className="reveal">
        A home should feel <em>inevitable</em>: right in proportion, light and the way you move through it.
      </blockquote>
      <p className="quote__by">The Skyline design approach</p>
    </section>
  )
}

function Properties({ q, setQ, favs, onFav, onOpen }) {
  const [sort, setSort] = useState('featured')
  const filter = q.type
  const setFilter = (type) => setQ({ ...q, type })

  const list = useMemo(() => {
    const l = properties.filter(
      (p) =>
        (q.type === 'all' || p.type === q.type) &&
        (q.area === 'all' || p.area === q.area) &&
        (!q.max || p.price <= q.max),
    )
    if (sort === 'low') return [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') return [...l].sort((a, b) => b.price - a.price)
    return l
  }, [q, sort])

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 150)
    return () => clearTimeout(t)
  }, [list])

  return (
    <section className="section" id="properties">
      <div className="section__head reveal">
        <div>
          <p className="eyebrow">Properties</p>
          <Title lines={['Homes that', <em key="h">inspire</em>]} />
        </div>
        <p className="section__aside">
          A considered collection of villas, apartments and off-plan residences. Save favourites and we will keep them
          for you.
        </p>
      </div>
      <div className="toolbar reveal">
        <div className="filters" role="tablist" aria-label="Filter by type">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              className={filter === key ? 'is-on' : ''}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="sort">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>
      <p className="results" aria-live="polite">
        {list.length} {list.length === 1 ? 'residence' : 'residences'}
        {q.area !== 'all' && <> in {q.area}</>}
      </p>
      {list.length === 0 ? (
        <div className="empty">
          <h3>No homes match yet</h3>
          <p>Try a wider budget or another area, or let us search privately on your behalf.</p>
          <button className="btn btn--ghost" onClick={() => setQ({ type: 'all', area: 'all', max: 0 })}>
            Reset search
          </button>
        </div>
      ) : (
        <div className="grid" key={q.type + q.area + q.max + sort}>
          {list.map((p) => (
            <PropertyCard key={p.id} p={p} fav={favs.includes(p.id)} onFav={onFav} onOpen={onOpen} />
          ))}
        </div>
      )}
    </section>
  )
}

const Field = ({ id, label, err, children }) => (
  <div className={'field' + (err ? ' has-error' : '')}>
    <label htmlFor={id}>{label}</label>
    {children}
    {err && <small role="alert">{err}</small>}
  </div>
)

const TOPICS = ['Buy', 'Sell', 'Build', 'Rent']
const TIMES = ['Morning', 'Afternoon', 'Evening']

function Contact({ interest, setInterest }) {
  const empty = { name: '', email: '', phone: '', date: '', time: 'Morning', message: '' }
  const [topic, setTopic] = useState('Buy')
  const [vals, setVals] = useState(empty)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setVals((v) => ({ ...v, [k]: e.target.value }))
  const today = new Date().toISOString().slice(0, 10)

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (vals.name.trim().length < 2) er.name = 'Please enter your full name'
    if (!/^\S+@\S+\.\S+$/.test(vals.email)) er.email = 'Enter a valid email address'
    if (!/^[+\d][\d\s()-]{6,}$/.test(vals.phone)) er.phone = 'Enter a phone number we can reach you on'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    // Demo only: connect this to your backend / email service
    setTimeout(() => {
      setBusy(false)
      setSent(true)
    }, 900)
  }

  return (
    <section className="section contact" id="contact">
      <div className="contact__text reveal">
        <p className="eyebrow">Private viewings</p>
        <Title lines={['Book a', <em key="n">private viewing</em>]} />
        <p className="lead">Choose a time that suits you. A senior advisor will confirm within one working day.</p>
        <ul className="contact__info">
          <li>
            <span>Email</span>hello@skyline-estates.example
          </li>
          <li>
            <span>Phone</span>+00 000 000 0000
          </li>
          <li>
            <span>Studio</span>Mon&ndash;Sat, 9:00&ndash;18:00
          </li>
        </ul>
        <ol className="contact__steps">
          <li>
            <b>01</b> Tell us what you need
          </li>
          <li>
            <b>02</b> We confirm your slot
          </li>
          <li>
            <b>03</b> Tour with your advisor
          </li>
        </ol>
      </div>

      <form className="form reveal" onSubmit={submit} noValidate>
        {sent ? (
          <div className="form__done" role="status">
            <span className="form__tick" aria-hidden="true">&#10003;</span>
            <h3>Thank you, {vals.name.split(' ')[0] || 'friend'}.</h3>
            <p>
              Your {topic.toLowerCase()} enquiry{vals.date ? ` for ${vals.date} (${vals.time.toLowerCase()})` : ''} has been noted
              (demo form). An advisor will be in touch soon.
            </p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSent(false)
                setVals(empty)
              }}
            >
              Send another
            </button>
          </div>
        ) : (
          <>
            <fieldset className="chips">
              <legend>I would like to</legend>
              {TOPICS.map((t) => (
                <button key={t} type="button" className={topic === t ? 'is-on' : ''} aria-pressed={topic === t} onClick={() => setTopic(t)}>
                  {t}
                </button>
              ))}
            </fieldset>
            <div className="form__row">
              <Field id="f-name" label="Full name" err={errors.name}>
                <input id="f-name" placeholder="Your full name" value={vals.name} onChange={set('name')} autoComplete="name" />
              </Field>
              <Field id="f-phone" label="Phone" err={errors.phone}>
                <input id="f-phone" placeholder="+00 000 000 0000" value={vals.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" />
              </Field>
            </div>
            <Field id="f-email" label="Email" err={errors.email}>
              <input id="f-email" type="email" placeholder="you@example.com" value={vals.email} onChange={set('email')} autoComplete="email" />
            </Field>
            <Field id="f-int" label="Property of interest">
              <select id="f-int" value={interest} onChange={(e) => setInterest(e.target.value)}>
                <option value="">Not sure yet &mdash; advise me</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="form__row">
              <Field id="f-date" label="Preferred date">
                <input id="f-date" type="date" min={today} value={vals.date} onChange={set('date')} />
              </Field>
              <Field id="f-time" label="Time of day">
                <select id="f-time" value={vals.time} onChange={set('time')}>
                  {TIMES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field id="f-msg" label="Anything we should know?">
              <textarea id="f-msg" rows="3" placeholder="Budget, must-haves, timeline…" value={vals.message} onChange={set('message')} />
            </Field>
            <button className="btn btn--cream form__submit" disabled={busy}>
              {busy ? 'Sending…' : 'Request viewing'}
            </button>
            <p className="form__note">We only use your details to arrange your viewing. No spam, ever.</p>
          </>
        )}
      </form>
    </section>
  )
}

function Footer() {
  const link = (e, href) => {
    e.preventDefault()
    goTo(href)
  }
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <p className="footer__logo">
            Skyline <span>Estates</span>
          </p>
          <p>Design-led homes, thoughtfully found, built and managed.</p>
        </div>
        <nav aria-label="Footer">
          <h4>Explore</h4>
          {NAV.map(([href, label]) => (
            <a key={href} href={href} onClick={(e) => link(e, href)}>
              {label}
            </a>
          ))}
        </nav>
        <div>
          <h4>Visit</h4>
          <p>12 Example Avenue</p>
          <p>Your City, 00000</p>
          <p>Mon&ndash;Sat, 9:00&ndash;18:00</p>
        </div>
        <div>
          <h4>Contact</h4>
          <p>hello@skyline-estates.example</p>
          <p>+00 000 000 0000</p>
        </div>
      </div>
      <div className="footer__bottom">
        <p>
          &copy; {new Date().getFullYear()} Skyline Estates. Concept demo: all listings, names, prices and contact
          details are placeholders.
        </p>
        <p className="footer__credits">
          Photography via Unsplash:{' '}
          {credits.map((c) => (
            <span key={c.name}>
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.name}
              </a>
              {', '}
            </span>
          ))}
          and other contributors.
        </p>
      </div>
    </footer>
  )
}

function Preloader({ done }) {
  return (
    <div className={'preloader' + (done ? ' is-done' : '')} aria-hidden={done}>
      <div className="preloader__mark">
        <span>Skyline</span>
        <small>Estates &amp; Architecture</small>
        <i />
      </div>
    </div>
  )
}

function Modal({ p, onClose, onBook }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={p.name} onClick={onClose}>
      <div className="modal__box" data-lenis-prevent onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Close">
          &times;
        </button>
        <Photo k={p.img} alt={`${p.name} in ${p.area}`} w={1400} full />
        <div className="modal__body">
          <p className="card__area">
            {p.area} &middot; {p.tag}
          </p>
          <h3>{p.name}</h3>
          <p className="modal__price">{money(p.price)}</p>
          <p>{p.blurb}</p>
          <p className="card__specs">
            {p.beds} bedrooms &middot; {p.baths} bathrooms &middot; {p.sqft.toLocaleString('en-US')} sqft
          </p>
          <button className="btn btn--cream" onClick={() => onBook(p)}>
            Schedule a viewing
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- App ---------- */
export default function App() {
  const root = useRef(null)
  const [open, setOpen] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [interest, setInterest] = useState('')
  const [solid, setSolid] = useState(false)
  const [pastTour, setPastTour] = useState(false)
  useEffect(() => {
    const el = document.getElementById('construction')
    if (!el) return
    const on = () => setPastTour(el.getBoundingClientRect().top < window.innerHeight * 0.5)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const [q, setQ] = useState({ type: 'all', area: 'all', max: 0 })
  const [ready, setReady] = useState(() => seenIntro())
  const [favs, setFavs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('se-favs') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('se-favs', JSON.stringify(favs))
    } catch {
      /* storage unavailable */
    }
  }, [favs])

  useEffect(() => {
    if (!lenisRef.current) return
    open || menuOpen ? lenisRef.current.stop() : lenisRef.current.start()
  }, [open, menuOpen])

  // Solid nav once the page has scrolled
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 60)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  // Short brand intro, once per session
  useEffect(() => {
    if (ready) return
    const t = setTimeout(() => {
      setReady(true)
      try {
        sessionStorage.setItem('se-seen', '1')
      } catch {
        /* storage unavailable */
      }
    }, 1500)
    return () => clearTimeout(t)
  }, [ready])

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
    ScrollTrigger.config({ ignoreMobileResize: true })
    const introDelay = seenIntro() ? 0.2 : 1.5 // wait for the preloader to lift

    let lenis = null
    if (!reduce && !mobile) {
      lenis = new Lenis({ lerp: 0.085 })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
    }
    const tick = (t) => lenis && lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      // Reading-progress hairline at the very top
      gsap.to('.progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.2 },
      })

      // Hero + tour: pinned, their clips are scrubbed by scroll
      if (!reduce) {
        const V = () => window.innerHeight
        const heroLen = () => (mobile ? 1.2 : 1.6) * V()
        const roomsLen = () => ROOMS.length * (mobile ? 0.85 : 1) * V()
        // Each pinned stage stays put for one extra screen while the next one dissolves in over it
        const dissolve = (el, z) => {
          el.style.marginTop = '-100vh'
          el.style.marginTop = '-100svh'
          el.style.zIndex = z
          gsap.set(el, { opacity: 0 })
          gsap.set(el.children, { y: () => -V() })
          const sc = { trigger: el, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true }
          gsap.to(el, { opacity: 1, ease: 'none', scrollTrigger: sc })
          gsap.to(el.children, { y: 0, ease: 'none', scrollTrigger: { ...sc } })
        }
        const heroEl = document.querySelector('.home')
        if (heroEl)
          ScrollTrigger.create({
            trigger: heroEl,
            start: 'top top',
            end: () => '+=' + (heroLen() + V()),
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => (heroState.p = Math.min(1, (self.progress * (heroLen() + V())) / heroLen())),
          })
        const tourEl = document.querySelector('.tp')
        if (tourEl) {
          dissolve(tourEl, 6)
          let lastRoom = -1
          const range = { start: 0, end: 1 }
          tourState.st = range
          ScrollTrigger.create({
            trigger: tourEl,
            start: 'top top',
            end: () => '+=' + (roomsLen() + V()),
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              range.start = self.start
              range.end = self.start + roomsLen()
              pinStarts['#tour'] = self.start
            },
            onUpdate: (self) => {
              const p = Math.min(1, Math.max(0, (self.scroll() - range.start) / (range.end - range.start)))
              tourState.p = p
              const ri = Math.min(ROOMS.length - 1, Math.floor(p * ROOMS.length))
              if (ri !== lastRoom) {
                lastRoom = ri
                tourState.onRoom && tourState.onRoom(ri)
              }
            },
          })
        }
      }
      tourState.scrollTo = (y) => (lenisRef.current ? lenisRef.current.scrollTo(y) : window.scrollTo({ top: y, behavior: 'smooth' }))

      // Scroll-driven construction: pin the scene and scrub the build timeline
      const consEl = document.querySelector('.cons')
      if (consEl) {
        if (reduce) {
          consState.p = 1
          consState.onStage && consState.onStage(STAGES.length - 1)
        } else {
          let lastStage = -1
          const Vh = () => window.innerHeight
          consEl.style.marginTop = '-100svh'
          consEl.style.zIndex = 7
          gsap.set(consEl, { opacity: 0 })
          gsap.set(consEl.children, { y: () => -Vh() })
          const csc = { trigger: consEl, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true }
          gsap.to(consEl, { opacity: 1, ease: 'none', scrollTrigger: csc })
          gsap.to(consEl.children, { y: 0, ease: 'none', scrollTrigger: { ...csc } })
          ScrollTrigger.create({
            trigger: consEl,
            start: 'top top',
            onRefresh: (self) => (pinStarts['#construction'] = self.start),
            end: mobile ? '+=330%' : '+=450%',
            pin: true,
            scrub: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              consState.p = self.progress
              const si = stageOf(self.progress)
              if (si !== lastStage) {
                lastStage = si
                consState.onStage && consState.onStage(si)
              }
              const f = consEl.querySelector('.cons__fill')
              if (f) f.style.transform = `scaleY(${self.progress})`
            },
          })
        }
      }

      // Living wave edges: the clip paths slowly morph
      if (!reduce && !mobile) {
      }

      if (!reduce) {
        // Cinematic photo parallax + slow push-in on each band
        gsap.utils.toArray('.band').forEach((band) => {
          band.querySelectorAll('.band__media img').forEach((img) =>
            gsap.fromTo(
              img,
              mobile ? { yPercent: -2, scale: 1.04 } : { yPercent: -4, scale: 1.08 },
              {
                yPercent: 4,
                scale: 1.0,
                ease: 'none',
                scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
              },
            ),
          )
          // Photo opens up from a framed inset to full-bleed as the chapter arrives
          gsap.fromTo(
            band.querySelector('.band__media'),
            { clipPath: 'inset(7% 4% 7% 4% round 22px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: 'none',
              scrollTrigger: { trigger: band, start: 'top 90%', end: 'top 25%', scrub: 0.5 },
            },
          )
        })

        // Masked line reveals for every title
        gsap.utils.toArray('.title').forEach((t) => {
          gsap.from(t.querySelectorAll('.line > span'), {
            yPercent: 118,
            duration: 1.25,
            ease: 'expo.out',
            stagger: 0.12,
            delay: 0,
            scrollTrigger: { trigger: t, start: 'top 90%', once: true },
          })
        })

        gsap.utils.toArray('.band .eyebrow, .band .lead, .band .steps li, .band .btn, .chapter__n').forEach((el) => {
          gsap.from(el, {
            y: 30,
            opacity: 0,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          })
        })

        gsap.utils.toArray('.reveal').forEach((el) => {
          gsap.from(el, {
            y: 50,
            opacity: 0,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          })
        })

      }

      gsap.utils.toArray('.count').forEach((el) => {
        const to = Number(el.dataset.to)
        const suffix = el.dataset.suffix || ''
        const o = { v: 0 }
        gsap.to(o, {
          v: to,
          duration: reduce ? 0 : 2.2,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 94%', once: true },
          onUpdate: () => {
            el.textContent = Math.round(o.v) + suffix
          },
        })
      })

      // Pointer parallax on foliage (feels 3D)
      if (!reduce && window.matchMedia('(hover: hover)').matches) {
        const layers = gsap.utils.toArray('.fol__in')
        const setters = layers.map((el) => ({
          x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
          y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
          d: Number(el.dataset.depth) || 10,
        }))
        const move = (e) => {
          const nx = e.clientX / window.innerWidth - 0.5
          const ny = e.clientY / window.innerHeight - 0.5
          setters.forEach((s) => {
            s.x(-nx * s.d * 2)
            s.y(-ny * s.d * 2)
          })
        }
        window.addEventListener('pointermove', move)
        return () => window.removeEventListener('pointermove', move)
      }
    }, root)

    return () => {
      ctx.revert()
      gsap.ticker.remove(tick)
      if (lenis) lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const toggleFav = (id) =>
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const book = (p) => {
    setInterest(p.name)
    setOpen(null)
    setTimeout(() => goTo('#contact'), 80)
  }

  return (
    <div ref={root} className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Preloader done={ready} />
      <div className="progress" aria-hidden="true" />
      <WaveDefs />
      <Nav favCount={favs.length} menuOpen={menuOpen} setMenuOpen={setMenuOpen} solid={solid || menuOpen} />
      <main id="main">
        <Hero />
        <Tour />
        <Construction />
        <Search q={q} setQ={setQ} onSearch={() => setTimeout(() => goTo('#properties'), 60)} />
        <Stats />
        <Services />
        <Why />
        <Quote />
        <Properties q={q} setQ={setQ} favs={favs} onFav={toggleFav} onOpen={setOpen} />
        <Cta />
        <Contact interest={interest} setInterest={setInterest} />
      </main>
      <Footer />
      {!window.matchMedia('(max-width: 900px), (pointer: coarse)').matches && <Dust />}
      <div className="grain" aria-hidden="true" />
      <a
        className={'fab' + (menuOpen || open || !pastTour ? ' is-hidden' : '')}
        href="#contact"
        onClick={(e) => {
          e.preventDefault()
          goTo('#contact')
        }}
      >
        Book a Viewing
      </a>
      {open && <Modal p={open} onClose={() => setOpen(null)} onBook={book} />}
    </div>
  )
}
