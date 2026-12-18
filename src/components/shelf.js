import { createCassette } from './cassette'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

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
  camera.position.z=9
  const ambient=new T.AmbientLight(0xffffff,1.35)
  const light=new T.DirectionalLight(0xfffbef,2.05)
  light.position.set(-3,5,7)
  const edge=new T.DirectionalLight(0xe1eeff,1.38)
  edge.position.set(4,1,-3);scene.add(light,ambient,edge)
  const plastic=new T.MeshStandardMaterial({color:0x172d5f,roughness:.38})
  const lip=new T.MeshStandardMaterial({color:0x283f71,roughness:.41})
  const shell=new RoundedBoxGeometry(2.36,3.88,.51,3,.047)
  const face=new T.PlaneGeometry(2.325,3.78),side=new T.PlaneGeometry(.48,3.78)
  const ridge=new T.BoxGeometry(2.26,.012,.49)
  let cassette
  const cases=[],jackets=[]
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
  let frame=0,disposed=false,ready=false,goal=initial,current=initial,lean=0,tilt=0,lx=0,ly=0,last=0,spread=3
  function place(group,geometry,material,x,y,z,rot=0){
    const o=new T.Mesh(geometry,material)
    o.position.set(x,y,z);o.rotation.y=rot;group.add(o)
  }
  Promise.all([document.fonts.load('80px "Bebas Neue"'),document.fonts.load('36px "JetBrains Mono"'),
    ...images.map(image=>image.decode())
  ]).then(()=>{
    if(disposed)return
    projects.forEach((p,i)=>{
      const box=new T.Group()
      const material=spine=>new T.MeshStandardMaterial({
        map:print(p,i,images[i],spine,renderer,grain,initialScale),roughness:.46,
      })
      const poster=material(false),spine=material(true)
      jackets.push({poster,spine})
      place(box,shell,plastic,0,0,0)
      place(box,face,poster,0,0,.256)
      for(const s of [-1,1]){
        place(box,side,spine,1.181*s,0,0,s*Math.PI/2)
        place(box,ridge,lip,0,1.916*s,0)
      }
      cases.push(box);scene.add(box)
    })
    ready=true;render(performance.now());onReady()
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
      const {poster,spine}=jackets[i]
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
      poster.map=front;spine.map=edge
      request()
    },{timeout:1500})
  }
  document.addEventListener('visibilitychange',scheduleUpgrade)
  function render(t){
    frame=0
    if(disposed)return
    const k=reduced?1:1-Math.exp(-Math.min(45,t-last)*.013)
    last=t
    current+=(goal-current)*k;lx+=(lean-lx)*k;ly+=(tilt-ly)*k
    cases.forEach((box,i)=>{
      const angle=(i-current)*2*Math.PI/projects.length
      const x=Math.sin(angle),depth=Math.cos(angle)
      box.visible=depth>-.95
      box.position.set(spread*x,-.035*(1-depth),2.1*(depth-1))
      box.rotation.set(.028+ly*.115*Math.max(depth,0),-1.04*x+(.30+lx*.42)*Math.max(depth,0),-.024*x)
      box.scale.setScalar((1-.096*(1-depth))*T.MathUtils.smoothstep(depth,-.95,-.54))
      for(const mesh of box.children)if(mesh.material.map)mesh.material.color.setScalar(.56+.44*Math.max(depth,0))
    })
    renderer.render(scene,camera)
    if(display){
      display.globalCompositeOperation='copy'
      display.drawImage(surface,0,0)
    }
    if(Math.abs(goal-current)+Math.abs(lx-lean)+Math.abs(ly-tilt)>.001)request()
    else scheduleUpgrade()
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
      const r=canvas.getBoundingClientRect()
      try { cassette ??= createCassette() } catch { return null }
      return {cassette,project:projects[index],index,image:jackets[index].poster.map.image,spine:jackets[index].spine.map.image,x:r.left+r.width/2,y:r.top+r.height/2,height:r.height*.86}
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
      const materials=new Set([plastic,lip])
      scene.traverse(o=>{if(o.material)materials.add(o.material)})
      for(const m of materials){m.map?.dispose();m.dispose()}
      for(const g of [shell,face,side,ridge])g.dispose()
      cassette?.dispose()
      renderer.dispose()
    }
  }
}
