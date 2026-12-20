import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import { caseKit, studio } from './caseModel'

const decalFonts=['italic 600 40px "Cormorant Garamond"','80px "Bebas Neue"','22px "JetBrains Mono"']

// Printed gold lettering on the cassette lid, set in the site's own faces.
function paintDecals(c){
  c.clearRect(0,0,1600,880)
  c.fillStyle='#cdb47e'
  c.font='22px "JetBrains Mono"'
  c.fillText('ANTI-STATIC LID',57,39)
  c.font='italic 600 34px "Cormorant Garamond"'
  c.fillText('Digital Betacam',1290,42)
  c.font='italic 600 112px "Cormorant Garamond"'
  c.fillText('Digital',130,186)
  c.font='italic 600 46px "Cormorant Garamond"'
  c.fillText('for',62,186)
  c.font='38px "Bebas Neue"'
  c.fillText('COMPONENT DIGITAL VIDEO CASSETTE',1135,117,409)
  c.font='76px "Bebas Neue"'
  c.fillText('BILLU',65,812)
}

function outline(path,x,y,w,h,r){
  const l=x-w/2,b=y-h/2,t=y+h/2,a=x+w/2
  path.moveTo(l+r,b)
  path.lineTo(a-r,b); path.quadraticCurveTo(a,b,a,b+r)
  path.lineTo(a,t-r); path.quadraticCurveTo(a,t,a-r,t)
  path.lineTo(l+r,t); path.quadraticCurveTo(l,t,l,t-r)
  path.lineTo(l,b+r); path.quadraticCurveTo(l,b,l+r,b)
  return path
}

function printLabel(project,index,edge){
  const paper=document.createElement('canvas')
  paper.width=edge?1450:720
  paper.height=edge?160:540
  const c=paper.getContext('2d')
  const serial='BW-'+String(index+1).padStart(2,'0')
  c.fillStyle='#ede6d3'
  c.beginPath();c.roundRect(0,0,paper.width,paper.height,16);c.fill()
  c.fillStyle=project.accent
  c.fillRect(0,14,paper.width,edge?14:26)
  c.fillStyle='#191a1c'
  c.font='bold 46px "JetBrains Mono"'
  if(edge){
    c.fillText(serial,40,112)
    c.font='84px "Bebas Neue"'
    c.fillText(project.title,296,125,1100)
  }else{
    c.fillText(serial,38,110)
    c.font='62px "Bebas Neue"'
    c.fillText('BILLU.WORKS',413,114)
    c.fillRect(34,146,650,5)
    c.fillRect(34,407,650,5)
    const words=project.title.split(' ')
    const cut=words.length===1?0:Math.ceil(words.length/2)
    c.font='126px "Bebas Neue"'
    if(cut)c.fillText(words.slice(0,cut).join(' '),34,272,652)
    c.fillText(words.slice(cut).join(' '),34,cut?384:326,652)
    c.font='bold 40px "JetBrains Mono"'
    c.fillText('GRADE MASTER',38,489)
    c.fillRect(538,436,142,78)
    c.fillStyle='#ede6d3';c.font='76px "Bebas Neue"';c.fillText('DB',576,502)
  }
  const map=new T.CanvasTexture(paper)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}

