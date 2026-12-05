import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import Scene, { sceneState } from './Scene.jsx'
import { properties, src, srcSet, credits } from './data.js'

gsap.registerPlugin(ScrollTrigger)

const money = (n) => '$' + n.toLocaleString('en-US')
const lenisRef = { current: null }

const goTo = (id) => {
  const el = document.querySelector(id)
  if (!el) return
  if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -40, duration: 1.6 })
  else el.scrollIntoView({ behavior: 'smooth' })
}

const STEPS = [
  { title: 'Concept', text: 'We listen, study the land and sketch the first ideas.' },
  { title: 'Design', text: 'Plans, materials and light are refined into a build-ready design.' },
  { title: 'Build', text: 'Quality craftsmanship, delivered with care at every stage.' },
]

const SERVICES = [
  { title: 'Buy', text: 'Hand-picked homes matched to how you live, with honest guidance from viewing to keys.' },
  { title: 'Sell', text: 'Cinematic presentation, smart pricing and a global buyer network for your property.' },
  { title: 'Design & Build', text: 'Architecture, interiors and construction managed under one roof.' },
  { title: 'Manage', text: 'Lettings, maintenance and reporting so your investment simply performs.' },
]

const STATS = [
  { to: 250, suffix: '+', label: 'Homes delivered' },
  { to: 18, suffix: '', label: 'Years of experience' },
  { to: 12, suffix: '', label: 'Design awards' },
  { to: 98, suffix: '%', label: 'Client satisfaction' },
]

function Waves() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="waveA" clipPathUnits="objectBoundingBox">
          <path d="M0,0.05 C0.15,0.01 0.3,0.09 0.5,0.05 C0.7,0.01 0.85,0.08 1,0.04 L1,0.95 C0.85,0.99 0.7,0.92 0.5,0.96 C0.3,1 0.15,0.93 0,0.97 Z" />
        </clipPath>
        <clipPath id="waveB" clipPathUnits="objectBoundingBox">
          <path d="M0,0.04 C0.18,0.09 0.33,0.0 0.5,0.045 C0.68,0.09 0.84,0.01 1,0.05 L1,0.96 C0.82,0.91 0.67,1 0.5,0.955 C0.32,0.91 0.16,0.99 0,0.95 Z" />
        </clipPath>
      </defs>
    </svg>
  )
}

