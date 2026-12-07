import { Component, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { consState } from './consState.js'

const clamp = THREE.MathUtils.clamp
const sm = (x) => x * x * (3 - 2 * x)
const seg = (p, a, b) => sm(clamp((p - a) / (b - a), 0, 1))
const live = { p: 0 } // eased progress that drives every part

// Unit geometries whose origin is the bottom centre (so parts "grow" upward)
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0)

/* ---------------------------------------------------------------
   The build sequence. Every part has a time window [a, b] on the
   0..1 scroll timeline and a way of arriving:
   grow = rises from its base, drop = falls/slides into place,
   out  = removed again later (formwork stripped, scaffolding struck)
---------------------------------------------------------------- */
function buildParts() {
  const concrete = []
  const stone = []
  const timber = []
  const steel = []
  const scaff = []
  const sand = []
  const glass = []
  const deck = []
  const water = []
  const plaster = []
  const furn = []
  const lawn = []
  const frame = []

  const COL1 = [-5.5, -1.8, 1.8, 5.5]
  const COL2 = [-1.8, 1.8, 5.5]
  const ZS = [-3, 3]

  // 1. Survey: pegs and string lines mark the plot
  const pegs = [
    [-6.9, -4.4],
    [6.9, -4.4],
    [6.9, 4.4],
    [-6.9, 4.4],
  ]
  pegs.forEach(([x, z], i) =>
    sand.push({ p: [x, 0, z], s: [0.09, 1.1, 0.09], a: i * 0.01, b: 0.05 + i * 0.01, mode: 'grow', out: [0.2, 0.26] }),
  )
  const line = (p, len, r, a) =>
    sand.push({ p, s: [0.014, len, 0.014], r, a, b: a + 0.05, mode: 'grow', out: [0.2, 0.26] })
  line([-6.9, 0.95, 4.4], 13.8, [0, 0, -Math.PI / 2], 0.05)
  line([-6.9, 0.95, -4.4], 13.8, [0, 0, -Math.PI / 2], 0.06)
  line([-6.9, 0.95, -4.4], 8.8, [Math.PI / 2, 0, 0], 0.07)
  line([6.9, 0.95, -4.4], 8.8, [Math.PI / 2, 0, 0], 0.08)

  // 2. Foundation slab
  concrete.push({ p: [0, 0, 0], s: [13.4, 0.35, 8.4], a: 0.1, b: 0.2, mode: 'grow' })

  // 3. Ground-floor columns: rebar cage, timber formwork, concrete pour, strip
  let i = 0
  for (const z of ZS) {
    for (const x of COL1) {
      const n = i++
      ;[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([dx, dz], j) =>
        steel.push({
          p: [x + dx * 0.12, 0.35, z + dz * 0.12],
          s: [0.035, 3.15, 0.035],
          a: 0.2 + n * 0.011 + j * 0.003,
          b: 0.25 + n * 0.011 + j * 0.003,
          mode: 'drop',
          from: [0, 5, 0],
        }),
      )
      ;[
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].forEach(([sx, sz], k) =>
        timber.push({
          p: [x + sx * 0.23, 0.35, z + sz * 0.23],
          s: sx ? [0.06, 3.0, 0.5] : [0.5, 3.0, 0.06],
          a: 0.32 + n * 0.01 + k * 0.002,
          b: 0.38 + n * 0.01 + k * 0.002,
          mode: 'drop',
          from: [sx * 1.6, 0.4, sz * 1.6],
          out: [0.5 + n * 0.004, 0.55 + n * 0.004],
          outDir: [sx * 1.6, 0.3, sz * 1.6],
        }),
      )
      concrete.push({ p: [x, 0.35, z], s: [0.38, 3.0, 0.38], a: 0.42 + n * 0.006, b: 0.5 + n * 0.006, mode: 'grow' })
    }
  }

  // Foundation rebar mesh
  for (let k = 0; k < 9; k++)
    steel.push({
      p: [-6 + k * 1.5, 0.4, -3.9],
      s: [0.03, 7.8, 0.03],
      r: [Math.PI / 2, 0, 0],
      a: 0.22 + k * 0.008,
      b: 0.27 + k * 0.008,
      mode: 'drop',
      from: [0, 3, 0],
    })
  for (let k = 0; k < 6; k++)
    steel.push({
      p: [-6.3, 0.43, -3.5 + k * 1.4],
      s: [0.03, 12.6, 0.03],
      r: [0, 0, -Math.PI / 2],
      a: 0.26 + k * 0.008,
      b: 0.31 + k * 0.008,
      mode: 'drop',
      from: [0, 3, 0],
    })

  // 4. First-floor slab: joists + deck boards, then the pour
  for (let k = 0; k < 12; k++)
    timber.push({
      p: [-6 + k * 1.09, 3.0, 0],
      s: [0.14, 0.28, 7.6],
      a: 0.38 + k * 0.005,
      b: 0.44 + k * 0.005,
      mode: 'drop',
      from: [0, 3, 0],
      out: [0.57, 0.61],
      outDir: [0, -1.5, 0],
    })
  for (let k = 0; k < 12; k++)
    timber.push({
      p: [0, 3.28, -3.6 + k * 0.65],
      s: [13, 0.05, 0.6],
      a: 0.41 + k * 0.004,
      b: 0.47 + k * 0.004,
      mode: 'drop',
      from: [0, 2.6, 0],
      out: [0.57, 0.61],
      outDir: [0, -1.5, 0],
    })
  concrete.push({ p: [0, 3.35, 0], s: [13, 0.3, 7.8], a: 0.5, b: 0.57, mode: 'grow' })

  // 5. Second-floor columns
  i = 0
  for (const z of ZS) {
    for (const x of COL2) {
      const n = i++
      ;[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([dx, dz], j) =>
        steel.push({
          p: [x + dx * 0.12, 3.65, z + dz * 0.12],
          s: [0.035, 2.85, 0.035],
          a: 0.56 + n * 0.007 + j * 0.002,
          b: 0.61 + n * 0.007 + j * 0.002,
          mode: 'drop',
          from: [0, 5, 0],
        }),
      )
      ;[
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].forEach(([sx, sz], k) =>
        timber.push({
          p: [x + sx * 0.23, 3.65, z + sz * 0.23],
          s: sx ? [0.06, 2.7, 0.5] : [0.5, 2.7, 0.06],
          a: 0.6 + n * 0.006 + k * 0.002,
          b: 0.65 + n * 0.006 + k * 0.002,
          mode: 'drop',
          from: [sx * 1.6, 0.4, sz * 1.6],
          out: [0.68 + n * 0.003, 0.72 + n * 0.003],
          outDir: [sx * 1.6, 0.3, sz * 1.6],
        }),
      )
      concrete.push({ p: [x, 3.65, z], s: [0.38, 2.7, 0.38], a: 0.64 + n * 0.005, b: 0.7 + n * 0.005, mode: 'grow' })
    }
  }
  concrete.push({ p: [1.8, 6.35, 0], s: [11.6, 0.3, 7.8], a: 0.68, b: 0.74, mode: 'grow' })

  // 6. Scaffolding climbs with the structure, then is struck
  const SX = [-7.4, -3.7, 0, 3.7, 7.4]
  let q = 0
  for (const z of [-4.5, 4.5])
    for (const x of SX) {
      scaff.push({ p: [x, 0, z], s: [0.06, 7.2, 0.06], a: 0.34 + q * 0.012, b: 0.42 + q * 0.012, mode: 'grow', out: [0.8, 0.86] })
      q++
    }
  ;[1.7, 3.7, 5.7].forEach((y, lv) => {
    ;[-4.5, 4.5].forEach((z, zi) =>
      scaff.push({
        p: [-7.4, y, z],
        s: [0.04, 14.8, 0.04],
        r: [0, 0, -Math.PI / 2],
        a: 0.4 + lv * 0.06 + zi * 0.01,
        b: 0.47 + lv * 0.06 + zi * 0.01,
        mode: 'grow',
        out: [0.8, 0.86],
      }),
    )
    ;[-7.4, 7.4].forEach((x, xi) =>
      scaff.push({
        p: [x, y, -4.5],
        s: [0.04, 9, 0.04],
        r: [Math.PI / 2, 0, 0],
        a: 0.42 + lv * 0.06 + xi * 0.01,
        b: 0.49 + lv * 0.06 + xi * 0.01,
        mode: 'grow',
        out: [0.8, 0.86],
      }),
    )
  })

  // 7. Envelope: stone walls, stone core, glazing
  stone.push({ p: [0, 0.35, -3.0], s: [11.2, 3.0, 0.25], a: 0.72, b: 0.8, mode: 'grow' })
  stone.push({ p: [1.8, 3.65, -3.0], s: [7.4, 2.7, 0.25], a: 0.75, b: 0.82, mode: 'grow' })
  stone.push({ p: [1.8, 0.35, 0.2], s: [0.7, 6.0, 2.4], a: 0.72, b: 0.82, mode: 'grow' })
  ;[-3.65, 0, 3.65].forEach((x, k) =>
    glass.push({ p: [x, 0.6, 3.0], s: [3.2, 2.6, 0.04], a: 0.76 + k * 0.02, b: 0.84 + k * 0.02, mode: 'grow' }),
  )
  glass.push({ p: [5.5, 0.6, 0], s: [0.04, 2.6, 5.4], a: 0.8, b: 0.88, mode: 'grow' })
  ;[0, 3.65].forEach((x, k) =>
    glass.push({ p: [x, 3.95, 3.0], s: [3.2, 2.2, 0.04], a: 0.8 + k * 0.02, b: 0.88 + k * 0.02, mode: 'grow' }),
  )
  glass.push({ p: [5.5, 3.95, 0], s: [0.04, 2.2, 5.4], a: 0.84, b: 0.9, mode: 'grow' })

  // 8. Pool terrace
  deck.push({ p: [0, 0, 4.7], s: [14, 0.12, 1.0], a: 0.86, b: 0.92, mode: 'grow' })
  deck.push({ p: [0, 0, 7.9], s: [14, 0.12, 1.0], a: 0.87, b: 0.93, mode: 'grow' })
  deck.push({ p: [-6.25, 0, 6.3], s: [1.5, 0.12, 2.2], a: 0.88, b: 0.94, mode: 'grow' })
  deck.push({ p: [6.25, 0, 6.3], s: [1.5, 0.12, 2.2], a: 0.88, b: 0.94, mode: 'grow' })
  water.push({ p: [0, 0.02, 6.3], s: [11, 0.08, 2.2], a: 0.9, b: 0.96, mode: 'grow' })

  // 9. Finishing: plaster walls, timber cladding, roof edge, furniture, lawn
  deck.push({ p: [0, 0.34, 0], s: [12.6, 0.08, 7.6], a: 0.82, b: 0.9, mode: 'grow' })
  plaster.push({ p: [-5.5, 0.35, 0], s: [0.28, 3.0, 6.1], a: 0.74, b: 0.82, mode: 'grow' })
  plaster.push({ p: [-1.8, 3.65, 0], s: [0.26, 2.7, 6.1], a: 0.78, b: 0.86, mode: 'grow' })
  plaster.push({ p: [5.5, 3.65, -2.2], s: [0.26, 2.7, 1.7], a: 0.8, b: 0.88, mode: 'grow' })
  plaster.push({ p: [1.8, 6.65, 0], s: [12.6, 0.22, 8.6], a: 0.84, b: 0.92, mode: 'grow' })
  plaster.push({ p: [1.8, 3.65, 3.05], s: [11.6, 0.08, 0.5], a: 0.8, b: 0.88, mode: 'grow' })
  for (let k = 0; k < 16; k++)
    timber.push({ p: [-1.2 + k * 0.45, 3.65, -3.18], s: [0.14, 2.7, 0.12], a: 0.8 + k * 0.003, b: 0.87 + k * 0.003, mode: 'grow' })
  for (let k = 0; k < 7; k++)
    timber.push({ p: [-5.55 + k * 0.001, 0.35, -2.7 + k * 0.9], s: [0.12, 3.0, 0.14], a: 0.84 + k * 0.003, b: 0.9 + k * 0.003, mode: 'grow' })
  furn.push({ p: [-3.8, 0.4, 0.2], s: [2.6, 0.5, 1.0], a: 0.88, b: 0.94, mode: 'grow' })
  furn.push({ p: [-3.8, 0.9, -0.2], s: [2.6, 0.5, 0.25], a: 0.89, b: 0.95, mode: 'grow' })
  furn.push({ p: [-3.6, 0.4, 1.7], s: [1.3, 0.35, 0.9], a: 0.9, b: 0.95, mode: 'grow' })
  furn.push({ p: [0.2, 0.4, 0.6], s: [1.8, 0.7, 1.0], a: 0.9, b: 0.96, mode: 'grow' })
  furn.push({ p: [3.6, 4.0, -0.8], s: [2.2, 0.45, 2.4], a: 0.91, b: 0.97, mode: 'grow' })
  furn.push({ p: [3.6, 4.4, -1.8], s: [2.2, 0.6, 0.2], a: 0.92, b: 0.97, mode: 'grow' })
  lawn.push({ p: [0, 0, -5.4], s: [17, 0.07, 1.4], a: 0.88, b: 0.95, mode: 'grow' })
  lawn.push({ p: [-8.1, 0, 0], s: [1.6, 0.07, 10.4], a: 0.88, b: 0.95, mode: 'grow' })
  lawn.push({ p: [8.1, 0, 0], s: [1.6, 0.07, 10.4], a: 0.88, b: 0.95, mode: 'grow' })
  lawn.push({ p: [0, 0, 8.9], s: [17, 0.07, 1.4], a: 0.9, b: 0.96, mode: 'grow' })

  // dark metal window frames around every glass pane
  glass.slice().forEach((g) => {
    const [x, y, z] = g.p
    const [w, h, d] = g.s
    const a = g.a + 0.02
    const b = g.b + 0.03
    const T = 0.09
    if (d < 0.1) {
      frame.push({ p: [x - w / 2, y, z], s: [T, h, 0.12], a, b, mode: 'grow' })
      frame.push({ p: [x + w / 2, y, z], s: [T, h, 0.12], a, b, mode: 'grow' })
      frame.push({ p: [x, y, z], s: [T * 0.6, h, 0.1], a, b, mode: 'grow' })
      frame.push({ p: [x, y + h, z], s: [w, T, 0.12], r: [0, 0, 0], a, b, mode: 'grow' })
      frame.push({ p: [x, y, z], s: [w, T, 0.12], a, b, mode: 'grow' })
    } else {
      frame.push({ p: [x, y, z - d / 2], s: [0.12, h, T], a, b, mode: 'grow' })
      frame.push({ p: [x, y, z + d / 2], s: [0.12, h, T], a, b, mode: 'grow' })
      frame.push({ p: [x, y + h, z], s: [0.12, T, d], a, b, mode: 'grow' })
      frame.push({ p: [x, y, z], s: [0.12, T, d], a, b, mode: 'grow' })
    }
  })
  return { concrete, stone, timber, steel, scaff, sand, glass, deck, water, plaster, furn, lawn, frame }
}
const PARTS = buildParts()

