import { Component, useCallback, useState } from 'react'
import FiberCanvas from './SceneCanvas.fiber.jsx'
import NativeCanvas from './SceneCanvas.native.jsx'

class RendererBoundary extends Component {
  constructor(props){super(props);this.state={error:null}}
  static getDerivedStateFromError(error){return {error}}
  componentDidCatch(error){this.props.onFailure(error)}
  render(){return this.state.error?null:this.props.children}
}

export default function SceneCanvas(props){
  const {onLoading,onError}=props
  const [native,setNative]=useState(false)
  const retryNative=useCallback(error=>{
    console.warn('Fiber renderer failed. Retrying the scene using native Three.js.',error)
    onLoading()
    setNative(true)
  },[onLoading])

  if(native)return <RendererBoundary key="native" onFailure={onError}><NativeCanvas {...props}/></RendererBoundary>
  return <RendererBoundary key="fiber" onFailure={retryNative}><FiberCanvas {...props} onError={retryNative}/></RendererBoundary>
}
