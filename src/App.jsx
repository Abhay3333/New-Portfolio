import { useCallback, useEffect, useRef, useState } from 'react'
import { Vector2 } from 'three'
import SceneCanvas from './components/SceneCanvas.jsx'
import Hud from './components/Hud'
import Drawer from './components/Drawer'
import PosterZoom from './components/PosterZoom.jsx'
import FrontierEntry from './components/FrontierEntry.jsx'
import { setMuted, unlockAudio, startDesertWind, stopDesertWind } from './audio/sounds'
import { getSceneMode, fireScene, resetToOverview } from './scene/portfolioControls.js'

export default function App(){
  const api=useRef(null),pointer=useRef(new Vector2()),reticle=useRef(null),stage=useRef(null)
  const entryRef=useRef('waiting')
  const [entryPhase,setEntryPhase]=useState('waiting')
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[sceneError,setSceneError]=useState(''),[muted,setSoundMuted]=useState(false)
  const [game,setGame]=useState({phase:'idle',misses:0,assist:false,message:''})
  const [tab,setTab]=useState('overview'),[drawerOpen,setDrawerOpen]=useState(false),[selectedId,setSelectedId]=useState(null),[hovered,setHovered]=useState(null)
  const active=game.phase==='flight'||game.phase==='reload'
  const mode=getSceneMode(tab,drawerOpen,selectedId)
  const onLoading=useCallback(()=>{setReady(false);setFailed(false);setSceneError('');setHovered(null);setGame({phase:'idle',misses:0,assist:false,message:''})},[])
  const onReady=useCallback(()=>{setReady(true);setFailed(false);setSceneError('')},[])
  const onError=useCallback(error=>{setReady(false);setFailed(true);setSceneError(error?.message||String(error||'WebGL initialization failed'))},[])
  const onPosterHover=useCallback((id,image)=>setHovered(id&&image?{id,image}:null),[])
  const beginEntry=useCallback(()=>{
    if(entryRef.current!=='waiting')return
    entryRef.current='opening';setEntryPhase('opening');pointer.current.set(0,0)
    api.current?.enterFrontier()
  },[])
  const finishEntry=useCallback(()=>{
    entryRef.current='entered';setEntryPhase('entered')
  },[])
  useEffect(()=>()=>stopDesertWind(),[])
  useEffect(()=>{if(entryPhase==='entered')stage.current?.focus({preventScroll:true})},[entryPhase])
  const onDownload=useCallback(()=>{
    const a=document.createElement('a')
    a.href=import.meta.env.BASE_URL+'resume.pdf';a.download='Abhay_Upadhaya_Software_Engineer-Resume.pdf'
    document.body.appendChild(a);a.click();a.remove()
  },[])

  useEffect(()=>{
    if(!ready)return
    api.current?.focusPoster(selectedId)
    api.current?.setMode(mode)
  },[ready,mode,selectedId])

  function aim(e){
    const rect=e.currentTarget.getBoundingClientRect()
    const x=Math.min(rect.width,Math.max(0,e.clientX-rect.left)),y=Math.min(rect.height,Math.max(0,e.clientY-rect.top))
    pointer.current.set(x/rect.width*2-1,1-y/rect.height*2)
    api.current?.setHoverEnabled(e.pointerType!=='touch')
    if(reticle.current){reticle.current.style.left=x+'px';reticle.current.style.top=y+'px'}
  }

  function openProject(id){
    api.current?.cancel();api.current?.focusPoster(id)
    setSelectedId(id);setTab('bounties');setDrawerOpen(true)
  }
  function interact(e){
    if(e.button!==0&&e.pointerType!=='touch')return
    aim(e)
    fireScene(api.current,mode,unlockAudio,openProject)
  }
  function onTab(next){
    if(next==='resume'){
      setTab(next);setDrawerOpen(false);setSelectedId(null);setHovered(null)
      if(failed){onDownload();return}
      pointer.current.set(0,0)
      if(reticle.current){reticle.current.style.left='50%';reticle.current.style.top='50%'}
      unlockAudio();api.current?.start();stage.current?.focus({preventScroll:true});return
    }
    api.current?.cancel()
    setSelectedId(null);setTab(next);setDrawerOpen(next!=='overview')
  }
  function closeDrawer(){
    const next=resetToOverview(api.current)
    setTab(next.tab);setDrawerOpen(next.drawerOpen);setSelectedId(next.selectedId);setHovered(null)
    stage.current?.focus({preventScroll:true})
  }
  function backToBounties(){setSelectedId(null);api.current?.focusPoster(null)}
  function toggleSound(){setMuted(!muted);setSoundMuted(!muted);if(muted){unlockAudio().then(ctx=>{if(ctx)startDesertWind()})}}
  return <main className={'portfolio '+(drawerOpen?'drawer-open':'')}>
    <div className="portfolio-world" inert={entryPhase!=='entered'}>
    <div ref={stage} className={'stage '+(tab==='resume'&&active?'aim-mode':hovered&&!selectedId?'poster-hover':'')} onPointerEnter={aim} onPointerMove={aim} onPointerLeave={()=>{api.current?.setHoverEnabled(false);setHovered(null)}} onPointerDown={interact}
      onKeyDown={e=>{if(e.code==='Space'&&mode!=='panel'){e.preventDefault();fireScene(api.current,mode,unlockAudio,openProject)}if(e.code==='Escape'){closeDrawer()}}}
      tabIndex={0} aria-label="First-person canyon scene">
      <SceneCanvas apiRef={api} pointerRef={pointer} entryRef={entryRef} onReady={onReady} onLoading={onLoading} onState={setGame} onDownload={onDownload} onError={onError} onPosterHover={onPosterHover}/>
      <div className="cinematic-grade" aria-hidden="true"/>
      {ready&&!selectedId&&hovered&&(tab==='overview'||tab==='bounties')&&<PosterZoom key={hovered.id} poster={hovered}/>}
      <div ref={reticle} className={'reticle '+(tab==='resume'&&active?'visible':'')+(game.assist?' assisted':'')} aria-hidden="true"><i/><i/><i/><i/><b/></div>
      {!ready&&!failed&&<div className="loading-state"><span/> Opening the frontier…</div>}
      {failed&&<div className="loading-state scene-error" role="alert">3D rendering could not start.<small>{sceneError}</small><span className="error-hint">You can still explore the portfolio using the tabs.</span></div>}
    </div>
    <Hud tab={tab} game={game} ready={ready} failed={failed} muted={muted} drawerOpen={drawerOpen} onTab={onTab} onAssist={()=>api.current?.setAssist()} onMute={toggleSound}/>
    <Drawer tab={tab} open={drawerOpen} selectedId={selectedId} onClose={closeDrawer} onProject={openProject} onBack={backToBounties}/>
    </div>
    {entryPhase!=='entered'&&<FrontierEntry ready={ready} failed={failed} opening={entryPhase==='opening'} onBegin={beginEntry} onReveal={finishEntry}/>}
  </main>
}
