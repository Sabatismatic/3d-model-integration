'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { SkyStars } from './sky-stars'
import { Snowfall } from './snowfall'
import { SkyHaze } from './sky-haze'
import { TreeGifts, giftUrls, type GiftSelection, type GiftStage } from './tree-gifts'
import { TreeLights } from './tree-lights'

const initialPosition: [number, number, number] = [0, 4.5, 11]
const initialTarget: [number, number, number] = [0.1, 3.6, 0.04]
const openingPosition: [number, number, number] = [1.5, 5.1, 13]
const openingTarget: [number, number, number] = [0.35, 3.65, 0.04]
const treeUrl = '/replacement-tree.glb'

type Props = {
  reset: number
  phase: 'waiting' | 'revealing' | 'explore'
  onReady: () => void
  onError: () => void
  onUnsupported: () => void
  onRevealComplete: () => void
  selection: GiftSelection
  onSelectGift: (index: number) => void
  onGiftStage: (stage: GiftStage) => void
  onGiftReturned: () => void
}

function Splat({ onReady, onError }: Pick<Props, 'onReady' | 'onError'>) {
  const { gl } = useThree()
  const [objects, setObjects] = useState<{ spark: SparkRenderer; splat: SplatMesh } | null>(null)

  useEffect(() => {
    let active = true
    let spark: SparkRenderer | undefined
    let splat: SplatMesh | undefined
    try {
      spark = new SparkRenderer({ renderer: gl, blurAmount: 0.6, focalDistance: 15, apertureAngle: 0.015 })
      splat = new SplatMesh({ url: '/hoorsa-scene-without-tree.spz?v=glow-removed-2', raycastable: false })
      setObjects({ spark, splat })
      splat.initialized.then(() => { if (active) onReady() }).catch(() => { if (active) onError() })
    } catch {
      if (active) onError()
    }
    return () => {
      active = false
      splat?.dispose()
      spark?.dispose()
    }
  }, [gl, onReady, onError])

  return objects ? <><primitive object={objects.spark} /><primitive object={objects.splat} /></> : null
}

class TreeErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() {
    useGLTF.clear(treeUrl)
    useGLTF.clear(giftUrls)
    this.props.onError()
  }
  render() { return this.state.failed ? null : this.props.children }
}

function ReplacementTree({ onReady }: { onReady: () => void }) {
  const { scene } = useGLTF(treeUrl)
  const litTree = useMemo(() => {
    const tree = scene.clone(true)
    tree.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      const litMaterials = materials.map(material => {
        if (!(material instanceof THREE.MeshStandardMaterial) || !material.emissiveMap) return material
        const lit = material.clone()
        lit.map = lit.emissiveMap
        lit.color.set('#ffffff')
        lit.emissive.setScalar(0.25)
        lit.roughness = 1
        lit.needsUpdate = true
        return lit
      })
      object.material = Array.isArray(object.material) ? litMaterials : litMaterials[0]
    })
    return tree
  }, [scene])
  useEffect(() => { onReady() }, [onReady])
  return <primitive object={litTree} position={[0, 0.66, 0]} scale={3.22} />
}

function SceneContent({ reset, phase, onReady, onError, onRevealComplete, selection, onSelectGift, onGiftStage, onGiftReturned }: Props) {
  const { camera } = useThree()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const [splatReady, setSplatReady] = useState(false)
  const [treeReady, setTreeReady] = useState(false)
  const [giftsReady, setGiftsReady] = useState(false)
  const handleSplatReady = useCallback(() => setSplatReady(true), [])
  const handleTreeReady = useCallback(() => setTreeReady(true), [])
  const handleGiftsReady = useCallback(() => setGiftsReady(true), [])
  const readyFrames = useRef(0)
  const readyReported = useRef(false)
  const revealTime = useRef(0)
  const revealReported = useRef(false)
  const startPosition = useRef(new THREE.Vector3(...openingPosition))
  const endPosition = useRef(new THREE.Vector3(...initialPosition))
  const startTarget = useRef(new THREE.Vector3(...openingTarget))
  const endTarget = useRef(new THREE.Vector3(...initialTarget))

  useEffect(() => {
    if (!reset || !controls.current) return
    camera.position.set(...initialPosition)
    controls.current.target.set(...initialTarget)
    controls.current.update()
  }, [camera, reset])

  useFrame((_, delta) => {
    if (splatReady && treeReady && giftsReady && !readyReported.current && ++readyFrames.current >= 2) {
      readyReported.current = true
      onReady()
    }
    if (phase !== 'revealing' || !controls.current || revealReported.current) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    revealTime.current += Math.min(delta, 0.1)
    const progress = reducedMotion ? 1 : THREE.MathUtils.clamp((revealTime.current - 0.55) / 3, 0, 1)
    const eased = progress * progress * (3 - 2 * progress)
    camera.position.lerpVectors(startPosition.current, endPosition.current, eased)
    controls.current.target.lerpVectors(startTarget.current, endTarget.current, eased)
    controls.current.update()
    if (progress === 1) {
      revealReported.current = true
      onRevealComplete()
    }
  })

  return <>
    <color attach="background" args={['#101b38']} />
    <Splat onReady={handleSplatReady} onError={onError} />
    <SkyHaze />
    <SkyStars />
    <Snowfall />
    <TreeLights />
    <directionalLight position={[3, 8, 5]} intensity={0.8} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-near={0.5} shadow-camera-far={20} shadow-bias={-0.0005} shadow-normalBias={0.02} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.655, 1.5]} receiveShadow>
      <planeGeometry args={[10, 8]} />
      <shadowMaterial transparent opacity={0.5} depthWrite={false} />
    </mesh>
    <TreeErrorBoundary onError={onError}><Suspense fallback={null}><ReplacementTree onReady={handleTreeReady} /><TreeGifts onReady={handleGiftsReady} selection={selection} canSelect={phase === 'explore' && !selection} onSelect={onSelectGift} onStage={onGiftStage} onReturned={onGiftReturned} /></Suspense></TreeErrorBoundary>
    <OrbitControls
      ref={controls}
      makeDefault
      target={openingTarget}
      enabled={phase === 'explore' && !selection}
      enableDamping
      dampingFactor={0.06}
      enablePan={false}
      minDistance={8}
      maxDistance={14}
      minPolarAngle={1.1}
      maxPolarAngle={1.55}
      minAzimuthAngle={-0.6}
      maxAzimuthAngle={0.6}
    />
  </>
}

export default function ChristmasScene(props: Props) {
  const [supported, setSupported] = useState<boolean | null>(null)
  useEffect(() => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    setSupported(Boolean(context))
    if (!context) props.onUnsupported()
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [props.onUnsupported])

  if (!supported) return null
  return <Canvas shadows camera={{ position: openingPosition, fov: 48, near: 0.05, far: 200 }} gl={{ antialias: false }} onCreated={({ gl }) => { gl.localClippingEnabled = true }} dpr={[1, 1.5]}><SceneContent {...props} /></Canvas>
}
