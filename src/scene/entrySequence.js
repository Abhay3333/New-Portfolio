import { DefaultLoadingManager } from 'three'

export const ENTRY_MIN_MS=2500
export const ENTRY_TIMEOUT_MS=5000
export const ENTRY_REVEAL_MS=1450
export const ENTRY_TOTAL_CHAMBERS=6

export function getEntryProgress({elapsed,progress,ready,active,failed,previous=0,maxAdvance=Infinity}){
  const complete=ready&&!active
  const actual=complete?100:Math.min(99,Math.max(0,Number.isFinite(progress)?progress:0))
  // The showcase ceiling smooths fast genuine loads, never invents completed work.
  const shown=Math.max(previous,Math.floor(Math.min(actual,elapsed/ENTRY_MIN_MS*100,100,previous+maxAdvance)))
  const timedOut=elapsed>=ENTRY_TIMEOUT_MS
  const canEnter=(elapsed>=ENTRY_MIN_MS&&(complete&&shown===100||failed))||timedOut
  return {shown,chambers:Math.floor(shown*ENTRY_TOTAL_CHAMBERS/100),canEnter,complete,timedOut,failed}
}

let nextBatch=0
const loadSteps=['terrain','reflections','revolver','posters','props','resume','shaders','first-frame']

/** Include synchronous procedural work and GPU shader warm-up in Drei's loading manager. */
export function createSceneLoadBatch(manager=DefaultLoadingManager){
  const prefix=`frontier-${++nextBatch}`
  const pending=new Set(loadSteps)
  for(const step of pending)manager.itemStart(`${prefix}/${step}`)
  const finish=step=>{if(pending.delete(step))manager.itemEnd(`${prefix}/${step}`)}
  return {finish,close(){for(const step of [...pending])finish(step)}}
}

export async function warmSceneShaders(renderer,scene,camera){
  try{
    if(typeof renderer.compileAsync==='function')await renderer.compileAsync(scene,camera)
    else renderer.compile?.(scene,camera)
  }catch(error){
    // Actual render remains the authority; unsupported async compilation is not fatal.
    console.warn('Shader precompile unavailable; preparing shaders during rendering.',error)
  }
}
