import * as THREE from 'three'
import { random } from './primitives.js'

export function canvasTexture(draw, width=1024, height=width) {
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  draw(canvas.getContext('2d'),width,height)
  const tex=new THREE.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.anisotropy=4
  return tex
}

// Derive tangent-space normals and roughness from the same sampled height field.
// This preserves aligned detail across all channels instead of unrelated noise.
function surfaceMaps(heightMap, repeat, minRough=.36, maxRough=.92, strength=3) {
  const source=heightMap.image, n=source.width, h=source.height
  const pixels=source.getContext('2d').getImageData(0,0,n,h)?.data
  heightMap.repeat.set(...repeat)
  if(!pixels)return {bumpMap:heightMap}
  const nCanvas=document.createElement('canvas'),rCanvas=document.createElement('canvas')
  nCanvas.width=rCanvas.width=n;nCanvas.height=rCanvas.height=h
  const nc=nCanvas.getContext('2d'),rc=rCanvas.getContext('2d')
  const normals=nc.createImageData(n,h),rough=rc.createImageData(n,h)
  const sample=(x,y)=>pixels[((y+h)%h*n+(x+n)%n)*4]/255
  for(let y=0;y<h;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4
    const dx=(sample(x+1,y)-sample(x-1,y))*strength
    const dy=(sample(x,y+1)-sample(x,y-1))*strength
    const l=Math.sqrt(dx*dx+dy*dy+1)
    normals.data[i]=128-dx/l*127;normals.data[i+1]=128+dy/l*127;normals.data[i+2]=128+127/l;normals.data[i+3]=255
    const value=(minRough+(maxRough-minRough)*(1-sample(x,y)))*255
    rough.data[i]=rough.data[i+1]=rough.data[i+2]=value;rough.data[i+3]=255
  }
  nc.putImageData(normals,0,0);rc.putImageData(rough,0,0)
  const normalMap=new THREE.CanvasTexture(nCanvas),roughnessMap=new THREE.CanvasTexture(rCanvas)
  for(const t of [normalMap,roughnessMap]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=4}
  return {bumpMap:heightMap,normalMap,roughnessMap}
}

function grain(ctx,n,h,rng,base,dark,light,count=3000){
  ctx.fillStyle=base;ctx.fillRect(0,0,n,h)
  for(let i=0;i<count;i++){
    const y=rng()*h,x=rng()*n
    ctx.beginPath();ctx.moveTo(x-n,y)
    ctx.bezierCurveTo(x-n*.4,y+(rng()-.5)*15,x+n*.4,y+(rng()-.5)*11,x+n,y)
    ctx.lineWidth=.25+rng()*2.6;ctx.strokeStyle=rng()>.5?dark:light;ctx.stroke()
  }
}

export function woodMaterial({dark=false,repeat=[1,1]}={}) {
  const map=canvasTexture((ctx,n,h)=>{
    const rng=random(dark?213:36)
    grain(ctx,n,h,rng,dark?'#4f3020':'#825e42','rgba(44,24,14,.24)','rgba(232,191,133,.18)',4200)
    for(let i=0;i<11;i++){
      const x=rng()*n,y=rng()*h
      for(let j=0;j<13;j++){
        ctx.beginPath();ctx.ellipse(x,y,6+j*8,2+j*2.4,.06,0,Math.PI*2)
        ctx.strokeStyle='rgba(46,25,14,.19)';ctx.lineWidth=1.2;ctx.stroke()
      }
    }
    for(let i=0;i<2400;i++){
      ctx.fillStyle=rng()>.5?'rgba(211,185,145,.07)':'rgba(22,13,7,.10)'
      ctx.fillRect(rng()*n,rng()*h,rng()*65+2,1)
    }
  },1536)
  map.colorSpace=THREE.SRGBColorSpace;map.repeat.set(...repeat)
  const height=canvasTexture((ctx,n,h)=>grain(ctx,n,h,random(181),'#888','rgba(20,20,20,.30)','rgba(230,230,230,.24)',3300),1024)
  return new THREE.MeshPhysicalMaterial({map,...surfaceMaps(height,repeat,.58,.96,2.2),bumpScale:.025,roughness:1,metalness:0,clearcoat:dark?.08:0,clearcoatRoughness:.68,normalScale:new THREE.Vector2(.65,.65)})
}

