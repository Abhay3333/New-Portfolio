import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unlockAudio, isAudioRunning, loadingChamberClick, loadingReadyClick, doorCreak, startDesertWind, stopDesertWind, setMuted } from '../src/audio/sounds.js'

test('entry audio is silent before a user gesture and plays after confirmed resume',async()=>{
  const starts=[],stops=[]
  let instance,release
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}})
  const node=()=>({connect(target){return target},disconnect(){}})
  class MockAudioContext{
    state='suspended';currentTime=1;sampleRate=8000;destination=node()
    constructor(){instance=this}
    resume(){return new Promise(resolve=>{release=()=>{this.state='running';resolve()}})}
    createOscillator(){return {...node(),frequency:param(),start(time){starts.push(['oscillator',time])},stop(time){stops.push(time)}}}
    createGain(){return {...node(),gain:param()}}
    createBuffer(_channels,length){return {getChannelData:()=>new Float32Array(length)}}
    createBufferSource(){return {...node(),start(time){starts.push(['buffer',time])},stop(){stops.push('buffer')}}}
    createBiquadFilter(){return {...node(),frequency:param(),Q:param()}}
  }
  globalThis.window={AudioContext:MockAudioContext}
  loadingChamberClick();loadingReadyClick();assert.equal(instance,undefined)
  const unlocking=unlockAudio()
  assert.equal(instance.state,'suspended');assert.equal(isAudioRunning(),false)
  loadingChamberClick();assert.equal(starts.length,0)
  release();assert.equal(await unlocking,instance);assert.equal(isAudioRunning(),true)
  loadingChamberClick(.17);assert.equal(starts.length,3)
  assert.ok(starts[0][1]>=1.19,'first cartridge cue is aligned with the visual impact')
  loadingChamberClick(.255);assert.equal(starts.length,6)
  assert.ok(starts[3][1]>starts[0][1],'multiple cartridge cues are staggered')
  loadingReadyClick(.38);assert.equal(starts.length,8)
  doorCreak();assert.ok(starts.some(([type])=>type==='buffer'))
  const beforeWind=starts.length
  startDesertWind();startDesertWind();assert.equal(starts.length,beforeWind+1)
  setMuted(true);loadingChamberClick();assert.equal(starts.length,beforeWind+1)
  stopDesertWind();assert.ok(stops.includes('buffer'))
  setMuted(false)
})
