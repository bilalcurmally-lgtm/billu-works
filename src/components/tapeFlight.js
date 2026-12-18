import { playCue } from '../utils/foley'
import { gsap } from 'gsap'

export function tapeFlight(node,cover) {
  const find = selector=>node.querySelector(selector)
  const sleeve=find('.flying-cover'), tape=find('.cassette'), deck=find('.deck')
  const slot=find('.tape-slot').getBoundingClientRect()
  const w=node.clientWidth,h=node.clientHeight
  const size=Math.min(340,h*.42,w*.75)
  const center={x:w/2,y:h/2}
  const origin={x:cover.x,y:cover.y,xPercent:-50,yPercent:-50}
  const cut=slot.top+slot.height*.47
  const fit=slot.width*.94/400
  const pose={pitch:0,yaw:0,roll:Math.PI/2}
  cover.cassette.mount(tape,cover.project,cover.index)
  const draw=()=>cover.cassette.draw(pose)
  draw()
  const tl=gsap.timeline({defaults:{ease:'power2.inOut'}})
  // Both pieces start stacked. The sleeve masks the cassette until it clears the lip.

  tl.set(sleeve,{...origin,scale:cover.height/390,rotationY:17,rotationX:1.6,transformPerspective:1300,opacity:1})
    .set(tape,{...origin,scale:cover.height*.95/400})
    .set(find('.flight'),{visibility:'visible',clipPath:'inset(0px 0px 0px 0px)'})
    .set(deck,{opacity:0})
    .fromTo(find('.deck-shade'),{opacity:0},{opacity:1,duration:.18},0)
    .to(sleeve,{...center,scale:size/390,rotationY:13,rotationX:0,duration:.32},0)
    .to(tape,{...center,scale:size*.95/400,duration:.32},0)
    .to(sleeve,{y:center.y-size*.53,rotationY:0,duration:.52},.28)
    .to(tape,{y:center.y+size*.53,duration:.52},.28)
    .to(sleeve,{y:-size*.6,opacity:0,duration:.42},.77)
    .to(tape,{y:h*.52,scale:Math.min(1.26,w/485,h/540),duration:.61},.78)
    .to(pose,{pitch:.09,yaw:-.15,duration:.23,onUpdate:draw},.55)
    .to(pose,{pitch:.42,yaw:-.47,roll:.09,duration:.62,onUpdate:draw},.78)
    .to(pose,{pitch:.30,yaw:.15,roll:-.045,duration:.44,onUpdate:draw},1.4)
    .to(pose,{pitch:1.37,yaw:0,roll:0,duration:.48,onUpdate:draw},1.84)
    .to(deck,{opacity:1,duration:.38},1.61)
    .fromTo(find('.tape-slot i'),{rotationX:0},{rotationX:-94,duration:.22},1.83)
    .set(find('.flight'),{clipPath:'inset('+cut+'px 0px 0px 0px)'},1.84)
    .to(tape,{x:slot.left+slot.width/2,y:cut+44*fit,scale:fit,duration:.48},1.84)
    .to(tape,{y:cut-76*fit,duration:.24,ease:'power1.in'},2.32)
    .to(find('.tape-slot i'),{rotationX:0,duration:.13,ease:'power2.out'},2.56)
    .set(find('.flight'),{visibility:'hidden'})
  // Direction-specific cues survive mid-flight reversals and skip silent seeks.
  const cue=(time,reverse,name)=>tl.call(()=>{
    if(tl.reversed()===reverse)playCue(name,reverse?tl.timeScale()/1.3:1)
  },[],time)
  cue(.31,false,'slide')
  cue(2.27,false,'load')
  cue(2.68,true,'eject')
  cue(.8,true,'slide')
  return {timeline:tl,draw}
}
