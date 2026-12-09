'use client'

import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { Suspense, useEffect, useRef, useState, type ComponentRef } from 'react'
import { SkyStars } from './sky-stars'
import { Snowfall } from './snowfall'
import { SkyHaze } from './sky-haze'

const initialPosition: [number, number, number] = [0, 4.5, 11]
const initialTarget: [number, number, number] = [0.1, 3.6, 0.04]

type Props = {
  reset: number
  onProgress: (loaded: number, total: number) => void
  onReady: () => void
  onError: () => void
  onUnsupported: () => void
}

function Splat({ onProgress, onReady, onError }: Pick<Props, 'onProgress' | 'onReady' | 'onError'>) {
  const { gl } = useThree()
  const [objects, setObjects] = useState<{ spark: SparkRenderer; splat: SplatMesh } | null>(null)

  useEffect(() => {
    let active = true
    let spark: SparkRenderer | undefined
    let splat: SplatMesh | undefined
    try {
      spark = new SparkRenderer({ renderer: gl, blurAmount: 0.6, focalDistance: 15, apertureAngle: 0.015 })
      splat = new SplatMesh({
        url: '/hoorsa-scene-without-tree.spz?v=glow-removed-2',
        raycastable: false,
        onProgress: event => { if (active) onProgress(event.loaded, event.total) },
      })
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
  }, [gl, onProgress, onReady, onError])

  return objects ? <><primitive object={objects.spark} /><primitive object={objects.splat} /></> : null
}

function ReplacementTree() {
  const { scene } = useGLTF('/replacement-tree.glb')
  return <primitive object={scene} position={[0, 0.66, 0]} scale={3.22} />
}

function SceneContent({ reset, onProgress, onReady, onError }: Props) {
  const { camera } = useThree()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  useEffect(() => {
    if (!reset || !controls.current) return
    camera.position.set(...initialPosition)
    controls.current.target.set(...initialTarget)
    controls.current.update()
  }, [camera, reset])

  return <>
    <color attach="background" args={['#101b38']} />
    <Splat key="without-tree-or-glow-2" onProgress={onProgress} onReady={onReady} onError={onError} />
    <SkyHaze />
    <SkyStars />
    <Snowfall />
    <Suspense fallback={null}><ReplacementTree /></Suspense>
    <OrbitControls
      ref={controls}
      makeDefault
      target={initialTarget}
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

  if (supported === null) return null
  if (!supported) return <div className="graphics-message" role="alert">This scene needs WebGL 2. Try a browser or device with graphics acceleration enabled.</div>
  return <Canvas camera={{ position: initialPosition, fov: 48, near: 0.05, far: 200 }} gl={{ antialias: false }} dpr={[1, 1.5]}><SceneContent {...props} /></Canvas>
}
