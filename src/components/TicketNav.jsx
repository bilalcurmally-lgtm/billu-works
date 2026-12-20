import { useState, useRef, useEffect, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Menu, X } from 'lucide-react'
import { useMagneticButton } from '../utils/useMagneticButton'
import { useReducedMotion } from '../utils/useReducedMotion'
import { useScrollLock } from '../utils/useScrollLock'

const NAV_ITEMS = [
  { num: '01', label: 'WORK',    id: 'work' },
  { num: '02', label: 'ABOUT',   id: 'about' },
  { num: '03', label: 'CONTACT', id: 'contact' },
]

/* ── Notch helper ─────────────────────────────────────────
   Semicircle that bites into ticket edges. Reduces 16 inline-styled
   divs to clean declarative usage: <Notch top left size={12} />
   ─────────────────────────────────────────────────────────── */
function Notch({ top, left, size = 12, z = 2 }) {
  const half = size / 2
  return (
    <div style={{
      position: 'absolute',
      [top !== undefined ? 'top' : 'bottom']: `-${half}px`,
      [left !== undefined ? 'left' : 'right']: `-${half}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: '#080808',
      zIndex: z,
    }} />
  )
}

/* ── Perforation with edge notches ────────────────────────── */
function Perforation({ size = 14, children }) {
  return (
    <div className="relative mx-0" style={{ borderTop: '2px dashed rgba(26,26,26,0.3)' }}>
      <Notch top left size={size} />
      <Notch top size={size} /> {/* right */}
      {children}
    </div>
  )
}

export default function TicketNav() {
  const [open, setOpen]     = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState(null)
  const stubRef      = useRef(null)
  const overlayRef   = useRef(null)
  const tlRef        = useRef(null)
  const isAnimating  = useRef(false)
  const isClosing    = useRef(false)
  const magneticRef  = useMagneticButton(0.25)
  const prefersReduced = useReducedMotion()
  const scrollLock = useScrollLock()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Track active section via IntersectionObserver
  useEffect(() => {
    const sections = NAV_ITEMS.map(item => document.getElementById(item.id)).filter(Boolean)
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      // A line across the middle of the viewport: works for sections taller than the screen
      { rootMargin: '-50% 0px -50% 0px' }
    )

    sections.forEach(s => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  const openNav = () => {
    if (isAnimating.current || open) return
    isAnimating.current = true
    setOpen(true)
    scrollLock.lock()

    // The ticket swings down from its top edge, like a card dropped onto the page.
    gsap.set(overlayRef.current, { display: 'flex', rotationX: -78, scale: 0.92, opacity: 0, transformOrigin: '50% 0%', transformPerspective: 900 })
    const tl = gsap.timeline({ onComplete: () => { isAnimating.current = false } })
    tl.to(overlayRef.current, { rotationX: 0, scale: 1, opacity: 1, duration: prefersReduced ? 0 : 0.55, ease: 'back.out(1.25)' })
    overlayRef.current.querySelector('button')?.focus({preventScroll:true})
    tlRef.current = tl
  }

  const closeNav = useCallback(() => {
    if (isClosing.current || !open) return
    isClosing.current = true
    isAnimating.current = true
    // A close during the opening animation interrupts it instead of being dropped
    tlRef.current?.kill()
    scrollLock.unlock()

    const tl = gsap.timeline({
      onComplete: () => {
        setOpen(false)
        stubRef.current?.focus({preventScroll:true})
        gsap.set(overlayRef.current, { display: 'none' })
        isAnimating.current = false
        isClosing.current = false
      }
    })
    tl.to(overlayRef.current, { rotationX: -70, scale: 0.94, opacity: 0, duration: prefersReduced ? 0 : 0.3, ease: 'power2.in' })
    tlRef.current = tl
  }, [open, prefersReduced, scrollLock])

  useEffect(() => {
    if (!open) return
    const onKey = e => {
      if (e.key === 'Escape') closeNav()
      if (e.key !== 'Tab') return
      const buttons = overlayRef.current.querySelectorAll('button')
      const first = buttons[0], last = buttons[buttons.length - 1]
      if (e.shiftKey && document.activeElement === first) {e.preventDefault(); last.focus()}
      else if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); first.focus()}
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, closeNav])

  const scrollTo = (id) => {
    closeNav()
    setTimeout(() => {
      const el = document.getElementById(id)
      if (!el) return

      // Kill any in-progress scroll tweens
      gsap.killTweensOf(window)

      // Flag body so App.jsx skips expensive onUpdate transforms during scroll
      document.body.classList.add('nav-scrolling')

      // Reset all stacked panels to neutral — prevents blur/scale jank mid-scroll
      document.querySelectorAll('[data-scroll="stack"]').forEach(panel => {
        gsap.set(panel, { scale: 1, filter: 'none', opacity: 1 })
      })

      gsap.to(window, {
        scrollTo: { y: el, offsetY: 0, autoKill: false },
        duration: prefersReduced ? 0 : 1.2,
        ease: 'power2.inOut',
        onComplete: () => {
          document.body.classList.remove('nav-scrolling')
          ScrollTrigger.refresh()
        }
      })
    }, 350)
  }

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════
          COLLAPSED TICKET STUB
          Wide horizontal cinema ticket — fixed top-right
          ═══════════════════════════════════════════════════════════ */}
      {/* The wrapper casts the card edge and shadow; the ticket mask would clip them on the button. */}
      <span className="bv-nav-wrap fixed top-5 right-5 z-[9997]"
        style={{opacity:open?0:1,pointerEvents:open?'none':'auto',transition:'opacity .2s'}}
        data-scrolled={scrolled}>
        <button
          ref={el => { stubRef.current = el; magneticRef.current = el }}
          onClick={openNav} aria-label="Open menu" aria-expanded={open}
          aria-controls="video-menu" tabIndex={open?-1:0}
          className="bv-nav bv-paper cursor-pointer select-none"
        >
          <span className="bv-brand">Billu.works</span>
          <span className="bv-nav-end"><Menu size={22} strokeWidth={2.6}/></span>
        </button>
      </span>

      {/* ═══════════════════════════════════════════════════════════
          EXPANDED TICKET CARD
          ═══════════════════════════════════════════════════════════ */}
      <div
        ref={overlayRef}
        id="video-menu" className="bv-paper bv-menu fixed z-[9996] hidden"
        style={{
          top: '16px',
          right: '16px',
          width: 'min(90vw, 380px)',
          backgroundColor: '#f6eedc',
          color: '#1A1A1A',
          flexDirection: 'column',
          borderRadius: '6px',
          boxShadow: '0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(232,226,212,0.08)',
          overflow: 'visible',
        }}
      >
        {/* Corner notches */}
        <Notch top left size={14} />
        <Notch top size={14} />
        <Notch left size={14} />
        <Notch size={14} />

        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-7 pb-5">
          <span className="bv-brand">Billu.works <small>Box office</small></span>
          <button
            onClick={closeNav}
            className="p-1 hover:opacity-60 transition-opacity"
            aria-label="Close menu"
          >
            <X size={22} color="#1A1A1A" strokeWidth={1.5} />
          </button>
        </div>

        {/* Perforation with hanging center dot */}
        <Perforation>
          <div style={{
            position: 'absolute',
            top: '-1px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: '#1A1A1A',
          }} />
        </Perforation>

        {/* Nav Links — with active state */}
        <nav className="flex flex-col gap-1 px-7 pt-8 pb-6">
          {NAV_ITEMS.map(item => {
            const isActive = activeSection === item.id
            return (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="flex items-baseline gap-4 group text-left py-1 hover:opacity-50 transition-all"
              >
                <span className="font-mono" style={{
                  fontSize: '12px',
                  color: isActive ? '#E8E2D4' : '#999',
                  letterSpacing: '0.05em',
                  background: isActive ? '#1A1A1A' : 'transparent',
                  padding: isActive ? '2px 6px' : '2px 0',
                  borderRadius: '4px',
                  transition: 'all 0.2s ease',
                }}>
                  {item.num}
                </span>
                <span
                  className="font-display"
                  style={{
                    fontSize: 'clamp(38px, 8vw, 56px)',
                    color: '#1A1A1A',
                    letterSpacing: '0.02em',
                    lineHeight: 1.1,
                  }}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </nav>

        <Perforation />

        <div className="bv-menu-end">
          <b className="bv-vhs">01</b> BILAL CURMALLY <i className="bv-code"/> BW-01
        </div>
      </div>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-[9995]"
          onClick={closeNav}
          style={{ background: 'rgba(8,8,8,0.7)' }}
        />
      )}
    </>
  )
}
