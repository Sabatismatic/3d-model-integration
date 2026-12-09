'use client'

import { useMemo } from 'react'

export function TreeLights() {
  const bulbs = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const t = i / 64
    const angle = t * Math.PI * 2 * 6 + 0.4
    const radius = 1.63 * (1 - t) + 0.13
    return {
      position: [Math.sin(angle) * radius, 1.12 + t * 4.35, Math.cos(angle) * radius] as [number, number, number],
      castsLight: i % 6 === 0,
    }
  }), [])

  return <>
    <ambientLight color="#e1e7ff" intensity={0.65} />
    {bulbs.map((bulb, i) => <group key={i} position={bulb.position}>
      <mesh>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial color="#ffe2a1" toneMapped={false} />
      </mesh>
      {bulb.castsLight && <pointLight color="#ffb451" intensity={3.5} distance={2.5} decay={2} />}
    </group>)}
  </>
}