function Nav({ favCount }) {
  const links = [
    ['#process', 'Process'],
    ['#services', 'Services'],
    ['#properties', 'Properties'],
    ['#contact', 'Contact'],
  ]
  return (
    <header className="nav">
      <a
        className="nav__logo"
        href="#top"
        onClick={(e) => {
          e.preventDefault()
          lenisRef.current ? lenisRef.current.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      >
        Skyline <span>Estates</span>
      </a>
      <nav className="nav__links" aria-label="Main">
        {links.map(([href, label]) => (
          <a
            key={href}
            href={href}
            onClick={(e) => {
              e.preventDefault()
              goTo(href)
            }}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="nav__right">
        <span className="nav__fav" title="Saved properties">
          &#9825; {favCount}
        </span>
        <button className="btn btn--outline" onClick={() => goTo('#contact')}>
          Book a Visit <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__text">
        <p className="eyebrow">Real Estate &amp; Architecture</p>
        <h1>
          <span className="line"><span>From</span></span>
          <span className="line"><span>Vision to</span></span>
          <span className="line"><span><em>Reality</em></span></span>
        </h1>
        <p className="lead">
          We find, design and deliver homes that connect people, nature and modern living.
        </p>
        <div className="cta-row">
          <button className="btn btn--light" onClick={() => goTo('#properties')}>
            Explore Properties
          </button>
          <button className="btn-play" onClick={() => goTo('#process')}>
            <span className="btn-play__icon" aria-hidden="true">&#9654;</span> See Our Process
          </button>
        </div>
      </div>
      <div className="scroll-hint" aria-hidden="true">
        <span>Scroll</span>
        <i />
      </div>
    </section>
  )
}

function Process({ step }) {
  return (
    <section className="process" id="process">
      <div className="process__inner">
        <div className="process__text">
          <p className="eyebrow">The Process</p>
          <h2>
            Design <br />&amp; Develop
          </h2>
          <p className="lead">
            A collaborative journey from concept and planning to refined, build-ready design.
            Watch the model rise as you scroll.
          </p>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className={i === step ? 'is-active' : i < step ? 'is-done' : ''}>
                <span className="steps__dot">{i + 1}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

function Build() {
  return (
    <section className="split split--build" id="build">
      <figure className="wave wave--a parallax reveal">
        <img
          src={src('roof', 1600)}
          srcSet={srcSet('roof')}
          sizes="(max-width: 900px) 100vw, 55vw"
          alt="A house under construction with a timber roof frame"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="split__text reveal">
        <p className="eyebrow">The Build</p>
        <h2>
          Bringing <br />Design to <em>Life</em>
        </h2>
        <p className="lead">
          Precision, quality and attention to every detail at every stage of construction.
        </p>
        <button className="btn btn--outline" onClick={() => goTo('#services')}>
          Our Services <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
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
        <p className="eyebrow">What we do</p>
        <h2>
          One team, <em>start to finish</em>
        </h2>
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
  return (
    <article className="card">
      <button className="card__media" onClick={() => onOpen(p)} aria-label={`View ${p.name}`}>
        <img
          src={src(p.img, 900, 80)}
          srcSet={`${src(p.img, 600, 80)} 600w, ${src(p.img, 1000, 80)} 1000w`}
          sizes="(max-width: 700px) 100vw, 33vw"
          alt={`${p.name} in ${p.area}`}
          loading="lazy"
          decoding="async"
        />
        <span className="card__tag">{p.tag}</span>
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
        <div className="card__foot">
          <strong>{money(p.price)}</strong>
          <button className="link" onClick={() => onOpen(p)}>
            Details &rarr;
          </button>
        </div>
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
    const t = setTimeout(() => ScrollTrigger.refresh(), 120)
    return () => clearTimeout(t)
  }, [list])

  return (
    <section className="section" id="properties">
      <div className="section__head reveal">
        <p className="eyebrow">Properties</p>
        <h2>
          Homes that <em>inspire</em>
        </h2>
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

function Result() {
  return (
    <section className="result" id="result">
      <figure className="wave wave--b parallax reveal">
        <img
          src={src('sunset', 2200)}
          srcSet={srcSet('sunset')}
          sizes="100vw"
          alt="A modern stone and glass villa at sunset"
          loading="lazy"
          decoding="async"
        />
        <figcaption>
          <p className="eyebrow">The Result</p>
          <h2>
            Spaces That <em>Inspire</em>
          </h2>
          <p className="lead">Timeless architecture for modern living.</p>
          <button className="btn btn--light" onClick={() => goTo('#properties')}>
            View Properties
          </button>
        </figcaption>
      </figure>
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
        <h2>
          Let&rsquo;s find your <em>next home</em>
        </h2>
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
              className="btn btn--outline"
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
                <option value="Design &amp; build">Design &amp; build</option>
              </select>
            </label>
            <label>
              <span>Message</span>
              <textarea rows="4" value={vals.message} onChange={set('message')} />
            </label>
            <button className="btn btn--light" disabled={busy}>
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
        {credits.map((c, i) => (
          <span key={c.name}>
            <a href={c.url} target="_blank" rel="noreferrer">
              {c.name}
            </a>
            {i < credits.length - 1 ? ', ' : '.'}
          </span>
        ))}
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
          <button className="btn btn--light" onClick={() => onBook(p)}>
            Schedule a visit
          </button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const root = useRef(null)
  const [step, setStep] = useState(0)
  const [open, setOpen] = useState(null)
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
    open ? lenisRef.current.stop() : lenisRef.current.start()
  }, [open])

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let lenis = null
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.09 })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
    }
    const tick = (t) => lenis && lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      // Drives the 3D model: progress through hero + process
      ScrollTrigger.create({
        trigger: '#scene-zone',
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          sceneState.progress = self.progress
          const s = self.progress < 0.4 ? 0 : self.progress < 0.75 ? 1 : 2
          setStep((prev) => (prev === s ? prev : s))
        },
      })

      // Fade the fixed 3D canvas out as the scene zone ends
      gsap.to('.scene-canvas', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '#scene-zone', start: 'bottom 85%', end: 'bottom 30%', scrub: true },
      })

      if (!reduce) {
        gsap.from('.hero h1 .line > span', {
          yPercent: 115,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.12,
          delay: 0.2,
        })
        gsap.from('.hero .eyebrow, .hero .lead, .hero .cta-row', {
          y: 24,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.12,
          delay: 0.7,
        })

        gsap.utils.toArray('.reveal').forEach((el) => {
          gsap.from(el, {
            y: 50,
            opacity: 0,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          })
        })

        gsap.utils.toArray('.parallax img').forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: 'none',
              scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          )
        })
      }

      gsap.utils.toArray('.count').forEach((el) => {
        const to = Number(el.dataset.to)
        const suffix = el.dataset.suffix || ''
        const o = { v: 0 }
        gsap.to(o, {
          v: to,
          duration: reduce ? 0 : 2,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          onUpdate: () => {
            el.textContent = Math.round(o.v) + suffix
          },
        })
      })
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
    setTimeout(() => goTo('#contact'), 50)
  }

  return (
    <div ref={root}>
      <Waves />
      <Scene />
      <Nav favCount={favs.length} />
      <main>
        <div id="scene-zone">
          <Hero />
          <Process step={step} />
        </div>
        <Build />
        <Stats />
        <Services />
        <Properties favs={favs} onFav={toggleFav} onOpen={setOpen} />
        <Result />
        <Contact interest={interest} setInterest={setInterest} />
      </main>
      <Footer />
      {open && <Modal p={open} onClose={() => setOpen(null)} onBook={book} />}
    </div>
  )
}