function Inst({ parts, geo, children }) {
  const ref = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const last = useRef(-1)

  useFrame(() => {
    const p = live.p
    if (Math.abs(p - last.current) < 1e-5) return
    last.current = p
    const m = ref.current
    if (!m) return
    for (let i = 0; i < parts.length; i++) {
      const o = parts[i]
      const k = seg(p, o.a, o.b)
      let [sx, sy, sz] = o.s
      let [x, y, z] = o.p
      if (p <= o.a) {
        sx = sy = sz = 0
      } else if (o.mode === 'grow') {
        sy *= k
      } else if (o.mode === 'drop') {
        const inv = 1 - k
        x += o.from[0] * inv
        y += o.from[1] * inv
        z += o.from[2] * inv
      }
      if (o.out) {
        const e = seg(p, o.out[0], o.out[1])
        if (o.outDir) {
          x += o.outDir[0] * e
          y += o.outDir[1] * e
          z += o.outDir[2] * e
        }
        const f = 1 - e
        sx *= f
        sy *= f
        sz *= f
      }
      dummy.position.set(x, y, z)
      const r = o.r || [0, 0, 0]
      dummy.rotation.set(r[0], r[1], r[2])
      dummy.scale.set(Math.max(sx, 1e-4), Math.max(sy, 1e-4), Math.max(sz, 1e-4))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[geo, undefined, parts.length]} castShadow receiveShadow frustumCulled={false}>
      {children}
    </instancedMesh>
  )
}

/* ---------- procedural textures ---------- */
function useWoodTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')
    g.fillStyle = '#b6824f'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * 256
      g.strokeStyle = `rgba(${70 + Math.random() * 40},${40 + Math.random() * 25},20,${0.08 + Math.random() * 0.22})`
      g.lineWidth = 0.6 + Math.random() * 2.2
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(80, y + (Math.random() - 0.5) * 10, 170, y + (Math.random() - 0.5) * 10, 256, y + (Math.random() - 0.5) * 6)
      g.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
}

function useConcreteTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 128
    const g = c.getContext('2d')
    g.fillStyle = '#cfc7ba'
    g.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1800; i++) {
      const v = 150 + Math.random() * 80
      g.fillStyle = `rgba(${v},${v - 6},${v - 16},${0.1 + Math.random() * 0.18})`
      g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
}

/* ---------- olive trees ---------- */
function noise(i) {
  const x = Math.sin(i * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function Tree({ pos, s = 1, a }) {
  const g = useRef()
  const blobs = useMemo(() => {
    const cols = ['#7b8a62', '#8d9a74', '#6c7b55', '#98a37e', '#74835c']
    return Array.from({ length: 9 }, (_, i) => {
      const r = 0.55 + noise(i + a * 50) * 0.5
      const geo = new THREE.IcosahedronGeometry(r, 4)
      const v = geo.attributes.position
      for (let j = 0; j < v.count; j++) {
        const f = 1 + (noise(Math.floor(j / 3) * 3.7 + i) - 0.5) * 0.12
        v.setXYZ(j, v.getX(j) * f, v.getY(j) * f * 0.8, v.getZ(j) * f)
      }
      const smooth = mergeVertices(geo, 1e-3)
      smooth.computeVertexNormals()
      return {
        geo: smooth,
        pos: [(noise(i * 2.1) - 0.5) * 1.7, 2.0 + noise(i * 5.3) * 1.0, (noise(i * 7.7) - 0.5) * 1.5],
        color: cols[i % cols.length],
      }
    })
  }, [a])

  useFrame(() => {
    const k = seg(live.p, a, a + 0.1)
    g.current.visible = k > 0.002
    g.current.scale.setScalar(Math.max(k * s, 1e-4))
  })

  return (
    <group ref={g} position={pos}>
      <mesh castShadow position={[0, 0.95, 0]} rotation={[0, 0, 0.1]}>
        <cylinderGeometry args={[0.13, 0.26, 1.9, 8]} />
        <meshStandardMaterial color="#5b4430" roughness={1} />
      </mesh>
      <mesh castShadow position={[0.35, 1.7, 0.1]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.07, 0.12, 1.1, 6]} />
        <meshStandardMaterial color="#5b4430" roughness={1} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} castShadow geometry={b.geo} position={b.pos}>
          <meshStandardMaterial color={b.color} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- lighting that comes on at the end ---------- */
function Glow() {
  const a = useRef()
  const b = useRef()
  const light = useRef()
  const light2 = useRef()
  const spot = useRef()
  useFrame(() => {
    const k = seg(live.p, 0.88, 0.98)
    if (light2.current) light2.current.intensity = k * 60
    if (light.current) light.current.intensity = k * 70
    if (spot.current) spot.current.intensity = k * 2.2
  })
  return (
    <>
      <pointLight position={[3.4, 4.9, 0.4]} color="#ffb765" intensity={0} distance={12} decay={2} ref={light2} />
      <pointLight ref={light} position={[-2.5, 2.2, 0.8]} color="#ffb765" intensity={0} distance={16} decay={2} />
      <pointLight ref={spot} position={[0, 1.2, 8]} color="#6fd0d6" intensity={0} distance={9} decay={2} />
    </>
  )
}

/* ---------- camera ---------- */
const KEYS = [
  { p: 0, pos: [12, 9, 16], look: [0, 0.4, 0] },
  { p: 0.2, pos: [-10, 6.5, 13], look: [0, 1, 0] },
  { p: 0.4, pos: [8.5, 5.5, 12.5], look: [0, 2, 0] },
  { p: 0.6, pos: [-9, 7.5, 14.5], look: [0, 3.2, 0] },
  { p: 0.8, pos: [3, 5.4, 17.5], look: [0.4, 3, 0] },
  { p: 1, pos: [7.5, 3.6, 17.5], look: [0.2, 2.6, 2] },
]

function Rig() {
  const { camera, size } = useThree()
  const look = useMemo(() => new THREE.Vector3(), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useLayoutEffect(() => {
    const wide = size.width > 900
    const portrait = size.width < 700
    camera.setViewOffset(
      size.width,
      size.height,
      wide ? -size.width * 0.17 : 0,
      portrait ? size.height * 0.1 : 0,
      size.width,
      size.height,
    )
    return () => camera.clearViewOffset()
  }, [camera, size])

  useFrame((_, dt) => {
    live.p = THREE.MathUtils.damp(live.p, consState.p, 5, Math.min(dt, 0.05))
    const p = live.p
    let i = 0
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++
    const a = KEYS[i]
    const b = KEYS[i + 1]
    const t = sm(clamp((p - a.p) / (b.p - a.p), 0, 1))
    const aspect = size.width / size.height
    const fit = (aspect < 1 ? (1 + (1 - aspect) * 1.15) * 2.1 : 1.5)
    tmp.set(
      THREE.MathUtils.lerp(a.pos[0], b.pos[0], t),
      THREE.MathUtils.lerp(a.pos[1], b.pos[1], t),
      THREE.MathUtils.lerp(a.pos[2], b.pos[2], t),
    )
    look.set(
      THREE.MathUtils.lerp(a.look[0], b.look[0], t),
      THREE.MathUtils.lerp(a.look[1], b.look[1], t),
      THREE.MathUtils.lerp(a.look[2], b.look[2], t),
    )
    camera.position.copy(look).add(tmp.sub(look).multiplyScalar(fit))
    camera.lookAt(look)
  })
  return null
}

function Env() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.38
    return () => {
      scene.environment = null
      env.dispose()
      pm.dispose()
    }
  }, [gl, scene])
  return null
}

