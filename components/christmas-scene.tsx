'use client'

import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { Suspense, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import * as THREE from 'three'
import { ornaments } from './christmas-experience'

type Props = { selected: string | null; onSelect: (name: string) => void; fallback: boolean; reset: number; onReady: () => void; onError: () => void }
const nodeName = (name: string) => `Ornament_${name.replaceAll(' ', '_')}`
const names = new Set(ornaments.map(nodeName))
const initialPosition = new THREE.Vector3(0, 3.5, 11)
const initialTarget = new THREE.Vector3(0, 3.6, 0)

function Splat({ onReady, onError }: Pick<Props, 'onReady' | 'onError'>) {
  const { gl } = useThree()
  const [objects, setObjects] = useState<{ spark: SparkRenderer; splat: SplatMesh } | null>(null)
  useEffect(() => {
    let active = true
    const spark = new SparkRenderer({ renderer: gl })
    const splat = new SplatMesh({ url: '/hoorsa-scene-final.spz', raycastable: false })
    setObjects({ spark, splat })
    splat.initialized.then(() => { if (active) onReady() }).catch(() => { if (active) onError() })
    return () => { active = false; splat.dispose(); spark.dispose() }
  }, [gl, onReady, onError])
  return objects ? <><primitive object={objects.spark} /><primitive object={objects.splat} /></> : null
}

function SceneContent({ selected, onSelect, fallback, reset, onReady, onError }: Props) {
  const { scene: source } = useGLTF('/hoorsa-scene.glb')
  const scene = useMemo(() => {
    const copy = source.clone(true)
    copy.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      object.material = materials.map(material => {
        const cloned = material.clone()
        if ('color' in cloned) cloned.userData.originalColor = (cloned as THREE.MeshStandardMaterial).color.clone()
        return cloned
      })
      if (!names.has(object.name)) object.raycast = () => null
    })
    return copy
  }, [source])
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const destination = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const activeOrnament = useRef<THREE.Object3D | null>(null)
  const { camera, gl } = useThree()

  useEffect(() => {
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      const isOrnament = names.has(object.name)
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach(material => {
        material.transparent = true
        material.opacity = fallback ? 1 : (isOrnament && hovered !== null && object.name === nodeName(hovered) ? 0.55 : 0)
        material.depthWrite = fallback
        if ('color' in material && material.userData.originalColor) {
          const color = (material as THREE.MeshStandardMaterial).color
          if (!fallback && isOrnament && hovered !== null && object.name === nodeName(hovered)) color.set('#f4cb78')
          else color.copy(material.userData.originalColor)
        }
        material.needsUpdate = true
      })
    })
  }, [scene, fallback, hovered])

  useEffect(() => { gl.domElement.style.cursor = hovered ? 'pointer' : 'grab'; return () => { gl.domElement.style.cursor = '' } }, [hovered, gl])
  useEffect(() => {
    if (!selected) { activeOrnament.current = null; return }
    const object = scene.getObjectByName(nodeName(selected))
    if (!object) return
    activeOrnament.current = object
    const target = object.getWorldPosition(new THREE.Vector3())
    const direction = new THREE.Vector3(target.x, 0.12, target.z).normalize()
    destination.current = { target, position: target.clone().add(direction.multiplyScalar(3.3)).add(new THREE.Vector3(0, 0.25, 0)) }
  }, [selected, scene])
  useEffect(() => { if (reset) destination.current = { position: initialPosition.clone(), target: initialTarget.clone() } }, [reset])
  useFrame(({ clock }, delta) => {
    if (destination.current && controls.current) {
      const factor = 1 - Math.exp(-3 * delta)
      camera.position.lerp(destination.current.position, factor)
      controls.current.target.lerp(destination.current.target, factor)
      controls.current.update()
      if (camera.position.distanceTo(destination.current.position) < 0.03) destination.current = null
    }
    if (activeOrnament.current) activeOrnament.current.rotation.z = Math.sin(clock.elapsedTime * 2.4) * 0.045
  })
  const nameFromEvent = (event: ThreeEvent<PointerEvent | MouseEvent>) => { let object: THREE.Object3D | null = event.object; while (object && !names.has(object.name)) object = object.parent; return object?.name.replace('Ornament_', '').replaceAll('_', ' ') ?? null }
  return <>
    <color attach="background" args={['#101b38']} />
    <ambientLight intensity={1.15} /><directionalLight position={[4, 8, 5]} intensity={1.6} color="#fff0cc" />
    {[[-6.8, 2.1, 0.8], [-2.4, 2.1, -6.5], [2.4, 2.1, -6.5], [6.8, 2.1, 0.8]].map((p, i) => <pointLight key={i} position={p as [number, number, number]} color="#ffc971" intensity={4} distance={7} />)}
    {!fallback && <Splat onReady={onReady} onError={onError} />}
    <primitive object={scene} onPointerMove={(event: ThreeEvent<PointerEvent>) => { const name = nameFromEvent(event); if (name) { event.stopPropagation(); setHovered(name) } }} onPointerOut={() => setHovered(null)} onClick={(event: ThreeEvent<MouseEvent>) => { const name = nameFromEvent(event); if (name) { event.stopPropagation(); onSelect(name) } }} />
    <Sparkles />
    <OrbitControls ref={controls} makeDefault target={[0, 3.6, 0]} enableDamping dampingFactor={0.06} minDistance={2.2} maxDistance={20} maxPolarAngle={Math.PI / 2 - 0.04} onStart={() => { destination.current = null }} />
  </>
}

function Sparkles() {
  const points = useMemo(() => { const data = new Float32Array(180 * 3); for (let i = 0; i < 180; i++) { const a = i * 2.399; const radius = 1.4 + ((i * 37) % 100) / 100 * 3.2; data[i * 3] = Math.cos(a) * radius; data[i * 3 + 1] = 0.7 + ((i * 71) % 100) / 100 * 7.2; data[i * 3 + 2] = Math.sin(a) * radius } return data }, [])
  const ref = useRef<THREE.Points>(null)
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.025 })
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[points, 3]} /></bufferGeometry><pointsMaterial color="#f3d489" size={0.035} transparent opacity={0.7} sizeAttenuation depthWrite={false} /></points>
}

export default function ChristmasScene(props: Props) {
  const [supported, setSupported] = useState<boolean | null>(null)
  useEffect(() => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    setSupported(Boolean(context))
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    if (!context) props.onReady()
  }, [props.onReady])
  if (supported === null) return null
  if (!supported) return <div className="graphics-message" role="status">This experience needs WebGL 2. Try a browser or device with graphics acceleration enabled.</div>
  return <Canvas camera={{ position: [0, 3.5, 11], fov: 48, near: 0.05, far: 150 }} gl={{ antialias: false }} dpr={[1, 1.5]}><Suspense fallback={null}><SceneContent {...props}/></Suspense></Canvas>
}
