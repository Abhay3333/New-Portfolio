import * as THREE from 'three'
import { createFrontier, createSunsetSky } from './frontier.js'
import { createRevolver } from './revolver.js'
import { createResumeGame } from './resumeGame.js'
import { createPorchProps } from './porchProps.js'
import { createWantedPosters } from './wantedPosters.js'
import { disposeTree } from './primitives.js'
import { frontierLighting as lighting } from './lighting.js'

export function configureRenderer(renderer) {
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=lighting.exposure
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFSoftShadowMap
}

export function createPortfolioScene({scene,camera,renderer,onState,onDownload,pointer,onPosterHover=()=>{},externalSky=false,awaitEntry=false,onPrepared=()=>{}}) {
  configureRenderer(renderer)
  camera.fov=53;camera.near=.035;camera.far=400;camera.updateProjectionMatrix()
  camera.position.set(0,2.56,awaitEntry?9.05:7)
  const addedCamera=!camera.parent
  if(addedCamera) scene.add(camera)
  const oldFog=scene.fog
  const frontier=createFrontier(scene,externalSky)
  onPrepared('terrain')
  // Offline sunset reflections: real prefiltered environment lighting, no network dependency.
  const previousEnvironment=scene.environment,previousIntensity=scene.environmentIntensity
  let pmrem,environment
  try{
    pmrem=new THREE.PMREMGenerator(renderer)
    const skyScene=new THREE.Scene(),sky=createSunsetSky()
    sky.scale.setScalar(80);skyScene.add(sky)
    environment=pmrem.fromScene(skyScene,.04,.1,100)
    scene.environment=environment.texture;scene.environmentIntensity=lighting.environmentIntensity
    disposeTree(skyScene);pmrem.dispose()
  }catch{pmrem?.dispose()}
  onPrepared('reflections')
  const revolver=createRevolver(camera,frontier.world)
  onPrepared('revolver')
  const posters=createWantedPosters(frontier.world,camera)
  onPrepared('posters')
  const props=createPorchProps(frontier.world,camera)
  onPrepared('props')
  const game=createResumeGame(frontier.world,camera,revolver,onState,onDownload)
  onPrepared('resume')
  const aim=new THREE.Vector3(0,3.3,-22),desiredAim=new THREE.Vector3(),desiredPosition=new THREE.Vector3()
  let time=0,focused=null,mode='browse',hovered=null,lastAspect=0,hoverEnabled=false
  let entryPhase=awaitEntry?'waiting':'entered',entryElapsed=awaitEntry?0:1.4

  function clearHover(){if(hovered){hovered=null;posters.hover(null);onPosterHover(null)}}
  function update(dt) {
    if(entryPhase==='opening'){
      entryElapsed=Math.min(1.4,entryElapsed+Math.min(dt,.15))
      if(entryElapsed>=1.4)entryPhase='entered'
    }
    const entrance=THREE.MathUtils.smoothstep(entryElapsed,0,1.4)
    const weaponRise=THREE.MathUtils.smoothstep(entryElapsed,.26,1.4)
    dt=Math.min(dt,.05);time+=dt
    if(lastAspect!==camera.aspect){lastAspect=camera.aspect;posters.layout();props.layout()}
    const damp=1-Math.exp(-4*dt)
    const target=focused?posters.center(focused):null
    if(target){
      desiredPosition.set(target.x*.76,target.y+.04,target.z+3.75)
      desiredAim.copy(target)
      if(camera.aspect>.9)desiredAim.x+=.50
      else desiredAim.y-=.42
    }else{
      desiredPosition.set(pointer.x*.15*entrance,2.56+Math.sin(time*1.7)*.025*entrance,7+2.05*(1-entrance))
      desiredAim.set(pointer.x*.9,3.3+pointer.y*.45,-22)
    }
    if(entryPhase!=='entered'&&!focused)camera.position.copy(desiredPosition)
    else camera.position.lerp(desiredPosition,damp)
    aim.lerp(desiredAim,damp)
    const wantedFov=target?44:53
    if(Math.abs(camera.fov-wantedFov)>.02){camera.fov=THREE.MathUtils.lerp(camera.fov,wantedFov,damp);camera.updateProjectionMatrix()}
    camera.lookAt(aim);camera.updateMatrixWorld(true)
    if(entryPhase==='entered'&&mode==='browse'&&!focused&&hoverEnabled){
      const id=props.hit(pointer)?null:posters.hit(pointer)
      if(id!==hovered){hovered=id;posters.hover(id);onPosterHover(id,posters.preview(id))}
    }else clearHover()
    posters.update(dt)
    frontier.update(dt);props.update(dt)
    revolver.mount.visible=!focused
    revolver.update(dt,pointer,time,weaponRise)
    game.update(dt)
  }
  update(0)
  return {
    update,
    enterFrontier(){if(entryPhase==='waiting'){entryPhase='opening';entryElapsed=0}},
    start(){focused=null;mode='shoot';clearHover();game.start()},
    cancel(){mode='browse';game.cancel();focused=null;clearHover()},
    shoot(){if(entryPhase!=='entered')return false;const fired=game.shoot(pointer);if(fired&&mode==='browse'&&!focused)props.shoot(pointer);return fired},
    setAssist:game.setAssist,
    setHoverEnabled(value){hoverEnabled=value;if(!value)clearHover()},
    pickPoster:()=>entryPhase==='entered'&&mode==='browse'&&!focused&&!props.hit(pointer)?posters.hit(pointer):null,
    focusPoster(id){focused=id;mode='browse';clearHover()},
    setMode(value){mode=value;clearHover()},
    dispose(){
      disposeTree(revolver.mount);camera.remove(revolver.mount)
      disposeTree(frontier.world);scene.remove(frontier.world)
      if(addedCamera)scene.remove(camera)
      if(scene.environment===environment?.texture)scene.environment=previousEnvironment
      scene.environmentIntensity=previousIntensity;scene.fog=oldFog;environment?.dispose()
    }
  }
}
