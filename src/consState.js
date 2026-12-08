// Shared scroll progress (0..1) for the construction scene, written by ScrollTrigger
export const consState = { p: 0 }

export const STAGES = [
  { at: 0, title: 'Site & Survey', text: 'Boundaries are pegged and levels are set before a single stone is placed.' },
  { at: 0.1, title: 'Foundation', text: 'A reinforced slab anchors the residence to the land for generations.' },
  { at: 0.2, title: 'Steel Reinforcement', text: 'Rebar cages are tied bar by bar, exactly to the engineer’s drawings.' },
  { at: 0.32, title: 'Timber Formwork', text: 'Hand-fitted timber shuttering gives every column and slab its shape.' },
  { at: 0.46, title: 'Structure', text: 'Concrete is poured floor by floor while scaffolding climbs with the build.' },
  { at: 0.72, title: 'Glass & Stone', text: 'Glazing, natural stone and joinery close the building to the elements.' },
  { at: 0.86, title: 'Landscape & Light', text: 'The pool, olive trees and warm lighting complete the residence.' },
]

export const stageOf = (p) => {
  let s = 0
  for (let i = 0; i < STAGES.length; i++) if (p >= STAGES[i].at) s = i
  return s
}

// Interior tour (scroll-scrubbed clips in public/videos/tour/1..N.mp4)
export const tourState = { p: 0, onRoom: null, st: null }
export const ROOMS = [
  { file: 7, name: 'Street', cat: 'Outside', text: 'Stone, timber and warm light: the residence as you first see it at dusk.' },
  { file: 1, name: 'Front door', cat: 'Outside', text: 'A stone-clad entry framed by olive trees leads to a solid timber door.' },
  { file: 2, name: 'Living room', cat: 'Ground floor', text: 'Herringbone oak, soft linen and floor-to-ceiling light.' },
  { file: 3, name: 'Dining & kitchen', cat: 'Ground floor', text: 'A marble island and a long dining table open onto the garden.' },
  { file: 4, name: 'Terrace & pool', cat: 'Garden level', text: 'Glass opens fully to the terrace, the pool and the skyline beyond.' },
  { file: 5, name: 'Master bedroom', cat: 'First floor', text: 'A calm suite in olive and cream, with the garden at every window.' },
  { file: 6, name: 'Spa bathroom', cat: 'First floor', text: 'Honed marble, a freestanding bath and glass screens that open to the trees.' },
]
