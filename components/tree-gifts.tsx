'use client'

import { Sparkles, useGLTF } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { GiftSparkleTrail } from './gift-sparkle-trail'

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

type GiftModel = { scene: THREE.Object3D; scale: number; offset: [number, number, number]; materials: { material: THREE.MeshStandardMaterial; emissive: THREE.Color; intensity: number }[]; clipMaterials: THREE.Material[] }
type GiftProps = { model: GiftModel; index: number; selection: GiftSelection; canSelect: boolean; onSelect: (index: number) => void; onStage: (stage: GiftStage) => void; onReturned: () => void }

const smooth = (value: number) => { const t = THREE.MathUtils.clamp(value, 0, 1); return t * t * (3 - 2 * t) }

function Gift({ model, index, selection, canSelect, onSelect, onStage, onReturned }: GiftProps) {
  const { camera, viewport } = useThree()
  const group = useRef<THREE.Group>(null)
  const wrapping = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const surprise = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const elapsed = useRef(0)
  const finished = useRef(false)
  const spin = useRef(placements[index].rotation)
  const returnRotation = useRef(0)
  const returnOpened = useRef(false)
  const previousStage = useRef<GiftStage | null>(null)
  const selected = selection?.index === index
  const stage = selected ? selection.stage : null
  const cutHeight = placements[index].height * 0.72
  const start = useMemo(() => new THREE.Vector3(...placements[index].position), [index])
  const destination = useMemo(() => new THREE.Vector3(), [])
  const clip = useMemo(() => ({ lower: new THREE.Plane(), upper: new THREE.Plane(), point: new THREE.Vector3(), normal: new THREE.Vector3(), quaternion: new THREE.Quaternion() }), [])
  const lidScene = useMemo(() => {
    const clone = model.scene.clone(true)
    clone.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = false
      const originals = Array.isArray(object.material) ? object.material : [object.material]
      const copies = originals.map(material => {
        const copy = material.clone()
        copy.clippingPlanes = [clip.upper]
        return copy
      })
      object.material = Array.isArray(object.material) ? copies : copies[0]
    })
    return clone
  }, [model, clip])

  useEffect(() => {
    elapsed.current = 0
    finished.current = false
    if (stage === 'returning') {
      returnOpened.current = previousStage.current === 'opened'
      returnRotation.current = group.current?.rotation.y ?? placements[index].rotation
    }
    if (stage === 'flying') spin.current = placements[index].rotation
    const clipped = stage === 'opening' || stage === 'opened' || (stage === 'returning' && returnOpened.current)
    model.clipMaterials.forEach(material => { material.clippingPlanes = clipped ? [clip.lower] : null; material.needsUpdate = true })
    previousStage.current = stage
  }, [stage, model, clip, index])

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
    if (!group.current || !wrapping.current || !lid.current || !surprise.current) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dt = Math.min(delta, 0.1)
    if (stage) elapsed.current += reduced ? 10 : dt
    const targetScale = viewport.width < 7 ? 1.55 : 2.1
    destination.set(0, -0.75, -4.4).applyQuaternion(camera.quaternion).add(camera.position)
    const closeDuration = returnOpened.current ? 0.9 : 0
    const returnProgress = stage === 'returning' ? smooth((elapsed.current - closeDuration) / 1.45) : 0
    let travel = 0
    if (stage === 'flying') travel = smooth(elapsed.current / 1.9)
    else if (stage === 'returning') travel = 1 - returnProgress
    else if (stage) travel = 1
    group.current.position.lerpVectors(start, destination, travel)
    if (!reduced && stage === 'flying') group.current.position.y += Math.sin(travel * Math.PI) * 0.55
    if (!reduced && stage === 'returning') group.current.position.y += Math.sin(returnProgress * Math.PI) * 0.38
    if (!reduced && (stage === 'focused' || stage === 'opened')) group.current.position.y += Math.sin(performance.now() * 0.0017) * 0.045
    group.current.scale.setScalar(THREE.MathUtils.lerp(1, targetScale, travel))
    if (stage === 'flying') spin.current = placements[index].rotation + travel * Math.PI * 2
    else if (stage === 'focused' || stage === 'opening' || stage === 'opened') spin.current += reduced ? 0 : dt * (stage === 'focused' ? 0.75 : 0.35)
    else if (stage === 'returning') {
      const startAngle = returnRotation.current
      const finalAngle = placements[index].rotation + Math.ceil((startAngle - placements[index].rotation) / (Math.PI * 2)) * Math.PI * 2
      spin.current = THREE.MathUtils.lerp(startAngle, finalAngle, returnProgress)
    } else spin.current = placements[index].rotation
    group.current.rotation.y = spin.current

    let opening = stage === 'opening' ? smooth(elapsed.current / 2.5) : stage === 'opened' ? 1 : 0
    if (stage === 'returning' && returnOpened.current) opening = 1 - smooth(elapsed.current / closeDuration)
    const lift = smooth((opening - 0.13) / 0.7)
    const reveal = smooth((opening - 0.35) / 0.55)
    const clipped = stage === 'opening' || stage === 'opened' || (stage === 'returning' && returnOpened.current)
    lid.current.visible = clipped
    lid.current.position.set(lift * 0.65, cutHeight + lift * 1.0, 0)
    lid.current.rotation.set(-lift * 0.55, 0, lift * 0.45)
    wrapping.current.scale.setScalar(stage === 'opening' && opening < 0.13 ? 1 + Math.sin(opening / 0.13 * Math.PI) * 0.05 : 1)
    surprise.current.visible = reveal > 0
    surprise.current.scale.setScalar(Math.max(0.001, reveal))
    surprise.current.position.y = cutHeight + reveal * 0.55 + (!reduced && stage === 'opened' ? Math.sin(performance.now() * 0.002) * 0.04 : 0)
    surprise.current.rotation.y += reduced ? 0 : dt * 0.7
    if (clipped) {
      wrapping.current.updateWorldMatrix(true, true)
      lid.current.updateWorldMatrix(true, true)
      wrapping.current.getWorldQuaternion(clip.quaternion)
      clip.normal.set(0, -1, 0).applyQuaternion(clip.quaternion)
      clip.point.set(0, cutHeight, 0)
      wrapping.current.localToWorld(clip.point)
      clip.lower.setFromNormalAndCoplanarPoint(clip.normal, clip.point)
      lid.current.getWorldQuaternion(clip.quaternion)
      clip.normal.set(0, 1, 0).applyQuaternion(clip.quaternion)
      clip.point.set(0, 0, 0)
      lid.current.localToWorld(clip.point)
      clip.upper.setFromNormalAndCoplanarPoint(clip.normal, clip.point)
    }
    if (!finished.current && stage === 'flying' && elapsed.current >= 1.9) { finished.current = true; onStage('focused') }
    if (!finished.current && stage === 'opening' && elapsed.current >= 2.5) { finished.current = true; onStage('opened') }
    if (!finished.current && stage === 'returning' && elapsed.current >= closeDuration + 1.45) { finished.current = true; onReturned() }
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
      <group ref={lid} visible={false} position={[0, cutHeight, 0]}><group position={[0, -cutHeight, 0]} scale={model.scale}><primitive object={lidScene} position={model.offset} /></group></group>
      <group ref={surprise} visible={false}>
        <mesh><octahedronGeometry args={[0.33, 0]} /><meshStandardMaterial color="#e8c783" emissive="#a66a25" emissiveIntensity={0.5} metalness={0.55} roughness={0.2} /></mesh>
        <pointLight color="#ffe2a1" intensity={3} distance={3} />
      </group>
      {selected && (stage === 'focused' || stage === 'opened') && <Sparkles count={65} scale={[1.8, 1.8, 1.8]} size={3} speed={0.3} color="#ffe2a1" />}
    </group>
    {selected && <GiftSparkleTrail target={group} active={stage === 'flying' || stage === 'opening' || stage === 'returning'} />}
  </>
}