function Sky() {
  const { scene } = useThree()
  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 512
    const g = c.getContext('2d')
    const gr = g.createLinearGradient(0, 0, 0, 512)
    gr.addColorStop(0, '#2d2a45')
    gr.addColorStop(0.45, '#7a5a63')
    gr.addColorStop(0.75, '#d99a72')
    gr.addColorStop(1, '#f2c690')
    g.fillStyle = gr
    g.fillRect(0, 0, 4, 512)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    scene.background = t
    return () => {
      scene.background = null
      t.dispose()
    }
  }, [scene])
  return null
}

function World() {
  const wood = useWoodTexture()
  const conc = useConcreteTexture()
  const { size } = useThree()
  const shadow = size.width < 700 ? 1024 : 2048

  const groundAlpha = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')
    const g = x.createRadialGradient(128, 128, 30, 128, 128, 126)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.5, '#fff')
    g.addColorStop(1, '#000')
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])

  return (
    <>
      <fog attach="fog" args={['#c98f6c', 45, 110]} />
      <hemisphereLight args={['#dfe6ef', '#6b4a33', 0.55]} />
      <directionalLight
        castShadow
        position={[9, 14, 8]}
        intensity={3.1}
        color="#ffd7a3"
        shadow-mapSize={[shadow, shadow]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={16}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-10, 6, -8]} intensity={0.55} color="#9fb4c8" />

      <Env />
      <Sky />
      <Rig />

      {/* ground: a soft disc of earth plus the cleared building plot */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.03} receiveShadow>
        <circleGeometry args={[26, 64]} />
        <meshStandardMaterial color="#5f5a3e" roughness={1} alphaMap={groundAlpha} transparent />
      </mesh>
      <mesh position={[0, -0.01, 0]} receiveShadow>
        <boxGeometry args={[16.6, 0.04, 11]} />
        <meshStandardMaterial color="#b6a283" roughness={1} />
      </mesh>

      <Inst parts={PARTS.sand} geo={BOX}>
        <meshStandardMaterial color="#e2c79c" roughness={0.7} />
      </Inst>
      <Inst parts={PARTS.concrete} geo={BOX}>
        <meshStandardMaterial map={conc} color="#d6cdbf" roughness={0.92} />
      </Inst>
      <Inst parts={PARTS.stone} geo={BOX}>
        <meshStandardMaterial color="#b8a78c" roughness={0.95} />
      </Inst>
      <Inst parts={PARTS.timber} geo={BOX}>
        <meshStandardMaterial map={wood} color="#ffffff" roughness={0.8} />
      </Inst>
      <Inst parts={PARTS.steel} geo={CYL}>
        <meshStandardMaterial color="#3a3633" metalness={0.85} roughness={0.42} />
      </Inst>
      <Inst parts={PARTS.scaff} geo={CYL}>
        <meshStandardMaterial color="#b58d58" metalness={0.7} roughness={0.38} />
      </Inst>
      <Inst parts={PARTS.deck} geo={BOX}>
        <meshStandardMaterial color="#dccfb9" roughness={0.85} />
      </Inst>
      <Inst parts={PARTS.water} geo={BOX}>
        <meshStandardMaterial color="#4f9ca3" metalness={0.25} roughness={0.06} envMapIntensity={1.6} />
      </Inst>
      <Inst parts={PARTS.plaster} geo={BOX}>
        <meshStandardMaterial color="#efe6d8" roughness={0.9} />
      </Inst>
      <Inst parts={PARTS.furn} geo={BOX}>
        <meshStandardMaterial color="#6a4a35" roughness={0.85} />
      </Inst>
      <Inst parts={PARTS.lawn} geo={BOX}>
        <meshStandardMaterial color="#7f9158" roughness={1} />
      </Inst>
      <Inst parts={PARTS.frame} geo={BOX}>
        <meshStandardMaterial color="#1f1a17" metalness={0.8} roughness={0.35} />
      </Inst>
      <Inst parts={PARTS.glass} geo={BOX}>
        <meshStandardMaterial
          color="#a9c4c8"
          metalness={0.2}
          roughness={0.05}
          transparent
          opacity={0.34}
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </Inst>

      <Tree pos={[-8.4, 0, 4.6]} s={1.15} a={0.88} />
      <Tree pos={[9.2, 0, -2.4]} s={1.3} a={0.9} />
      <Tree pos={[-9.6, 0, -3.4]} s={1.0} a={0.92} />
      <Tree pos={[8.6, 0, 7.2]} s={0.9} a={0.94} />
      <Glow />
    </>
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export default function ConstructionScene({ active, fallback }) {
  return (
    <Boundary fallback={fallback}>
      <Canvas
        shadows="soft"
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ fov: 34, near: 0.1, far: 120, position: [12, 9, 16] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
        }}
      >
        <World />
      </Canvas>
    </Boundary>
  )
}
