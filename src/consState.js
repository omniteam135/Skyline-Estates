// Shared scroll progress (0..1) for the construction scene, written by ScrollTrigger
export const consState = { p: 0 }

export const STAGES = [
  { at: 0, title: 'Blueprint', text: 'Every home begins as lines on paper: plot, levels and proportions are drawn before a stone is laid.' },
  { at: 0.18, title: 'Foundation', text: 'The ground floor rises first, anchored by a reinforced slab built to last generations.' },
  { at: 0.34, title: 'Structure', text: 'Columns, slabs and timber formwork take shape floor by floor.' },
  { at: 0.56, title: 'Glass & Stone', text: 'Stone cladding, glazing and joinery close the building to the elements.' },
  { at: 0.78, title: 'Finishing', text: 'Interiors, landscaping and the pool bring the residence to life.' },
  { at: 0.92, title: 'Lights on', text: 'At dusk the finished home glows. Ready to be lived in.' },
]

export const stageOf = (p) => {
  let s = 0
  for (let i = 0; i < STAGES.length; i++) if (p >= STAGES[i].at) s = i
  return s
}

// Interior tour (scroll-scrubbed clips in public/videos/tour/1..N.mp4)
export const tourState = { p: 0, onRoom: null, st: null, scrollTo: null }
export const heroState = { p: 0 }
export const ROOMS = [
  { file: 1, name: 'Front door', cat: 'Outside', text: 'A stone-clad entry framed by olive trees leads to a solid timber door.' },
  { file: 2, name: 'Living room', cat: 'Ground floor', text: 'Herringbone oak, soft linen and floor-to-ceiling light.' },
  { file: 3, name: 'Dining & kitchen', cat: 'Ground floor', text: 'A marble island and a long dining table open onto the garden.' },
  { file: 4, name: 'Terrace & pool', cat: 'Garden level', text: 'Glass opens fully to the terrace, the pool and the skyline beyond.' },
  { file: 5, name: 'Master bedroom', cat: 'First floor', text: 'A calm suite in olive and cream, with the garden at every window.' },
  { file: 6, name: 'Spa bathroom', cat: 'First floor', text: 'Honed marble, a freestanding bath and glass screens that open to the trees.' },
]
