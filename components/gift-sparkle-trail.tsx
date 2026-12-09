'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'

const count = 450

export function GiftSparkleTrail({ target, active }: { target: RefObject<THREE.Group | null>; active: boolean }) {
  const { gl } = useThree()
  const cursor = useRef(0)
  const carry = useRef(0)
  const particles = useMemo(() => ({
    positions: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    opacity: new Float32Array(count),
    velocity: new Float32Array(count * 3),
    life: new Float32Array(count),
    duration: new Float32Array(count),
    tint: new Float32Array(count),
    origin: new THREE.Vector3(),
  }), [])
  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.BufferAttribute(particles.positions, 3).setUsage(THREE.DynamicDrawUsage))
    result.setAttribute('aSize', new THREE.BufferAttribute(particles.sizes, 1).setUsage(THREE.DynamicDrawUsage))
    result.setAttribute('aOpacity', new THREE.BufferAttribute(particles.opacity, 1).setUsage(THREE.DynamicDrawUsage))
    result.setAttribute('aTint', new THREE.BufferAttribute(particles.tint, 1).setUsage(THREE.DynamicDrawUsage))
    return result
  }, [particles])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (active && target.current) {
      target.current.getWorldPosition(particles.origin)
      carry.current += dt * 260
      while (carry.current >= 1) {
        carry.current--
        const i = cursor.current++ % count
        const j = i * 3
        const angle = Math.random() * Math.PI * 2
        const radius = Math.random() * 0.45
        particles.positions[j] = particles.origin.x + Math.cos(angle) * radius
        particles.positions[j + 1] = particles.origin.y + 0.35 + Math.random() * 0.65
        particles.positions[j + 2] = particles.origin.z + Math.sin(angle) * radius
        particles.velocity[j] = Math.cos(angle) * (0.15 + Math.random() * 0.4)
        particles.velocity[j + 1] = Math.random() * 0.5 + 0.1
        particles.velocity[j + 2] = Math.sin(angle) * (0.15 + Math.random() * 0.4)
        particles.duration[i] = 0.7 + Math.random() * 1.1
        particles.life[i] = particles.duration[i]
        particles.sizes[i] = Math.random() < 0.16 ? 0.18 + Math.random() * 0.16 : 0.045 + Math.random() * 0.07
        particles.tint[i] = Math.random()
      }
    } else carry.current = 0
    for (let i = 0; i < count; i++) {
      if (particles.life[i] <= 0) continue
      const j = i * 3
      particles.life[i] = Math.max(0, particles.life[i] - dt)
      particles.positions[j] += particles.velocity[j] * dt
      particles.positions[j + 1] += particles.velocity[j + 1] * dt
      particles.positions[j + 2] += particles.velocity[j + 2] * dt
      particles.velocity[j + 1] -= dt * 0.55
      const progress = particles.life[i] / particles.duration[i]
      particles.opacity[i] = Math.sin(progress * Math.PI) * (0.65 + 0.35 * Math.sin(particles.life[i] * 22 + i))
    }
    for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true
  })

  return <points geometry={geometry} frustumCulled={false} renderOrder={10}>
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uPixelRatio: { value: gl.getPixelRatio() } }} vertexShader={
      `attribute float aSize;
       attribute float aOpacity;
       attribute float aTint;
       varying float vOpacity;
       varying float vTint;
       uniform float uPixelRatio;
       void main() {
         vOpacity = aOpacity;
         vTint = aTint;
         vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
         gl_PointSize = min(64.0, aSize * uPixelRatio * 360.0 / max(0.1, -viewPosition.z));
         gl_Position = projectionMatrix * viewPosition;
       }`
    } fragmentShader={
      `varying float vOpacity;
       varying float vTint;
       void main() {
         vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
         float core = pow(max(0.0, 1.0 - length(p)), 3.0);
         float rays = max(pow(max(0.0, 1.0 - p.x), 12.0) * pow(max(0.0, 1.0 - p.y), 2.0), pow(max(0.0, 1.0 - p.y), 12.0) * pow(max(0.0, 1.0 - p.x), 2.0));
         vec3 color = mix(vec3(1.0, 0.67, 0.25), vec3(1.0, 0.96, 0.82), vTint);
         gl_FragColor = vec4(color, max(core, rays * 0.8) * vOpacity);
       }`
    } />
  </points>
}
