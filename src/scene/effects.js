import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js'

export function createEffects(renderer,scene,camera){
  const s=renderer.getSize(new THREE.Vector2())
  const target=new THREE.WebGLRenderTarget(Math.max(1,s.x),Math.max(1,s.y),{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false})
  const maxSamples=renderer.capabilities?.maxSamples||0
  const selectSamples=(w,h)=>Math.min(maxSamples, w*h<=2400000?4:w*h<=4200000?2:0)
  target.samples=selectSamples(s.x*renderer.getPixelRatio(),s.y*renderer.getPixelRatio())
  const composer=new EffectComposer(renderer,target)
  const render=new RenderPass(scene,camera)
  // Full-screen HDR bloom spreads bright sky across the scene, and DOF can
  // soften the readable boards. Keep the local muzzle flash instead.
  const vignette=new ShaderPass(VignetteShader)
  // The stock shader mixes toward (1 - darkness), not toward black by
  // default. Darkness=1 guarantees it never washes out shadow detail.
  vignette.uniforms.offset.value=.60;vignette.uniforms.darkness.value=1
  vignette.material.depthTest=false;vignette.material.depthWrite=false
  const output=new OutputPass()
  const passes=[render,vignette,output]
  for(const pass of passes)composer.addPass(pass)
  let disposed=false
  function resize(w,h){
    const dpr=renderer.getPixelRatio(),samples=selectSamples(Math.max(1,w*dpr),Math.max(1,h*dpr))
    for(const rt of [composer.renderTarget1,composer.renderTarget2]){
      if(rt.samples!==samples){rt.samples=samples;rt.dispose()}
    }
    composer.setPixelRatio(dpr);composer.setSize(Math.max(1,w),Math.max(1,h))
  }
  resize(s.x,s.y)
  return {
    render:dt=>composer.render(dt),
    resize,
    dispose(){if(disposed)return;disposed=true;for(const pass of passes)pass.dispose?.();composer.dispose()}
  }
}
