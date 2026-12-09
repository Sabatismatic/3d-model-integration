'use client'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export function SkyHaze() {
  const material = useRef<THREE.ShaderMaterial>(null)

  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.time.value = clock.elapsedTime
  })

  return <mesh position={[0, 12, -16]} renderOrder={90}>
    <planeGeometry args={[54, 18]} />
    <shaderMaterial
      ref={material}
      transparent
      depthWrite={false}
      uniforms={{ time: { value: 0 } }}
      vertexShader={`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `}
      fragmentShader={`
        uniform float time;
        varying vec2 vUv;
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1.0), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        void main() {
          vec2 drift = vec2(time * 0.004, 0.0);
          float mist = noise(vUv * vec2(5.0, 3.0) + drift) * 0.7
            + noise(vUv * vec2(10.0, 6.0) - drift * 0.5) * 0.3;
          float edges = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
          gl_FragColor = vec4(0.57, 0.68, 0.80, mist * edges * 0.16);
        }
      `}
    />
  </mesh>
}
