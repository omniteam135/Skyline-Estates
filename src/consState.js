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