// The label faces +Z, the shutter faces +Y.
// One full-screen stage for the whole flight: the storage case, its hinged
// cover and the cassette share a camera and lights, so they read as solid
// objects rather than flat cut-outs. World units are CSS pixels on the z=0
// plane, which is the face of the deck.
export function createCassette(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.localClippingEnabled=true
  const scene=new T.Scene(),cart=new T.Group(),root=new T.Group()
  const camera=new T.PerspectiveCamera()
  root.scale.set(1,1.04,.77)
  cart.add(root)
  scene.add(cart,new T.HemisphereLight(0xfff7eb,0xc7d5f0,1.15))
  const env=studio(renderer)
  function light(color,power,x,y,z){
    const sun=new T.DirectionalLight(color,power)
    sun.position.set(x,y,z);scene.add(sun)
  }
  light(0xfff0dd,2.1,-4,6,5)
  light(0xc8ddff,2.4,4,1,-2)
  light(0xe5eeff,1.0,-1,-5,2)
  const surface=(color,roughness=.58,opts={})=>new T.MeshStandardMaterial({color,roughness,...opts})
  // Molded plastic with a little studio reflection, so it reads as plastic rather than card.
  const shiny=(color,roughness,intensity=.7,opts={})=>surface(color,roughness,{envMap:env,envMapIntensity:intensity,...opts})
  const plastic=shiny(0x6b7884,.46,.32), dark=shiny(0x0e1012,.34,.6), rim=shiny(0x56636f,.48,.28)
  const hub=shiny(0xd5cebc,.5,.4), silver=shiny(0x969490,.24,1.1,{metalness:.75})
  const tape=shiny(0x221c19,.18,.6), recess=surface(0x070809)
  const pane=surface(0x94aac0,.18,{transparent:true,opacity:.13,depthWrite:false})
  function add(geometry,material,x,y,z){
    const obj=new T.Mesh(geometry,material)
    obj.position.set(x,y,z);root.add(obj);return obj
  }
  const box=(w,h,d,r,m,x,y,z)=>add(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
  function disk(r,d,m,x,y,z){
    const o=add(new T.CylinderGeometry(r,r,d,64),m,x,y,z)
    o.rotation.x=Math.PI/2;return o
  }
  function ring(inner,outer,m,x,y,z){
    add(new T.RingGeometry(inner,outer,80),m,x,y,z)
  }
  // Hollow case with separate halves, a recessed seam and a hinged front guard.
  box(399,219,21,4,plastic,0,0,-15)
  box(396,216,4,2,recess,0,0,-4)
  box(400,16,50,3,dark,0,103,0)
  box(395,15,5,1,dark,0,103,24)
  box(396,13,23,2,plastic,0,-103,9)
  box(328,43,1, .4,dark,0,-109.6,0).rotation.x=Math.PI/2
  for(const s of [-1,1]){
    box(12,194,23,2,plastic,s*193,-4,9)
    box(4,33,40,2,dark,s*199,94,0)
    const pin=disk(8,2,dark,s*201,86,0)
    pin.rotation.z=Math.PI/2
    box(16,10,2,.8,recess,s*180,-110,0).rotation.x=Math.PI/2
  }
  const face=outline(new T.Shape(),0,-7,396,201,4)
  for(const s of [-1,1]){
    const aperture=new T.Path()
    aperture.moveTo(s*82,-43)
    aperture.lineTo(s*175,-43)
    aperture.quadraticCurveTo(s*184,-12,s*175,19)
    aperture.lineTo(s*82,19)
    aperture.closePath()
    face.holes.push(aperture)
  }
  const lid=new T.ExtrudeGeometry(face,{depth:4,bevelThickness:1.6,bevelSize:1.6,bevelSegments:3,curveSegments:8})
  add(lid,plastic,0,0,20)
  box(156,21,1,.4,rim,0,-84,26)
  for(let i=0;i<10;i++)box(153,1,1.2,.4,plastic,0,-93+i*2,27)
  for(const s of [-1,1]){
    const x=s*99
    disk(84,5,dark,x,-12,1)
    const radius=s<0?80:38
    disk(radius,8,tape,x,-12,8)
    for(let r=31;r<radius;r+=3)ring(r,r+.5,dark,x,-12,12.1)
    ring(27,29,hub,x,-12,14)
    ring(16,27,silver,x,-12,15)
    ring(15,17,hub,x,-12,16)
    disk(15,2,recess,x,-12,15)
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4
      disk(2.6,2,hub,x+23*Math.cos(a),-12+23*Math.sin(a),16)
    }
    add(new T.PlaneGeometry(104,66),pane,s*130,-12,19)
    // Raised a hair off the window frame so the two never fight over depth.
    disk(3.5,1,dark,0,-12+s*48,26.7)
  }
  const film=document.createElement('canvas')
  film.width=1600;film.height=880
  const c=film.getContext('2d')
  paintDecals(c)
  const ink=new T.CanvasTexture(film)
  ink.colorSpace=T.SRGBColorSpace
  Promise.all(decalFonts.map(f=>document.fonts.load(f))).then(()=>{paintDecals(c);ink.needsUpdate=true}).catch(()=>{})
  add(new T.PlaneGeometry(400,220),new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false}),0,0,27)
  box(156,115,1,.4,rim,0,-12,26)
  const front=surface(0xffffff,.79,{alphaTest:.5}),edge=front.clone()
  add(new T.PlaneGeometry(147,86),front,0,-12,27.1)
  add(new T.PlaneGeometry(308,34),edge,0,-110.5,0).rotation.x=Math.PI/2
  // Anything pushed through the deck face (z<0) is inside the machine.
  const deckFace=new T.Plane(new T.Vector3(0,0,1),1e5)
  root.traverse(o=>{if(o.material)o.material.clippingPlanes=[deckFace]})
  const kit=caseKit(env)
  // Stand-in art until a tape is chosen, so every material is compiled with a
  // texture from the start and choosing one never forces a recompile.
  const blank=document.createElement('canvas');blank.width=blank.height=2
  const stand=()=>{const t=new T.CanvasTexture(blank);t.colorSpace=T.SRGBColorSpace;return t}
  const poster=kit.jacket(stand()),spine=kit.jacket(stand())
  front.map=stand();edge.map=stand()
  const storage=kit.buildOpen(poster,spine)
  scene.add(storage.box)
  let current,width=1,height=1
  // A soft shadow the tape casts on the deck face as it comes in to land.
  const blot=document.createElement('canvas');blot.width=blot.height=128
  const g=blot.getContext('2d'),fade=g.createRadialGradient(64,64,0,64,64,64)
  fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000')
  g.fillStyle=fade;g.fillRect(0,0,128,128)
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(blot),transparent:true,depthWrite:false,opacity:0})
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),shade)
  scene.add(shadow)
  const lying=new T.Quaternion().setFromEuler(new T.Euler(0,0,-Math.PI/2))
  const held=new T.Matrix4(),free=new T.Matrix4(),local=new T.Matrix4()
  const p1=new T.Vector3(),p2=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),s1=new T.Vector3(),s2=new T.Vector3()
  const euler=new T.Euler()
  // An off-axis camera: the eye can move while the z=0 plane stays pinned to the page.
  function aim(eyeX,eyeY,d){
    // A tight depth range (everything sits within ~600px of the page) keeps
    // close surfaces from flickering.
    const near=d*.45,far=d*1.8
    camera.position.set(eyeX,eyeY,d)
    camera.near=near;camera.far=far
    const k=near/d
    camera.projectionMatrix.makePerspective((-width/2-eyeX)*k,(width/2-eyeX)*k,(height/2-eyeY)*k,(-height/2-eyeY)*k,near,far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }
  return {
    // Put the stage canvas into the flight layer and load this tape's art.
    stage(target,{project,index,image,spine:spineImage}){
      if(current!==index){
        for(const mat of [front,edge]){
          mat.map?.dispose()
          mat.map=printLabel(project,index,mat===edge)
          mat.needsUpdate=true
        }
        current=index
      }
      for(const [mat,art] of [[poster,image],[spine,spineImage]]){
        mat.map?.dispose()
        mat.map=new T.CanvasTexture(art)
        mat.map.colorSpace=T.SRGBColorSpace
        mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
        mat.needsUpdate=true
      }
      width=target.clientWidth||innerWidth;height=target.clientHeight||innerHeight
      renderer.setPixelRatio(Math.min(2,devicePixelRatio))
      renderer.setSize(width,height,false)
      target.appendChild(renderer.domElement)
    },
    // s holds screen positions in CSS pixels, angles in radians and the blend
    // `free` between the tape sitting in the case (0) and flying on its own (1).
    draw(s){
      const box=storage.box
      box.position.set(s.cx-width/2,height/2-s.cy,s.cz)
      box.rotation.set(s.cpitch,s.cyaw,s.croll)
      box.scale.setScalar(s.cs)
      storage.hinge.rotation.y=-s.open
      box.updateMatrixWorld()
      // The tape's place in the case is taken before the case falls away, so a
      // falling case never drags a tape that has already left it.
      local.compose(p1.set(0,s.slide,-.03+s.lift),lying,s1.setScalar(.0089))
      held.multiplyMatrices(box.matrixWorld,local)
      free.compose(p2.set(s.tx-width/2,height/2-s.ty,s.tz),q2.setFromEuler(euler.set(-s.pitch,s.yaw,-s.roll,'XYZ')),s2.setScalar(s.ts))
      held.decompose(p1,q1,s1)
      box.position.y-=s.drop
      if(s.free>0){
        free.decompose(p2,q2,s2)
        p1.lerp(p2,s.free);q1.slerp(q2,s.free);s1.lerp(s2,s.free)
      }
      cart.position.copy(p1);cart.quaternion.copy(q1);cart.scale.copy(s1)
      if(import.meta.env.DEV)window.__tapeAt=[p1.x,p1.y,p1.z,s1.x]
      box.visible=s.cy+s.drop<height*1.6
      // Light comes from above, so the shadow falls lower the further out the tape is.
      const out=Math.max(0,s.tz)
      shadow.position.set(p1.x,p1.y-14-out*.22,.5)
      shadow.scale.set(470*s1.x*(1+out/500),90*s1.x*(1+out/300),1)
      shade.opacity=s.free*Math.max(0,1-out/420)*.75*(s.clip<1?Math.min(1,Math.max(0,(s.tz+40)/80)):1)
      deckFace.constant=s.clip
      aim(s.ex,s.eye,s.dist)
      renderer.render(scene,camera)
    },
    size:()=>({width,height}),
    // Compile every shader ahead of time, off the main thread where the
    // browser allows, so pressing play doesn't stall on the graphics card.
    warm(){
      aim(0,0,height/2/Math.tan(T.MathUtils.degToRad(15)))
      return renderer.compileAsync(scene,camera).catch(()=>{})
    },
    dispose(){
      poster.map?.dispose();spine.map?.dispose();poster.dispose();spine.dispose()
      storage.dispose();kit.dispose();env.dispose()
      shade.map.dispose();shade.dispose();shadow.geometry.dispose()
      const materials=new Set()
      root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material)})
      for(const m of materials){m.map?.dispose();m.dispose()}
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}
