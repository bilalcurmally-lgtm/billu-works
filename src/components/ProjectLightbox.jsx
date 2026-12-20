import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, SkipBack, SkipForward } from 'lucide-react'
import { useScrollLock } from '../utils/useScrollLock'
import { getVideoEmbed, getProviderName } from '../utils/videoEmbed'
import DeckCounter from './DeckCounter'
import SoundSwitch from './SoundSwitch'
import { playCue, stopCue, enableAudio } from '../utils/foley'
import { tapeFlight } from './tapeFlight'
import './cassette.css'
import { projects } from '../data/projects'

export default function ProjectLightbox({ project, shelf, onClose, onChange }) {
  const dialog = useRef(null)
  const scrollLock = useScrollLock()
  const embed = getVideoEmbed(project.url)
  const provider = getProviderName(project.url)
  const index = projects.findIndex(p => p.id === project.id)
  const volume = String(index + 1).padStart(2, '0')

  const motion = useRef(null)
  const [loaded,setLoaded] = useState(false)
  // The deck shows a tracking still until the player reports real playback.
  const [locked,setLocked] = useState(false)

  useEffect(() => {
    if(!loaded)return
    const frame = dialog.current.querySelector('.deck-screen iframe')
    if(!frame){
      const id = setTimeout(()=>setLocked(true),450)
      return ()=>clearTimeout(id)
    }
    const target = frame.contentWindow
    const youtube = embed.provider === 'YouTube'
    const origin = youtube ? 'https://www.youtube-nocookie.com' : 'https://player.vimeo.com'
    const listen = () => target.postMessage(JSON.stringify(youtube
      ? {event:'listening',id:'lock'}
      : {method:'addEventListener',value:'playProgress'}), origin)
    function receive(e){
      if(e.source !== target)return
      let message
      try {message = typeof e.data === 'string' ? JSON.parse(e.data) : e.data} catch {return}
      const info = message?.info
      if(info?.playerState === 1 || info?.currentTime > 0 || message?.event === 'playProgress')setLocked(true)
    }
    window.addEventListener('message',receive)
    const poll = setInterval(listen,400)
    // Autoplay can be blocked. Hand over to the player's own play button then.
    const fallback = setTimeout(()=>setLocked(true),4500)
    return ()=>{window.removeEventListener('message',receive);clearInterval(poll);clearTimeout(fallback)}
  }, [loaded, embed?.provider])

  useLayoutEffect(() => {
    const node = dialog.current
    scrollLock.lock()
    node.showModal()
    return () => {
      node.close()
      scrollLock.unlock()
    }
  }, [scrollLock])

  useLayoutEffect(() => {
    const node = dialog.current
    const cover = shelf.current?.cover(index)
    if(!cover){
      const id = requestAnimationFrame(()=>{playCue('load');setLoaded(true)})
      return ()=>cancelAnimationFrame(id)
    }
    const {timeline:flight} = tapeFlight(node,cover)
    motion.current = flight
    flight.eventCallback('onComplete',()=>setLoaded(true))
    return ()=>{motion.current?.revert(); motion.current=null}
  },[index,shelf])

  function eject(next=null) {
    const finish = ()=>next ? onChange(next) : onClose()
    setLoaded(false)
    setLocked(false)
    let flight = motion.current
    enableAudio()
    if(!flight){ playCue('eject');return finish() }
    if(!flight.progress())return finish()
    if(!flight.reversed())stopCue()
    if(!flight.reversed() && flight.progress()===1){
      // The user may have resized the window or scrolled the deck during playback.
      const node = dialog.current
      node.querySelector('.deck').scrollTop=0
      const cover = shelf.current?.cover(index)
      if(!cover)return finish()
      flight.revert()
      const rebuilt = tapeFlight(node,cover)
      flight = rebuilt.timeline.progress(1,true)
      // Seeking silently skips render callbacks as well as the sound cues.
      rebuilt.draw()
      motion.current = flight
    }
    // Rewound to the start, the flight puts the deck back to full opacity. React
    // takes a few frames to remove the player, so keep the deck hidden until then.
    const done = ()=>{dialog.current.querySelector('.deck').style.opacity=0;finish()}
    flight.eventCallback('onReverseComplete',done).timeScale(next ? 2 : 1.35).pause()
    // Let the video player tear down first, so the tape leaves the slot smoothly.
    const go = flight
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(motion.current===go)go.reverse()}))
  }

  function skip(step) {
    if(loaded)eject(projects[(index + step + projects.length) % projects.length])
  }

  return createPortal(
    <dialog className="deck-stage" style={{'--tape':project.accent}} ref={dialog} aria-labelledby="deck-title"
      onCancel={e => {e.preventDefault(); eject()}}
      onClick={e => {if(e.target === e.currentTarget) eject()}}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') skip(1)
        if (e.key === 'ArrowLeft') skip(-1)
      }}>
      <div className="deck-shade"/>
      <div className="deck">
      <div className="deck-body">
        <header className="deck-bar">
          <div className="bv-brand">BILLU <small>Digital VTR</small></div>
          <span className="tape-slot" aria-hidden="true"><i>Digital BETACAM</i></span>
          <button onClick={()=>eject()} aria-label="Eject and close player" className="deck-key deck-eject">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 10L8 2L15 10ZM1 12H15V15H1Z"/></svg>
            Eject
          </button>
        </header>
        <div className="deck-bezel">
          <div className="deck-screen" key={project.id} style={{backgroundImage:'url('+project.image+')'}}>
            {loaded && (embed ? <iframe src={embed.src} title={project.title+' video'}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"/> :
              <img src={project.image} alt={project.title+' production still'}/>)}
            <div className="deck-signal" data-locked={locked} aria-hidden="true"
              style={{backgroundImage:'url('+project.image+')'}}>
              <span>{loaded ? 'TRACKING' : 'NO SIGNAL'}</span>
            </div>
          </div>
        </div>
        <div className="deck-transport">
          <div className="deck-indicator"><i/> {loaded ? (embed ? 'VTR' : 'STILL') : 'LOAD'} <span>VOL. {volume}</span></div>
          <DeckCounter key={project.id} loaded={loaded}/>
          <div className="deck-keys">
            <SoundSwitch compact/>
            <button disabled={!loaded} className="deck-key" aria-label="Previous tape" onClick={()=>skip(-1)}><SkipBack size={15} fill="currentColor"/>Prev</button>
            <button disabled={!loaded} className="deck-key" aria-label="Next tape" onClick={()=>skip(1)}>Next<SkipForward size={15} fill="currentColor"/></button>
          </div>
        </div>
        <section className="deck-label bv-paper" aria-live="polite">
          <div>
            <h3 id="deck-title">{project.title}</h3>
            <p>{project.role} · {project.client}{project.year && ' / '+project.year}</p>
            <div className="deck-type">{project.type} {embed &&
              <a href={project.url} target="_blank" rel="noopener noreferrer">Watch on {provider}<ArrowUpRight size={14}/></a>}
            </div>
          </div>
          <div className="deck-stub"><b className="bv-vhs">DigiBeta</b><i className="bv-code"/>BW-{volume}</div>
        </section>
      </div>
      </div>
      <div className="flight" aria-hidden="true">
        <div className="cassette"/>
      </div>
    </dialog>, document.body
  )
}
