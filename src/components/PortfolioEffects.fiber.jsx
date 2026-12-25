import { EffectComposer, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useFrame } from '@react-three/fiber'

// Optional adapter for the compatible r187 package set documented in README.
export default function PortfolioEffects({renderedRef}){
  useFrame(()=>renderedRef?.current?.(),2)
  return <EffectComposer multisampling={4}>
    <Vignette eskil offset={.6} darkness={1}/>
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC}/>
  </EffectComposer>
}
