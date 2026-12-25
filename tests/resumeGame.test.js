import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { createPortfolioScene } from '../src/scene/createPortfolioScene.js'
import { createWantedPosters } from '../src/scene/wantedPosters.js'
import { projects, profile } from '../src/data/portfolio.js'
import { createResumeGame } from '../src/scene/resumeGame.js'

const ctx = new Proxy({}, {get(target,key){
  if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>({addColorStop(){}})
  return target[key] || (()=>{})
}})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.window={}

function setup(aspect=16/9){
  const world=new THREE.Group(),camera=new THREE.PerspectiveCamera(53,aspect,.035,400)
  camera.position.set(0,2.56,7);camera.lookAt(0,3.3,-22);camera.updateMatrixWorld(true)
  let state,downloads=0,shots=0,reloads=0
  const game=createResumeGame(world,camera,{shoot(){shots++},reload(){reloads++}},v=>{state=v},()=>downloads++)
  function advance(seconds){for(let i=0;i<Math.round(seconds*100);i++)game.update(.01)}
  function target(){const p=world.children[0].position.clone().project(camera);return new THREE.Vector2(p.x,p.y)}
  return {game,world,advance,target,state:()=>state,downloads:()=>downloads,shots:()=>shots,reloads:()=>reloads}
}

test('starts a visible rotating scroll with the requested instruction',()=>{
  const s=setup();s.game.start()
  assert.equal(s.state().phase,'flight')
  assert.match(s.state().message,/You gotta shoot/)
  assert.equal(s.world.children[0].visible,true)
  const before=s.world.children[0].position.clone()
  s.advance(.5)
  assert.ok(s.world.children[0].position.y>before.y)
  assert.notEqual(s.world.children[0].rotation.z,.15)
})

test('miss kicks off reload and automatically launches another scroll',()=>{
  const s=setup();s.game.start();s.game.shoot(new THREE.Vector2(-1,-1))
  assert.equal(s.state().phase,'reload')
  assert.equal(s.state().misses,1)
  assert.equal(s.reloads(),1)
  assert.equal(s.world.children[0].visible,false)
  s.advance(.9)
  assert.equal(s.state().phase,'flight')
  assert.equal(s.world.children[0].visible,true)
  assert.equal(s.downloads(),0)
})

test('assist unlocks after two misses and slows flight',()=>{
  const s=setup();s.game.start();s.game.setAssist()
  assert.equal(s.state().assist,false)
  s.advance(2.13);s.advance(.9);s.advance(2.13)
  assert.equal(s.state().misses,2)
  s.game.setAssist();assert.equal(s.state().assist,true)
  s.advance(.9);const before=s.world.children[0].position.clone()
  s.advance(.5);const after=s.world.children[0].position.clone()
  assert.ok(after.y-before.y<2)
})

test('an aimed shot claims the PDF exactly once and produces golden particles',()=>{
  const s=setup();s.game.start();s.advance(.77);s.game.shoot(s.target())
  assert.equal(s.state().phase,'won')
  assert.equal(s.downloads(),1)
  assert.equal(s.world.children[0].visible,false)
  assert.equal(s.world.children[1].visible,true)
  s.advance(.4);s.game.shoot(s.target())
  assert.equal(s.downloads(),1)
  assert.equal(s.shots(),2)
})

test('target stays hittable in portrait view and replay resets misses',()=>{
  const s=setup(.48);s.game.start();s.advance(1);const aim=s.target()
  assert.ok(Math.abs(aim.x)<1&&Math.abs(aim.y)<1)
  s.game.shoot(aim);assert.equal(s.state().phase,'won')
  s.game.start();assert.equal(s.state().phase,'flight');assert.equal(s.state().misses,0)
})


test('win notification clears after two seconds without causing a second download',()=>{
  const s=setup();s.game.start();s.advance(.77);s.game.shoot(s.target())
  assert.match(s.state().message,/Deadeye Shot/)
  s.advance(2.1)
  assert.equal(s.state().phase,'won');assert.equal(s.state().message,'');assert.equal(s.downloads(),1)
})

test('navigation cancels an active toss and resets misses',()=>{
  const s=setup();s.game.start();s.game.shoot(new THREE.Vector2(-1,-1));s.game.cancel()
  s.advance(3)
  assert.equal(s.state().phase,'idle');assert.equal(s.state().misses,0);assert.equal(s.world.children[0].visible,false)
  assert.equal(s.downloads(),0)
})

