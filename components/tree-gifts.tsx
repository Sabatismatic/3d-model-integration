'use client'

import { Sparkles, useGLTF } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

export const giftUrls = [
  '/lazarosv-present-4093.glb',
  '/gift-sack-pile.glb',
  '/gift-box.glb',
  '/junikastudio-gift-157.glb',
]

export type GiftStage = 'flying' | 'focused' | 'opening' | 'opened' | 'returning'
export type GiftSelection = { index: number; stage: GiftStage } | null

const placements: { position: [number, number, number]; rotation: number; height: number }[] = [
  { position: [-1.7, 0.66, 1.65], rotation: 0.3, height: 0.85 },
  { position: [1.65, 0.66, 1.35], rotation: -0.35, height: 0.9 },
  { position: [-0.65, 0.66, 2.35], rotation: -0.35, height: 0.75 },
  { position: [0.65, 0.66, 2.35], rotation: 0.3, height: 0.85 },
]

type GiftModel = { scene: THREE.Object3D; scale: number; offset: [number, number, number]; materials: { material: THREE.MeshStandardMaterial; emissive: THREE.Color; intensity: number }[] }
type GiftProps = { model: GiftModel; index: number; selection: GiftSelection; canSelect: boolean; onSelect: (index: number) => void; onStage: (stage: GiftStage) => void; onReturned: () => void }

function Gift({ model, index, selection, canSelect, onSelect, onStage, onReturned }: GiftProps) {
  const { camera, viewport } = useThree()
  const group = useRef<THREE.Group>(null)
  const wrapping = useRef<THREE.Group>(null)
  const surprise = useRef<THREE.Group>(null)
  const trail = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const elapsed = useRef(0)
  const finished = useRef(false)
  const selected = selection?.index === index
  const stage = selected ? selection.stage : null
  const start = useMemo(() => new THREE.Vector3(...placements[index].position), [index])
  const destination = useMemo(() => new THREE.Vector3(), [])
  const lid = useMemo(() => model.scene.getObjectByName('gift-box_lid'), [model])
  const lidY = useMemo(() => lid?.position.y ?? 0, [lid])

  useEffect(() => {
    elapsed.current = 0
    finished.current = false
    if (stage !== 'opening' && stage !== 'opened' && lid) {
      lid.position.y = lidY
      lid.rotation.z = 0
    }
  }, [stage, lid, lidY])

  useEffect(() => {
    model.materials.forEach(({ material, emissive, intensity }) => {
      material.emissive.copy(emissive)
      material.emissiveIntensity = intensity
      if (hovered && canSelect) {
        material.emissive.lerp(new THREE.Color('#e8c783'), 0.45)
        material.emissiveIntensity = Math.max(intensity, 0.65)
      }
    })
    return () => { document.body.style.cursor = '' }
  }, [hovered, canSelect, model])

  useFrame((_, delta) => {
    if (!group.current || !wrapping.current || !surprise.current || !trail.current) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dt = Math.min(delta, 0.1)
    if (stage) elapsed.current += reduced ? 10 : dt
    const targetScale = viewport.width < 7 ? 1.55 : 2.1
    destination.set(0, -0.75, -4.4).applyQuaternion(camera.quaternion).add(camera.position)
    const eased = (value: number) => value * value * (3 - 2 * value)
    let travel = 0
    if (stage === 'flying') travel = eased(Math.min(elapsed.current / 1.65, 1))
    else if (stage === 'returning') travel = 1 - eased(Math.min(elapsed.current / 1.1, 1))
    else if (stage) travel = 1
    group.current.position.lerpVectors(start, destination, travel)
    group.current.scale.setScalar(THREE.MathUtils.lerp(1, targetScale, travel))
    group.current.rotation.y = placements[index].rotation + (stage === 'flying' ? Math.PI * 2 * travel : 0)
    trail.current.position.lerp(group.current.position, 1 - Math.exp(-dt * 4))
    trail.current.visible = stage === 'flying' || stage === 'opening'

    const opening = stage === 'opening' ? Math.min(elapsed.current / 1.55, 1) : stage === 'opened' ? 1 : 0
    const pop = opening < 0.25 ? 1 + Math.sin(opening * Math.PI * 4) * 0.08 : 1 - eased(Math.min((opening - 0.25) / 0.55, 1))
    wrapping.current.scale.setScalar(Math.max(0.001, pop))
    wrapping.current.rotation.z = opening > 0 && opening < 0.5 ? Math.sin(opening * 35) * 0.08 : 0
    if (lid && opening > 0) {
      lid.position.y = lidY + opening * 0.35
      lid.rotation.z = opening * 0.8
    }
    const reveal = eased(Math.max(0, Math.min((opening - 0.35) / 0.55, 1)))
    surprise.current.visible = reveal > 0
    surprise.current.scale.setScalar(Math.max(0.001, reveal))
    surprise.current.position.y = 0.2 + reveal * 0.45 + (stage === 'opened' ? Math.sin(performance.now() * 0.002) * 0.04 : 0)
    surprise.current.rotation.y += dt * 0.7
    if (!finished.current && stage === 'flying' && elapsed.current >= 1.65) { finished.current = true; onStage('focused') }
    if (!finished.current && stage === 'opening' && elapsed.current >= 1.55) { finished.current = true; onStage('opened') }
    if (!finished.current && stage === 'returning' && elapsed.current >= 1.1) { finished.current = true; onReturned() }
  })

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (canSelect && event.delta < 5) { setHovered(false); document.body.style.cursor = ''; onSelect(index) }
  }

  return <>
    <group ref={group} position={placements[index].position} rotation={[0, placements[index].rotation, 0]} onClick={select}
      onPointerOver={event => { event.stopPropagation(); if (canSelect) { setHovered(true); document.body.style.cursor = 'pointer' } }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = '' }}>
      <group ref={wrapping}><group scale={model.scale}><primitive object={model.scene} position={model.offset} /></group></group>
      <group ref={surprise} visible={false}>
        <mesh castShadow><octahedronGeometry args={[0.42, 0]} /><meshStandardMaterial color="#e8c783" emissive="#a66a25" emissiveIntensity={0.35} metalness={0.55} roughness={0.25} /></mesh>
        <pointLight color="#ffe2a1" intensity={3} distance={3} />
      </group>
    </group>
    <group ref={trail} position={placements[index].position} visible={false}><Sparkles count={38} scale={[1.6, 1.6, 1.6]} size={4} speed={0.5} color="#ffe2a1" /></group>
  </>
}

