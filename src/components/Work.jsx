import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, List, Box, Maximize2 } from 'lucide-react'
import { projects } from '../data/projects'
import { useReducedMotion } from '../utils/useReducedMotion'
import { enableAudio } from '../utils/foley'
import ProjectLightbox from './ProjectLightbox'
import '@fontsource/bebas-neue/latin-400.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import './work.css'

const wrap = n => (n % projects.length + projects.length) % projects.length
const number = n => String(n+1).padStart(2,'0')

const playable = project => project.url && !project.stillOnly

const first = projects.findIndex(playable)
function Collection({position, move, open, fallback, engine}) {
  const ref=useRef(null), drag=useRef(null), ignoreClick=useRef(false)
  const latest=useRef(position)
  const reduced=useReducedMotion()
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    latest.current=position
    engine.current?.move(position)
  },[position,engine])
  useEffect(()=>{
    let done=false,timer
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return
      observer.disconnect()
      // Start artwork requests alongside Three.js. Keep the list usable on a stalled connection.
      const images=projects.map(({image})=>{
        const img=new Image()
        img.src=image
        return img
      })
      timer=setTimeout(()=>{if(!done)fallback(true)},10000)
      import('./shelf').then(({mountShelf})=>{
        if(done)return
        engine.current=mountShelf(ref.current,projects,latest.current,reduced,()=>{
          clearTimeout(timer)
          setReady(true)
        },()=>fallback(false),images)
      }).catch(()=>{if(!done)fallback()})
    },{rootMargin:'700px'})
    observer.observe(ref.current)
    return ()=>{done=true;clearTimeout(timer);observer.disconnect();engine.current?.dispose();engine.current=null}
  },[fallback,reduced,engine])
  const index=wrap(position)
  function pointerMove(e){
    const r=e.currentTarget.getBoundingClientRect()
    const x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.height*.29)))
    engine.current?.tilt(x,(e.clientY-r.top)/r.height*2-1)
    if(!drag.current)return
    const dx=e.clientX-drag.current.x
    drag.current.samples.push([e.timeStamp,e.clientX])
    if(drag.current.samples.length>12)drag.current.samples.shift()
    if(Math.abs(dx)>8){
      ignoreClick.current=true
      engine.current?.move(position-Math.max(-1,Math.min(1,dx/(r.height*.65))))
    }
  }
  function finish(e){
    if(!drag.current)return
    const dx=e.clientX-drag.current.x
    const samples=drag.current.samples
    drag.current=null
    // A flick carries on past the release point, up to two extra tapes.
    // Speed over the last tenth of a second before release.
    const [t0,x0]=samples.find(([t])=>e.timeStamp-t<=100)??[e.timeStamp,e.clientX]
    const speed=e.timeStamp-t0>8?(e.clientX-x0)/(e.timeStamp-t0):0
    const width=e.currentTarget.getBoundingClientRect().height*.65
    let steps=-Math.round((dx+speed*220)/width)
    steps=Math.max(-3,Math.min(3,steps))
    if(!steps&&Math.abs(dx)>44)steps=dx<0?1:-1
    if(e.type==='pointerup'&&steps)move(steps)
    else engine.current?.move(position)
    engine.current?.tilt(0,0)
  }
  return <div className="vhs-stage" data-ready={ready}
    onPointerDown={e=>{
      if(e.button!==0)return
      drag.current={x:e.clientX,samples:[[e.timeStamp,e.clientX]]};ignoreClick.current=false
      e.target.setPointerCapture(e.pointerId)
    }}
    onPointerMove={pointerMove} onPointerUp={finish} onPointerCancel={finish}
    onPointerLeave={()=>engine.current?.tilt(0,0)}>
    <canvas ref={ref} aria-hidden="true"/>
    {!ready&&<img src={projects[index].image} alt="" draggable="false"/>}
    {[-1,0,1].map(step=>{
      const p=projects[wrap(position+step)]
      return <button type="button" key={step} className="vhs-hit" data-cursor="project"
        aria-label={(step?'Select ':playable(p)?'Play ':'View still for ')+p.title}
        onClick={e=>{
          if(e.detail&&ignoreClick.current)return
          if(step)move(step)
          else open(p)
        }}/>
    })}
  </div>
}