test('both wanted posters are raycast-selectable in landscape and portrait',()=>{
  const world=new THREE.Group(),camera=new THREE.PerspectiveCamera(53,16/9,.035,400)
  camera.position.set(0,2.56,7);camera.lookAt(0,3.3,-22);camera.updateMatrixWorld(true)
  const posters=createWantedPosters(world,camera)
  for(const aspect of [16/9,.48]){
    camera.aspect=aspect;camera.updateProjectionMatrix();posters.layout()
    for(const project of projects){
      const center=posters.center(project.id).project(camera)
      assert.ok(Math.abs(center.x)<1&&Math.abs(center.y)<1)
      assert.equal(posters.hit(new THREE.Vector2(center.x,center.y)),project.id)
    }
  }
  assert.equal(posters.hit(new THREE.Vector2(0,-.95)),null)
})

test('public resume is identical to the original resume and official links are populated',()=>{
  const original=readFileSync(new URL('../src/doc/Abhay_Upadhaya_Software_Engineer-Resume.pdf',import.meta.url))
  const download=readFileSync(new URL('../public/resume.pdf',import.meta.url))
  assert.deepEqual(download,original)
  assert.equal(profile.email,'abhayupadhaya829@gmail.com')
  assert.equal(projects.length,2)
  assert.ok(projects.every(p=>p.live.startsWith('https://')&&p.stack.length>0))
})

test('portfolio runtime smoothly approaches a selected project and restores the porch view',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,16/9,.035,400)
  const renderer={shadowMap:{}}
  const runtime=createPortfolioScene({scene,camera,renderer,onState:()=>{},onDownload:()=>{},pointer:new THREE.Vector2()})
  runtime.focusPoster('loglogic')
  for(let i=0;i<100;i++)runtime.update(.016)
  assert.ok(camera.position.x<-.8&&camera.position.z<5)
  assert.ok(camera.fov<48)
  runtime.focusPoster(null)
  for(let i=0;i<130;i++)runtime.update(.016)
  assert.ok(Math.abs(camera.position.x)<.05&&camera.position.z>6.9)
  runtime.dispose()
  assert.equal(scene.children.length,0)
})
 
test('hovering a wanted board supplies its exact high-DPI canvas and clears on pointer leave',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,16/9,.035,400)
  const pointer=new THREE.Vector2()
  const changes=[]
  const runtime=createPortfolioScene({scene,camera,renderer:{shadowMap:{}},pointer,onState:()=>{},onDownload:()=>{},onPosterHover:(id,image)=>changes.push({id,image})})
  const posterStand=scene.getObjectByName('Wanted posters').children[0]
  const board=posterStand.children.find(o=>o.userData.projectId==='loglogic')
  scene.updateMatrixWorld(true)
  const center=board.getWorldPosition(new THREE.Vector3()).project(camera)
  pointer.set(center.x,center.y)
  runtime.update(.016)
  assert.equal(changes.length,0,'no preview until the pointer enters the scene')
  runtime.setHoverEnabled(true)
  runtime.update(.016)
  assert.equal(changes.at(-1).id,'loglogic')
  assert.equal(changes.at(-1).image.width,1024)
  assert.equal(changes.at(-1).image.height,1365)
  assert.equal(runtime.pickPoster(),'loglogic','hover still allows the dossier click')
  runtime.setHoverEnabled(false)
  assert.equal(changes.at(-1).id,null)
  runtime.update(.016)
  assert.equal(changes.at(-1).id,null,'preview cannot reappear after pointer leave')
  runtime.dispose()
})

test('starting a resume round resets the browsing-shot cooldown',()=>{
  const s=setup()
  s.game.shoot(new THREE.Vector2(0,0))
  assert.equal(s.shots(),1)
  s.game.start()
  s.game.shoot(s.target())
  assert.equal(s.state().phase,'won')
  assert.equal(s.shots(),2)
  assert.equal(s.downloads(),1)
})

test('frontier entry moves the camera forward, raises the revolver, then enables shooting',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(53,16/9,.035,400)
  const runtime=createPortfolioScene({scene,camera,renderer:{shadowMap:{}},pointer:new THREE.Vector2(),onState:()=>{},onDownload:()=>{},awaitEntry:true})
  const mount=camera.getObjectByName('Sculpted first-person revolver')
  assert.ok(camera.position.z>9)
  assert.ok(mount.position.y<-1.5)
  assert.equal(runtime.shoot(),false)
  runtime.enterFrontier()
  for(let i=0;i<100;i++)runtime.update(.016)
  assert.ok(Math.abs(camera.position.z-7)<.08)
  assert.ok(mount.position.y>-.6)
  assert.equal(runtime.shoot(),true)
  runtime.enterFrontier();runtime.update(.016)
  assert.ok(camera.position.z<7.1,'entry cannot replay accidentally')
  runtime.dispose()
})
