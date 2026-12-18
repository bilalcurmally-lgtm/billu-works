import { useSyncExternalStore } from 'react'

const listeners = new Set()
let muted = false
try { muted = localStorage.getItem('billu-fx') === 'off' } catch { /* private storage */ }

let context, active
const clips = new Map()
let paper
export function warmPaper() {
  if (!muted) paper ??= fetch('/sfx/tear.wav').then(response=>response.arrayBuffer()).catch(()=>null)
}
function prepare(name) {
  if (!clips.has(name)) {
    const data = (name==='tear' && paper) || fetch('/sfx/'+name+'.wav').then(response=>response.arrayBuffer())
    clips.set(name,data.then(bytes=>context.decodeAudioData(bytes)).catch(()=>null))
  }
}

// Resume from the original click, before the animated slot opens.
export function enableAudio() {
  if (muted || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') context.resume().catch(()=>{})
    for (const cue of ['tear','slide','load','eject']) prepare(cue)
  } catch { /* Navigation still works if audio is blocked. */ }
}

export function stopCue() {
  if (!active) return
  const {source,gain} = active
  gain.gain.setTargetAtTime(0,context.currentTime,.006)
  source.stop(context.currentTime+.032)
  active = null
}

export function playCue(name,rate=1) {
  if (muted || !context) return
  const buffer = clips.get(name)
  const start = context.currentTime
  buffer?.then(clip=>{
    if (!clip || muted || context.state !== 'running' || context.currentTime-start>.12) return
    stopCue()
    const source=context.createBufferSource()
    const gain=context.createGain()
    source.buffer=clip
    source.playbackRate.value=rate
    source.connect(gain).connect(context.destination)
    active={source,gain}
    source.onended=()=>{ if (active?.source===source) active=null }
    source.start()
  })
}

function subscribe(fn) {
  listeners.add(fn)
  return ()=>listeners.delete(fn)
}

export function useMuted() {
  return useSyncExternalStore(subscribe,()=>muted)
}

export function toggleAudio() {
  muted=!muted
  if (muted) stopCue()
  else enableAudio()
  try { localStorage.setItem('billu-fx',muted?'off':'on') } catch { /* in-memory only */ }
  listeners.forEach(fn=>fn())
}
