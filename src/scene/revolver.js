import * as THREE from 'three'
import { cylinder, random } from './primitives.js'
import { woodMaterial, metalMaterial, canvasTexture } from './materials.js'
import { beveledBox, lathe } from './geometry.js'
import { createWeaponFx } from './weaponFx.js'
import { cylinderClick } from '../audio/sounds.js'

function axial(radius,length,mat,x,y,z,segments=48){
  const m=cylinder(radius,radius,length,mat,x,y,z,segments);m.rotation.x=Math.PI/2;return m
}
function sideProfile(points,thickness,material,bevel=.015){
  const shape=new THREE.Shape()
  // Rounded silhouette with curved transitions between profile landmarks.
  const vector=points.map(([z,y])=>new THREE.Vector2(-z,y))
  for(let i=0;i<vector.length;i++){
    const prev=vector[(i+vector.length-1)%vector.length],p=vector[i],next=vector[(i+1)%vector.length]
    const a=p.clone().lerp(prev,.16),b=p.clone().lerp(next,.16)
    if(i===0)shape.moveTo(a.x,a.y);else shape.lineTo(a.x,a.y)
    shape.quadraticCurveTo(p.x,p.y,b.x,b.y)
  }
  shape.closePath()
  const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:5,curveSegments:10,steps:1})
  geo.translate(0,0,-thickness/2);geo.computeVertexNormals()
  const m=new THREE.Mesh(geo,material);m.rotation.y=Math.PI/2;return m
}
function ring(radius,tube,mat,x,y,z){
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,12,48),mat);mesh.position.set(x,y,z);return mesh
}
function screw(mat,slotMat,x,y,z){
  const g=new THREE.Group();g.position.set(x,y,z)
  const m=cylinder(.024,.024,.017,mat,0,0,0,24);m.rotation.z=Math.PI/2
  const slot=beveledBox(.019,.007,.034,slotMat,0,0,0,.002,false);slot.rotation.x=.4;g.add(m,slot);return g
}
function flutedCylinder(mat){
  const geometry=new THREE.CylinderGeometry(.176,.176,.38,84,24)
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z)
    if(r<.13)continue
    const a=Math.atan2(z,x),flute=Math.pow(Math.max(0,Math.cos(a*6)),4)
    const along=Math.pow(Math.max(0,Math.sin((y/.38+.5)*Math.PI)),.65)
    const k=1-.19*flute*along;p.setX(i,x*k);p.setZ(i,z*k)
  }
  geometry.computeVertexNormals()
  const mesh=new THREE.Mesh(geometry,mat);mesh.rotation.x=Math.PI/2;return mesh
}
function caseHardened(){
  const mat=metalMaterial({color:'#75808c',roughness:.55})
  mat.map=canvasTexture((ctx,w,h)=>{
    const rng=random(720);ctx.fillStyle='#696867';ctx.fillRect(0,0,w,h)
    const colors=['rgba(80,112,163,.22)','rgba(162,114,63,.27)','rgba(46,48,59,.27)','rgba(150,144,114,.20)']
    for(let i=0;i<220;i++){const x=rng()*w,y=rng()*h,r=25+rng()*130,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colors[i%colors.length]);g.addColorStop(1,'rgba(80,80,80,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
  },512)
  mat.map.colorSpace=THREE.SRGBColorSpace;mat.metalness=.87;return mat
}

export function createRevolver(camera,world) {
  const mount=new THREE.Group(),gun=new THREE.Group()
  mount.name='Sculpted first-person revolver';camera.add(mount);mount.add(gun)
  const steel=metalMaterial({color:'#3a4758',roughness:.73});Object.assign(steel,{metalness:.92,roughness:.22,clearcoat:.35,clearcoatRoughness:.23})
  const edge=metalMaterial({color:'#858d94',roughness:.36})
  const frame=caseHardened()
  const black=new THREE.MeshStandardMaterial({color:'#0b0d10',metalness:.65,roughness:.43})
  const brass=metalMaterial({color:'#c69a52',brass:true,roughness:.42})
  const walnut=woodMaterial({dark:true});walnut.roughness=.55;walnut.clearcoat=.16

  // Continuous tapered visual barrel profile with a recessed dark muzzle.
  gun.add(lathe([[.052,-.50],[.052,-.42],[.079,-.42],[.088,-.50],[.096,-.46],[.096,-.28],[.099,.08],[.114,.43],[.112,.48],[0,.48]],steel,0,.17,-.78,64,true))
  gun.add(axial(.051,.007,black,0,.17,-1.20,48))
  gun.add(ring(.069,.009,edge,0,.17,-1.279))
  gun.add(sideProfile([[-1.20,.24],[-1.11,.245],[-1.11,.31],[-1.16,.34],[-1.20,.29]],.035,steel,.004))
  gun.add(lathe([[0,-.38],[.047,-.38],[.052,-.34],[.039,-.29],[.039,.29],[.050,.33],[0,.33]],steel,.122,.085,-.77,48,true))
  gun.add(axial(.026,.60,edge,.122,.085,-.76));gun.add(axial(.053,.05,steel,.122,.085,-1.12))
  // Rounded top strap, case-hardened forward and rear frame.
  gun.add(beveledBox(.23,.062,.61,frame,0,.365,-.10,.026,false))
  gun.add(beveledBox(.245,.073,.56,frame,0,-.024,-.08,.027,false))
  gun.add(sideProfile([[-.45,.34],[-.35,.33],[-.29,.21],[-.33,.037],[-.45,-.035],[-.50,.1]],.21,frame,.025))
  gun.add(sideProfile([[.15,.34],[.32,.33],[.39,.20],[.31,.03],[.22,-.085],[.10,-.07],[.10,.25]],.225,frame,.025))
  const drum=new THREE.Group();drum.position.set(0,.17,-.05);gun.add(drum)
  drum.add(flutedCylinder(steel),ring(.168,.008,edge,0,0,.192),ring(.168,.008,edge,0,0,-.192))
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.cos(a)*.112,y=Math.sin(a)*.112
    drum.add(axial(.043,.008,black,x,y,-.193,24))
    drum.add(axial(.036,.014,brass,x,y,.195,32))
    drum.add(ring(.027,.003,edge,x,y,.205))
    drum.add(axial(.013,.009,edge,x,y,.208,24))
  }
  gun.add(axial(.026,.46,edge,0,.17,-.038,24))
  // Rounded hammer spur and checkered grip surface.
  const hammer=new THREE.Group();hammer.position.set(0,.24,.28);gun.add(hammer)
  hammer.add(sideProfile([[0,-.025],[.085,.01],[.09,.09],[.062,.15],[.02,.19],[-.035,.155],[-.058,.10]],.085,frame,.012))
  for(let i=0;i<6;i++)hammer.add(beveledBox(.092,.008,.035,edge,0,.142+i*.01,.046-i*.008,.002,false))
  for(let i=0;i<3;i++)hammer.add(beveledBox(.008,.019,.055,steel,-.031+i*.031,.176,.015,.002,false))
  const guardCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.035,-.15),new THREE.Vector3(0,-.17,-.17),new THREE.Vector3(0,-.268,-.04),new THREE.Vector3(0,-.25,.14),new THREE.Vector3(0,-.14,.25),new THREE.Vector3(0,-.06,.23)])
  const guard=new THREE.Mesh(new THREE.TubeGeometry(guardCurve,40,.022,16,false),brass);guard.scale.x=1.6;gun.add(guard)
  const trigger=new THREE.Group();trigger.position.set(0,-.018,.07)
  trigger.add(sideProfile([[0,0],[-.02,-.065],[.01,-.12],[.045,-.17],[.072,-.155],[.042,-.09],[.038,0]],.062,steel,.008))
  gun.add(trigger)
  // Curved walnut palm swell and inlaid brass medallions.
  gun.add(sideProfile([[.145,.01],[.30,.064],[.36,.015],[.39,-.13],[.455,-.30],[.57,-.435],[.54,-.48],[.35,-.46],[.26,-.37],[.20,-.22],[.18,-.1]],.165,walnut,.048))
  gun.add(sideProfile([[.32,.065],[.37,.05],[.40,-.11],[.46,-.29],[.60,-.438],[.57,-.48],[.52,-.45],[.42,-.30],[.34,-.08]],.19,frame,.012))
  for(const sign of [-1,1]){
    gun.add(screw(brass,black,sign*.12,-.27,.34),screw(edge,black,sign*.126,.13,.24))
    const medallion=cylinder(.047,.047,.013,brass,sign*.114,-.15,.285,40);medallion.rotation.z=Math.PI/2;gun.add(medallion)
    const engraved=ring(.035,.003,edge,sign*.124,-.15,.285);engraved.rotation.y=Math.PI/2;gun.add(engraved)
  }
  const flash=new THREE.PointLight('#ffae66',0,5,2);flash.position.set(0,.17,-1.34);gun.add(flash)
  gun.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false}})
  gun.scale.setScalar(.77)
  const fx=world?createWeaponFx(world):null
  let fired=99,cocking=99,turn=0,targetTurn=0
  const aim=new THREE.Vector3(),origin=new THREE.Vector3(),targetQuat=new THREE.Quaternion()
  const look=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),muzzle=new THREE.Vector3(),eject=new THREE.Vector3(),orientation=new THREE.Quaternion()
  const damp=(a,b,lambda,dt)=>THREE.MathUtils.lerp(a,b,1-Math.exp(-lambda*dt))
  return {
    mount,
    shoot(){
      fired=0;cocking=0;targetTurn+=Math.PI/3;cylinderClick()
      gun.updateWorldMatrix(true,false)
      muzzle.set(0,.17,-1.37);gun.localToWorld(muzzle)
      eject.set(.17,.19,.08);gun.localToWorld(eject)
      gun.getWorldQuaternion(orientation);fx?.fire(muzzle,eject,orientation)
    },
    reload(){cocking=0;if(fired>.22)targetTurn+=Math.PI/3},
    update(dt,pointer,time,rise=1){
      fired+=dt;cocking+=dt;fx?.update(dt)
      const aspect=camera.aspect||1,narrow=aspect<.85
      mount.position.set(narrow?.29:.59,(narrow?-.43:-.49)-(1-rise)*1.35,-1.47+(1-rise)*.12)
      const kick=fired<.38?Math.sin(Math.min(fired/.045,1)*Math.PI/2)*Math.exp(-fired*10)*.29:0
      const viewHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*10
      aim.set(pointer.x*viewHeight*aspect,pointer.y*viewHeight,-10);origin.copy(mount.position)
      look.lookAt(origin,aim,up);targetQuat.setFromRotationMatrix(look)
      mount.quaternion.slerp(targetQuat,1-Math.exp(-10*dt))
      gun.position.set(Math.sin(time*1.3)*.009,Math.sin(time*1.8)*.012,kick*.72)
      gun.rotation.set(kick,0,-.05+Math.sin(time*.9)*.009)
      hammer.rotation.x=fired<.07?.48*(1-fired/.07):cocking<.45?-Math.sin(cocking/.45*Math.PI)*.56:0
      trigger.rotation.x=fired<.12?-.22:0
      turn=damp(turn,targetTurn,15,dt);drum.rotation.z=turn
      flash.intensity=Math.max(0,1-fired/.075)*22
    }
  }
}
