import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'

import SoundSwitch from './components/SoundSwitch'
import Preloader        from './components/Preloader'
import OpeningAnimation from './components/OpeningAnimation'
import TicketNav        from './components/TicketNav'
import Hero             from './components/Hero'
import Work             from './components/Work'
import About            from './components/About'
import Contact          from './components/Contact'
import Footer           from './components/Footer'
import TimecodeDisplay  from './components/TimecodeDisplay'
import ErrorBoundary    from './components/ErrorBoundary'
import CustomCursor     from './components/CustomCursor'

import KonamiEasterEgg  from './components/KonamiEasterEgg'
import ScrollToTop      from './components/ScrollToTop'
import NotFound         from './components/NotFound'
import { useReducedMotion } from './utils/useReducedMotion'
import { useIsTouch }       from './utils/useIsTouch'
import { settleCurve }      from './utils/settleCurve'

function isKnownPath() {
  const path = window.location.pathname
  return path === '/' || path === '/index.html'
}

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)
// A frame that runs long (a video player loading, the browser painting the deck)
// holds the motion for a beat instead of skipping it ahead.
gsap.ticker.lagSmoothing(120, 33)

function shouldSkipIntro() {
  if (['#work','#about'].includes(window.location.hash)) return true
  if (window.location.hash === '#ticket') return false
  try {
    return sessionStorage.getItem('billu_intro_seen') === 'true'
  } catch {
    return false
  }
}

export default function App() {
  const [preloadComplete, setPreloadComplete] = useState(() => shouldSkipIntro())
  const [introComplete, setIntroComplete] = useState(() => shouldSkipIntro())
  const sectionsRef = useRef([])
  const prefersReduced = useReducedMotion()
  const isTouch = useIsTouch()

  // Cinematic scroll stacking — desktop only, no reduced motion
  // Reads data-scroll attribute: "stack" = pin + scale/blur, "self" = skipped (manages own), "none" = skipped
  useEffect(() => {
    if (!introComplete) return
    if (prefersReduced || isTouch) return

    const panels = sectionsRef.current.filter(Boolean)
    if (panels.length === 0) return

    const ctx = gsap.context(() => {
      panels.forEach((panel, i) => {
        const behavior = panel.dataset.scroll
        if (behavior !== 'stack') return
        if (i === panels.length - 1) return

        ScrollTrigger.create({
          trigger: panel,
          // Panels taller than the screen pin once their bottom is reached,
          // so the next panel never slides over content nobody has read yet
          start: () => (panel.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
          // The next panel takes one viewport of scroll to cover this one
          end: () => `+=${window.innerHeight}`,
          pin: true,
          pinSpacing: false,
          onUpdate: (self) => {
            // Skip expensive transforms during programmatic nav scrolls
            if (document.body.classList.contains('nav-scrolling')) return
            const t = settleCurve(self.progress)
            gsap.set(panel, {
              scale: 1 - t * 0.04,
              filter: `blur(${t * 6}px)`,
              opacity: 1 - t * 0.35,
            })
          },
          onLeaveBack: () => {
            gsap.set(panel, { scale: 1, filter: 'blur(0px)', opacity: 1 })
          },
        })
      })

      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })

    // Refresh ScrollTrigger on resize (debounced)
    let resizeTimer
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 200)
    }
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      ctx.revert()
    }
  }, [introComplete, prefersReduced, isTouch])

  useEffect(() => {
    if (introComplete && ['#work','#about'].includes(window.location.hash)) {
      const work = document.getElementById(window.location.hash.slice(1))
      if (!work) return
      const frame = requestAnimationFrame(() => work.scrollIntoView())
      let timer
      let previousHeight = window.innerHeight
      const align = () => {
        const delta = window.innerHeight - previousHeight
        previousHeight = window.innerHeight
        const offset = work.getBoundingClientRect().top
        if (Math.min(Math.abs(offset), Math.abs(offset - delta)) > 10) return
        clearTimeout(timer)
        timer = setTimeout(() => work.scrollIntoView(), 270)
      }
      window.addEventListener('resize', align)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('resize', align)
        cancelAnimationFrame(frame)
      }
    }
  }, [introComplete])

  // 404 — unknown paths get the "FILM NOT FOUND" page
  if (!isKnownPath()) {
    return <NotFound />
  }

  if (!preloadComplete) {
    return <Preloader onComplete={() => setPreloadComplete(true)} />
  }

  if (!introComplete) {
    return <OpeningAnimation onComplete={() => setIntroComplete(true)} />
  }

  return (
    <ErrorBoundary>
      {/* Skip to content — visible on Tab */}
      <a href="#main-content" className="skip-to-content">
        SKIP TO CONTENT
      </a>

      <SoundSwitch />
      <TicketNav />
      <TimecodeDisplay />
      <CustomCursor />

      <KonamiEasterEgg />
      <ScrollToTop />

      <main id="main-content">
        <div ref={el => sectionsRef.current[0] = el} data-scroll="stack" style={{ position: 'relative', zIndex: isTouch ? undefined : 1, background: '#080808', willChange: isTouch ? undefined : 'transform, filter, opacity' }}>
          <Hero />
        </div>
        <div ref={el => sectionsRef.current[1] = el} data-scroll="self" style={{ position: 'relative', zIndex: isTouch ? undefined : 2, background: '#080808' }}>
          <Work />
        </div>
        <div ref={el => sectionsRef.current[2] = el} data-scroll="stack" style={{ position: 'relative', zIndex: isTouch ? undefined : 3, background: '#080808', willChange: isTouch ? undefined : 'transform, filter, opacity' }}>
          <About />
        </div>
        <div ref={el => sectionsRef.current[3] = el} data-scroll="stack" style={{ position: 'relative', zIndex: isTouch ? undefined : 4, background: '#080808', willChange: isTouch ? undefined : 'transform, filter, opacity' }}>
          <Contact />
        </div>
        <div style={{ position: 'relative', zIndex: 5 }}>
          <Footer />
        </div>
      </main>
    </ErrorBoundary>
  )
}


import './components/video.css'
