'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export function SkyStars() {
  const material = useRef<THREE.ShaderMaterial>(null)
  const { positions, sizes, phases } = useMemo(() => {
    const positions = new Float32Array(180 * 3)
    const sizes = new Float32Array(180)
    const phases = new Float32Array(180)
    let seed = 43829
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    for (let i = 0; i < sizes.length; i++) {
      const angle = (random() - 0.5) * Math.PI * 0.92
      const radius = 20 + random() * 8
      positions[i * 3] = Math.sin(angle) * radius
      positions[i * 3 + 1] = 8 + random() * 16
      positions[i * 3 + 2] = -Math.cos(angle) * radius
      sizes[i] = 1.5 + Math.pow(random(), 3) * 4
      phases[i] = random() * Math.PI * 2
    }
    return { positions, sizes, phases }
  }, [])

  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.time.value = clock.elapsedTime
  })

  return <points frustumCulled={false} renderOrder={100}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      <bufferAttribute attach="attributes-size" args={[sizes, 1]} />
      <bufferAttribute attach="attributes-phase" args={[phases, 1]} />
    </bufferGeometry>
    <shaderMaterial
      ref={material}
      transparent
      depthWrite={false}
      depthTest={false}
      blending={THREE.AdditiveBlending}
      uniforms={{ time: { value: 0 } }}
      vertexShader={`
        attribute float size;
        attribute float phase;
        uniform float time;
        varying float brightness;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          brightness = 0.55 + 0.45 * sin(time * 1.1 + phase);
          gl_PointSize = size * (0.75 + brightness * 0.5) * (22.0 / -viewPosition.z);
          gl_Position = projectionMatrix * viewPosition;
        }
      `}
      fragmentShader={`
        varying float brightness;
        void main() {
          float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
          float glow = 1.0 - smoothstep(0.0, 0.5, distanceFromCenter);
          gl_FragColor = vec4(1.0, 0.91, 0.72, glow * brightness * 0.85);
        }
      `}
    />
  </points>
}
