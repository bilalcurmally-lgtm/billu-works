import { useEffect, useRef } from 'react'
import SoundSwitch from './SoundSwitch'
import {enableAudio, playCue, warmPaper} from '../utils/foley'
import gsap from 'gsap'
import { useReducedMotion } from '../utils/useReducedMotion'

// Jagged clip-path for a torn paper edge. side = 'left' | 'right'.
function tornEdge(side, teeth = 14, depth = 5) {
  const pts = []
  for (let i = 0; i <= teeth * 2; i++) {
    const y = (i / (teeth * 2)) * 100
    const x = i % 2 === 0 ? 0 : depth
    pts.push(side === 'left' ? `${x}px ${y}%` : `calc(100% - ${x}px) ${y}%`)
  }
  return side === 'left'
    ? `polygon(100% 0, 100% 100%, ${pts.reverse().join(', ')})`
    : `polygon(0 0, ${pts.join(', ')}, 0 100%)`
}

export default function OpeningAnimation({ onComplete }) {
  const overlayRef  = useRef(null)
  const portraitRef = useRef(null)
  const presentsRef = useRef(null)
  const nameRef     = useRef(null)
  const ticketRef   = useRef(null)
  const floatRef    = useRef(null)
  const bodyRef     = useRef(null)
  const stubRef     = useRef(null)
  const hintRef     = useRef(null)
  const tlRef       = useRef(null)
  const pulseRef    = useRef(null)
  const doneRef     = useRef(false)
  // Where the viewer seems to stand, for the BILLU extrusion. -1..1 each way.
  const lookRef     = useRef({ x: 0.3, y: 0.55 })
  const swayRef     = useRef(null)

  const applyLook = () => {
    const name = nameRef.current
    if (!name) return
    const { x, y } = lookRef.current
    name.style.setProperty('--ex', x.toFixed(3))
    name.style.setProperty('--ey', y.toFixed(3))
    gsap.set(name, { rotationY: x * 7, rotationX: -y * 5, transformPerspective: 1400 })
  }

  const onLook = (e) => {
    if (doneRef.current || prefersReduced || e.pointerType === 'touch') return
    swayRef.current?.kill()
    gsap.to(lookRef.current, {
      x: (e.clientX / window.innerWidth) * 2 - 1,
      y: (e.clientY / window.innerHeight) * 2 - 1,
      duration: 0.7, ease: 'power3.out', overwrite: true, onUpdate: applyLook,
    })
  }

  const prefersReduced = useReducedMotion()

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    try { sessionStorage.setItem('billu_intro_seen', 'true') } catch { /* The intro can still finish without session storage. */ }

    if (prefersReduced) {
      onComplete()
      return
    }

    enableAudio()
    tlRef.current?.kill()
    pulseRef.current?.kill()
    swayRef.current?.kill()
    ticketRef.current.classList.add('tearing')
    const face = floatRef.current
    const stub = stubRef.current

    const exit = gsap.timeline({ onComplete })
    tlRef.current = exit
    exit
      // Tension: both halves pull apart a hair
      .to(hintRef.current, { opacity: 0, duration: 0.15 })
      .to(face, { rotationX:0, rotationY:0, rotation:0, y:0, duration:.24 }, 0)
      .to(bodyRef.current, { rotationY:5, duration:.15 }, 0)
      .to(stubRef.current, { rotationY: -43, duration: 0.15, ease: 'power1.out' }, 0)
      .call(()=>playCue('tear'),[],.15)
      // Rip
      .set(bodyRef.current, { clipPath: tornEdge('right') })
      .set(stubRef.current, { clipPath: tornEdge('left') })
      .to(stubRef.current, { x: 28, y: -14, z: 54, rotationY:-18, rotation: 9, duration: 0.22, ease: 'power2.out' })
      .to(bodyRef.current, { x: -8, rotation: -2, rotationY:0, duration: 0.22, ease: 'power2.out' }, '<')
      // Stub keeps going to the corner; the rest of the ticket drops out of frame
      .to(stub, {
        x: () => window.innerWidth/2 - 86 - stub.offsetLeft + face.offsetWidth/2,
        y: () => 46 - ticketRef.current.getBoundingClientRect().top - stub.offsetHeight/2,
        z:0, rotationY:0, rotationX: 18, rotation:-90, scale:0.86, duration:0.6, ease:'power3.inOut'
      })
      .to(bodyRef.current, { y: window.innerHeight * 0.7, rotation: -14, rotationX: 67, z:-120, opacity: 0, duration: 0.55, ease: 'power2.in' }, '<')
      .to([nameRef.current, presentsRef.current, portraitRef.current], { scale: 1.04, opacity: 0, duration: 0.45, ease: 'power2.inOut' }, '<0.05')
      // Stub lands where the nav stub will appear, then the house lights come up
      .to(overlayRef.current, { opacity: 0, duration: 0.25, ease: 'power2.out' }, '+=0.05')
  }

  useEffect(() => {
    if (prefersReduced) {
      finish()
      return
    }

    warmPaper()
    const tl = gsap.timeline().timeScale(window.innerWidth < 768 ? 1.65 : 1)
    tlRef.current = tl
    const portraitTarget = window.innerWidth < 768 ? 0.4 : 0.3

    gsap.set([portraitRef.current, nameRef.current, presentsRef.current], { opacity: 0 })
    gsap.set(ticketRef.current, { opacity: 0, y: 60, pointerEvents: 'none' })

    const face=floatRef.current
    gsap.set(face,{rotationX:-48,rotationY:22,rotation:9,y:18})
    applyLook()
    // Without a mouse, the title turns slowly on its own to show its depth.
    swayRef.current = gsap.to(lookRef.current, {
      x: -0.35, y: 0.25, duration: 4.2, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: applyLook,
    })
    tl
      .to(presentsRef.current, { opacity: 1, duration: 0.5, delay: 0.25, ease: 'power2.out' })
      .to(nameRef.current, { opacity: 1, duration: 0.7, ease: 'power3.out' }, '-=0.15')
      // Portrait flickers on like a projector lamp warming up
      .to(portraitRef.current, { opacity: portraitTarget * 0.6, duration: 0.06 }, '-=0.2')
      .to(portraitRef.current, { opacity: 0.05, duration: 0.06 })
      .to(portraitRef.current, { opacity: portraitTarget * 0.8, duration: 0.05 })
      .to(portraitRef.current, { opacity: 0.12, duration: 0.08 })
      .to(portraitRef.current, { opacity: portraitTarget, duration: 0.9, ease: 'power2.inOut' })
      .to(face,{rotationX:9,rotationY:-10,rotation:-3,y:0,duration:.84,ease:'power3.out'},'-=.5')
      .to(ticketRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        ease: 'power3.out',
        onComplete: () => {
          gsap.set(ticketRef.current, { pointerEvents: 'auto' })
          pulseRef.current = gsap.to(face, {
            rotationX:-6,rotationY:9,rotation:1.5,y:-6,
            duration: 3.7,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
          })
        },
      }, '<')

    return () => { tl.kill(); pulseRef.current?.kill(); swayRef.current?.kill() }
  }, []) // eslint-disable-line -- one-time animation, intentionally no deps

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish() }
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: '#080808' }}
      onPointerMove={onLook}
    >
      <SoundSwitch />
      {/* Portrait — atmospheric ghost behind everything */}
      <div
        ref={portraitRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "url('/images/side-profile.webp')",
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center center',
        }}
      />

      {/* Dark vignette to push portrait further back */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(8,8,8,0.4) 60%, rgba(8,8,8,0.85) 100%)',
        }}
      />

      {/* Title card line */}
      <div
        ref={presentsRef}
        className="font-mono relative select-none"
        style={{ fontSize: '11px', letterSpacing: '0.4em', color: '#888', marginBottom: '-0.5rem' }}
      >
        BILLU.WORKS PRESENTS
      </div>

      {/* BILLU: a gradient face over an extruded block that turns with the viewer */}
      <div
        ref={nameRef}
        className="billu-title font-display select-none text-center leading-none mb-8 relative"
        style={{
          fontSize: 'min(48svh, clamp(9rem, 28vw, 38rem))',
          letterSpacing: '-0.03em',
          lineHeight: 1,
        }}
      >
        <span className="billu-depth" aria-hidden="true" data-text="BILLU"/>
        <span className="billu-face">BILLU</span>
      </div>

      {/* Cinema ticket: body + tear-off stub */}
      <div
        ref={ticketRef}
        onClick={finish}
        onKeyDown={onKeyDown}
        className="pass relative cursor-pointer select-none"
        style={{ transformOrigin: 'center center' }}
        role="button"
        tabIndex={0}
        aria-label="Enter site"
      >
        <div ref={floatRef} className="pass-float">
        <div className="pass-tilt" onPointerMove={e=>{
          if(doneRef.current)return
          const box=ticketRef.current.getBoundingClientRect()
          const x=Math.max(-1,Math.min(1,(e.clientX-box.left)*2/box.width-1))
          const y=Math.max(-1,Math.min(1,(e.clientY-box.top)*2/box.height-1))
          const style=e.currentTarget.style
          style.setProperty('--pitch',-y*14+'deg')
          style.setProperty('--yaw',x*18+'deg')
          style.setProperty('--glint',50+x*54+'%')
          style.setProperty('--fold',-14-22*Math.max(0,x)+'deg')
        }} onPointerLeave={e=>e.currentTarget.removeAttribute('style')}>
          {[1,2,3,4,5,6].map(k=><i key={'m'+k} aria-hidden="true" className="pass-depth pass-depth-main" style={{'--z':-k*1.5+'px','--k':k}}/>)}
          {[1,2,3,4,5,6].map(k=><i key={'s'+k} aria-hidden="true" className="pass-depth pass-depth-stub" style={{'--z':-k*1.5+'px','--k':k}}/>)}
          <div ref={bodyRef} className="pass-main bv-paper">
            <div className="pass-photo"><b>Admit One</b></div>
            <div className="pass-print">
              <strong>Bilal Curmally</strong>
              <b>EDITOR &amp; COLORIST</b>
              <span>KARACHI &nbsp;·&nbsp; PAKISTAN</span>
              <small>20 YRS &nbsp; / &nbsp; PROPERLY GRADED</small>
            </div>
          </div>
          <div ref={stubRef} className="pass-stub bv-paper">
            <b>BILLU.WORKS &nbsp; BW-01</b><i/>
          </div>
        </div>

        </div>
        {/* Hint */}
        <div
          ref={hintRef}
          className="text-center mt-8 font-mono"
          style={{ fontSize: '10px', color: '#d5cdbf', letterSpacing: '0.2em' }}
        >
          TAP OR CLICK TO TEAR
        </div>
      </div>
    </div>
  )
}
