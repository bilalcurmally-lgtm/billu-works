import { useRef, useEffect, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Send } from 'lucide-react'
import { useMagneticButton } from '../utils/useMagneticButton'
import { useReducedMotion } from '../utils/useReducedMotion'

const CONTACT_EMAIL = 'billu.curmally@gmail.com'

const INPUT_STYLE = {
  background: 'rgba(245,240,232,0.06)',
  border: '1px solid rgba(245,240,232,0.12)',
  color: '#F5F5F0',
  borderRadius: '12px',
  padding: '14px 16px',
  fontSize: '13px',
  fontFamily: 'Inter, system-ui, sans-serif',
  width: '100%',
  outline: 'none',
  transition: 'border-color 0.2s',
}

export default function Contact() {
  const sectionRef = useRef(null)
  const headRef    = useRef(null)
  const formRef    = useRef(null)
  const btnRef     = useMagneticButton(0.3)
  const prefersReduced = useReducedMotion()

  const [form, setForm]               = useState({ name: '', email: '', message: '', _gotcha: '' })
  const [status, setStatus]           = useState('idle') // idle | sending | success | error
  const [submittedName, setSubmittedName] = useState('')
  const [copied, setCopied]           = useState(false)
  const abortRef                      = useRef(null)

  // Cleanup in-flight request on unmount
  useEffect(() => () => { abortRef.current?.abort() }, [])

  useEffect(() => {
    if (prefersReduced) return

    const ctx = gsap.context(() => {
      gsap.from(headRef.current, {
        y: 30, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: headRef.current, start: 'top 80%' },
      })
      gsap.from(formRef.current, {
        y: 20, opacity: 0, duration: 0.7, ease: 'power3.out', delay: 0.15,
        scrollTrigger: { trigger: formRef.current, start: 'top 85%' },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReduced])

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return
    // Honeypot — bots fill this hidden field, humans don't
    if (form._gotcha) return

    setStatus('sending')
    setSubmittedName(form.name)

    const controller = new AbortController()
    abortRef.current = controller
    const timeout = setTimeout(() => controller.abort(), 10000)

    try {
      const formId = import.meta.env.VITE_FORMSPREE_ID || 'xlgpveaj'
      const res = await fetch(`https://formspree.io/f/${formId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, message: form.message }),
        signal: controller.signal,
      })
      clearTimeout(timeout)
      if (res.ok) {
        setStatus('success')
        setForm({ name: '', email: '', message: '', _gotcha: '' })
      } else {
        let errorDetail = `HTTP ${res.status}`
        try { const body = await res.json(); errorDetail = body?.error || errorDetail } catch { /* Keep the HTTP status when the response is not JSON. */ }
        console.error('Contact form error:', errorDetail)
        setStatus('error')
      }
    } catch (err) {
      clearTimeout(timeout)
      console.error('Contact form error:', err)
      setStatus('error')
    }
  }

  const handleRetry = () => setStatus('idle')

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: prompt user to copy manually
      window.prompt('Copy this email address:', CONTACT_EMAIL)
    }
  }

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="section-panel py-16 px-6 md:px-12"
      style={{ minHeight: '100dvh', overflow: 'hidden' }}
    >
      <div className="max-w-2xl mx-auto">

        {/* Headline */}
        <div ref={headRef} className="mb-16 text-center">
          <h2 className="font-heading font-light" style={{ fontSize: 'clamp(32px, 5vw, 56px)', color: '#F5F5F0', lineHeight: 1.2, margin: 0 }}>
            Let's make something
          </h2>
          <div
            className="font-drama italic"
            style={{ fontSize: 'clamp(36px, 5.5vw, 64px)', color: '#F5F0E8', lineHeight: 1.15 }}
          >
            worth watching.
          </div>
        </div>

        {/* Ticket-stub form */}
        <div ref={formRef}>
          {status === 'success' ? (
            <div
              className="bv-paper rounded-md text-center py-12 px-8"
              style={{ background: '#F5F0E8', color: '#1A1A1A' }}
            >
              <div className="font-display text-3xl mb-2">TICKET RECEIVED</div>
              <p className="font-mono text-xs" style={{ color: '#555' }}>
                Thanks, {submittedName || 'friend'}. I'll get back to you soon.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="ticket-form bv-paper rounded-md overflow-hidden"
              style={{ background: '#F5F0E8', color: '#1A1A1A' }}
            >
              {/* Form header */}
              <div className="px-6 pt-6 pb-4 flex items-center justify-between">
                                  <span className="bv-brand"><i className="bv-mark"/> Get in touch</span>
                  <b className="bv-vhs">VHS</b>
</div>

              <div className="ticket-perforation mx-4 mb-5" />

              {/* Honeypot — hidden from humans, bots fill it */}
              <input
                type="text"
                name="_gotcha"
                value={form._gotcha}
                onChange={handleChange}
                style={{ display: 'none' }}
                tabIndex={-1}
                autoComplete="off"
              />

              <div className="px-6 pb-6 flex flex-col gap-4">
                {/* Name */}
                <div>
                  <label htmlFor="contact-name" className="font-mono block mb-1.5" style={{ fontSize: '11px', color: '#555', letterSpacing: '0.15em' }}>
                    YOUR NAME
                  </label>
                  <input
                    type="text"
                    id="contact-name" name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    required
                    style={{ ...INPUT_STYLE, background: 'rgba(26,26,26,0.06)', border: '1px solid rgba(26,26,26,0.15)', color: '#1A1A1A' }}
                  />
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="contact-email" className="font-mono block mb-1.5" style={{ fontSize: '11px', color: '#555', letterSpacing: '0.15em' }}>
                    YOUR EMAIL
                  </label>
                  <input
                    type="email"
                    id="contact-email" name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                    style={{ ...INPUT_STYLE, background: 'rgba(26,26,26,0.06)', border: '1px solid rgba(26,26,26,0.15)', color: '#1A1A1A' }}
                  />
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="contact-message" className="font-mono block mb-1.5" style={{ fontSize: '11px', color: '#555', letterSpacing: '0.15em' }}>
                    YOUR MESSAGE
                  </label>
                  <textarea
                    id="contact-message" name="message"
                    value={form.message}
                    onChange={handleChange}
                    rows={4}
                    placeholder="The project, the deadline, and a budget if you have one."
                    required
                    maxLength={2000}
                    style={{ ...INPUT_STYLE, background: 'rgba(26,26,26,0.06)', border: '1px solid rgba(26,26,26,0.15)', color: '#1A1A1A', resize: 'vertical', minHeight: '110px' }}
                  />
                </div>

                <div className="ticket-perforation mt-1" />

                {/* Error state with retry */}
                {status === 'error' && (
                  <div className="contact-error flex items-center justify-between rounded-lg px-4 py-3" style={{ background: 'rgba(26,26,26,0.08)' }}>
                    <span className="font-mono" style={{ fontSize: '11px', color: '#555' }}>
                      Send failed. Email me at{' '}
                      <button type="button" onClick={copyEmail} className="underline hover:opacity-70" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', font: 'inherit' }}>
                        {copied ? 'COPIED!' : CONTACT_EMAIL}
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="font-mono text-xs tracking-widest px-3 py-1.5 rounded-lg transition-opacity hover:opacity-70"
                      style={{ background: '#1A1A1A', color: '#F5F0E8', fontSize: '11px', border: 'none', cursor: 'pointer' }}
                    >
                      RETRY
                    </button>
                  </div>
                )}

                {/* Submit */}
                <div className="contact-actions flex items-center justify-between pt-1">
                  <span className="font-mono text-xs" style={{ color: '#666', fontSize: '11px' }}>
                    {status !== 'error' && (
                      <>
                        Or email:{' '}
                        <button type="button" onClick={copyEmail} className="underline hover:opacity-70" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', font: 'inherit' }}>
                          {copied ? 'COPIED!' : CONTACT_EMAIL}
                        </button>
                      </>
                    )}
                  </span>
                  <div ref={btnRef}>
                    <button
                      type="submit"
                      disabled={status === 'sending'}
                      className="flex items-center gap-2 rounded-xl px-5 py-3 font-mono text-xs tracking-widest transition-opacity hover:opacity-80"
                      style={{
                        background: '#1A1A1A',
                        color: '#F5F0E8',
                        letterSpacing: '0.1em',
                        opacity: status === 'sending' ? 0.5 : 1,
                        cursor: status === 'sending' ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {status === 'sending' ? 'SENDING...' : 'SEND IT'}
                      <Send size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>


      </div>
    </section>
  )
}
