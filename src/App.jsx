import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { properties, src, srcSet, credits, localSrc } from './data.js'

gsap.registerPlugin(ScrollTrigger)

const money = (n) => '$' + n.toLocaleString('en-US')
const lenisRef = { current: null }

const goTo = (id) => {
  const el = document.querySelector(id)
  if (!el) return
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

function Band({ id, img, alt, variant, align = 'left', eager = false, wipe, foliage, children }) {
  return (
    <section id={id} className={`band band--${variant} band--${align}`}>
      <div className="band__media">
        <BandPhoto img={img} alt={alt} eager={eager} />
        {wipe && (
          <div className="band__wipe">
            <BandPhoto img={wipe.img} alt={wipe.alt} />
          </div>
        )}
      </div>
      <div className="band__shade" />
      <div className="band__inner">{children}</div>
    </section>
  )
}

const STEPS = [
  { icon: 'cube', title: 'Concept' },
  { icon: 'layers', title: 'Design' },
  { icon: 'build', title: 'Build' },
]

const SERVICES = [
  { title: 'Buy', text: 'Hand-picked residences matched to how you live, with honest guidance from first viewing to the keys.' },
  { title: 'Sell', text: 'Cinematic presentation, considered pricing and a global network of qualified buyers.' },
  { title: 'Design & Build', text: 'Architecture, interiors and construction, managed under one roof.' },
  { title: 'Manage', text: 'Lettings, maintenance and reporting so your investment simply performs.' },
]

const STATS = [
  { to: 250, suffix: '+', label: 'Homes delivered' },
  { to: 18, suffix: '', label: 'Years of craft' },
  { to: 12, suffix: '', label: 'Design awards' },
  { to: 98, suffix: '%', label: 'Client satisfaction' },
]

const NAV = [
  ['#top', 'Home'],
  ['#properties', 'Properties'],
  ['#services', 'Services'],
  ['#process', 'Studio'],
  ['#contact', 'Contact'],
]

function Nav({ favCount, menuOpen, setMenuOpen }) {
  const go = (e, href) => {
    e.preventDefault()
    setMenuOpen(false)
    setTimeout(() => goTo(href), 60)
  }
  return (
    <>
      <header className="nav">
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
      <Band
        id="top"
        img="sketch"
        alt="Architectural blueprints with drafting pencils and a ruler"
        variant="hero"
        eager
        foliage={
          <>
            <Foliage seed={3} count={34} blur={5} depth={26} className="fol--tr" />
            <Foliage seed={8} count={22} blur={1.6} depth={12} className="fol--bl" />
          </>
        }
      >
        <p className="eyebrow">Real estate &amp; architecture</p>
        <Title as="h1" lines={['From', 'Vision to', <em key="r">Reality</em>]} />
        <p className="lead">
          We find, design and deliver homes that connect people, nature and modern living.
        </p>
        <div className="cta-row">
          <button className="btn btn--cream" onClick={() => goTo('#properties')}>
            Explore Properties
          </button>
          <button className="btn-play" onClick={() => goTo('#process')}>
            <span className="btn-play__icon" aria-hidden="true">&#9654;</span> Watch Our Story
          </button>
        </div>
        <div className="scroll-hint" aria-hidden="true">
          <span>Scroll</span>
          <i />
        </div>
      </Band>

      <Band
        id="process"
        img="model"
        alt="Architectural scale model of a modern house with olive trees"
        variant="mid"
        wipe={{ img: 'sketch', alt: 'Architect pencil sketch of the same house' }}
        foliage={<Foliage seed={5} count={26} blur={3} depth={18} className="fol--tl" />}
      >
        <p className="eyebrow">The process</p>
        <Title lines={['Design', '& Develop']} />
        <p className="lead">
          A collaborative journey from concept and planning to refined, build-ready design.
        </p>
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

      <Band
        id="build"
        img="roof"
        alt="A luxury home under construction"
        variant="mid"
        align="right"
        foliage={<Foliage seed={11} count={30} blur={6} depth={30} className="fol--bl fol--big" />}
      >
        <p className="eyebrow">The build</p>
        <Title lines={['Bringing', 'Design to', <em key="l">Life</em>]} />
        <p className="lead">
          Precision, quality and attention to every detail at every stage of construction.
        </p>
        <button className="btn btn--ghost" onClick={() => goTo('#services')}>
          Our Services <span aria-hidden="true">&rarr;</span>
        </button>
      </Band>

      <Band
        id="result"
        img="dusk"
        alt="A modern luxury house glowing at dusk"
        variant="mid"
        foliage={<Foliage seed={17} count={32} blur={4} depth={22} className="fol--tr fol--flip" />}
      >
        <p className="eyebrow">The result</p>
        <Title lines={['Spaces', 'That ', <em key="i">Inspire</em>]} />
        <p className="lead">Timeless architecture for modern living.</p>
        <button className="btn btn--cream" onClick={() => goTo('#properties')}>
          View Properties
        </button>
      </Band>
    </div>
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
        <p className="eyebrow">What we do</p>
        <Title lines={['One team,', <em key="s">start to finish</em>]} />
      </div>
      <div className="services">
        {SERVICES.map((s, i) => (
          <article key={s.title} className="service reveal">
            <span className="service__n">0{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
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
        <img
          src={src(p.img, 900, 80)}
          srcSet={`${src(p.img, 600, 80)} 600w, ${src(p.img, 1000, 80)} 1000w`}
          sizes="(max-width: 700px) 100vw, 25vw"
          alt={`${p.name} in ${p.area}`}
          loading="lazy"
          decoding="async"
        />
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

function Properties({ favs, onFav, onOpen }) {
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('featured')

  const list = useMemo(() => {
    const l = properties.filter((p) => filter === 'all' || p.type === filter)
    if (sort === 'low') return [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') return [...l].sort((a, b) => b.price - a.price)
    return l
  }, [filter, sort])

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 150)
    return () => clearTimeout(t)
  }, [list])

  return (
    <section className="section" id="properties">
      <div className="section__head reveal">
        <p className="eyebrow">Properties</p>
        <Title lines={['Homes that', <em key="h">inspire</em>]} />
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
      <div className="grid" key={filter + sort}>
        {list.map((p) => (
          <PropertyCard key={p.id} p={p} fav={favs.includes(p.id)} onFav={onFav} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}

function Contact({ interest, setInterest }) {
  const [vals, setVals] = useState({ name: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (k) => (e) => setVals((v) => ({ ...v, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (vals.name.trim().length < 2) er.name = 'Please enter your name'
    if (!/^\S+@\S+\.\S+$/.test(vals.email)) er.email = 'Enter a valid email address'
    if (vals.phone && !/^[+\d][\d\s()-]{6,}$/.test(vals.phone)) er.phone = 'Enter a valid phone number'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    // Demo only: connect this to your backend / email service
    setTimeout(() => {
      setBusy(false)
      setSent(true)
    }, 800)
  }

  return (
    <section className="section contact" id="contact">
      <div className="contact__text reveal">
        <p className="eyebrow">Get in touch</p>
        <Title lines={['Let’s find your', <em key="n">next home</em>]} />
        <p className="lead">
          Tell us what you are looking for and a member of our team will reply within one working day.
        </p>
        <ul className="contact__list">
          <li>hello@skyline-estates.example</li>
          <li>+00 000 000 0000</li>
          <li>Mon&ndash;Sat, 9:00&ndash;18:00</li>
        </ul>
      </div>

      <form className="form reveal" onSubmit={submit} noValidate>
        {sent ? (
          <div className="form__done" role="status">
            <h3>Thank you, {vals.name.split(' ')[0] || 'friend'}.</h3>
            <p>Your enquiry has been noted (demo form). We will be in touch soon.</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSent(false)
                setVals({ name: '', email: '', phone: '', message: '' })
              }}
            >
              Send another
            </button>
          </div>
        ) : (
          <>
            <label>
              <span>Name</span>
              <input value={vals.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} />
              {errors.name && <small>{errors.name}</small>}
            </label>
            <label>
              <span>Email</span>
              <input type="email" value={vals.email} onChange={set('email')} autoComplete="email" aria-invalid={!!errors.email} />
              {errors.email && <small>{errors.email}</small>}
            </label>
            <label>
              <span>Phone (optional)</span>
              <input value={vals.phone} onChange={set('phone')} autoComplete="tel" aria-invalid={!!errors.phone} />
              {errors.phone && <small>{errors.phone}</small>}
            </label>
            <label>
              <span>I am interested in</span>
              <select value={interest} onChange={(e) => setInterest(e.target.value)}>
                <option value="">General enquiry</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
                <option value="Selling my property">Selling my property</option>
                <option value="Design & build">Design &amp; build</option>
              </select>
            </label>
            <label>
              <span>Message</span>
              <textarea rows="3" value={vals.message} onChange={set('message')} />
            </label>
            <button className="btn btn--cream" disabled={busy}>
              {busy ? 'Sending…' : 'Send enquiry'}
            </button>
          </>
        )}
      </form>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div>
        <p className="footer__logo">
          Skyline <span>Estates</span>
        </p>
        <p className="footer__note">
          Concept demo. All listings, names, prices and contact details are placeholders.
        </p>
      </div>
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
    </footer>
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
        <img src={src(p.img, 1400, 85)} alt={`${p.name} in ${p.area}`} />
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

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let lenis = null
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.085 })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
    }
    const tick = (t) => lenis && lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      // Living wave edges: the clip paths slowly morph
      if (!reduce) {
        gsap.to('#wHero path', { attr: { d: WAVES.wHero[1] }, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to('#wMid path', { attr: { d: WAVES.wMid[1] }, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      }

      if (!reduce) {
        // Cinematic photo parallax + slow push-in on each band
        gsap.utils.toArray('.band').forEach((band) => {
          band.querySelectorAll('.band__media img').forEach((img) =>
            gsap.fromTo(
              img,
              { yPercent: -4, scale: 1.08 },
              {
                yPercent: 4,
                scale: 1.0,
                ease: 'none',
                scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
              },
            ),
          )
          // Blueprint-to-render: the pencil sketch wipes away to reveal the finished model
          const wipe = band.querySelector('.band__wipe')
          if (wipe) {
            gsap.fromTo(
              wipe,
              { clipPath: 'inset(0% 0% 0% 0%)' },
              {
                clipPath: 'inset(0% 0% 0% 100%)',
                ease: 'none',
                scrollTrigger: { trigger: band, start: 'top 55%', end: 'center 25%', scrub: 0.7 },
              },
            )
          }
          // Text drifts slightly slower than the page for depth
          gsap.fromTo(
            band.querySelector('.band__inner'),
            { y: 50 },
            {
              y: -50,
              ease: 'none',
              scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
            },
          )
          // Foliage layers move faster than the photo
          band.querySelectorAll('.fol').forEach((f, i) => {
            gsap.fromTo(
              f,
              { y: -70 - i * 20 },
              {
                y: 90 + i * 30,
                ease: 'none',
                scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
              },
            )
          })
        })

        // Masked line reveals for every title
        gsap.utils.toArray('.title').forEach((t) => {
          gsap.from(t.querySelectorAll('.line > span'), {
            yPercent: 118,
            duration: 1.25,
            ease: 'expo.out',
            stagger: 0.12,
            scrollTrigger: { trigger: t, start: 'top 90%', once: true },
          })
        })

        gsap.from('.band--hero .eyebrow, .band--hero .lead, .band--hero .cta-row', {
          y: 26,
          opacity: 0,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.14,
          delay: 0.9,
        })
        gsap.utils.toArray('.band:not(.band--hero) .eyebrow, .band:not(.band--hero) .lead, .band:not(.band--hero) .steps li, .band:not(.band--hero) .btn').forEach((el) => {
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

        // Hero entrance: photo settles in
        gsap.from('.band--hero .band__media', { opacity: 0, duration: 1.8, ease: 'power2.out' })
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
      <WaveDefs />
      <Nav favCount={favs.length} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <main>
        <Bands />
        <Stats />
        <Services />
        <Properties favs={favs} onFav={toggleFav} onOpen={setOpen} />
        <Contact interest={interest} setInterest={setInterest} />
      </main>
      <Footer />
      <Dust />
      <div className="grain" aria-hidden="true" />
      {open && <Modal p={open} onClose={() => setOpen(null)} onBook={book} />}
    </div>
  )
}
