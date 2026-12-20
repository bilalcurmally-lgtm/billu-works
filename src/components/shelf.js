import { createCassette } from './cassette'
import * as T from 'three'
import { CASE_HEIGHT, caseKit, studio } from './caseModel'

// A copy of a case material for the floor reflection. It fades out with
// distance below the floor line, so the mirror image melts into the dark.
function reflection(source){
  const material=source.clone()
  material.transparent=true
  material.depthWrite=false
  material.userData.floor={value:0}
  material.userData.strength={value:.24}
  material.onBeforeCompile=shader=>{
    shader.uniforms.uFloor=material.userData.floor
    shader.uniforms.uStrength=material.userData.strength
    shader.vertexShader='varying float vWorldY;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvWorldY=(modelMatrix*vec4(transformed,1.0)).y;')
    shader.fragmentShader='uniform float uFloor;\nuniform float uStrength;\nvarying float vWorldY;\n'+
      shader.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\ngl_FragColor.a*=uStrength*pow(1.0-smoothstep(0.0,1.7,uFloor-vWorldY),1.6);')
  }
  return material
}

// A soft dark patch where each case meets the floor.
function contactShadow(){
  const c=document.createElement('canvas')
  c.width=256;c.height=128
  const ctx=c.getContext('2d')
  ctx.setTransform(1,0,0,.5,0,32)
  const g=ctx.createRadialGradient(128,64,0,128,64,124)
  g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.35,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// A wraparound paper jacket, printed separately from the molded black case.
const art = {
  'frying-pan-tower': ['FRYING PAN','TOWER',.55,'#0e343e'],
  'showreel': ['SHOWREEL','',.5,'#163432'],
  'tcl-champions-trophy': ['TCL CHAMPIONS','TROPHY',.59,'#101b29'],
  'oifc-underwater-drone': ['UNDERWATER','DRONE FISHING',.517,'#172239'],
}
function paperGrain(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=128
  const ctx=tile.getContext('2d')
  const pixels=ctx.createImageData(128,128)
  let seed=17
  for(let i=0;i<pixels.data.length;i+=4){
    seed=seed*16807%2147483647
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=seed%256
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  return tile
}

function print(project, index, image, spine, renderer, grain, resolution) {
  const [top,bottom,focus,base] = art[project.id]
  const accent=project.accent
  const paper = document.createElement('canvas')
  const w=spine?154:960, h=1560
  paper.width=Math.round(w*resolution)
  paper.height=h*resolution
  const ctx = paper.getContext('2d')
  ctx.scale(resolution,resolution)
  const ink = '#111311', cream = '#f6eedc', num = String(index+1).padStart(2,'0')
  function rect(x,y,width,height,color) {
    ctx.fillStyle=color;ctx.fillRect(x,y,width,height)
  }
  function type(label,x,y,size,color=cream,display=false,max=w-86) {
    ctx.font=size+'px "'+(display?'Bebas Neue':'JetBrains Mono')+'"'
    ctx.fillStyle=color;ctx.fillText(label,x,y,max)
  }
  rect(0,0,w,h,base)
  if(spine){
    rect(0,0,w,175,accent)
    type(num,25,129,116,ink,true,106)
    ctx.save();ctx.translate(39,216);ctx.rotate(Math.PI/2)
    type(project.title,0,0,113,cream,true,1070)
    ctx.restore()
    rect(0,1334,w,226,cream)
    type('DigiBeta',14,1440,61,ink,true,126)
    type('BW-'+num,15,1500,39,ink,false,128)
  }else{
    const scale=Math.max(w/image.width,1300/image.height)
    const crop=Math.max(w-image.width*scale,Math.min(0,w/2-image.width*scale*focus))
    ctx.drawImage(image,crop,92,image.width*scale,image.height*scale)
    const fade=ctx.createLinearGradient(0,570,0,1360)
    fade.addColorStop(0,'transparent');fade.addColorStop(.72,base+'ed');fade.addColorStop(1,base)
    rect(0,550,w,850,fade)
    rect(0,0,w,100,cream);rect(0,100,w,9,ink)
    type('BILLU.WORKS',38,72,61,ink,true)
    type('GRADE MASTER',352,65,32,ink)
    type('VOL. '+num,721,65,38,ink)
    for(let j=0;j<4;j++)rect(46,832+j*16,127-j*23,10,accent)
    type(project.type.toUpperCase(),200,881,39)
    type(top,38,bottom?1080:1225,bottom?201:279,cream,true,875)
    if(bottom)type(bottom,38,1263,221,cream,true,875)
    type(project.client.toUpperCase(),48,1344,42,accent)
    rect(0,1392,w,168,cream)
    for(let j=0;j<4;j++)rect(0,1392+j*8,w,6,accent)
    rect(40,1450,157,79,ink);type('DigiBeta',54,1509,55,cream,true,121)
    type('BILAL CURMALLY',236,1484,36,ink)
    type('POST PRODUCTION',236,1520,25,ink)
    for(let x=701;x<916;x+=9)rect(x,1450,2+(x*53%6),55,ink)
    type('BW   '+num+'   '+(project.year||'DEMO'),707,1534,24,ink,false,208)
  }
  // Tile the same noise across all jackets without reading back the covers.
  ctx.save()
  ctx.globalAlpha=.1
  ctx.fillStyle=ctx.createPattern(grain,'repeat')
  ctx.fillRect(0,0,w,h)
  ctx.restore()
  for(const x of [0,w-22]){
    const crease=ctx.createLinearGradient(x,0,x+22,0)
    crease.addColorStop(0,'#0004');crease.addColorStop(.36,'#fff4');crease.addColorStop(1,'#0001')
    rect(x,0,22,h,crease)
  }
  const map=new T.CanvasTexture(paper)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  return map
}

export function mountShelf(canvas,projects,initial,reduced,onReady,onFail,images) {
  // Mobile WebKit can lose the visible WebGL layer when a dialog closes
  // after rotation. Present the rendered frame on a stable 2D canvas there.
  const display=matchMedia('(pointer: coarse)').matches ? canvas.getContext('2d') : null
  const surface=display ? document.createElement('canvas') : canvas
  const renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.1,60)
  // Sit the camera a little low and back so the floor below the cases shows.
  camera.position.set(0,-.48,10.8)
  const ambient=new T.AmbientLight(0xffffff,1.2)
  const light=new T.DirectionalLight(0xfffbef,2.05)
  light.position.set(-3,5,7)
  const edge=new T.DirectionalLight(0xe1eeff,1.38)
  edge.position.set(4,1,-3);scene.add(light,ambient,edge)
  const env=studio(renderer)
  const kit=caseKit(env)
  const shadowMap=contactShadow()
  const shadowPlane=new T.PlaneGeometry(3.3,1.3)
  let cassette
  const cases=[],jackets=[],mirrors=[],shadows=[]
  const grain=paperGrain()
  const initialScale=display ? .75 : 1
  let inView=false,started=false,idleId=null
  const originals=new Map()
  const waiting=new Map()
  const idle=window.requestIdleCallback?.bind(window) ?? (fn=>setTimeout(fn,60))
  const cancelIdle=window.cancelIdleCallback?.bind(window) ?? clearTimeout
  const visible=new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting
    if(inView)request()
  })
  if(display)visible.observe(canvas)
  let frame=0,disposed=false,ready=false,goal=initial,current=initial,velocity=0,lean=0,tilt=0,lx=0,ly=0,last=0,spread=3
  Promise.all([document.fonts.load('80px "Bebas Neue"'),document.fonts.load('36px "JetBrains Mono"'),
    ...images.map(image=>image.decode())
  ]).then(()=>{
    if(disposed)return
    projects.forEach((p,i)=>{
      const material=spine=>kit.jacket(print(p,i,images[i],spine,renderer,grain,initialScale))
      const poster=material(false),spine=material(true)
      // A faint mirror image on the floor, faded out below the case.
      const mirrorPoster=reflection(poster),mirrorSpine=reflection(spine)
      jackets.push({poster,spine,mirrorPoster,mirrorSpine})
      const box=kit.build(poster,spine)
      cases.push(box);scene.add(box)
      const mirror=kit.build(mirrorPoster,mirrorSpine,
        {plastic:reflection(kit.plastic),lip:reflection(kit.lip)})
      mirror.renderOrder=-1
      mirrors.push(mirror);scene.add(mirror)
      const shadow=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}))
      shadow.rotation.x=-Math.PI/2
      shadows.push(shadow);scene.add(shadow)
    })
    ready=true;render(performance.now());onReady()
    // Build the tape flight's 3D stage while the shelf sits idle.
    if(!reduced)idle(()=>{
      if(disposed)return
      try { cassette ??= createCassette();cassette.warm() } catch { /* The flight falls back to a plain open. */ }
    })
  }).catch(()=>{if(!disposed)onFail()})
  function request(){if(!disposed&&!frame&&ready)frame=requestAnimationFrame(render)}

  // Keep the initial frame independent of the original images. Start with
  // the selected project, and allow each download to succeed independently.
  function loadOriginals(){
    started=true
    for(let step=0;step<projects.length;step++){
      const i=T.MathUtils.euclideanModulo(Math.round(goal)+step,projects.length)
      const image=new Image()
      image.fetchPriority='low'
      originals.set(i,image)
      image.src=projects[i].sleeveImage
      image.decode().then(()=>{
        if(disposed)return
        waiting.set(i,image)
        scheduleUpgrade()
      }).catch(()=>{ /* Keep the optimized jacket if this file is unavailable. */ })
        .finally(()=>originals.delete(i))
    }
  }

  const canUpgrade=()=>display && !disposed && inView && !frame &&
    !document.hidden && !document.querySelector('.deck-stage[open]')
  function scheduleUpgrade(){
    if(!ready || !canUpgrade() || idleId!==null || (started && !waiting.size))return
    idleId=idle(()=>{
      idleId=null
      if(!canUpgrade())return
      if(!started)return loadOriginals()
      const selected=T.MathUtils.euclideanModulo(Math.round(goal),projects.length)
      const i=waiting.has(selected)?selected:waiting.keys().next().value
      const image=waiting.get(i)
      waiting.delete(i)
      const {poster,spine,mirrorPoster,mirrorSpine}=jackets[i]
      // Swap both maps in one idle turn. The existing meshes retain their
      // transforms, and the flight animation reads the very same maps.
      let front,edge
      try {
        front=print(projects[i],i,image,false,renderer,grain,1)
        edge=print(projects[i],i,image,true,renderer,grain,1)
        renderer.initTexture(front)
        renderer.initTexture(edge)
      } catch {
        front?.dispose();edge?.dispose()
        scheduleUpgrade()
        return
      }
      poster.map.dispose();spine.map.dispose()
      poster.map=mirrorPoster.map=front;spine.map=mirrorSpine.map=edge
      request()
    },{timeout:1500})
  }
  document.addEventListener('visibilitychange',scheduleUpgrade)
  function render(t){
    frame=0
    if(disposed)return
    const ms=Math.min(45,t-last)
    const k=reduced?1:1-Math.exp(-ms*.013)
    last=t
    if(reduced){current=goal;velocity=0}
    else{
      // A slightly underdamped spring: the shelf overshoots a touch and settles.
      const stiffness=95,damping=2*Math.sqrt(stiffness)*.72
      const steps=Math.max(1,Math.ceil(ms/8)),h=ms/1000/steps
      for(let s=0;s<steps;s++){
        velocity+=(stiffness*(goal-current)-damping*velocity)*h
        current+=velocity*h
      }
    }
    lx+=(lean-lx)*k;ly+=(tilt-ly)*k
    cases.forEach((box,i)=>{
      const angle=(i-current)*2*Math.PI/projects.length
      const x=Math.sin(angle),depth=Math.cos(angle)
      const scale=(1-.096*(1-depth))*T.MathUtils.smoothstep(depth,-.95,-.54)
      const facing=Math.max(depth,0)
      box.visible=depth>-.95
      box.position.set(spread*x,-.035*(1-depth),2.1*(depth-1))
      box.rotation.set(.028+ly*.115*facing,-1.04*x+(.30+lx*.42)*facing,-.024*x)
      box.scale.setScalar(scale)
      const shade=.56+.44*facing
      for(const mesh of box.children)if(mesh.material.map)mesh.material.color.setScalar(shade)
      // Mirror the case about the floor it stands on.
      const floor=box.position.y-CASE_HEIGHT/2*scale
      const mirror=mirrors[i]
      mirror.visible=box.visible
      mirror.position.set(box.position.x,2*floor-box.position.y,box.position.z)
      mirror.rotation.set(-box.rotation.x,box.rotation.y,-box.rotation.z)
      mirror.scale.set(scale,-scale,scale)
      for(const mesh of mirror.children){
        mesh.material.userData.floor.value=floor
        mesh.material.userData.strength.value=.16*facing+.1
        if(mesh.material.map)mesh.material.color.setScalar(shade)
      }
      const shadow=shadows[i]
      shadow.visible=box.visible
      shadow.position.set(box.position.x,floor+.004,box.position.z+.05)
      shadow.rotation.z=box.rotation.y
      shadow.scale.setScalar(scale)
      shadow.material.opacity=.85*T.MathUtils.smoothstep(depth,-.6,.2)
    })
    renderer.render(scene,camera)
    if(display){
      display.globalCompositeOperation='copy'
      display.drawImage(surface,0,0)
    }
    if(Math.abs(goal-current)+Math.abs(velocity)*.05+Math.abs(lx-lean)+Math.abs(ly-tilt)>.0008)request()
    else{current=goal;velocity=0;scheduleUpgrade()}
  }
  // Where the selected case sits on screen, for the tape flight to start from.
  function onScreen(box){
    const r=canvas.getBoundingClientRect()
    const point=y=>{
      const v=new T.Vector3(0,y,0)
      box.localToWorld(v).project(camera)
      return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}
    }
    box.updateWorldMatrix(true,false)
    const top=point(CASE_HEIGHT/2),bottom=point(-CASE_HEIGHT/2),middle=point(0)
    // The same view in page pixels, so the flight can start from exactly this frame:
    // k is pixels per shelf unit on the page plane, the eye is this camera.
    const k=r.height/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.position.z)
    const ox=r.left+r.width/2,oy=r.top+r.height/2
    const start={cx:ox+(box.position.x-camera.position.x)*k,cy:oy-(box.position.y-camera.position.y)*k,cz:box.position.z*k,
      cs:k,cpitch:box.rotation.x,cyaw:box.rotation.y,croll:box.rotation.z,
      ox,oy,dist:camera.position.z*k}
    return {x:middle.x,y:middle.y,height:bottom.y-top.y,start}
  }
  const observer=new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w||!h)return
    camera.aspect=w/h;camera.updateProjectionMatrix()
    spread=Math.min(3.53,Math.max(2.54,camera.aspect*1.8))
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false)
    if(display){canvas.width=surface.width;canvas.height=surface.height}
    request()
  })
  observer.observe(canvas)
  surface.addEventListener('webglcontextlost',onFail)
  return {
    cover(index){
      if(!ready || reduced)return null
      try { cassette ??= createCassette() } catch { return null }
      return {cassette,project:projects[index],index,image:jackets[index].poster.map.image,spine:jackets[index].spine.map.image,...onScreen(cases[index])}
    },
    refresh:request,
    move(n){goal=n;request()},
    tilt(x,y){if(!reduced){lean=x;tilt=y;request()}},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect()
      visible.disconnect()
      document.removeEventListener('visibilitychange',scheduleUpgrade)
      if(idleId!==null)cancelIdle(idleId)
      for(const image of originals.values())image.removeAttribute('src')
      originals.clear();waiting.clear()
      surface.removeEventListener('webglcontextlost',onFail)
      const materials=new Set()
      scene.traverse(o=>{if(o.material)materials.add(o.material)})
      for(const m of materials){m.map?.dispose();m.dispose()}
      kit.dispose();shadowPlane.dispose();shadowMap.dispose();env.dispose()
      cassette?.dispose()
      renderer.dispose()
    }
  }
}