export function metalMaterial({color='#374553',brass=false,roughness=.42}={}){
  const height=canvasTexture((ctx,n,h)=>{
    const rng=random(brass?991:312)
    ctx.fillStyle='#929292';ctx.fillRect(0,0,n,h)
    for(let i=0;i<5200;i++){
      const y=rng()*h,x=rng()*n
      ctx.fillStyle=rng()>.5?'rgba(35,35,35,.14)':'rgba(225,225,225,.19)'
      ctx.fillRect(x,y,20+rng()*n*.5,.3+rng()*1.1)
    }
    if(brass){
      ctx.strokeStyle='rgba(32,32,32,.35)';ctx.lineWidth=2
      for(let i=0;i<8;i++){ctx.beginPath();ctx.ellipse(n*.5,h*.5,30+i*n*.05,18+i*h*.035,0,0,Math.PI*2);ctx.stroke()}
    }
  },1024)
  return new THREE.MeshPhysicalMaterial({color,metalness:brass?.82:.9,roughness:1,...surfaceMaps(height,[1,1],roughness*.55,roughness*1.5,1.3),bumpScale:.006,normalScale:new THREE.Vector2(.35,.35),clearcoat:.18,clearcoatRoughness:.28})
}

export function parchmentMaterial(){
  const map=canvasTexture((ctx,n,h)=>{
    const rng=random(472)
    ctx.fillStyle='#e1c38f';ctx.fillRect(0,0,n,h)
    for(let i=0;i<18000;i++){
      ctx.fillStyle=rng()>.5?'rgba(70,40,15,.07)':'rgba(255,247,216,.12)';ctx.fillRect(rng()*n,rng()*h,1+rng()*6,1+rng()*2)
    }
    const g=ctx.createLinearGradient(0,0,n,0)
    g.addColorStop(0,'#8e6339');g.addColorStop(.13,'rgba(116,74,37,0)');g.addColorStop(.87,'rgba(116,74,37,0)');g.addColorStop(1,'#9f7241');ctx.fillStyle=g;ctx.fillRect(0,0,n,h)
    ctx.fillStyle='#613f25';ctx.textAlign='center';ctx.font='bold 70px Georgia';ctx.fillText('RESUME',n/2,h*.18)
    for(let i=0;i<10;i++)ctx.fillRect(n*.15,h*.27+i*h*.052,n*.7-rng()*n*.12,3)
  },1024)
  map.colorSpace=THREE.SRGBColorSpace
  const height=canvasTexture((ctx,n,h)=>grain(ctx,n,h,random(221),'#999','rgba(30,30,30,.12)','rgba(235,235,235,.15)',2200),1024)
  return new THREE.MeshStandardMaterial({map,...surfaceMaps(height,[1,1],.72,.98,1.2),roughness:1,bumpScale:.009,normalScale:new THREE.Vector2(.28,.28)})
}

export function sandstoneMaterial(repeat=[1,1],striated=true){
  const height=canvasTexture((ctx,n,h)=>{
    const rng=random(striated?184:672);ctx.fillStyle='#888';ctx.fillRect(0,0,n,h)
    for(let i=0;i<30000;i++){
      const v=65+Math.floor(rng()*120);ctx.fillStyle='rgba('+v+','+v+','+v+',.37)';ctx.fillRect(rng()*n,rng()*h,1+rng()*5,1+rng()*3)
    }
    if(striated){
      for(let i=0;i<220;i++){
        const y=rng()*h;ctx.strokeStyle=rng()>.5?'rgba(220,220,220,.21)':'rgba(45,45,45,.25)';ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(n*.3,y+(rng()-.5)*14,n*.6,y+(rng()-.5)*15,n,y);ctx.lineWidth=.8+rng()*4;ctx.stroke()
      }
    }else{
      // Overlapping cracked-earth polygons form an irregular dry clay pattern.
      for(let row=-1;row<12;row++)for(let col=-1;col<12;col++){
        const x=col*n/11+(row%2)*n/22,y=row*h/11,r=n/17*(.8+rng()*.35)
        ctx.beginPath();for(let k=0;k<6;k++){const a=(k/6)*Math.PI*2,rr=r*(.8+rng()*.32);const xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;k===0?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy)}ctx.closePath();ctx.strokeStyle='rgba(22,22,22,.48)';ctx.lineWidth=2+rng()*3;ctx.stroke()
      }
    }
  },1024)
  return new THREE.MeshStandardMaterial({vertexColors:true,...surfaceMaps(height,repeat,.77,1,2.0),roughness:1,bumpScale:striated?.17:.055,normalScale:new THREE.Vector2(.75,.75),flatShading:striated})
}
