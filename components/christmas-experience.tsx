'use client'

import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { ArrowLeft, RotateCcw, Sparkle, Sparkles } from 'lucide-react'
import type { GiftSelection, GiftStage } from './tree-gifts'

const ChristmasScene = dynamic(() => import('./christmas-scene'), { ssr: false })

type Phase = 'waiting' | 'revealing' | 'explore'

const snowflakes = Array.from({ length: 55 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  delay: `${-((i * 17) % 90) / 10}s`,
  duration: `${6 + (i % 7)}s`,
  size: `${2 + (i % 4)}px`,
}))

export default function ChristmasExperience() {
  const [reset, setReset] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const [phase, setPhase] = useState<Phase>('waiting')
  const [selection, setSelection] = useState<GiftSelection>(null)
  const selectGift = useCallback((index: number) => setSelection(current => current ?? { index, stage: 'flying' }), [])
  const setGiftStage = useCallback((stage: GiftStage) => setSelection(current => current ? { ...current, stage } : null), [])
  const returnGift = useCallback(() => setSelection(null), [])
  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback(() => setError(true), [])
  const handleUnsupported = useCallback(() => setUnsupported(true), [])
  const handleRevealComplete = useCallback(() => setPhase('explore'), [])
  const retry = () => {
    setError(false)
    setReady(false)
    setAttempt(n => n + 1)
  }

  return <main className="experience">
    <div className="scene-wrap" aria-label="A snowy Christmas world">
      <ChristmasScene key={attempt} reset={reset} phase={phase} onReady={handleReady} onError={handleError} onUnsupported={handleUnsupported} onRevealComplete={handleRevealComplete} selection={selection} onSelectGift={selectGift} onGiftStage={setGiftStage} onGiftReturned={returnGift} />
    </div>
    {phase === 'explore' && !selection && <>
      <button className="reset-camera" onClick={() => setReset(n => n + 1)} aria-label="Reset camera" title="Reset camera"><RotateCcw size={18} /></button>
      <nav className="gift-keyboard" aria-label="Choose a gift">{['Red present', 'Gift sack', 'Starry present', 'Polka dot present'].map((name, index) => <button key={name} onClick={() => selectGift(index)}>{name}</button>)}</nav>
    </>}
    {selection && <div className="gift-shade" aria-hidden="true" />}
    {selection && (selection.stage === 'focused' || selection.stage === 'opened') && <section className="gift-controls" role="dialog" aria-label={selection.stage === 'opened' ? 'Your gift' : 'Open your gift'}>
      {selection.stage === 'opened' ? <><p className="gift-kicker">A LITTLE SOMETHING FOR YOU</p><h2>Test gift</h2><button className="gift-button gift-button-secondary" autoFocus onClick={() => setGiftStage('returning')}><ArrowLeft size={16} aria-hidden="true" /> back to the tree</button></> : <div className="gift-actions"><button className="gift-button gift-button-primary" autoFocus onClick={() => setGiftStage('opening')}><Sparkles size={17} aria-hidden="true" /> open gift</button><button className="gift-button gift-button-secondary" onClick={() => setGiftStage('returning')}><ArrowLeft size={16} aria-hidden="true" /> back to the tree</button></div>}
    </section>}
    {phase === 'waiting' && <section className="welcome-screen" aria-label="Welcome">
      <div className="welcome-snow" aria-hidden="true">{snowflakes.map((flake, i) => <span key={i} style={{ left: flake.left, animationDelay: flake.delay, animationDuration: flake.duration, width: flake.size, height: flake.size }} />)}</div>
      <div className="welcome-content">
        <div className="welcome-ornament" aria-hidden="true"><Sparkle size={24} strokeWidth={1.25} /></div>
        <h1>Hiiii :D</h1>
        <p className="welcome-message">Your christmas gimft(s) are ready baby !</p>
        <div className="welcome-action" aria-live="polite">
          {unsupported ? <p className="welcome-status" role="alert">This little world needs WebGL 2. Try a browser or device with graphics acceleration enabled.</p>
            : error ? <><p className="welcome-status" role="alert">The little world couldn&apos;t load.</p><button className="enter-button" onClick={retry}>try again</button></>
              : ready ? <button className="enter-button" onClick={() => setPhase('revealing')}>lems go hehe <span aria-hidden="true">↗</span></button>
                : <div className="loading-indicator" role="status"><span className="loading-dots" aria-hidden="true"><i /><i /><i /></span><span>getting everything ready</span></div>}
        </div>
      </div>
    </section>}
    {phase === 'revealing' && <div className="snow-reveal" aria-hidden="true"><div className="reveal-snow">{snowflakes.map((flake, i) => <span key={i} style={{ left: flake.left, animationDelay: flake.delay, animationDuration: flake.duration, width: flake.size, height: flake.size }} />)}</div></div>}
  </main>
}
