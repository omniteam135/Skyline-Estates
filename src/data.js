// Free Unsplash photos (images.unsplash.com). Photographers are credited in the footer.
const IDS = {
  sketch: '1603901622056-0a5bee231395', // blueprints, drafting pencils, ruler
  model: '1730813379885-755a9997b458', // architectural model with a tree (Sven Mieke)
  roof: '1687169503260-85f00f122398', // house under construction (Troy Mortier)
  scaffold: '1680538993407-aeacacd7354a', // scaffolding (Willy the Wizard)
  dusk: '1757524492552-d47a66a2b63e', // modern house at dusk, large windows
  sunset: '1757362141189-8d2f7af341b0', // stone villa at sunset (Justin Wolff)
  pool: '1613977257363-707ba9348227', // white villa with pool
  palms: '1757361653037-dbf0d0a820ae', // modern house, palms (Brian Zajac)
  light: '1746517757473-7c88850e539b', // bright interior (Spl Interiors)
  wood: '1777613359399-d13a513aa571', // timber interior (Szobota Zsuzsi)
}

export const src = (key, w = 1600, q = 85) =>
  `https://images.unsplash.com/photo-${IDS[key]}?auto=format&fit=crop&w=${w}&q=${q}`

// Drop your own HD photos into public/images/ using these names and they replace
// the Unsplash fallbacks automatically (see public/images/README.md).
export const LOCAL = {
  sketch: 'hero-sketch',
  model: 'process-model',
  roof: 'build-site',
  dusk: 'result-villa',
}
export const localSrc = (key, thumb = false) =>
  LOCAL[key] ? `${import.meta.env.BASE_URL}images/${thumb ? 'thumbs/' : ''}${LOCAL[key]}.jpg` : null

export const srcSet = (key) =>
  [800, 1400, 2200].map((w) => `${src(key, w)} ${w}w`).join(', ')

export const credits = [
  { name: 'Justin Wolff', url: 'https://unsplash.com/@jayphoto' },
  { name: 'Brian Zajac', url: 'https://unsplash.com/@brianzajac' },
  { name: 'Troy Mortier', url: 'https://unsplash.com/@troyscanon' },
  { name: 'Spl Interiors', url: 'https://unsplash.com/@spl_interiors' },
  { name: 'Szobota Zsuzsi', url: 'https://unsplash.com/@zsszobota' },
  { name: 'Willy the Wizard', url: 'https://unsplash.com/@willythewizard' },
  { name: 'Sven Mieke', url: 'https://unsplash.com/@sxoxm' },
]

// Demo listings: all names, places and prices are placeholders.
export const properties = [
  {
    id: 1,
    name: 'The Stone Residence',
    area: 'Olive Hills',
    type: 'villa',
    price: 2450000,
    beds: 5,
    baths: 5,
    sqft: 5400,
    img: 'sunset',
    tag: 'Featured',
    blurb:
      'A sculpted stone-and-glass villa with golden-hour terraces, a private pool and a seamless indoor-outdoor living plan.',
  },
  {
    id: 2,
    name: 'Villa Lumière',
    area: 'Hillcrest',
    type: 'villa',
    price: 3200000,
    beds: 6,
    baths: 6,
    sqft: 6800,
    img: 'dusk',
    tag: 'Exclusive',
    blurb:
      'Floor-to-ceiling glass glows at dusk across this architect-designed residence with panoramic views.',
  },
  {
    id: 3,
    name: 'Azure Pool Villa',
    area: 'Marina Point',
    type: 'villa',
    price: 2750000,
    beds: 5,
    baths: 4,
    sqft: 5100,
    img: 'pool',
    tag: 'New',
    blurb:
      'A crisp white contemporary villa wrapped around a resort-style pool and generous outdoor lounge.',
  },
  {
    id: 4,
    name: 'Palm Crest House',
    area: 'Marina Point',
    type: 'villa',
    price: 1980000,
    beds: 4,
    baths: 4,
    sqft: 4200,
    img: 'palms',
    tag: 'Move-in ready',
    blurb:
      'Clean modern lines, manicured gardens and a palm-lined approach, minutes from the waterfront.',
  },
  {
    id: 5,
    name: 'Haven Penthouse',
    area: 'Skyline Tower',
    type: 'apartment',
    price: 1150000,
    beds: 3,
    baths: 2,
    sqft: 2300,
    img: 'light',
    tag: 'Featured',
    blurb:
      'Light-filled open-plan living with floor-to-ceiling windows and a warm, minimal material palette.',
  },
  {
    id: 6,
    name: 'Timber Loft',
    area: 'Old Town',
    type: 'apartment',
    price: 640000,
    beds: 2,
    baths: 2,
    sqft: 1450,
    img: 'wood',
    tag: 'Move-in ready',
    blurb:
      'Slatted timber walls, layered seating areas and a calm, boutique-hotel atmosphere.',
  },
  {
    id: 7,
    name: 'Ridge Terraces',
    area: 'Highland Park',
    type: 'off-plan',
    price: 890000,
    beds: 4,
    baths: 3,
    sqft: 3100,
    img: 'model',
    tag: 'Completion Q4 2027',
    blurb:
      'Hillside family homes currently under construction, with generous terraces and mountain views.',
  },
  {
    id: 8,
    name: 'Atlas Court',
    area: 'City Centre',
    type: 'off-plan',
    price: 520000,
    beds: 2,
    baths: 2,
    sqft: 1300,
    img: 'roof',
    tag: 'Completion Q2 2027',
    blurb:
      'Compact urban residences rising in the heart of the city, with early-buyer pricing available.',
  },
]

export const areas = [...new Set(properties.map((p) => p.area))].sort()

export const WHY = [
  {
    title: 'Design-led',
    text: 'Every home we represent is judged by an architect first: proportion, light, materials and how it will age.',
  },
  {
    title: 'Transparent',
    text: 'Clear pricing, honest advice and a single point of contact from first viewing to handover.',
  },
  {
    title: 'End to end',
    text: 'Search, negotiation, design, construction and management, delivered by one accountable team.',
  },
]
