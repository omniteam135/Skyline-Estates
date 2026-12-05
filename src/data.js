// Free Unsplash photos (images.unsplash.com). Photographers are credited in the footer.
const IDS = {
  sunset: '1757362141189-8d2f7af341b0', // Justin Wolff
  palms: '1757361653037-dbf0d0a820ae', // Brian Zajac
  roof: '1687169503260-85f00f122398', // Troy Mortier
  light: '1746517757473-7c88850e539b', // Spl Interiors
  wood: '1777613359399-d13a513aa571', // Szobota Zsuzsi
  scaffold: '1680538993407-aeacacd7354a', // Willy the Wizard
}

export const src = (key, w = 1600, q = 85) =>
  `https://images.unsplash.com/photo-${IDS[key]}?auto=format&fit=crop&w=${w}&q=${q}`

export const srcSet = (key) =>
  [800, 1400, 2200].map((w) => `${src(key, w)} ${w}w`).join(', ')

export const credits = [
  { name: 'Justin Wolff', url: 'https://unsplash.com/@jayphoto' },
  { name: 'Brian Zajac', url: 'https://unsplash.com/@brianzajac' },
  { name: 'Troy Mortier', url: 'https://unsplash.com/@troyscanon' },
  { name: 'Spl Interiors', url: 'https://unsplash.com/@spl_interiors' },
  { name: 'Szobota Zsuzsi', url: 'https://unsplash.com/@zsszobota' },
  { name: 'Willy the Wizard', url: 'https://unsplash.com/@willythewizard' },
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
    name: 'Palm Crest House',
    area: 'Marina Point',
    type: 'villa',
    price: 1980000,
    beds: 4,
    baths: 4,
    sqft: 4200,
    img: 'palms',
    tag: 'New',
    blurb:
      'Clean modern lines, manicured gardens and palm-lined approach, minutes from the waterfront.',
  },
  {
    id: 3,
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
    id: 4,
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
    id: 5,
    name: 'Ridge Terraces',
    area: 'Highland Park',
    type: 'off-plan',
    price: 890000,
    beds: 4,
    baths: 3,
    sqft: 3100,
    img: 'roof',
    tag: 'Completion Q4 2027',
    blurb:
      'Hillside family homes currently under construction, with generous terraces and mountain views.',
  },
  {
    id: 6,
    name: 'Atlas Court',
    area: 'City Centre',
    type: 'off-plan',
    price: 520000,
    beds: 2,
    baths: 2,
    sqft: 1300,
    img: 'scaffold',
    tag: 'Completion Q2 2027',
    blurb:
      'Compact urban residences rising in the heart of the city, with early-buyer pricing available.',
  },
]
