'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export function SkyStars() {
  const material = useRef<THREE.ShaderMaterial>(null)
  const lights = useRef<(THREE.PointLight | null)[]>([])
  const { positions, sizes, phases, lightIndices } = useMemo(() => {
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
    const lightIndices = Array.from({ length: sizes.length }, (_, i) => i)
      .filter(i => Math.abs(positions[i * 3]) < 14 && positions[i * 3 + 1] < 16)
      .sort((a, b) => sizes[b] - sizes[a])
      .slice(0, 3)
    return { positions, sizes, phases, lightIndices }
  }, [])

  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    if (material.current) material.current.uniforms.time.value = time
    lights.current.forEach((light, i) => {
      if (light) light.intensity = 140 + 25 * Math.sin(time * 0.6 + phases[lightIndices[i]])
    })
  })

  return <>
    {lightIndices.map((index, i) => <pointLight
      key={index}
      ref={light => { lights.current[i] = light }}
      position={[positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]]}
      color="#ffe9bb"
      intensity={140}
      distance={60}
      decay={2}
    />)}
    <points frustumCulled={false} renderOrder={100}>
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
          brightness = 0.72 + 0.28 * sin(time * 1.1 + phase);
          gl_PointSize = size * 2.0 * (0.8 + brightness * 0.4) * (22.0 / -viewPosition.z);
          gl_Position = projectionMatrix * viewPosition;
        }
      `}
      fragmentShader={`
        varying float brightness;
        void main() {
          float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
          float glow = 1.0 - smoothstep(0.0, 0.5, distanceFromCenter);
          float core = 1.0 - smoothstep(0.0, 0.12, distanceFromCenter);
          gl_FragColor = vec4(mix(vec3(1.0, 0.82, 0.57), vec3(1.0), core), (glow * 0.55 + core * 0.45) * brightness);
        }
      `}
    />
    </points>
  </>
}
