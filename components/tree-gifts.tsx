'use client'

import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

export const giftUrls = [
  '/lazarosv-present-4093.glb',
  '/gift-sack-pile.glb',
  '/gift-box.glb',
  '/junikastudio-gift-157.glb',
]

const placements: { position: [number, number, number]; rotation: number; height: number }[] = [
  { position: [-1.7, 0.66, 1.65], rotation: 0.3, height: 0.85 },
  { position: [1.65, 0.66, 1.35], rotation: -0.35, height: 0.9 },
  { position: [-0.65, 0.66, 2.35], rotation: -0.35, height: 0.75 },
  { position: [0.65, 0.66, 2.35], rotation: 0.3, height: 0.85 },
]

export function TreeGifts({ onReady }: { onReady: () => void }) {
  const models = useGLTF(giftUrls)
  const gifts = useMemo(() => models.map((model, index) => {
    const scene = model.scene.clone(true)
    const bounds = new THREE.Box3().setFromObject(scene)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    return { scene, scale: placements[index].height / size.y, offset: [-center.x, -bounds.min.y, -center.z] as [number, number, number] }
  }), [models])

  useEffect(() => { onReady() }, [onReady])

  return <>{gifts.map((gift, index) => <group key={giftUrls[index]} position={placements[index].position} rotation={[0, placements[index].rotation, 0]}>
    <group scale={gift.scale}><primitive object={gift.scene} position={gift.offset} /></group>
  </group>)}</>
}
