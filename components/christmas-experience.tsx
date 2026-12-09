'use client'

import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, MousePointer2, RotateCcw, Sparkles, X } from 'lucide-react'

const ChristmasScene = dynamic(() => import('./christmas-scene'), { ssr: false, loading: () => <div className="scene-loading">Preparing your little world...</div> })

export const ornaments = ['Bauble', 'Crescent Moon', 'Star', 'Armillary Sphere', 'Ribbon Bow', 'Castle Cloche', 'Spider', 'Wizard', 'Black Cat', 'Ghost', 'Astronaut', 'Snowy Owl', 'Ringed Planet', 'Rose Globe', 'Snowflake', 'Gift Box', 'North Star', 'Potion Bottle']

export default function ChristmasExperience() {
  const [selected, setSelected] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [reset, setReset] = useState(0)
  const [ready, setReady] = useState(false)
  const [splatError, setSplatError] = useState(false)
  const choose = (name: string) => { setSelected(name); setOpen(false) }
  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback(() => { setSplatError(true); setReady(true) }, [])

  return <main className="experience">
    <div className="scene-wrap"><ChristmasScene selected={selected} onSelect={choose} fallback={fallback || splatError} reset={reset} onReady={handleReady} onError={handleError} /></div>
    <div className="scene-shade" aria-hidden="true" />
    <header className="topbar"><div className="wordmark"><span className="wordmark-star">✳</span><span>HOORSA<span className="wordmark-sub"> A LITTLE WORLD FOR YOU</span></span></div><span className="topbar-right"><span className="status-dot" /> A CHRISTMAS STORY</span></header>
    <section className="intro" aria-label="Welcome"><p className="eyebrow"><Sparkles size={14} /> MADE WITH WONDER, FOR HOORSA</p><h1>A little Christmas<br /><em>magic.</em></h1><p className="intro-copy">A starry night, a tree full of treasures, and a little world made just for you.</p><button className="explore-button" onClick={() => setOpen(true)}>Explore the ornaments <ArrowUpRight size={17} /></button></section>
    {!ready && <div className="loading-pill"><span className="status-dot" /> Bringing the magic to life...</div>}
    {splatError && <div className="error-pill">The painted layer could not load. Showing the 3D model instead.</div>}
    <div className="bottom-bar"><div className="instruction"><MousePointer2 size={16} /><span>DRAG TO EXPLORE <span className="separator"> / </span> SCROLL TO ZOOM</span></div><div className="bottom-actions"><button onClick={() => { setSelected(null); setReset(n => n + 1) }} aria-label="Reset camera" title="Reset view"><RotateCcw size={17} /></button><button className="view-toggle" onClick={() => setFallback(!fallback)} disabled={splatError}>{fallback ? 'PAINTED VIEW' : 'MESH VIEW'} <ChevronDown size={14} /></button></div></div>
    <div className="corner-note"><span>✳</span> A WORLD OF LITTLE WONDERS <span>✳</span></div>
    {selected && <aside className="memory-card" aria-live="polite"><button className="close-card" onClick={() => setSelected(null)} aria-label="Close ornament card"><X size={17} /></button><p className="eyebrow">A LITTLE TREASURE FOR YOU</p><div className="card-sparkle">✳</div><h2>{selected}</h2><p>One of the little wonders waiting for you in this Christmas world.</p><button className="card-link" onClick={() => setOpen(true)}>Discover another <ArrowUpRight size={15}/></button></aside>}
    {open && <div className="drawer-overlay" onClick={() => setOpen(false)}><aside className="drawer" role="dialog" aria-modal="true" aria-label="Explore ornaments" onClick={e => e.stopPropagation()}><div className="drawer-top"><span className="eyebrow">THE TREE OF LITTLE WONDERS</span><button onClick={() => setOpen(false)} aria-label="Close ornaments"><X size={20}/></button></div><h2>Find a little<br /><em>magic.</em></h2><p>Choose an ornament to find it on the tree.</p><div className="ornament-list">{ornaments.map((name, index) => <button key={name} onClick={() => choose(name)}><span className="ornament-index">{String(index + 1).padStart(2, '0')}</span><span>{name}</span><ArrowDownLeft size={15}/></button>)}</div><div className="drawer-foot">MADE FOR HOORSA <span>✳</span> WITH LOVE</div></aside></div>}
  </main>
}
