import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const noise=new ImprovedNoise()
export function fractalNoise(x,y,z,octaves=4){
  let sum=0,amp=1,freq=1,weight=0
  for(let i=0;i<octaves;i++){sum+=noise.noise(x*freq,y*freq,z*freq)*amp;weight+=amp;amp*=.5;freq*=2.06}
  return sum/weight
}
export function beveledBox(w,h,d,material,x=0,y=0,z=0,radius=.018,shadow=true){
  const geometry=new RoundedBoxGeometry(w,h,d,2,Math.min(radius,w*.35,h*.35,d*.35))
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=shadow
  return mesh
}
export function lathe(profile,material,x=0,y=0,z=0,segments=48,axial=false){
  const mesh=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),segments),material)
  mesh.position.set(x,y,z);if(axial)mesh.rotation.x=Math.PI/2
  mesh.castShadow=mesh.receiveShadow=true;return mesh
}
export function cartridgeGeometry(){
  // Stylized miniature prop/casing shape; closed rim and recessed opening.
  return new THREE.LatheGeometry([[0,-.065],[.033,-.065],[.038,-.058],[.038,-.046],[.033,-.045],[.033,.065],[.029,.071],[.022,.071],[.022,.04],[0,.04]].map(p=>new THREE.Vector2(...p)),24)
}
