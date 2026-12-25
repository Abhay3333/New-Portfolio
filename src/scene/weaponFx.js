import * as THREE from 'three'
import { cartridgeGeometry } from './geometry.js'
import { canvasTexture } from './materials.js'
import { random } from './primitives.js'
import { casingClink } from '../audio/sounds.js'

function smokeTexture(){
  return canvasTexture((ctx,w,h)=>{
    const rng=random(445)
    ctx.clearRect(0,0,w,h)
    for(let i=0;i<30;i++){
      const x=w*(.25+rng()*.5),y=h*(.24+rng()*.5),r=30+rng()*90
      const g=ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,'rgba(238,228,211,.13)');g.addColorStop(.48,'rgba(197,188,176,.08)');g.addColorStop(1,'rgba(166,158,151,0)')
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
    }
  },256)
}
function flashTexture(){
  return canvasTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    g.addColorStop(0,'rgba(255,255,235,1)');g.addColorStop(.16,'rgba(255,224,128,.9)');g.addColorStop(.38,'rgba(255,135,39,.45)');g.addColorStop(1,'rgba(255,65,0,0)')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  },128)
}

/** Fixed pools: no geometries, textures or meshes allocated during firing. */
export function createWeaponFx(world){
  const group=new THREE.Group();group.name='Weapon smoke and brass';world.add(group)
  const smokeMap=smokeTexture(),flareMap=flashTexture()
  const smokes=Array.from({length:24},()=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeMap,transparent:true,opacity:0,depthWrite:false,color:'#dcc9b5'}));sprite.visible=false;group.add(sprite)
    return {sprite,age:99,velocity:new THREE.Vector3(),duration:1}
  })
  const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:flareMap,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:'#ffd181',opacity:0}));flare.visible=false;group.add(flare)
  const brass=new THREE.MeshPhysicalMaterial({color:'#c49a52',metalness:.92,roughness:.28,clearcoat:.2})
  const geo=cartridgeGeometry(),shells=Array.from({length:16},()=>{
    const mesh=new THREE.Mesh(geo,brass);mesh.visible=false;group.add(mesh)
    return {mesh,age:99,velocity:new THREE.Vector3(),spin:new THREE.Vector3(),bounced:false}
  })
  let smokeIndex=0,shellIndex=0,flareAge=99
  const rng=random(793),forward=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3()
  return {
    fire(muzzle,ejection,orientation){
      forward.set(0,0,-1).applyQuaternion(orientation);side.set(1,0,0).applyQuaternion(orientation);up.set(0,1,0)
      flare.position.copy(muzzle);flare.scale.set(.54,.54,.54);flare.material.opacity=1;flare.visible=true;flareAge=0
      for(let i=0;i<4;i++){
        const s=smokes[smokeIndex++%smokes.length]
        s.age=-i*.018;s.duration=.9+rng()*.6;s.sprite.position.copy(muzzle).addScaledVector(forward,i*.07)
        s.velocity.copy(forward).multiplyScalar(.35+rng()*.25).addScaledVector(up,.28+rng()*.17).addScaledVector(side,(rng()-.5)*.18)
        s.sprite.scale.setScalar(.13+i*.03);s.sprite.material.rotation=rng()*Math.PI*2;s.sprite.material.opacity=0;s.sprite.visible=true
      }
      const shell=shells[shellIndex++%shells.length];shell.age=0;shell.bounced=false;shell.mesh.visible=true;shell.mesh.position.copy(ejection);shell.mesh.quaternion.copy(orientation);shell.mesh.scale.setScalar(.73)
      shell.velocity.copy(side).multiplyScalar(1.8+rng()*.75).addScaledVector(up,1.3+rng()*.55).addScaledVector(forward,.3+rng()*.3)
      shell.spin.set(7+rng()*8,6+rng()*7,9+rng()*8)
    },
    update(dt){
      flareAge+=dt;flare.visible=flareAge<.075
      if(flare.visible){flare.material.opacity=1-flareAge/.075;flare.scale.setScalar(.55+flareAge*2)}
      for(const s of smokes){
        if(!s.sprite.visible)continue;s.age+=dt
        if(s.age>s.duration){s.sprite.visible=false;continue}
        if(s.age<0)continue
        s.sprite.position.addScaledVector(s.velocity,dt);s.velocity.y+=dt*.12;s.velocity.multiplyScalar(1-dt*.3)
        const life=s.age/s.duration;s.sprite.scale.setScalar(.17+life*.78);s.sprite.material.opacity=.58*Math.min(life*8,1)*(1-life);s.sprite.material.rotation+=dt*.45
      }
      for(const s of shells){
        if(!s.mesh.visible)continue;s.age+=dt
        if(s.age>3.6){s.mesh.visible=false;continue}
        s.velocity.y-=dt*9.8;s.mesh.position.addScaledVector(s.velocity,dt)
        s.mesh.rotation.x+=s.spin.x*dt;s.mesh.rotation.y+=s.spin.y*dt;s.mesh.rotation.z+=s.spin.z*dt
        if(s.mesh.position.y<.10){
          s.mesh.position.y=.10
          if(!s.bounced){casingClink();s.bounced=true}
          s.velocity.y=Math.abs(s.velocity.y)*.30;s.velocity.x*=.52;s.velocity.z*=.52;s.spin.multiplyScalar(.52)
          if(s.velocity.y<.12){s.velocity.y=0;s.spin.multiplyScalar(.9)}
        }
      }
    }
  }
}
