import { Component, Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, PerformanceMonitor, Sky } from '@react-three/drei'
import { createPortfolioScene } from '../scene/createPortfolioScene'
import PortfolioEffects from './PortfolioEffects.native.jsx'
import { frontierLighting as lighting } from '../scene/lighting.js'
import { createSceneLoadBatch, warmSceneShaders } from '../scene/entrySequence.js'

class EnvironmentBoundary extends Component {
  constructor(props){super(props);this.state={failed:false}}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error){console.warn('Sunset HDRI unavailable; retaining procedural sunset IBL.',error)}
  render(){return this.state.failed?null:this.props.children}
}

function FrontierRuntime({apiRef,pointerRef,onReady,onState,onDownload,onError,onPosterHover,entryRef,renderedRef}){
  const {scene,camera,gl}=useThree()
  const runtime=useRef(null)
  useEffect(()=>{
    const batch=createSceneLoadBatch()
    let disposed=false,shaderReady=false,frameReady=false,announced=false,world
    const announce=()=>{if(!disposed&&!announced&&frameReady&&shaderReady){announced=true;onReady()}}
    const initialize=()=>{try {
      world=createPortfolioScene({scene,camera,renderer:gl,onState,onDownload,pointer:pointerRef.current,onPosterHover,externalSky:true,awaitEntry:entryRef.current!=='entered',onPrepared:batch.finish})
      runtime.current=world;apiRef.current=world
      if(entryRef.current==='opening')world.enterFrontier()
      renderedRef.current=()=>{if(!disposed&&!frameReady){frameReady=true;batch.finish('first-frame');announce()}}
      warmSceneShaders(gl,scene,camera).then(()=>{if(!disposed){shaderReady=true;batch.finish('shaders');announce()}})
    }catch(error){batch.close();console.error('Frontier initialization failed',error);onError(error)}}
    // Give the independent DOM loader a paint before synchronous canvas maps and geometry work.
    let startFrame=requestAnimationFrame(()=>{startFrame=requestAnimationFrame(initialize)})
    return ()=>{disposed=true;cancelAnimationFrame(startFrame);batch.close();world?.dispose();runtime.current=null;apiRef.current=null;renderedRef.current=null}
  },[scene,camera,gl,apiRef,pointerRef,onReady,onState,onDownload,onError,onPosterHover,entryRef,renderedRef])
  useFrame((_,dt)=>{
    try{runtime.current?.update(dt)}catch(error){runtime.current=null;apiRef.current=null;onError(error)}
  })
  return null
}

export default function SceneCanvas(props){
  const adjustDpr=useRef(null)
  const renderedRef=useRef(null)
  return <div className="canvas-host">
    <Canvas dpr={[1,2]} shadows gl={{antialias:true,powerPreference:'high-performance'}} camera={{fov:53,near:.035,far:400,position:[0,2.56,7]}}
      onCreated={({gl,setDpr})=>{adjustDpr.current=direction=>{const max=Math.max(1,Math.min(2,window.devicePixelRatio||1));const next=Math.max(1,Math.min(max,gl.getPixelRatio()+direction*.25));if(Math.abs(next-gl.getPixelRatio())>.01)setDpr(next)}}}
      fallback={<span>Canvas is not supported by this browser.</span>}>
      <PerformanceMonitor bounds={refresh=>refresh>100?[57,90]:[50,59]} onDecline={()=>adjustDpr.current?.(-1)} onIncline={()=>adjustDpr.current?.(1)} />

      <FrontierRuntime {...props} renderedRef={renderedRef}/>
      <Sky distance={320} sunPosition={lighting.sunPosition} turbidity={lighting.turbidity} rayleigh={lighting.rayleigh} mieCoefficient={lighting.mieCoefficient} mieDirectionalG={lighting.mieDirectionalG}/>
      <EnvironmentBoundary><Suspense fallback={null}>
        <Environment preset="sunset" background={false} environmentIntensity={lighting.environmentIntensity}/>
      </Suspense></EnvironmentBoundary>
      <PortfolioEffects onError={props.onError} renderedRef={renderedRef}/>
    </Canvas>
  </div>
}
