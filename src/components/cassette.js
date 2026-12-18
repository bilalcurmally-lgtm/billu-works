import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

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
export function createCassette(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(Math.min(960,Math.round(600*devicePixelRatio)),Math.min(960,Math.round(600*devicePixelRatio)),false)
  const scene=new T.Scene(),root=new T.Group()
  const camera=new T.PerspectiveCamera(2*Math.atan(250/1020)*180/Math.PI,1,5,2000)
  camera.position.z=1020
  root.scale.set(1,1.04,.77)
  scene.add(root,new T.HemisphereLight(0xfff7eb,0xc7d5f0,1.25))
  function light(color,power,x,y,z){
    const sun=new T.DirectionalLight(color,power)
    sun.position.set(x,y,z);scene.add(sun)
  }
  light(0xfff0dd,2.1,-4,6,5)
  light(0xc8ddff,3.1,4,1,-2)
  light(0xe5eeff,1.15,-1,-5,2)
  const surface=(color,roughness=.58,opts={})=>new T.MeshStandardMaterial({color,roughness,...opts})
  const plastic=surface(0x73818d,.52), dark=surface(0x0e1012,.52), rim=surface(0x596875,.56)
  const hub=surface(0xd5cebc), silver=surface(0x969490,.38,{metalness:.4})
  const tape=surface(0x221c19,.26), recess=surface(0x070809)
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
    disk(3.5,1,dark,0,-12+s*48,26)
  }
  const film=document.createElement('canvas')
  film.width=1600;film.height=880
  const c=film.getContext('2d')
  c.fillStyle='#e3c275'
  c.font='italic bold 28px Arial'
  c.fillText('Anti-Static Lid',57,39)
  c.fillText('Digital  BETACAM',1270,39)
  c.font='bold 96px Arial'
  c.fillText('Digital',126,181)
  c.font='bold 43px Arial'
  c.fillText('for',62,181)
  c.font='bold 36px "Bebas Neue"'
  c.fillText('Component Digital Video Cassette',1135,117,409)
  c.font='bold 63px Georgia'
  c.fillText('BILLU',65,807)
  const ink=new T.CanvasTexture(film)
  ink.colorSpace=T.SRGBColorSpace
  add(new T.PlaneGeometry(400,220),new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false}),0,0,27)
  box(156,115,1,.4,rim,0,-12,26)
  const front=surface(0xffffff,.79,{alphaTest:.5}),edge=front.clone()
  add(new T.PlaneGeometry(147,86),front,0,-12,27.1)
  add(new T.PlaneGeometry(308,34),edge,0,-110.5,0).rotation.x=Math.PI/2
  let current
  return {
    mount(target,project,index){
      if(current!==index){
        for(const mat of [front,edge]){
          mat.map?.dispose()
          mat.map=printLabel(project,index,mat===edge)
          mat.needsUpdate=true
        }
        current=index
      }
      target.appendChild(renderer.domElement)
    },
    draw({pitch,yaw,roll}){
      root.rotation.set(-pitch,yaw,-roll,'XYZ')
      renderer.render(scene,camera)
    },
    dispose(){
      const materials=new Set()
      root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material)})
      for(const m of materials){m.map?.dispose();m.dispose()}
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}
