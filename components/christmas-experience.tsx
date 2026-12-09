'use client'

import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { MousePointer2, RotateCcw, Sparkles } from 'lucide-react'

const ChristmasScene = dynamic(() => import('./christmas-scene'), { ssr: false, loading: () => <div className="scene-loading">Preparing your little world...</div> })

export default function ChristmasExperience() {
  const [reset, setReset] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)
  const [splatError, setSplatError] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const handleProgress = useCallback((loaded: number, total: number) => {
    if (total > 0) setProgress(Math.min(100, Math.round(loaded / total * 100)))
  }, [])
  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback(() => setSplatError(true), [])
  const handleUnsupported = useCallback(() => setUnsupported(true), [])
  const retry = () => { setSplatError(false); setReady(false); setProgress(null); setAttempt(n => n + 1) }

  return <main className="experience">
    <div className="scene-wrap"><ChristmasScene key={attempt} reset={reset} onProgress={handleProgress} onReady={handleReady} onError={handleError} onUnsupported={handleUnsupported} /></div>
    <div className="scene-shade" aria-hidden="true" />
    <header className="topbar"><div className="wordmark"><span className="wordmark-star">✳</span><span>HOORSA<span className="wordmark-sub"> A LITTLE WORLD FOR YOU</span></span></div><span className="topbar-right"><span className="status-dot" /> A CHRISTMAS STORY</span></header>
    <section className="intro" aria-label="Welcome"><p className="eyebrow"><Sparkles size={14} /> MADE WITH WONDER, FOR HOORSA</p><h1>A little Christmas<br /><em>magic.</em></h1><p className="intro-copy">A starry night, a tree full of treasures, and a little world made just for you.</p></section>
    {!ready && !splatError && !unsupported && <div className="loading-pill" role="status"><span className="status-dot" />{progress === null ? 'Downloading the SPZ scene...' : progress < 100 ? `Downloading the SPZ scene... ${progress}%` : 'Preparing the SPZ scene...'}</div>}
    {splatError && <div className="error-pill" role="alert">The SPZ scene could not load. <button onClick={retry}>Try again</button></div>}
    <div className="bottom-bar"><div className="instruction"><MousePointer2 size={16} /><span>DRAG TO ORBIT <span className="separator"> / </span> SCROLL TO ZOOM <span className="separator"> / </span> RIGHT-DRAG TO PAN</span></div><div className="bottom-actions"><button onClick={() => setReset(n => n + 1)} aria-label="Reset camera" title="Reset view"><RotateCcw size={17} /></button></div></div>
    <div className="corner-note"><span>✳</span> A WORLD OF LITTLE WONDERS <span>✳</span></div>
  </main>
}
