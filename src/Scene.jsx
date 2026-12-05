import { Component, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Scroll progress (0..1) of the scene zone, written by ScrollTrigger in App.jsx
export const sceneState = { progress: 0 }

const clamp = THREE.MathUtils.clamp
const smooth = (x) => x * x * (3 - 2 * x)

// Camera path: [progress, position, look-at]
const KEYS = [
  { p: 0, pos: [11, 8, 13.5], look: [0, 1.2, 0] },
  { p: 0.3, pos: [-10, 5.5, 12.5], look: [0, 1.4, 0] },
  { p: 0.65, pos: [3, 3, 14], look: [0, 1.6, 0] },
  { p: 1, pos: [-5, 4, 12.5], look: [0, 1.8, 0] },
]

// Each block grows upward from its base (delay = when it starts building)
const BLOCKS = [
  { pos: [0, 0, 0], size: [9, 0.25, 6.5], color: '#E3D2B8', delay: 0, span: 0.18 },
  { pos: [-0.6, 0.25, 0], size: [6.4, 1.7, 4], color: '#F5EFE6', delay: 0.1, span: 0.25 },
  { pos: [-0.6, 0.3, 2.05], size: [6.0, 1.5, 0.06], color: '#7FA3A8', delay: 0.28, span: 0.15, glass: true },
  { pos: [0.7, 1.95, 0.2], size: [5.2, 1.5, 3.4], color: '#EDE3D3', delay: 0.32, span: 0.25 },
  { pos: [0.7, 2.1, 1.93], size: [4.8, 1.2, 0.06], color: '#7FA3A8', delay: 0.5, span: 0.15, glass: true },
  { pos: [0.4, 3.45, 0.2], size: [6.2, 0.15, 4.2], color: '#3A2A20', delay: 0.58, span: 0.2 },
  { pos: [-2.1, 1.95, 0], size: [3.4, 0.15, 4.6], color: '#3A2A20', delay: 0.42, span: 0.2 },
  { pos: [-3.6, 0.25, 2.3], size: [0.15, 1.7, 0.15], color: '#8B5E3C', delay: 0.3, span: 0.15 },
  { pos: [-0.6, 0.25, 2.3], size: [0.15, 1.7, 0.15], color: '#8B5E3C', delay: 0.33, span: 0.15 },
  { pos: [-2.1, 0.25, 2.3], size: [0.15, 1.7, 0.15], color: '#8B5E3C', delay: 0.36, span: 0.15 },
  { pos: [-0.6, 0.25, 2.6], size: [2.6, 0.04, 0.6], color: '#5E9AA3', delay: 0.55, span: 0.2 },
]

const TREES = [
  { pos: [-5, 0, -3.6], scale: 1.1, delay: 0.62 },
  { pos: [5.2, 0, -1.6], scale: 1.3, delay: 0.7 },
  { pos: [4.9, 0, 3], scale: 0.9, delay: 0.78 },
  { pos: [-5.2, 0, -2.4], scale: 1.0, delay: 0.85 },
]

function Rig({ shared }) {
  const { camera, size } = useThree()
  const eased = useRef(0)
  const intro = useRef(0)
  const look = useMemo(() => new THREE.Vector3(), [])

  // Shift the model to the right on wide screens so text can sit on the left
  useEffect(() => {
    const shift = size.width > 900 ? -size.width * 0.2 : 0
    camera.setViewOffset(size.width, size.height, shift, 0, size.width, size.height)
    return () => camera.clearViewOffset()
  }, [camera, size])

  useFrame((_, dt) => {
    eased.current = THREE.MathUtils.damp(eased.current, sceneState.progress, 4, Math.min(dt, 0.05))
    const p = eased.current

    let i = 0
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++
    const a = KEYS[i]
    const b = KEYS[i + 1]
    const t = smooth(clamp((p - a.p) / (b.p - a.p), 0, 1))

    camera.position.set(
      THREE.MathUtils.lerp(a.pos[0], b.pos[0], t),
      THREE.MathUtils.lerp(a.pos[1], b.pos[1], t),
      THREE.MathUtils.lerp(a.pos[2], b.pos[2], t),
    )
    look.set(
      THREE.MathUtils.lerp(a.look[0], b.look[0], t),
      THREE.MathUtils.lerp(a.look[1], b.look[1], t),
      THREE.MathUtils.lerp(a.look[2], b.look[2], t),
    )
    camera.lookAt(look)

    // On load the blueprint starts drawing itself, so the hero is never empty
    intro.current = Math.min(intro.current + Math.min(dt, 0.05) / 3.5, 1)
    const introBuild = smooth(intro.current) * 0.42

    // Blueprint -> render: model builds up first, then becomes solid
    shared.current.build = Math.max(clamp((p - 0.04) / 0.5, 0, 1), introBuild)
    shared.current.solid = smooth(clamp((p - 0.25) / 0.4, 0, 1))
  })

  return null
}

function Block({ pos, size, color, shared, delay = 0, span = 0.2, glass = false }) {
  const group = useRef()
  const solid = useRef()
  const lines = useRef()

  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(size[0], size[1], size[2])
    g.translate(0, size[1] / 2, 0)
    return g
  }, [size])
  const edges = useMemo(() => new THREE.EdgesGeometry(geo), [geo])

  useFrame(() => {
    const { build, solid: s } = shared.current
    const b = smooth(clamp((build - delay) / span, 0, 1))
    group.current.visible = b > 0.001
    group.current.scale.y = Math.max(b, 0.0001)
    solid.current.visible = s > 0.01
    solid.current.material.opacity = (glass ? 0.4 : 1) * s
    lines.current.material.opacity = 1 - 0.75 * s
  })

  return (
    <group ref={group} position={pos}>
      <mesh ref={solid} geometry={geo}>
        <meshStandardMaterial
          color={color}
          roughness={glass ? 0.15 : 0.85}
          metalness={glass ? 0.5 : 0}
          transparent
          opacity={0}
          depthWrite={!glass}
        />
      </mesh>
      <lineSegments ref={lines} geometry={edges}>
        <lineBasicMaterial color="#F5EFE6" transparent opacity={1} />
      </lineSegments>
    </group>
  )
}

