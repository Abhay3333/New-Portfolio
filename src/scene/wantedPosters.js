import * as THREE from 'three'
import { projects } from '../data/portfolio.js'
import { box, cylinder, random } from './primitives.js'
import { canvasTexture, woodMaterial } from './materials.js'

function posterTexture(project,index) {
  const map=canvasTexture((ctx,w,h)=>{
    const rng=random(80+index)
    ctx.clearRect(0,0,w,h)
    // An irregular paper silhouette, with singed edges and printed ink.
    ctx.beginPath()
    const edge=14
    ctx.moveTo(edge,edge)
    for(let x=edge;x<w-edge;x+=22)ctx.lineTo(x,edge+rng()*12)
    for(let y=edge;y<h-edge;y+=22)ctx.lineTo(w-edge-rng()*12,y)
    for(let x=w-edge;x>edge;x-=22)ctx.lineTo(x,h-edge-rng()*12)
    for(let y=h-edge;y>edge;y-=22)ctx.lineTo(edge+rng()*12,y)
    ctx.closePath();ctx.save();ctx.clip()
    ctx.fillStyle='#dbbc84';ctx.fillRect(0,0,w,h)
    const center=ctx.createRadialGradient(w*.5,h*.45,w*.15,w*.5,h*.48,h*.7)
    center.addColorStop(0,'#f3dcac');center.addColorStop(.7,'#d5a76a');center.addColorStop(1,'#50321c');ctx.fillStyle=center;ctx.fillRect(0,0,w,h)
    for(let i=0;i<22000;i++){
      ctx.fillStyle=rng()>.5?'rgba(73,42,17,.07)':'rgba(255,237,195,.14)'
      ctx.fillRect(rng()*w,rng()*h,1+rng()*7,1+rng()*2.5)
    }
    ctx.strokeStyle='rgba(77,43,22,.75)';ctx.lineWidth=8;ctx.strokeRect(64,64,w-128,h-128);ctx.lineWidth=2;ctx.strokeRect(81,81,w-162,h-162)
    ctx.textAlign='center';ctx.fillStyle='#45281a'
    ctx.font='bold 149px Georgia';ctx.fillText('WANTED',w/2,245,w-160)
    ctx.font='bold 31px Georgia';ctx.fillText('PROJECT BOUNTY',w/2,306)
    ctx.fillRect(143,340,w-286,4)
    // Engraving-like project emblem.
    const cx=w/2,cy=585
    ctx.strokeStyle='#573722';ctx.lineWidth=9;ctx.strokeRect(155,390,w-310,405)
    ctx.lineWidth=2;ctx.strokeRect(172,407,w-344,371)
    ctx.save();ctx.translate(cx,cy)
    ctx.strokeStyle='#533923';ctx.fillStyle='#533923';ctx.lineWidth=13;ctx.lineCap='round';ctx.lineJoin='round'
    if(project.posterMark==='signal'){
      // A stylized oscilloscope / log waveform, not third-party artwork.
      ctx.strokeRect(-210,-117,420,234)
      ctx.beginPath();ctx.moveTo(-165,25);ctx.lineTo(-104,25);ctx.lineTo(-55,-63);ctx.lineTo(0,70);ctx.lineTo(48,-22);ctx.lineTo(170,-22);ctx.stroke()
      for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(-181,-85+i*31);ctx.lineTo(181,-85+i*31);ctx.lineWidth=1;ctx.stroke()}
    }else{
      ctx.strokeRect(-166,-128,332,256);ctx.beginPath();ctx.moveTo(-30,-128);ctx.lineTo(-30,128);ctx.stroke()
      for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(-140,-90+i*34);ctx.lineTo(140,-90+i*34);ctx.lineWidth=4;ctx.stroke()}
      ctx.font='bold 82px Georgia';ctx.fillText('$',75,35)
    }
    ctx.restore()
    ctx.font='bold 96px Georgia';ctx.fillText(project.name.toUpperCase(),w/2,933,w-145)
    ctx.font='bold 32px Georgia';ctx.fillText(project.category.toUpperCase(),w/2,990,w-160)
    ctx.font='italic 37px Georgia';ctx.fillText(project.tagline,w/2,1070,w-150)
    ctx.fillRect(143,1110,w-286,3)
    ctx.font='bold 38px Georgia';ctx.fillText('INSPECT DOSSIER',w/2,1193)
    ctx.font='26px Georgia';ctx.fillText('ABHAY UPADHAYA',w/2,1244)
    for(let i=0;i<18;i++){const x=rng()*w,y=rng()*h;const g=ctx.createRadialGradient(x,y,1,x,y,45+rng()*70);g.addColorStop(0,'rgba(89,42,15,.16)');g.addColorStop(1,'rgba(89,42,15,0)');ctx.fillStyle=g;ctx.fillRect(x-130,y-130,260,260)}
    ctx.restore()
  },1024,1365)
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping
  return map
}

