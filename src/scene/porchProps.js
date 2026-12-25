import * as THREE from 'three'
import { beveledBox, cartridgeGeometry, lathe } from './geometry.js'
import { canvasTexture, woodMaterial } from './materials.js'
import { random } from './primitives.js'
import { glassShatter, woodBurst, ricochet } from '../audio/sounds.js'

function labelTexture(title,subtitle){
  const t=canvasTexture((ctx,w,h)=>{
    ctx.fillStyle='#d3b489';ctx.fillRect(0,0,w,h)
    const rng=random(72)
    for(let i=0;i<1800;i++){ctx.fillStyle=rng()>.5?'rgba(57,32,13,.08)':'rgba(255,237,185,.13)';ctx.fillRect(rng()*w,rng()*h,1+rng()*6,1+rng()*3)}
    ctx.strokeStyle='#63401f';ctx.lineWidth=5;ctx.strokeRect(8,8,w-16,h-16);ctx.fillStyle='#4c2c18';ctx.textAlign='center'
    ctx.font='bold 57px Georgia';ctx.fillText(title,w/2,h*.43,w-35)
    ctx.font='bold 27px Georgia';ctx.fillText(subtitle,w/2,h*.67,w-38)
  },512,256);t.colorSpace=THREE.SRGBColorSpace;return t
}

