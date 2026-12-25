import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createPorchProps } from '../src/scene/porchProps.js'
import { createWeaponFx } from '../src/scene/weaponFx.js'

const ctx=new Proxy({}, {get(target,key){
  if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>({addColorStop(){}})
  return target[key]||(()=>{})
}})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.window={}

function setup(aspect=16/9){
  const world=new THREE.Group(),camera=new THREE.PerspectiveCamera(53,aspect,.035,400)
  camera.position.set(0,2.56,7);camera.lookAt(0,3.3,-22);camera.updateMatrixWorld(true)
  const props=createPorchProps(world,camera);props.layout()
  const [bottle,ammo,badgeStand]=world.getObjectByName('Shootable saloon props').children
  const badge=badgeStand.children[1]
  function pointer(obj,x,y,z){
    const p=obj.localToWorld(new THREE.Vector3(x,y,z)).project(camera)
    return new THREE.Vector2(p.x,p.y)
  }
  function advance(seconds){for(let i=0;i<Math.ceil(seconds*100);i++)props.update(.01)}
  return {props,bottle,ammo,badge,pointer,advance}
}

test('amber bottle shatters once and respawns after five seconds',()=>{
  const s=setup(),aim=s.pointer(s.bottle,0,.30,0)
  assert.equal(s.props.hit(aim),'bottle')
  assert.equal(s.props.shoot(aim),'bottle')
  assert.equal(s.bottle.visible,false)
  assert.equal(s.props.state().bottleIntact,false)
  assert.equal(s.props.shoot(aim),null)
  s.advance(4.9);assert.equal(s.bottle.visible,false)
  s.advance(.2);assert.equal(s.bottle.visible,true)
  assert.equal(s.props.hit(aim),'bottle')
})

test('ammo box lid opens and resets; badge reacts to a shot',()=>{
  const s=setup(),aim=s.pointer(s.ammo,0,.13,.13)
  assert.equal(s.props.shoot(aim),'ammo')
  s.advance(.3)
  assert.equal(s.props.state().ammoOpen,true)
  assert.ok(s.ammo.children[2].rotation.x < -1)
  s.advance(6)
  assert.equal(s.props.state().ammoOpen,false)
  assert.ok(Math.abs(s.ammo.children[2].rotation.x)<.2)
  const badgeAim=s.pointer(s.badge,0,0,.035)
  assert.equal(s.props.shoot(badgeAim),'badge')
  s.advance(.1)
  assert.equal(s.props.state().badgeSpinning,true)
  assert.ok(s.badge.rotation.y>1)
  s.advance(3)
  assert.equal(s.props.state().badgeSpinning,false)
})

test('bottle, ammo and badge remain targetable on a narrow display',()=>{
  const s=setup(.48)
  for(const [obj,aim,id] of [[s.bottle,[0,.30,0],'bottle'],[s.ammo,[0,.13,.13],'ammo'],[s.badge,[0,0,.035],'badge']]){
    const p=s.pointer(obj,...aim)
    assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1)
    assert.equal(s.props.hit(p),id)
  }
})

test('weapon visual effects reuse bounded pools and complete their lifetime',()=>{
  const world=new THREE.Group(),fx=createWeaponFx(world),group=world.children[0]
  const initial=group.children.length
  const shell=group.children.find(o=>o.isMesh)
  fx.fire(new THREE.Vector3(0,2,4),new THREE.Vector3(0,1.6,5),new THREE.Quaternion())
  assert.equal(shell.visible,true)
  assert.equal(group.children.filter(o=>o.isSprite&&o.visible).length,5)
  const before=shell.position.clone()
  fx.update(.05)
  assert.ok(shell.position.x>before.x)
  for(let i=0;i<40;i++)fx.fire(new THREE.Vector3(0,2,4),new THREE.Vector3(0,1.6,5),new THREE.Quaternion())
  assert.equal(group.children.length,initial)
  for(let i=0;i<400;i++)fx.update(.01)
  assert.ok(group.children.every(o=>!o.visible))
})
