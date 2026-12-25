import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSceneLoadBatch, getEntryProgress, warmSceneShaders } from '../src/scene/entrySequence.js'

test('fast real loads are paced through six chambers and cannot enter before 2.5 seconds',()=>{
  const state=elapsed=>getEntryProgress({elapsed,progress:100,ready:true,active:false,failed:false})
  assert.equal(state(0).shown,0)
  assert.equal(state(425).chambers,1)
  assert.equal(state(1250).shown,50)
  assert.equal(state(1250).chambers,3)
  assert.equal(state(2499).canEnter,false)
  assert.equal(state(2500).shown,100)
  assert.equal(state(2500).chambers,6)
  assert.equal(state(2500).canEnter,true)
})

test('after a blocked frame the visual gauge catches up without snapping through chambers',()=>{
  const result=getEntryProgress({elapsed:3500,progress:100,ready:true,active:false,failed:false,previous:20,maxAdvance:8})
  assert.equal(result.shown,28)
  assert.equal(result.chambers,1)
  assert.equal(result.canEnter,false)
})

test('a five-second safety fallback permits entry without falsifying unfinished progress',()=>{
  const pending={progress:35,ready:false,active:true,failed:false}
  assert.equal(getEntryProgress({elapsed:4999,...pending}).canEnter,false)
  const result=getEntryProgress({elapsed:5000,...pending})
  assert.equal(result.canEnter,true)
  assert.equal(result.complete,false)
  assert.equal(result.shown,35)
  assert.equal(result.chambers,2)
})

test('loader never claims six chambers if shader preparation is unfinished',()=>{
  const result=getEntryProgress({elapsed:3500,progress:100,ready:false,active:false,failed:false})
  assert.equal(result.shown,99)
  assert.equal(result.chambers,5)
  assert.equal(result.canEnter,false)
  assert.equal(getEntryProgress({elapsed:2500,progress:10,ready:false,active:false,failed:true}).canEnter,true)
})

test('scene load manager tracks each real task and closes pending work on cleanup',()=>{
  const started=[],ended=[]
  const batch=createSceneLoadBatch({itemStart:id=>started.push(id),itemEnd:id=>ended.push(id)})
  assert.equal(started.length,8)
  batch.finish('terrain');batch.finish('terrain');batch.finish('shaders')
  assert.equal(ended.length,2)
  batch.close();batch.close()
  assert.deepEqual([...ended].sort(),[...started].sort())
})

test('shader preparation waits for compileAsync when supported',async()=>{
  let release,finished=false
  const compile=new Promise(resolve=>{release=resolve})
  const preparation=warmSceneShaders({compileAsync:()=>compile},{},{}).then(()=>{finished=true})
  await Promise.resolve();assert.equal(finished,false)
  release();await preparation;assert.equal(finished,true)
})
