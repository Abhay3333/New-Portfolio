import * as THREE from 'three'
import { cylinder, random, sphere } from './primitives.js'
import { parchmentMaterial } from './materials.js'
import { gunshot, hammerClick, victoryChime } from '../audio/sounds.js'

const MESSAGES={
  ready:'You gotta shoot the resume to claim it, partner!',
  miss:'Missed! Cocking the hammer... try again',
  hit:'Deadeye Shot! Claiming Resume...',
}

function createScroll(){
  const group=new THREE.Group(),paper=parchmentMaterial()
  const edge=new THREE.MeshStandardMaterial({color:'#b98c55',roughness:.9})
  const inner=new THREE.MeshStandardMaterial({color:'#7b512c',roughness:.98})
  const ribbon=new THREE.MeshStandardMaterial({color:'#713028',roughness:.72})
  const wax=new THREE.MeshStandardMaterial({color:'#9b2520',roughness:.38,metalness:.04})
  const stamp=new THREE.MeshStandardMaterial({color:'#b7422c',roughness:.52})
  const roll=cylinder(.22,.22,1.05,paper,0,0,0,32);roll.rotation.z=Math.PI/2;group.add(roll)
  for(const side of [-1,1]){
    const cap=cylinder(.225,.225,.035,edge,side*.53,0,0,32);cap.rotation.z=Math.PI/2;group.add(cap)
    for(const r of [.16,.115,.067]){
      const spiral=new THREE.Mesh(new THREE.TorusGeometry(r,.013,6,28),inner)
      spiral.rotation.y=Math.PI/2;spiral.position.x=side*.55;group.add(spiral)
    }
  }
  const band=cylinder(.231,.231,.115,ribbon,0,0,0,32);band.rotation.z=Math.PI/2;group.add(band)
  const seal=sphere(.15,wax,0,-.035,.229,20);seal.scale.set(1,1,.22);group.add(seal)
  const sealRim=new THREE.Mesh(new THREE.TorusGeometry(.107,.011,8,24),stamp);sealRim.position.set(0,-.035,.27);group.add(sealRim)
  const initials=new THREE.Mesh(new THREE.TorusGeometry(.043,.008,6,16),stamp);initials.position.set(0,-.035,.283);group.add(initials)
  group.visible=false
  return group
}
function createBurst(){
  const count=96, pos=new Float32Array(count*3), velocity=new Float32Array(count*3), sizes=new Float32Array(count)
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('aSize',new THREE.BufferAttribute(sizes,1))
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{life:{value:0}},
    vertexShader:`attribute float aSize; varying float vSize; void main(){vSize=aSize;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aSize*125./-mv.z,2.,17.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float life; varying float vSize; void main(){float d=length(gl_PointCoord-.5);float core=1.-smoothstep(.1,.5,d);gl_FragColor=vec4(1.,.68+vSize*.1,.18,core*life);}`})
  const particles=new THREE.Points(geo,mat);particles.visible=false;particles.frustumCulled=false
  let age=99
  const rng=random(97)
  return {particles,burst(at){
    age=0;particles.visible=true
    for(let i=0;i<count;i++){
      pos.set([at.x,at.y,at.z],i*3)
      velocity.set([(rng()-.5)*7,2+rng()*4,(rng()-.5)*5],i*3);sizes[i]=.3+rng()*.75
    }
    geo.attributes.position.needsUpdate=true;geo.attributes.aSize.needsUpdate=true;mat.uniforms.life.value=1
  },update(dt){
    if(age>1.6)return;age+=dt
    for(let i=0;i<count;i++){const o=i*3;velocity[o+1]-=dt*6;pos[o]+=velocity[o]*dt;pos[o+1]+=velocity[o+1]*dt;pos[o+2]+=velocity[o+2]*dt}
    geo.attributes.position.needsUpdate=true;mat.uniforms.life.value=Math.max(0,1-age/1.6);particles.visible=age<1.6
  }}
}

export function createResumeGame(world,camera,revolver,onState,onDownload){
  const scroll=createScroll(),burst=createBurst()
  world.add(scroll,burst.particles)
  const raycaster=new THREE.Raycaster(),hitArea=new THREE.Sphere(new THREE.Vector3(),.68)
  let phase='idle',misses=0,assist=false,flight=0,reload=0,direction=1,lastFire=-100
  let clock=0,wonAt=-Infinity
  const publish=(message='')=>onState({phase,misses,assist,message})
  function toss(){
    flight=0;phase='flight';scroll.visible=true;direction=misses%2===0?1:-1
    updateScroll();publish(MESSAGES.ready)
  }
  function updateScroll(){
    const range=Math.min(2.6,Math.max(.75,2.1*camera.aspect))
    scroll.position.set(direction*(-range+range*2*flight/2.1),2.05+7.1*flight-3.35*flight*flight,-4.5-flight*.45)
    scroll.rotation.set(flight*1.2,flight*2.9,flight*2.1+.15)
    scroll.scale.setScalar(camera.aspect<.85?.83:1)
    hitArea.center.copy(scroll.position);hitArea.radius=assist?1.17:.68
  }
  function miss(){
    if(phase!=='flight')return
    phase='reload';misses++;scroll.visible=false;reload=.88
    revolver.reload();hammerClick();publish(MESSAGES.miss)
  }
  function win(){
    phase='won';wonAt=clock;scroll.visible=false;burst.burst(scroll.position);victoryChime();publish(MESSAGES.hit);onDownload()
  }
  return {
    start(){
      if(phase==='flight'||phase==='reload')return
      misses=0;assist=false;lastFire=clock-1;hammerClick();toss()
    },
    cancel(){phase='idle';misses=0;assist=false;scroll.visible=false;publish()},
    setAssist(){
      if(misses<2||phase==='won'||phase==='idle')return
      assist=!assist;hitArea.radius=assist?1.17:.68;publish(phase==='reload'?MESSAGES.miss:MESSAGES.ready)
    },
    shoot(pointer){
      if(clock-lastFire<.22||phase==='reload')return false
      lastFire=clock;revolver.shoot();gunshot()
      if(phase!=='flight')return true
      camera.updateMatrixWorld(true)
      raycaster.setFromCamera(pointer,camera)
      if(raycaster.ray.intersectsSphere(hitArea))win();else miss()
      return true
    },
    update(dt){
      clock+=dt;burst.update(dt)
      if(phase==='won'&&clock-wonAt>=2&&Number.isFinite(wonAt)){wonAt=-Infinity;publish()}
      if(phase==='flight'){
        flight+=dt*(assist?.52:1);updateScroll()
        if(flight>=2.12)miss()
      }else if(phase==='reload'){
        reload-=dt
        if(reload<=0)toss()
      }
    }
  }
}



