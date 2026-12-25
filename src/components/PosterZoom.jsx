import { useLayoutEffect, useRef } from 'react'
import { projects } from '../data/portfolio.js'

export default function PosterZoom({poster}){
  const canvasRef=useRef(null)
  const {id,image}=poster
  const project=projects.find(p=>p.id===id)

  useLayoutEffect(()=>{
    const canvas=canvasRef.current
    const ctx=canvas?.getContext('2d')
    if(!ctx||!image)return
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
  },[image])

  return <aside className="poster-zoom" aria-label={project?.name+' enlarged wanted poster'}>
    <div className="poster-zoom-frame">
      <canvas ref={canvasRef} width={image.width} height={image.height} role="img"
        aria-label={project?.name+' — '+project?.category+'. '+project?.tagline}/>
    </div>
    <div className="poster-zoom-hint">Click the board to inspect dossier</div>
  </aside>
}