function particlePool(parent,geometry,material,count,rng,gravity=9.8){
  const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false
  parent.add(mesh)
  const dummy=new THREE.Object3D(),states=Array.from({length:count},()=>({position:new THREE.Vector3(),velocity:new THREE.Vector3(),rotation:new THREE.Euler(),spin:new THREE.Vector3(),age:99,life:0,size:new THREE.Vector3()}))
  const hide=i=>{dummy.position.set(0,-100,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.00001);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
  for(let i=0;i<count;i++)hide(i)
  let next=0
  return {
    mesh,
    burst(origin,amount,life,spread,size){
      for(let i=0;i<amount;i++){
        const s=states[next++%count];s.age=0;s.life=life*(.8+rng()*.3);s.position.copy(origin).add(new THREE.Vector3((rng()-.5)*.18,rng()*.12,(rng()-.5)*.18))
        s.velocity.set((rng()-.5)*spread,.9+rng()*spread*.55,(rng()-.5)*spread);s.rotation.set(rng()*6,rng()*6,rng()*6);s.spin.set(rng()*13-6,rng()*13-6,rng()*13-6)
        const scale=.7+rng()*.65;s.size.set(size[0]*scale,size[1]*scale,size[2]*scale)
      }
    },
    update(dt){
      let dirty=false
      for(let i=0;i<count;i++){
        const s=states[i];if(s.age>=s.life)continue;s.age+=dt;dirty=true
        if(s.age>=s.life){hide(i);continue}
        s.velocity.y-=gravity*dt;s.position.addScaledVector(s.velocity,dt)
        if(s.position.y<.085){s.position.y=.085;s.velocity.y=Math.abs(s.velocity.y)*.27;s.velocity.x*=.6;s.velocity.z*=.6;s.spin.multiplyScalar(.62)}
        s.rotation.x+=s.spin.x*dt;s.rotation.y+=s.spin.y*dt;s.rotation.z+=s.spin.z*dt
        dummy.position.copy(s.position);dummy.rotation.copy(s.rotation);dummy.scale.copy(s.size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
      }
      if(dirty)mesh.instanceMatrix.needsUpdate=true
    }
  }
}

export function createPorchProps(world,camera){
  const group=new THREE.Group();group.name='Shootable saloon props';world.add(group)
  const rng=random(487),ray=new THREE.Raycaster(),origin=new THREE.Vector3()
  const brass=new THREE.MeshPhysicalMaterial({color:'#c19b54',metalness:.91,roughness:.29,clearcoat:.25})
  const copper=new THREE.MeshStandardMaterial({color:'#9e5d31',metalness:.75,roughness:.35})
  const glass=new THREE.MeshPhysicalMaterial({color:'#d1872f',transmission:.9,ior:1.5,roughness:.08,thickness:.18,metalness:0,attenuationColor:'#b46b29',attenuationDistance:.75,clearcoat:.2})
  const liquid=new THREE.MeshPhysicalMaterial({color:'#8a421a',transmission:.3,roughness:.13,metalness:0,thickness:.1})
  const wood=woodMaterial({dark:true})
  // Bottle: thick rounded base, curved shoulders, slim neck, glass lip and cork.
  const bottle=new THREE.Group();bottle.position.set(-1.22,1.38,1.67);bottle.userData.prop='bottle';group.add(bottle)
  const body=lathe([[0,0],[.13,0],[.151,.025],[.153,.075],[.153,.41],[.148,.46],[.13,.51],[.075,.56],[.056,.60],[.056,.71],[.069,.72],[.069,.76],[.055,.77],[.036,.77],[.038,.725]],glass,0,0,0,48)
  const whiskey=lathe([[0,.035],[.138,.035],[.14,.36],[0,.36]],liquid,0,0,0,36)
  const label=new THREE.Mesh(new THREE.CylinderGeometry(.156,.156,.24,48,1,true),new THREE.MeshStandardMaterial({map:labelTexture('FRONTIER','WHISKEY'),roughness:.9,side:THREE.DoubleSide}));label.position.y=.275;label.rotation.y=Math.PI/2
  const cork=lathe([[0,0],[.047,0],[.049,.065],[.044,.09],[0,.09]],new THREE.MeshStandardMaterial({color:'#9d7951',roughness:.88}),0,.747,0,24)
  bottle.add(body,whiskey,label,cork)
  // Ammo box: paperboard over wood with a pivoted lid and loose prop cartridges.
  const ammo=new THREE.Group();ammo.position.set(1.28,1.38,1.67);group.add(ammo)
  const carton=new THREE.MeshStandardMaterial({color:'#91714a',roughness:.83})
  const printed=new THREE.MeshStandardMaterial({map:labelTexture('.45 COLT','CARTRIDGES'),roughness:.8})
  ammo.add(beveledBox(.58,.24,.26,carton,0,.12,0,.02),beveledBox(.53,.16,.012,printed,0,.13,.136,.003))
  const lid=new THREE.Group();lid.position.set(0,.245,-.13);lid.add(beveledBox(.60,.045,.28,wood,0,.005,.14,.014));ammo.add(lid)
  const loose=new THREE.Group();ammo.add(loose)
  const casingGeo=cartridgeGeometry()
  for(let i=0;i<7;i++){
    const casing=new THREE.Mesh(casingGeo,brass);casing.position.set(.40+(i%3)*.055,.035+i%2*.022,.02+(i%4)*.041);casing.rotation.z=Math.PI/2+(rng()-.5)*.6;casing.scale.setScalar(.7);loose.add(casing)
    const tip=lathe([[0,-.022],[.027,-.022],[.022,.016],[0,.045]],copper,0,0,0,16);tip.position.y=.087;casing.add(tip)
  }
  // Sheriff's badge is attached to a small upright on the left of the railing.
  const badgeStand=new THREE.Group();badgeStand.position.set(-3.45,0,1.72);group.add(badgeStand)
  badgeStand.add(beveledBox(.17,2.28,.19,wood,0,1.14,0,.023))
  const badge=new THREE.Group();badge.position.set(0,1.98,.115);badgeStand.add(badge)
  const star=new THREE.Shape()
  for(let i=0;i<12;i++){const a=Math.PI/2+i*Math.PI/6,r=i%2===0?.255:.125;const x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?star.moveTo(x,y):star.lineTo(x,y)}star.closePath()
  const starGeo=new THREE.ExtrudeGeometry(star,{depth:.025,bevelEnabled:true,bevelThickness:.006,bevelSize:.008,bevelSegments:3,curveSegments:12})
  const starMesh=new THREE.Mesh(starGeo,brass);starMesh.position.z=-.012;badge.add(starMesh)
  const seal=new THREE.Mesh(new THREE.CircleGeometry(.115,32),new THREE.MeshPhysicalMaterial({map:labelTexture('SHERIFF','FRONTIER'),metalness:.45,roughness:.45}));seal.position.z=.029;badge.add(seal)
  for(let i=0;i<6;i++){
    const a=Math.PI/2+i*Math.PI/3,node=new THREE.Mesh(new THREE.SphereGeometry(.022,12,8),brass);node.position.set(Math.cos(a)*.223,Math.sin(a)*.223,.014);badge.add(node)
  }
  const nail=new THREE.Mesh(new THREE.SphereGeometry(.018,12,8),new THREE.MeshStandardMaterial({color:'#403228',metalness:.8,roughness:.75}));nail.position.z=.038;badge.add(nail)

  const shardMaterial=new THREE.MeshPhysicalMaterial({color:'#d69642',metalness:.10,roughness:.13,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide,clearcoat:.45})
  const shards=particlePool(group,new THREE.TetrahedronGeometry(1,0),shardMaterial,52,rng)
  const scattered=particlePool(group,casingGeo,brass,24,rng)
  const sparks=particlePool(group,new THREE.TetrahedronGeometry(.014,0),new THREE.MeshBasicMaterial({color:'#ffd78a',toneMapped:false}),22,rng,3)
  let bottleTimer=0,ammoTimer=0,badgeSpin=0,ammoOpen=false
  const targets=[]
  for(const [id,root] of [['bottle',bottle],['ammo',ammo],['badge',badge]])root.traverse(obj=>{if(obj.isMesh){obj.userData.prop=id;targets.push(obj)}})
  function hit(pointer){
    camera.updateMatrixWorld(true);group.updateMatrixWorld(true);ray.setFromCamera(pointer,camera)
    return ray.intersectObjects(targets.filter(o=>!(o.userData.prop==='bottle'&&bottleTimer>0)&&!(o.userData.prop==='ammo'&&ammoTimer>0)),false)[0]?.object.userData.prop??null
  }
  return {
    hit,
    layout(){
      const narrow=camera.aspect<.85
      bottle.position.x=narrow?-.64:-1.22;ammo.position.x=narrow?.67:1.28;badgeStand.position.x=narrow?-1.07:-3.45
      group.updateMatrixWorld(true)
    },
    shoot(pointer){
      const id=hit(pointer);if(!id)return null
      if(id==='bottle'){
        bottleTimer=5;bottle.visible=false;bottle.getWorldPosition(origin);origin.y+=.36
        shards.burst(origin,46,2.7,3.7,[.062,.031,.012]);glassShatter()
      }else if(id==='ammo'){
        ammoTimer=6;ammoOpen=true;loose.visible=false;ammo.getWorldPosition(origin);origin.y+=.26
        scattered.burst(origin,19,4.5,3.1,[.8,.8,.8]);woodBurst()
      }else{
        badgeSpin=19;badge.getWorldPosition(origin);sparks.burst(origin,21,.5,2.7,[1,1,1]);ricochet()
      }
      return id
    },
    update(dt){
      if(bottleTimer>0){bottleTimer=Math.max(0,bottleTimer-dt);if(!bottleTimer)bottle.visible=true}
      if(ammoTimer>0){ammoTimer=Math.max(0,ammoTimer-dt);if(!ammoTimer){ammoOpen=false;loose.visible=true}}
      lid.rotation.x=THREE.MathUtils.lerp(lid.rotation.x,ammoOpen?-2.10:0,1-Math.exp(-12*dt))
      badge.rotation.y+=badgeSpin*dt;badgeSpin*=Math.exp(-2.2*dt)
      if(badgeSpin<.1){badgeSpin=0;const turn=Math.round(badge.rotation.y/(Math.PI*2))*Math.PI*2;badge.rotation.y=THREE.MathUtils.lerp(badge.rotation.y,turn,1-Math.exp(-4*dt))}
      shards.update(dt);scattered.update(dt);sparks.update(dt)
    },
    state(){return {bottleIntact:bottleTimer===0,ammoOpen,badgeSpinning:badgeSpin>.1}}
  }
}
