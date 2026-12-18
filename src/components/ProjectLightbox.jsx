import { useLayoutEffect, useRef, useState } from 'react'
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
    for(const part of ['image','spine']){
      const art=node.querySelector('.flying-'+part)
      art.width=cover[part].width
      art.height=cover[part].height
      art.getContext('2d').drawImage(cover[part],0,0)
    }
    const {timeline:flight} = tapeFlight(node,cover)
    motion.current = flight
    flight.eventCallback('onComplete',()=>setLoaded(true))
    return ()=>{motion.current?.revert(); motion.current=null}
  },[index,shelf])

  function eject(next=null) {
    const finish = ()=>next ? onChange(next) : onClose()
    setLoaded(false)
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
    flight.eventCallback('onReverseComplete',finish).timeScale(next ? 2 : 1.35).reverse()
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
        <div className="flying-cover">
          <canvas className="flying-image"/>
          <canvas className="flying-spine"/>
        </div>
      </div>
    </dialog>, document.body
  )
}