export default function Work(){
  const [position,setPosition]=useState(Math.max(0,first))
  const [list,setList]=useState(false),[unavailable,setUnavailable]=useState(false)
  const [project,setProject]=useState(null)
  const engine=useRef(null), trigger=useRef(null)
  const openWidth=useRef(0)
  const fallback=useCallback((retry=false)=>{setUnavailable(!retry);setList(true)},[])
  const close=useCallback(()=>{
    setProject(null)
    trigger.current?.focus({preventScroll:true})
    const rotated=Math.abs(window.innerWidth-openWidth.current)>80
    requestAnimationFrame(()=>{
      if(rotated){
        const work=document.getElementById('work')
        work?.scrollIntoView({behavior:'instant'})
        // The hero above the shelf can change height again on returning to portrait.
        const realign=()=>work?.scrollIntoView({behavior:'instant'})
        window.addEventListener('resize',realign,{once:true})
        setTimeout(()=>window.removeEventListener('resize',realign),1500)
      }
      engine.current?.refresh()
    })
  },[])
  function open(p){
    enableAudio()
    openWidth.current=window.innerWidth
    trigger.current=document.activeElement
    changeTape(p)
  }
  function changeTape(p){
    const next=projects.findIndex(item=>item.id===p.id)
    setPosition(n=>n+wrap(next-n+projects.length/2)-projects.length/2)
    setProject(playable(p)?p:{...p,url:null})
  }
  const index=wrap(position),p=projects[index]
  function move(step){setPosition(n=>n+step)}
  return <section id="work" className="vhs" aria-labelledby="collection-title"
    onKeyDown={e=>{
      if(project||list)return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();move(e.key==='ArrowRight'?1:-1)
      }
    }}>
    <div className="vhs-heading">
      <h2 id="collection-title">Selected work</h2>
      {!unavailable&&<button className="vhs-mode" onClick={()=>setList(v=>!v)}>
        {list?<Box size={17}/>:<List size={18}/>} {list?'Shelf view':'List view'}
      </button>}
    </div>
    {list?<div className="vhs-list">{projects.map((item,i)=>
      <button key={item.id} onClick={()=>open(item)}>
        <span>{number(i)}</span><img src={item.image} alt=""/>
        <span><strong>{item.title}</strong><small>{item.client} · {item.role}</small></span>
        <span className="vhs-format">{item.type}</span>
        <span>{playable(item)?'Play':'Still'} <ArrowUpRight size={17}/></span>
      </button>)}</div>:<>
      <Collection engine={engine} position={position} move={move} open={open} fallback={fallback}/>
      <div className="vhs-controls">
        <div className="vhs-pager">
          <button aria-label="Previous project" onClick={()=>move(-1)}><ArrowLeft size={21}/></button>
          <span>{number(index)} <em>/ {number(projects.length-1)}</em></span>
          <button aria-label="Next project" onClick={()=>move(1)}><ArrowRight size={21}/></button>
        </div>
        <div aria-live="polite" aria-atomic="true" className="vhs-credit">
          <h3>{p.title}</h3>
          <p>{p.role} &nbsp;·&nbsp; {p.client}{p.year&&'  /  '+p.year}</p>
        </div>
        <button className="vhs-ticket bv-paper" onClick={()=>open(p)}>
          {playable(p)?<Play size={15} fill="currentColor"/>:<Maximize2 size={15}/>}
          {playable(p)?'Play film':'View still'}
        </button>
      </div>
    </>}
    {project&&<ProjectLightbox shelf={engine} project={project} onChange={changeTape} onClose={close}/>}
  </section>
}