export function TreeGifts({ onReady, selection, canSelect, onSelect, onStage, onReturned }: { onReady: () => void; selection: GiftSelection; canSelect: boolean; onSelect: (index: number) => void; onStage: (stage: GiftStage) => void; onReturned: () => void }) {
  const models = useGLTF(giftUrls)
  const gifts = useMemo(() => models.map((model, index) => {
    const scene = model.scene.clone(true)
    const materials: GiftModel['materials'] = []
    const clipMaterials: THREE.Material[] = []
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      const original = Array.isArray(object.material) ? object.material : [object.material]
      const copies = original.map(material => {
        const copy = material.clone()
        clipMaterials.push(copy)
        if (copy instanceof THREE.MeshStandardMaterial) materials.push({ material: copy, emissive: copy.emissive.clone(), intensity: copy.emissiveIntensity })
        return copy
      })
      object.material = Array.isArray(object.material) ? copies : copies[0]
    })
    const bounds = new THREE.Box3().setFromObject(scene)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    return { scene, scale: placements[index].height / size.y, offset: [-center.x, -bounds.min.y, -center.z] as [number, number, number], materials, clipMaterials }
  }), [models])

  useEffect(() => { onReady() }, [onReady])

  return <>{gifts.map((gift, index) => <Gift key={giftUrls[index]} model={gift} index={index} selection={selection} canSelect={canSelect} onSelect={onSelect} onStage={onStage} onReturned={onReturned} />)}</>
}
