'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

const FLAKE_COUNT = 1400
const TOP = 13
const GROUND = 0.72

type Flake = {
  x: number
  y: number
  z: number
  speed: number
  size: number
  phase: number
  drift: number
  landingHeight: number
  meltTime: number
  meltDuration: number
}

function landingHeight(x: number, z: number) {
  const distanceFromTree = Math.hypot(x, z)
  if (distanceFromTree < 1.9) {
    return Math.max(GROUND, 0.9 + 5.7 * (1 - distanceFromTree / 1.9))
  }
  return GROUND
}

function makeFlake(initial: boolean): Flake {
  const x = (Math.random() - 0.5) * 19
  const z = (Math.random() - 0.5) * 15
  const ground = landingHeight(x, z)
  return {
    x,
    y: initial ? ground + Math.random() * (TOP - ground) : TOP,
    z,
    speed: 0.48 + Math.random() * 0.48,
    size: 2.1 + Math.random() * 2.8,
    phase: Math.random() * Math.PI * 2,
    drift: 0.04 + Math.random() * 0.09,
    landingHeight: ground,
    meltTime: 0,
    meltDuration: 2.5 + Math.random() * 3.5,
  }
}

export function Snowfall() {
  const geometry = useRef<THREE.BufferGeometry>(null)
  const { flakes, positions, sizes, opacity } = useMemo(() => {
    const flakes = Array.from({ length: FLAKE_COUNT }, () => makeFlake(true))
    const positions = new Float32Array(FLAKE_COUNT * 3)
    const sizes = new Float32Array(FLAKE_COUNT)
    const opacity = new Float32Array(FLAKE_COUNT)
    flakes.forEach((flake, i) => {
      positions.set([flake.x, flake.y, flake.z], i * 3)
      sizes[i] = flake.size
      opacity[i] = 0.75
    })
    return { flakes, positions, sizes, opacity }
  }, [])

  useFrame(({ clock }, frameDelta) => {
    if (!geometry.current) return
    const delta = Math.min(frameDelta, 0.05)
    const time = clock.elapsedTime
    for (let i = 0; i < flakes.length; i++) {
      let flake = flakes[i]
      if (flake.y > flake.landingHeight) {
        flake.x += Math.sin(time * 0.45 + flake.phase) * flake.drift * delta
        flake.z += Math.cos(time * 0.32 + flake.phase) * flake.drift * delta * 0.45
        flake.landingHeight = landingHeight(flake.x, flake.z)
        flake.y = Math.max(flake.landingHeight, flake.y - flake.speed * delta)
      } else {
        flake.meltTime += delta
        if (flake.meltTime >= flake.meltDuration) {
          flake = flakes[i] = makeFlake(false)
        }
      }
      const remaining = Math.max(0, 1 - flake.meltTime / flake.meltDuration)
      positions[i * 3] = flake.x
      positions[i * 3 + 1] = flake.y
      positions[i * 3 + 2] = flake.z
      sizes[i] = flake.size * (0.45 + remaining * 0.55)
      opacity[i] = 0.75 * remaining
    }
    geometry.current.attributes.position.needsUpdate = true
    geometry.current.attributes.size.needsUpdate = true
    geometry.current.attributes.opacity.needsUpdate = true
  })

  return <points frustumCulled={false} renderOrder={110}>
    <bufferGeometry ref={geometry}>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} usage={THREE.DynamicDrawUsage} />
      <bufferAttribute attach="attributes-size" args={[sizes, 1]} usage={THREE.DynamicDrawUsage} />
      <bufferAttribute attach="attributes-opacity" args={[opacity, 1]} usage={THREE.DynamicDrawUsage} />
    </bufferGeometry>
    <shaderMaterial
      transparent
      depthWrite={false}
      depthTest
      vertexShader={`
        attribute float size;
        attribute float opacity;
        varying float vOpacity;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          vOpacity = opacity;
          gl_PointSize = clamp(size * (12.0 / -viewPosition.z), 1.0, 12.0);
          gl_Position = projectionMatrix * viewPosition;
        }
      `}
      fragmentShader={`
        varying float vOpacity;
        void main() {
          float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
          float softEdge = 1.0 - smoothstep(0.18, 0.5, distanceFromCenter);
          gl_FragColor = vec4(0.94, 0.97, 1.0, softEdge * vOpacity);
        }
      `}
    />
  </points>
}
