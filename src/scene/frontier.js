import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from './primitives.js'
import { woodMaterial, sandstoneMaterial, canvasTexture } from './materials.js'
import { beveledBox, fractalNoise } from './geometry.js'
import { frontierLighting as lighting } from './lighting.js'

const SUN_DIR=new THREE.Vector3(...lighting.sunPosition).normalize()
export function createSunsetSky(){
  const sky=new Sky();sky.scale.setScalar(320)
  const u=sky.material.uniforms
  // Three r188 folds turbidity into the Mie coefficient.
  u.sunPosition.value.set(...lighting.sunPosition);u.rayleigh.value=lighting.rayleigh;u.mieCoefficient.value=lighting.mieCoefficient*lighting.turbidity/2;u.mieDirectionalG.value=lighting.mieDirectionalG
  return sky
}
function groundHeight(x,z){
  const banks=Math.min(9,Math.pow(Math.abs(x)/32,1.45)*1.5)
  const creek=-1.25*Math.exp(-Math.pow((x-Math.sin(z*.045)*8)/7,2))
  const detail=fractalNoise(x*.068,z*.068,1,5)*2.6+fractalNoise(x*.27,z*.27,8,3)*.30
  return -2.1+banks+creek+detail
}
function desert(){
  const geo=new THREE.PlaneGeometry(290,270,220,200)
  geo.rotateX(-Math.PI/2);geo.translate(0,-1.7,-97)
  const pos=geo.attributes.position,colors=[],low=new THREE.Color('#8f5636'),high=new THREE.Color('#c7945e')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,groundHeight(x,z))
    const n=fractalNoise(x*.115,z*.115,12,4)
    const c=low.clone().lerp(high,THREE.MathUtils.clamp(.53+n*.7,0,1));colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const material=sandstoneMaterial([17,17],false);material.flatShading=false
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;return mesh
}
const bands=['#a65c3b','#864b35','#c1784c','#ad6949','#95573b','#be8157','#a65f40','#c28b60','#9b593c','#c37c4d','#b26f4a','#96583d','#cf9769','#b9764e','#d09b6c'].map(c=>new THREE.Color(c))
function mesa(x,z,width,depth,height,seed,material){
  const sides=76,rows=46
  const profile=[1.40,1.26,1.09,1.00,.96,.95,.86,.85,.78,.79,.71,.67,.62,.60,.57,.54]
  const coords=[],colors=[],uvs=[],index=[]
  for(let j=0;j<=rows;j++){
    const t=j/rows,p=t*(profile.length-1),i0=Math.min(profile.length-2,Math.floor(p)),base=THREE.MathUtils.lerp(profile[i0],profile[i0+1],p-i0)
    for(let i=0;i<=sides;i++){
      const a=i/sides*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a)
      const broad=fractalNoise(ca*1.7+seed*.012,sa*1.7,t*.42,3)
      const fractures=fractalNoise(ca*4.7+seed*.019,sa*4.7,t*2.4,4)
      const shelf=Math.sin(t*height*4.5+fractalNoise(ca,sa,seed*.01,2)*2)*.012
      const radius=base*(1+broad*.30+fractures*.15+shelf)
      const y=t*height+Math.sin(a*3+seed)*.05+(t>.88?fractalNoise(ca*3,sa*3,seed*.03,3)*height*.065*(t-.88)/.12:0)
      coords.push(ca*width*radius+Math.sin(t*7)*width*.026,y,sa*depth*radius)
      const bandT=THREE.MathUtils.clamp(t*bands.length+fractures*.35,0,bands.length-1.001)
      const bi=Math.min(bands.length-2,Math.floor(bandT))
      const color=bands[bi].clone().lerp(bands[bi+1],THREE.MathUtils.smoothstep(bandT-bi,.38,.64)).multiplyScalar(.91+fractures*.18+broad*.10)
      colors.push(color.r,color.g,color.b);uvs.push(i/sides,t)
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
    const a=j*(sides+1)+i,b=a+1,c=a+sides+1,d=c+1;index.push(a,c,b,b,c,d)
  }
  const top=coords.length/3;coords.push(0,height,0);colors.push(.53,.29,.16);uvs.push(.5,1)
  for(let i=0;i<sides;i++)index.push(rows*(sides+1)+i,top,rows*(sides+1)+i+1)
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(index);g.computeVertexNormals()
  const rock=new THREE.Mesh(g,material);rock.position.set(x,-1.9,z);rock.receiveShadow=true;return rock
}