function Tree({ pos, scale, delay, shared }) {
  const group = useRef()
  const canopy = useRef()

  useFrame(() => {
    const b = smooth(clamp((shared.current.build - delay) / 0.2, 0, 1))
    group.current.visible = b > 0.001
    group.current.scale.setScalar(Math.max(b * scale, 0.0001))
    canopy.current.material.wireframe = shared.current.solid < 0.4
  })

  return (
    <group ref={group} position={pos}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 1, 8]} />
        <meshStandardMaterial color="#5A3E2B" roughness={1} />
      </mesh>
      <mesh ref={canopy} position={[0, 1.5, 0]}>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#687A4E" roughness={0.9} flatShading />
      </mesh>
    </group>
  )
}

function House({ shared }) {
  const group = useRef()
  useFrame(({ clock }) => {
    // Subtle idle motion so the model never feels frozen
    group.current.rotation.y = Math.sin(clock.elapsedTime * 0.15) * 0.06
  })
  return (
    <group ref={group}>
      {BLOCKS.map((b, i) => (
        <Block key={i} shared={shared} {...b} />
      ))}
      {TREES.map((t, i) => (
        <Tree key={i} shared={shared} {...t} />
      ))}
    </group>
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function Scene() {
  const shared = useRef({ build: 0, solid: 0 })

  return (
    <div className="scene-canvas" aria-hidden="true">
      <Boundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ fov: 38, position: [11, 8, 13.5], near: 0.1, far: 90 }}
          gl={{ antialias: true, alpha: true }}
        >
          <fog attach="fog" args={['#2B1B14', 20, 46]} />
          <ambientLight intensity={0.8} color="#FFE9CC" />
          <directionalLight position={[7, 10, 6]} intensity={2.4} color="#FFD3A0" />
          <directionalLight position={[-6, 4, -4]} intensity={0.6} color="#9FB8C4" />
          <gridHelper args={[40, 40, '#8B5E3C', '#4A3226']} position={[0, -0.02, 0]} />
          <Rig shared={shared} />
          <House shared={shared} />
        </Canvas>
      </Boundary>
    </div>
  )
}