export function createWantedPosters(world,camera){
  const group=new THREE.Group();group.name='Wanted posters';world.add(group)
  const wood=woodMaterial({dark:true}), pin=new THREE.MeshStandardMaterial({color:'#a27a3f',metalness:.8,roughness:.38})
  const entries=projects.map((project,index)=>{
    const stand=new THREE.Group()
    const sign=index===0?-1:1
    stand.position.set(sign*2.8,-1.75,-.95)
    stand.rotation.y=sign*-.10
    const pole=box(.20,5.25,.22,wood,0,2.625,-.08);stand.add(pole)
    const board=box(1.66,2.18,.13,wood,0,4.36,.015);board.userData.projectId=project.id;stand.add(board)
    const frame=[board]
    for(const y of [3.36,5.36]){const trim=box(1.77,.085,.18,wood,0,y,.055);trim.userData.projectId=project.id;stand.add(trim);frame.push(trim)}
    const geometry=new THREE.PlaneGeometry(1.53,2.04,40,32)
    const pos=geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i)
      const curl=Math.pow(Math.abs(x)/.765,6)*Math.pow(Math.abs(y)/1.02,5)*.13
      pos.setZ(i,.045*(1-Math.pow(x/.765,2))+.015*Math.sin(y*5+x*4)+curl)
    }
    geometry.computeVertexNormals()
    const material=new THREE.MeshPhysicalMaterial({map:posterTexture(project,index),roughness:.9,metalness:0,clearcoat:.03,transparent:true,alphaTest:.18,side:THREE.FrontSide,emissive:'#e9b567',emissiveIntensity:0})
    const poster=new THREE.Mesh(geometry,material);poster.position.set(0,4.36,.10);poster.userData.projectId=project.id;poster.receiveShadow=true;stand.add(poster)
    for(const x of [-.69,.69])for(const y of [3.43,5.29]){const nail=cylinder(.027,.027,.032,pin,x,y,.17,10);nail.rotation.x=Math.PI/2;stand.add(nail)}
    group.add(stand)
    return {id:project.id,stand,poster,material,sign,pickables:[poster,...frame]}
  })
  const ray=new THREE.Raycaster(),center=new THREE.Vector3()
  const pickables=entries.flatMap(e=>e.pickables)
  let hovered=null
  function layout(){
    const narrow=camera.aspect<.85
    for(const e of entries){
      const x=narrow?e.sign*1.14:e.sign*2.8
      e.stand.position.x=x
      e.stand.position.z=narrow?-2.0:-.95
      e.stand.scale.set(narrow?.77:1,1,narrow?.77:1)
      e.stand.updateMatrixWorld(true)
    }
  }
  return {
    layout,
    hit(pointer){
      camera.updateMatrixWorld(true);group.updateMatrixWorld(true);ray.setFromCamera(pointer,camera)
      return ray.intersectObjects(pickables,false)[0]?.object.userData.projectId??null
    },
    hover(id){hovered=id},
    preview(id){return entries.find(e=>e.id===id)?.material.map.image??null},
    update(dt){
      for(const e of entries)e.material.emissiveIntensity=THREE.MathUtils.lerp(e.material.emissiveIntensity,e.id===hovered?.28:0,1-Math.exp(-11*dt))
    },
    center(id){
      const e=entries.find(item=>item.id===id)
      return e?e.poster.getWorldPosition(center).clone():null
    },
  }
}
