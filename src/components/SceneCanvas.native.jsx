import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { createPortfolioScene } from '../scene/createPortfolioScene'
import { createEffects } from '../scene/effects.js'
import { createSceneLoadBatch, warmSceneShaders } from '../scene/entrySequence.js'

export default function SceneCanvas({apiRef,pointerRef,onReady,onState,onDownload,onError,onPosterHover,entryRef}) {
  const host=useRef(null)
  useEffect(()=>{
    const node=host.current
    const batch=createSceneLoadBatch()
    let renderer, runtime, effects, frame, observer, stopped=false
    let shaderReady=false,frameReady=false,announced=false
    const announce=()=>{if(!stopped&&!announced&&shaderReady&&frameReady){announced=true;onReady()}}
    const initialize=()=>{try{
      renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})
      renderer.setPixelRatio(Math.max(1,Math.min(window.devicePixelRatio||1,2)))
      renderer.domElement.className='scene-canvas'
      renderer.domElement.setAttribute('aria-hidden','true')
      node.appendChild(renderer.domElement)
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,1,.035,400)
      runtime=createPortfolioScene({scene,camera,renderer,onState,onDownload,pointer:pointerRef.current,onPosterHover,awaitEntry:entryRef.current!=='entered',onPrepared:batch.finish})
      if(entryRef.current==='opening')runtime.enterFrontier()
      apiRef.current=runtime;try{effects=createEffects(renderer,scene,camera)}catch(error){console.warn("Postprocessing unavailable",error)}
      const resize=()=>{
        const w=Math.max(node.clientWidth,1),h=Math.max(node.clientHeight,1)
        renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();try{effects?.resize(w,h)}catch(error){console.warn("Postprocessing resize failed",error);effects?.dispose();effects=null}
      }
      observer=new ResizeObserver(resize);observer.observe(node);resize()
      warmSceneShaders(renderer,scene,camera).then(()=>{if(!stopped){shaderReady=true;batch.finish('shaders');announce()}})
      let previous=performance.now(),sampleStart=previous,samples=0
      const animate=(now)=>{
        if(stopped)return
        const dt=(now-previous)/1000;previous=now
        try {
          runtime.update(dt)
          if(effects){
            try{effects.render(dt)}catch(error){console.warn("Postprocessing failed; using direct render",error);effects.dispose();effects=null;renderer.render(scene,camera)}
          }else renderer.render(scene,camera)
        }catch(error){stopped=true;batch.close();onError(error);return}
        if(!frameReady){frameReady=true;batch.finish('first-frame');announce()}
        samples++
        if(now-sampleStart>=2400){
          const fps=samples*1000/(now-sampleStart)
          if(fps<50&&renderer.getPixelRatio()>1){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()-.25));resize()}
          sampleStart=now;samples=0
        }
        frame=requestAnimationFrame(animate)
      }
      frame=requestAnimationFrame(animate)
    }catch(error){
      batch.close()
      console.error('Frontier initialization failed',error)
      onError(error)
    }}
    let startFrame=requestAnimationFrame(()=>{startFrame=requestAnimationFrame(initialize)})
    return ()=>{
      stopped=true;batch.close();cancelAnimationFrame(startFrame);cancelAnimationFrame(frame);observer?.disconnect();apiRef.current=null
      effects?.dispose();runtime?.dispose();renderer?.dispose();renderer?.domElement.remove()
    }
  },[apiRef,pointerRef,onReady,onState,onDownload,onError,onPosterHover,entryRef])
  return <div className="canvas-host" ref={host}/>
}


