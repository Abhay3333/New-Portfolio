let context
let muted=false
let wind=null
const WIND_VOLUME=.13
function getAudioContext() {
  if(muted||typeof window==='undefined') return null
  const AudioContext=window.AudioContext||window.webkitAudioContext
  if(!AudioContext) return null
  try{
    if(!context||context.state==='closed') context=new AudioContext()
    return context
  }catch{return null}
}
function resumeContext(ctx){
  if(!ctx)return Promise.resolve(null)
  if(ctx.state==='running')return Promise.resolve(ctx)
  try{return Promise.resolve(ctx.resume()).then(()=>!muted&&ctx.state==='running'?ctx:null,()=>null)}catch{return Promise.resolve(null)}
}
function audio(){
  const ctx=getAudioContext()
  if(ctx&&ctx.state!=='running')void resumeContext(ctx)
  return ctx
}
export function setMuted(value){
  muted=value
  if(wind&&context){const now=context.currentTime;wind.gain.gain.cancelScheduledValues(now);wind.gain.gain.setTargetAtTime(muted?0:WIND_VOLUME,now,.25)}
}
// Call from a click/keyboard gesture. Resolve only after the context is running.
export function unlockAudio(){
  const ctx=getAudioContext()
  if(!ctx||ctx.state==='running')return Promise.resolve(ctx)
  // Some WebKit/Chrome autoplay failures leave resume() pending, rather than rejecting.
  // Never make a sound-control button wait indefinitely for it.
  return new Promise(resolve=>{
    const timeout=setTimeout(()=>resolve(null),1800)
    resumeContext(ctx).then(result=>{clearTimeout(timeout);resolve(result)})
  })
}
export function isAudioRunning(){return !muted&&context?.state==='running'}
function tone(ctx,freq,start,duration,volume,type='sine',endFreq=freq) {
  const osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(endFreq,start+duration)
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.008)
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
  osc.connect(gain).connect(ctx.destination);osc.start(start);osc.stop(start+duration+.01)
}
export function hammerClick(delay=0){
  const ctx=audio();if(!ctx)return
  const time=ctx.currentTime+Math.max(0,delay)
  tone(ctx,440,time+.015,.075,.095,'triangle',110)
  tone(ctx,1250,time+.058,.065,.055,'square',660)
}
export function gunshot(){
  const ctx=audio();if(!ctx)return
  const now=ctx.currentTime, length=Math.ceil(ctx.sampleRate*.33)
  const buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0)
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.068))
  const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  filter.type='lowpass';filter.frequency.setValueAtTime(5200,now);filter.frequency.exponentialRampToValueAtTime(240,now+.26)
  noise.buffer=buffer;gain.gain.value=.40;noise.connect(filter).connect(gain).connect(ctx.destination);noise.start(now)
  tone(ctx,105,now,.21,.24,'sine',38)
  tone(ctx,195,now+.007,.12,.10,'triangle',52)
}
export function victoryChime(){
  const ctx=audio();if(!ctx)return
  const t=ctx.currentTime
  for(const [f,offset] of [[659.25,0],[880,.1],[1174.66,.2]])tone(ctx,f,t+offset,.48,.08,'sine')
}

function noiseBurst(ctx,duration,volume,frequency,type='bandpass',delay=0){
  const time=ctx.currentTime+delay,length=Math.ceil(ctx.sampleRate*duration),buffer=ctx.createBuffer(1,length,ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(length*.19))
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  source.buffer=buffer;filter.type=type;filter.frequency.value=frequency;gain.gain.value=volume
  source.connect(filter).connect(gain).connect(ctx.destination);source.start(time)
}
export function cylinderClick(){
  const ctx=audio();if(!ctx)return
  const t=ctx.currentTime
  tone(ctx,1150,t+.035,.045,.025,'triangle',710);tone(ctx,510,t+.07,.05,.023,'square',340)
}
export function casingClink(){
  const ctx=audio();if(!ctx)return
  const t=ctx.currentTime
  tone(ctx,2120,t,.09,.035,'triangle',1320);tone(ctx,3300,t+.018,.07,.018,'sine',2200)
}
export function glassShatter(){
  const ctx=audio();if(!ctx)return
  noiseBurst(ctx,.34,.27,5600,'highpass')
  for(let i=0;i<7;i++)tone(ctx,2100+i*430,ctx.currentTime+i*.026,.10,.019,'triangle',1700+i*350)
}
export function woodBurst(){
  const ctx=audio();if(!ctx)return
  noiseBurst(ctx,.18,.22,1700,'bandpass')
  tone(ctx,180,ctx.currentTime,.16,.11,'triangle',48)
}
export function ricochet(){
  const ctx=audio();if(!ctx)return
  const t=ctx.currentTime
  tone(ctx,2900,t,.28,.11,'sine',940);tone(ctx,4400,t+.008,.18,.035,'triangle',1700)
}

// Loading sounds must not queue in a suspended context before a user gesture.
export function loadingChamberClick(delay=0){
  if(!isAudioRunning())return
  const ctx=context,t=ctx.currentTime+Math.max(0,delay)+.025
  // A crisp, short metallic impact, with enough presence on laptop speakers.
  tone(ctx,1850,t,.12,.10,'triangle',1120)
  tone(ctx,3100,t+.008,.095,.067,'sine',1750)
  tone(ctx,740,t+.025,.10,.07,'triangle',370)
}
export function loadingReadyClick(delay=0){if(isAudioRunning())hammerClick(delay)}

export function doorCreak(){
  const ctx=audio();if(!ctx)return
  noiseBurst(ctx,.72,.18,460,'bandpass',.055)
  noiseBurst(ctx,.5,.12,1100,'bandpass',.18)
  tone(ctx,170,ctx.currentTime+.055,.55,.055,'triangle',72)
  tone(ctx,260,ctx.currentTime+.19,.42,.04,'triangle',118)
}

/** A low, non-musical filtered noise loop, with a gradual opening fade. */
export function startDesertWind(){
  if(wind)return
  const ctx=audio();if(!ctx)return
  try{
    const length=ctx.sampleRate*4,buffer=ctx.createBuffer(1,length,ctx.sampleRate),samples=buffer.getChannelData(0)
    let last=0
    for(let i=0;i<length;i++){last=(last+(Math.random()*2-1)*.036)/1.036;samples[i]=last*3.2}
    // Crossfade the loop boundary to avoid a repeating tick.
    const fade=Math.floor(ctx.sampleRate*.1)
    for(let i=0;i<fade;i++){const a=i/fade;samples[i]*=a;samples[length-1-i]*=a}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime
    source.buffer=buffer;source.loop=true
    filter.type='lowpass';filter.frequency.value=660;filter.Q.value=.55
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(WIND_VOLUME,now+1.9)
    source.connect(filter).connect(gain).connect(ctx.destination);source.start(now)
    wind={source,filter,gain}
  }catch(error){console.warn('Wind ambience unavailable.',error)}
}

export function stopDesertWind(){
  if(!wind)return
  const {source,filter,gain}=wind;wind=null
  try{source.stop();source.disconnect();filter.disconnect();gain.disconnect()}catch{ /* already stopped */ }
}
