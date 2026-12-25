import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { createEffects } from '../scene/effects.js'

export default function PortfolioEffects({onError,renderedRef}){
  const {gl,scene,camera,size}=useThree(),effectsRef=useRef(null),sizeRef=useRef({w:0,h:0,dpr:0})
  useEffect(()=>{
    let effects
    try{effects=createEffects(gl,scene,camera);effectsRef.current=effects}
    catch(error){console.warn('Postprocessor unavailable; using direct ACES render.',error)}
    return ()=>{if(effectsRef.current===effects)effects?.dispose();effectsRef.current=null}
  },[gl,scene,camera])
  useFrame((_,dt)=>{
    try{
      if(!effectsRef.current){gl.render(scene,camera);renderedRef?.current?.();return}
      try{
        const dpr=gl.getPixelRatio(),s=sizeRef.current
        if(s.w!==size.width||s.h!==size.height||s.dpr!==dpr){
          effectsRef.current.resize(size.width,size.height)
          sizeRef.current={w:size.width,h:size.height,dpr}
        }
        effectsRef.current.render(dt)
      }catch(error){
        console.warn('Cinematic effects unavailable; switching to direct render.',error)
        effectsRef.current?.dispose();effectsRef.current=null;gl.render(scene,camera)
      }
      renderedRef?.current?.()
    }catch(error){onError(error)}
  },1)
  return null
}