export function TreeGifts({ onReady, selection, canSelect, onSelect, onStage, onReturned }: { onReady: () => void; selection: GiftSelection; canSelect: boolean; onSelect: (index: number) => void; onStage: (stage: GiftStage) => void; onReturned: () => void }) {
  const models = useGLTF(giftUrls)
  const gifts = useMemo(() => models.map((model, index) => {
    const scene = model.scene.clone(true)
    const materials: GiftModel['materials'] = []
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      const original = Array.isArray(object.material) ? object.material : [object.material]
      const copies = original.map(material => {
        const copy = material.clone()
        if (copy instanceof THREE.MeshStandardMaterial) materials.push({ material: copy, emissive: copy.emissive.clone(), intensity: copy.emissiveIntensity })
        return copy
      })
      object.material = Array.isArray(object.material) ? copies : copies[0]
    })
    const bounds = new THREE.Box3().setFromObject(scene)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    return { scene, scale: placements[index].height / size.y, offset: [-center.x, -bounds.min.y, -center.z] as [number, number, number], materials }
  }), [models])

  useEffect(() => { onReady() }, [onReady])

  return <>{gifts.map((gift, index) => <Gift key={giftUrls[index]} model={gift} index={index} selection={selection} canSelect={canSelect} onSelect={onSelect} onStage={onStage} onReturned={onReturned} />)}</>
}
