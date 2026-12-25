import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { ENTRY_REVEAL_MS, ENTRY_TOTAL_CHAMBERS, getEntryProgress } from '../scene/entrySequence.js'
import { unlockAudio, isAudioRunning, loadingChamberClick, loadingReadyClick, hammerClick, doorCreak, startDesertWind } from '../audio/sounds.js'
import './FrontierEntry.css'

const statuses=[
  'Polishing the blued steel...',
  'Nailing up Wanted posters...',
  'Checking the wind across Red Rock Canyon...',
  'Loading backend bounties...',
  'Warming the porch lanterns...',
  'Readyin\' the frontier...',
]
const initial={shown:0,chambers:0,canEnter:false,complete:false,timedOut:false,failed:false,statusIndex:0}

function Door({side}){
  return <div className={`entry-door entry-door--${side}`} aria-hidden="true">
    <div className="entry-door-rim"/>
    <div className="entry-door-crossbeam top"/>
    <div className="entry-door-crossbeam bottom"/>
    <div className="entry-hinge top"><i/><i/><i/></div>
    <div className="entry-hinge bottom"><i/><i/><i/></div>
    <div className="entry-door-pull"/>
  </div>
}

function Cylinder({shown,chambers}){
  return <div className="entry-cylinder-housing" role="progressbar" aria-label="Frontier loading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-valuetext={`${shown}% — ${chambers} of six chambers loaded`}>
    <div className="entry-cylinder" style={{'--cylinder-turn':`${shown*3.6}deg`}} aria-hidden="true">
      {Array.from({length:ENTRY_TOTAL_CHAMBERS},(_,index)=>{
        const angle=index*Math.PI/3-Math.PI/2
        return <div key={index} className={`entry-chamber${index<chambers?' loaded':''}`} style={{left:`${50+Math.cos(angle)*30.5}%`,top:`${50+Math.sin(angle)*30.5}%`}}>
          <div className="entry-cartridge"><i/></div>
        </div>
      })}
      <div className="entry-cylinder-axle"/>
    </div>
    <div className="entry-cylinder-hub" aria-hidden="true"><b>{shown}<small>%</small></b></div>
  </div>
}

export default function FrontierEntry({ready,failed,opening,onBegin,onReveal}){
  const {progress,active}=useProgress()
  const [view,setView]=useState(initial),[audioReady,setAudioReady]=useState(false)
  const startedAt=useRef(null),lastFrame=useRef(null),lastChambers=useRef(0),cocked=useRef(false),entered=useRef(false),enterButton=useRef(null),dialogRef=useRef(null)

  useEffect(()=>{
    // Play automatically only if the browser already allows this site to use audio.
    // Otherwise the first tap/key press on the loading overlay unlocks it.
    let active=true
    dialogRef.current?.focus({preventScroll:true})
    unlockAudio().then(ctx=>{if(active&&ctx)setAudioReady(true)})
    return ()=>{active=false}
  },[])

  useEffect(()=>{
    if(opening)return
    if(startedAt.current===null)startedAt.current=performance.now()
    let frame
    const tick=now=>{
      const elapsed=now-startedAt.current
      // Even after a long GPU task, don't snap six cartridges in at once.
      const maxAdvance=Math.max(1,Math.min(8,Math.ceil((now-(lastFrame.current??now))/25)))
      lastFrame.current=now
      setView(previous=>{
        const next={...getEntryProgress({elapsed,progress,ready,active,failed,previous:previous.shown,maxAdvance}),statusIndex:Math.floor(elapsed/925)%statuses.length}
        next.canEnter=previous.canEnter||next.canEnter
        return Object.keys(next).every(key=>next[key]===previous[key])?previous:next
      })
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[progress,active,ready,failed,opening])

  useEffect(()=>{
    const added=Math.max(0,view.chambers-lastChambers.current)
    lastChambers.current=view.chambers
    if(!isAudioRunning())return
    // The brass contacts the seat around 70% into the 280ms CSS drop.
    // Use separate, slightly staggered cues if a frame crosses multiple milestones.
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const impactDelay=reduced?0:.17
    for(let i=0;i<added;i++)loadingChamberClick(impactDelay+i*.085)
    if(view.complete&&view.chambers===ENTRY_TOTAL_CHAMBERS&&!cocked.current){
      cocked.current=true;loadingReadyClick(added?impactDelay+(added-1)*.085+.18:0)
    }
  },[view.chambers,view.complete,audioReady])

  useEffect(()=>{if(view.canEnter&&!opening)enterButton.current?.focus({preventScroll:true})},[view.canEnter,opening])
  useEffect(()=>{
    if(!opening)return
    const timer=window.setTimeout(onReveal,ENTRY_REVEAL_MS)
    return ()=>window.clearTimeout(timer)
  },[opening,onReveal])

  function activateLoadingSound(){
    if(view.canEnter||opening)return
    if(isAudioRunning()){setAudioReady(true);return}
    unlockAudio().then(ctx=>{if(ctx&&!entered.current)setAudioReady(true)})
  }
  function enter(){
    if(!view.canEnter||entered.current)return
    entered.current=true
    // Resume the AudioContext directly inside the click/keyboard gesture.
    unlockAudio().then(ctx=>{
      if(!ctx)return
      if(!cocked.current){hammerClick();cocked.current=true}
      doorCreak();startDesertWind()
    })
    onBegin()
  }

  const status=failed?'3D is unavailable. The portfolio is still open.':view.complete&&view.shown===100?'All six chambers ready.':view.canEnter?view.complete?'The frontier is ready.':'The trail is open. Remaining assets can finish in the background.':statuses[view.statusIndex]

  return <section ref={dialogRef} tabIndex={-1} className={`frontier-entry${opening?' is-opening':''}`} role="dialog" aria-modal="true" aria-labelledby="entry-title" onPointerDown={activateLoadingSound} onKeyDown={event=>{if(!view.canEnter&&(event.key==='Enter'||event.key===' ')){event.preventDefault();activateLoadingSound()}}}>
    <div className="entry-backdrop" aria-hidden="true"><div className="entry-lantern-glow"/><div className="entry-frame"/></div>
    <div className="entry-door-stage"><Door side="left"/><Door side="right"/></div>
    <div className="entry-console">
      <div className="entry-brand"><span/> FRONTIER PORTFOLIO <span/></div>
      <h1 id="entry-title">Abhay Upadhaya</h1>
      <Cylinder shown={view.shown} chambers={view.chambers}/>
      <div className="entry-chambers" aria-hidden="true">{view.chambers} / 6 CHAMBERS LOADED</div>
      <div className="entry-status" role="status" aria-live="polite">{status}</div>
      <div className="entry-actions">
        {view.canEnter&&<button ref={enterButton} type="button" className="entry-enter" onClick={enter} disabled={opening}>STEP ONTO THE PORCH <span aria-hidden="true">›</span></button>}
        {!view.canEnter&&!audioReady&&<span className="entry-sound-hint">Tap anywhere for loading sound</span>}
      </div>
    </div>
  </section>
}
