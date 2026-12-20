import { playCue } from '../utils/foley'
import { gsap } from 'gsap'
import { CASE_HEIGHT } from './caseModel'

// The tape's thickness and half its depth, in cassette model units.
const THICK=41,HALF_DEPTH=114

export function tapeFlight(node,cover) {
  const find = selector=>node.querySelector(selector)
  const deck=find('.deck'),flap=find('.tape-slot i')
  cover.cassette.stage(find('.cassette'),cover)
  const {width:w,height:h}=cover.cassette.size()
  const slot=find('.tape-slot').getBoundingClientRect()
  const slotX=slot.left+slot.width/2,slotY=slot.top+slot.height/2
  // The tape fills most of the slot's width and fits its height.
  const fit=Math.min(slot.width*.9/400,(slot.height-5)/THICK)
  // Opened, the cover swings out to the left, so the case sits a little right of centre.
  const open=Math.min(h*.56,w*.5*CASE_HEIGHT/2.36)/CASE_HEIGHT
  const right=w/2+open*.7
  // Where the tape rests in the tray, turned by the case's yaw then its tip back
  // (Euler XYZ, as three.js applies it).
  const reach=-.03*open,yaw0=-.1,tip=.42
  const z1=reach*Math.cos(yaw0)
  const rest={x:reach*Math.sin(yaw0),y:z1*Math.sin(tip),z:z1*Math.cos(tip)}
  // The flight's own camera: 30 degrees tall, eye centred on the page.
  const dist=h/2/Math.tan(15*Math.PI/180)
  // Frame one copies the shelf's camera and the case's exact pose, so the
  // hand-over from shelf to flight is invisible.
  const s={
    cx:cover.x,cy:cover.y,cz:0,cs:cover.height/CASE_HEIGHT,cpitch:.028,cyaw:.30,croll:0,open:0,lift:0,slide:0,drop:0,
    free:0,tx:w/2,ty:h*.5,tz:0,ts:.0089*open,pitch:.38,yaw:0,roll:Math.PI/2,
    clip:1e5,ex:0,eye:0,dist,
    ...cover.start,
  }
  // The shelf camera's eye, measured against the flight stage's own size.
  if(cover.start){s.ex=cover.start.ox-w/2;s.eye=h/2-cover.start.oy}
  const draw=()=>cover.cassette.draw(s)
  draw()
  const tl=gsap.timeline({defaults:{ease:'power2.inOut'},onUpdate:draw})
  // Both apply at once, not on GSAP's next tick: otherwise the first painted
  // frame shows the full deck and no tape (visible on phones).
  tl.set(find('.flight'),{visibility:'visible',immediateRender:true})
    // Not quite zero: the browser then draws the deck (and decodes its still)
    // at the start, instead of stalling the flight when the deck fades in.
    .set(deck,{opacity:.001,immediateRender:true})
    .fromTo(find('.deck-shade'),{opacity:0},{opacity:1,duration:.4,ease:'power1.inOut'},0)
    // The case comes off the shelf and tips back, as if laid on a desk.
    .to(s,{cx:right,cy:h*.52,cz:0,cs:open,cyaw:-.1,cpitch:-.42,croll:0,ex:0,eye:0,dist,duration:.5},0)
    // The cover swings open on its side hinge.
    .to(s,{open:1.98,duration:.44},.34)
    // From here the tape moves on its own, starting exactly where it rests in the
    // tray (the case is still by now), so one unbroken move takes it to the slot.
    .set(s,{free:1,tx:right+rest.x,ty:h*.52-rest.y,tz:rest.z,pitch:.42,yaw:-.1,roll:Math.PI/2,ts:.0089*open},.66)
    // The case drops out of the frame, the cover swinging shut as it goes.
    .to(s,{drop:h*1.2,duration:.5,ease:'power2.in'},.96)
    .to(s,{open:.4,duration:.22,ease:'power2.in'},1.2)
    // The deck fades up once the case has gone, in time to take the tape.
    .to(deck,{opacity:1,duration:.5,ease:'power1.inOut'},1.36)
    // Lifted out of the tray and towards you, then flat, label up, and up to the slot.
    .to(s,{tx:slotX,ty:slotY,ts:fit,duration:1.16},.66)
    .to(s,{tz:260,yaw:-.3,duration:.5,ease:'sine.inOut'},.66)
    .to(s,{tz:HALF_DEPTH*fit+70,yaw:0,duration:.66,ease:'sine.inOut'},1.16)
    .to(s,{roll:0,pitch:1.28,duration:.94},.82)
    .to(s,{eye:h/2-slotY+150,duration:.8},1.1)
    // In through the flap: a hand's push, then the motor takes it.
    .set(s,{clip:0},1.86)
    .to(s,{tz:HALF_DEPTH*fit*.35,pitch:Math.PI/2-.05,duration:.28,ease:'power1.inOut'},1.86)
    .fromTo(flap,{rotationX:0},{rotationX:-94,duration:.14,ease:'power2.out'},1.95)
    .to(s,{tz:-HALF_DEPTH*fit*2-30,pitch:Math.PI/2,duration:.22,ease:'power2.in'},2.14)
    .to(flap,{rotationX:0,duration:.12,ease:'power2.out'},2.36)
    .to(deck,{y:2,duration:.05,ease:'power1.out'},2.34)
    .to(deck,{y:0,duration:.16,ease:'power2.out'},2.39)
    .set(find('.flight'),{visibility:'hidden'})
  // Direction-specific cues survive mid-flight reversals and skip silent seeks.
  const cue=(time,reverse,name)=>tl.call(()=>{
    if(tl.reversed()===reverse)playCue(name,reverse?tl.timeScale()/1.3:1)
  },[],time)
  cue(.4,false,'slide')
  cue(2.1,false,'load')
  cue(2.5,true,'eject')
  cue(1.2,true,'slide')
  // Lets the local frame-by-frame checks seek the flight. Not in production builds.
  if(import.meta.env.DEV)window.__flight=tl
  return {timeline:tl,draw}
}