function ribbedCylinder(top,bottom,height,ribs=12){
  const g=new THREE.CylinderGeometry(top,bottom,height,72,24)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<.025)continue
    const a=Math.atan2(z,x),f=1+.105*Math.cos(a*ribs)+.023*Math.sin(p.getY(i)*8+a*2)
    p.setX(i,x*f);p.setZ(i,z*f)
  }
  g.computeVertexNormals();return g
}
function cactus(x,z,s,mat,near){
  const g=new THREE.Group();g.position.set(x,groundHeight(x,z),z);g.scale.setScalar(s)
  const trunk=new THREE.Mesh(ribbedCylinder(.16,.22,2.5),mat);trunk.position.y=1.25;g.add(trunk)
  const top=new THREE.Mesh(new THREE.SphereGeometry(.163,32,14),mat);top.position.y=2.5;g.add(top)
  for(const [side,level,length] of [[-1,.86,.93],[1,1.34,.78]]){
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,level,0),new THREE.Vector3(side*.29,level+.015,0),new THREE.Vector3(side*.54,level+.2,0),new THREE.Vector3(side*.59,level+.55,0),new THREE.Vector3(side*.55,level+length,0)])
    const segments=36,radial=40,geo=new THREE.TubeGeometry(curve,segments,.12,radial,false),p=geo.attributes.position,v=new THREE.Vector3()
    for(let j=0;j<=segments;j++){const center=curve.getPointAt(j/segments);for(let k=0;k<=radial;k++){const i=j*(radial+1)+k;v.fromBufferAttribute(p,i).sub(center).multiplyScalar(1+.095*Math.cos(k/radial*Math.PI*2*10)).add(center);p.setXYZ(i,v.x,v.y,v.z)}}
    geo.computeVertexNormals();g.add(new THREE.Mesh(geo,mat))
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.12,24,12),mat);cap.position.copy(curve.getPoint(1));g.add(cap)
  }
  if(near){
    const needles=new THREE.InstancedMesh(new THREE.ConeGeometry(.006,.055,4),new THREE.MeshStandardMaterial({color:'#d2b879',roughness:.85}),12*13)
    const dummy=new THREE.Object3D(),normal=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0)
    for(let row=0;row<13;row++)for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2,y=.15+row*.17,r=THREE.MathUtils.lerp(.22,.16,y/2.5)*1.1
      normal.set(Math.cos(a),.22,Math.sin(a)).normalize();dummy.position.set(Math.cos(a)*r,y,Math.sin(a)*r);dummy.quaternion.setFromUnitVectors(axis,normal);dummy.updateMatrix();needles.setMatrixAt(row*12+i,dummy.matrix)
    }
    g.add(needles)
  }
  g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){o.castShadow=near;o.receiveShadow=true}})
  return g
}
function cactusMaterial(){
  const map=canvasTexture((ctx,w,h)=>{
    const rng=random(519);ctx.fillStyle='#63714b';ctx.fillRect(0,0,w,h)
    for(let i=0;i<950;i++){ctx.fillStyle=rng()>.5?'rgba(32,44,22,.12)':'rgba(175,180,113,.14)';ctx.fillRect(rng()*w,rng()*h,1+rng()*3,10+rng()*160)}
  },512);map.colorSpace=THREE.SRGBColorSpace
  return new THREE.MeshPhysicalMaterial({map,roughness:.82,clearcoat:.08,clearcoatRoughness:.8})
}
function buildPorch(){
  const g=new THREE.Group(),wood=woodMaterial(),dark=woodMaterial({dark:true})
  const metal=new THREE.MeshStandardMaterial({color:'#5a3526',metalness:.75,roughness:.77}),rng=random(34),dummy=new THREE.Object3D()
  const geo=new RoundedBoxGeometry(.43,.16,7.9,2,.025),floor=new THREE.InstancedMesh(geo,wood,24)
  for(let i=0;i<24;i++){
    dummy.position.set(-5.05+i*.44,-.05,5.4);dummy.rotation.set(0,(rng()-.5)*.003,0);dummy.scale.setScalar(1);dummy.updateMatrix();floor.setMatrixAt(i,dummy.matrix)
    floor.setColorAt(i,new THREE.Color().setScalar(.78+rng()*.22))
  }
  floor.castShadow=floor.receiveShadow=true;g.add(floor)
  g.add(beveledBox(10.9,.28,.32,dark,0,.03,1.52,.028))
  for(let i=0;i<13;i++){
    const x=-5.1+i*.85
    g.add(beveledBox(i%4===0?.23:.105,1.28,i%4===0?.23:.105,dark,x,.68,1.67,.018))
    if(i%4===0)g.add(beveledBox(.31,.09,.31,wood,x,1.36,1.67,.018))
  }
  g.add(beveledBox(10.8,.19,.33,wood,0,1.28,1.67,.035))
  g.add(beveledBox(10.6,.13,.15,dark,0,.42,1.65,.018))
  for(const x of [-4.8,4.8]){
    g.add(beveledBox(.32,5.7,.36,dark,x,2.85,2.05,.035),beveledBox(.48,.30,.50,wood,x,.25,2.05,.025),beveledBox(.45,.22,.48,wood,x,5.15,2.05,.028))
  }
  g.add(beveledBox(10.6,.34,.47,dark,0,5.6,2.05,.035))
  const nails=new THREE.InstancedMesh(new THREE.CylinderGeometry(.019,.022,.012,12),metal,24*6+10)
  let n=0
  for(let i=0;i<24;i++)for(const dz of [2.0,5.8,8.7])for(const dx of [-.135,.135]){
    dummy.position.set(-5.05+i*.44+dx,.036,dz);dummy.rotation.set(0,rng()*6,0);dummy.scale.setScalar(1);dummy.updateMatrix();nails.setMatrixAt(n++,dummy.matrix)
  }
  for(let i=0;i<10;i++){dummy.position.set(-4.65+i*1.03,1.382,1.67);dummy.updateMatrix();nails.setMatrixAt(n++,dummy.matrix)}
  nails.receiveShadow=true;g.add(nails);return g
}
function vegetation(world){
  const rng=random(271),dummy=new THREE.Object3D()
  const rockGeo=new THREE.IcosahedronGeometry(1,2),p=rockGeo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+fractalNoise(x*2,y*2,z*2,3)*.29;p.setXYZ(i,x*f,y*f,z*f)
  }
  rockGeo.computeVertexNormals()
  const rocks=new THREE.InstancedMesh(rockGeo,new THREE.MeshStandardMaterial({color:'#b99b79',roughness:.98}),185)
  for(let i=0;i<185;i++){
    const x=(rng()-.5)*68,z=-rng()*65-3,s=.08+Math.pow(rng(),2)*.68
    dummy.position.set(x,groundHeight(x,z)+s*.12,z);dummy.rotation.set(rng()*3,rng()*6,rng()*3);dummy.scale.set(s*1.45,s*.65,s);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);rocks.setColorAt(i,new THREE.Color().setRGB(.65+rng()*.29,.56+rng()*.20,.44+rng()*.14))
  }
  rocks.castShadow=rocks.receiveShadow=true;world.add(rocks)
  const plantMesh=new THREE.InstancedMesh(new THREE.ConeGeometry(.035,.45,5),new THREE.MeshStandardMaterial({color:'#a79e70',roughness:1}),85*9)
  let k=0
  for(let i=0;i<85;i++){
    const x=(rng()-.5)*54,z=-rng()*52-4,y=groundHeight(x,z),s=.45+rng()*.9
    for(let j=0;j<9;j++){
      const a=j*2.4;dummy.position.set(x+Math.cos(a)*.10*s,y+.14*s,z+Math.sin(a)*.10*s);dummy.rotation.set((rng()-.5)*1.7,a,(rng()-.5)*1.7);dummy.scale.set(s*.7,s*(.55+rng()*.65),s*.7);dummy.updateMatrix();plantMesh.setMatrixAt(k++,dummy.matrix);plantMesh.setColorAt(k-1,new THREE.Color().setRGB(.55+rng()*.28,.56+rng()*.22,.40+rng()*.18))
    }
  }
  world.add(plantMesh)
  const twig=[]
  for(let i=0;i<95;i++){
    const a=rng()*Math.PI*2,b=rng()*Math.PI,r=.2+rng()*.13
    const v=new THREE.Vector3(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)).multiplyScalar(r)
    const other=v.clone().multiplyScalar(.65+rng()*.45).add(new THREE.Vector3((rng()-.5)*.23,(rng()-.5)*.23,(rng()-.5)*.23))
    twig.push(v.x,v.y,v.z,other.x,other.y,other.z)
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(twig,3))
  const tumble=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#9a794c'}));tumble.position.set(-6,0,-9);world.add(tumble)
  return dt=>{tumble.position.x+=dt*.55;if(tumble.position.x>12)tumble.position.x=-12;tumble.position.y=groundHeight(tumble.position.x,tumble.position.z)+.29;tumble.rotation.z-=dt*1.7;tumble.rotation.y+=dt*.21}
}
function floatingDust(){
  const rng=random(57),count=160,positions=new Float32Array(count*3),drift=new Float32Array(count)
  for(let i=0;i<count;i++){positions[i*3]=(rng()-.5)*19;positions[i*3+1]=rng()*8-.5;positions[i*3+2]=rng()*30-24;drift[i]=.12+rng()*.36}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3))
  const mat=new THREE.PointsMaterial({color:'#ffdfa0',size:.041,transparent:true,opacity:.26,depthWrite:false,sizeAttenuation:true})
  const points=new THREE.Points(geo,mat);points.frustumCulled=false
  return {points,update(dt){for(let i=0;i<count;i++){positions[i*3]+=dt*drift[i];if(positions[i*3]>10)positions[i*3]=-10;positions[i*3+1]+=Math.sin(i*1.9)*dt*.025}geo.attributes.position.needsUpdate=true}}
}
export function createFrontier(scene,externalSky=false){
  const world=new THREE.Group();world.name='Frontier';scene.add(world)
  scene.fog=new THREE.Fog(lighting.fogColor,lighting.fogNear,lighting.fogFar)
  if(!externalSky)world.add(createSunsetSky())
  world.add(desert(),buildPorch())
  const formations=[
    [-21,-17,9,8,12],[20,-20,9,10,15],[-33,-39,13,12,20],[35,-42,15,13,19],
    [-15,-56,9,10,14],[17,-63,8,12,17],[-43,-84,19,13,20],[47,-91,19,17,25],
    [-4,-100,20,15,16],[24,-124,20,13,24],[-34,-135,25,19,19],[68,-135,25,17,28],
    [-77,-75,23,18,26],[5,-159,30,20,18]
  ]
  const rockMaterial=sandstoneMaterial([4,3]);rockMaterial.flatShading=false
  formations.forEach((a,i)=>world.add(mesa(...a,211+i*53,rockMaterial)))
  const updateVegetation=vegetation(world),green=cactusMaterial()
  for(const [x,z,s] of [[-7,-4,1.25],[7,-6,1.4],[-10,-12,.95],[12,-18,1.4],[-19,-26,1.1],[4,-27,.7],[-4,-15,.65],[22,-34,1.05]])world.add(cactus(x,z,s,green,z>-19))
  world.add(new THREE.HemisphereLight('#efe3d0','#65503e',lighting.hemisphereIntensity))
  const sun=new THREE.DirectionalLight('#ffd3a1',lighting.sunIntensity)
  sun.position.copy(SUN_DIR).multiplyScalar(28);sun.position.y=8;sun.target.position.set(0,0,0);world.add(sun,sun.target)
  // Low-intensity frontal bounce light reveals the poster ink and steel detail.
  const fill=new THREE.DirectionalLight('#fff0da',lighting.fillIntensity);fill.position.set(-6,5,12);world.add(fill)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.6,far:65});sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;sun.shadow.radius=2
  const dust=floatingDust();world.add(dust.points)
  return {world,update(dt){dust.update(dt);updateVegetation(dt)}}
}
