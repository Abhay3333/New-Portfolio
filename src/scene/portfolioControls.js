/** Interaction mode shared by navigation and scene pointer/keyboard input. */
export function getSceneMode(tab, drawerOpen, selectedId){
  if(tab==='resume')return 'shoot'
  if(drawerOpen&&(tab==='arsenal'||tab==='telegraph'||selectedId))return 'panel'
  return 'browse'
}

/**
 * Every accepted scene trigger uses the same weapon/audio path.
 * A wanted-board hit additionally opens its dossier, after dispatching the shot.
 */
export function fireScene(runtime, mode, unlockAudio, openProject){
  if(!runtime||mode==='panel')return false
  const picked=mode==='browse'?runtime.pickPoster():null
  unlockAudio()
  runtime.shoot()
  if(picked)openProject(picked)
  return true
}

export function resetToOverview(runtime){
  runtime?.cancel()
  return {tab:'overview',drawerOpen:false,selectedId:null}
}
