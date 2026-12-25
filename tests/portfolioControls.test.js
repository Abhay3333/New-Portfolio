import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fireScene, getSceneMode, resetToOverview } from '../src/scene/portfolioControls.js'

test('shooting a hovered wanted poster unlocks audio, fires, then opens the dossier',()=>{
  const order=[]
  const runtime={pickPoster:()=>{order.push('pick');return 'loglogic'},shoot:()=>order.push('shot')}
  assert.equal(fireScene(runtime,'browse',()=>order.push('audio'),id=>order.push(id)),true)
  assert.deepEqual(order,['pick','audio','shot','loglogic'])
})
test('closing Arsenal, Telegraph or a dossier restores browse shooting',()=>{
  const order=[]
  const runtime={cancel:()=>order.push('cancel'),pickPoster:()=>null,shoot:()=>order.push('shot')}
  for(const [tab,selectedId] of [['arsenal',null],['telegraph',null],['bounties','poolguru']]){
    const mode=getSceneMode(tab,true,selectedId)
    assert.equal(mode,'panel')
    assert.equal(fireScene(runtime,mode,()=>order.push('audio'),()=>{}),false)
    const reset=resetToOverview(runtime)
    assert.deepEqual(reset,{tab:'overview',drawerOpen:false,selectedId:null})
    assert.equal(fireScene(runtime,getSceneMode(reset.tab,reset.drawerOpen,reset.selectedId),()=>order.push('audio'),()=>{}),true)
  }
  assert.deepEqual(order,['cancel','audio','shot','cancel','audio','shot','cancel','audio','shot'])
})
test('resume shootout always fires at the scroll, not at wanted posters',()=>{
  const order=[]
  const runtime={pickPoster:()=>{throw Error('not in resume mode')},shoot:()=>order.push('shot')}
  assert.equal(fireScene(runtime,getSceneMode('resume',false,null),()=>order.push('audio'),()=>{}),true)
  assert.deepEqual(order,['audio','shot'])
})
