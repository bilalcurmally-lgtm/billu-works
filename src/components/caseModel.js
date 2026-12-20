import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// One DigiBeta storage case, shared by the shelf and the tape flight so both
// are lit and shaped the same way.
export const CASE_HEIGHT=3.88

// A soft studio room for the plastic to reflect.
export function studio(renderer){
  const pmrem=new T.PMREMGenerator(renderer)
  const room=new RoomEnvironment()
  const texture=pmrem.fromScene(room,.04).texture
  room.dispose()
  pmrem.dispose()
  return texture
}

export function caseKit(env){
  const plastic=new T.MeshStandardMaterial({color:0x172d5f,roughness:.3,envMap:env,envMapIntensity:.75})
  const lip=new T.MeshStandardMaterial({color:0x283f71,roughness:.38,envMap:env,envMapIntensity:.6})
  const inside=new T.MeshStandardMaterial({color:0x0f1d3d,roughness:.62,envMap:env,envMapIntensity:.35})
  const shell=new RoundedBoxGeometry(2.36,CASE_HEIGHT,.51,3,.047)
  const face=new T.PlaneGeometry(2.325,3.78),side=new T.PlaneGeometry(.48,3.78)
  const ridge=new T.BoxGeometry(2.26,.012,.49)
  function place(group,geometry,material,x,y,z,rot=0){
    const o=new T.Mesh(geometry,material)
    o.position.set(x,y,z);o.rotation.y=rot;group.add(o)
  }
  return {
    plastic,lip,
    // A clear sleeve over the printed jacket catches a faint reflection.
    jacket:map=>new T.MeshStandardMaterial({map,roughness:.46,envMap:env,envMapIntensity:.18}),
    build(poster,spine,materials={plastic,lip}){
      const box=new T.Group()
      place(box,shell,materials.plastic,0,0,0)
      place(box,face,poster,0,0,.256)
      for(const s of [-1,1]){
        place(box,side,spine,1.181*s,0,0,s*Math.PI/2)
        place(box,ridge,materials.lip,0,1.916*s,0)
      }
      return box
    },
    // The same case as a working clamshell: a deep tray that holds the tape and
    // a front cover hinged on its left edge, like a real DigiBeta library case.
    // Closed, it matches build(). Turn `hinge.rotation.y` negative to open it.
    buildOpen(poster,spine){
      const box=new T.Group(),hinge=new T.Group(),made=[]
      const part=(geometry,material,x,y,z,parent=box)=>{
        made.push(geometry)
        const o=new T.Mesh(geometry,material)
        o.position.set(x,y,z);parent.add(o);return o
      }
      const rounded=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,2,r)
      // Tray: back, four walls, and a darker moulded floor inside.
      part(rounded(2.36,CASE_HEIGHT,.05,.02),plastic,0,0,-.23)
      for(const s of [-1,1]){
        part(rounded(.05,CASE_HEIGHT,.45,.02),plastic,1.155*s,0,-.03)
        part(rounded(2.36,.05,.45,.02),plastic,0,1.915*s,-.03)
        part(new T.BoxGeometry(2.26,.012,.49),lip,0,1.916*s,0)
        const label=part(new T.PlaneGeometry(.48,3.78),spine,1.181*s,0,0)
        label.rotation.y=s*Math.PI/2
        // Clips that hold the tape at each end.
        part(new T.BoxGeometry(.56,.07,.16),lip,0,1.855*s,-.12)
      }
      part(new T.PlaneGeometry(2.26,3.78),inside,0,0,-.204)
      // Cover: a thin front panel with the printed jacket, pivoting at the front-left corner.
      hinge.position.set(-1.18,0,.225)
      box.add(hinge)
      part(rounded(2.36,CASE_HEIGHT,.06,.025),plastic,1.18,0,0,hinge)
      part(new T.PlaneGeometry(2.325,3.78),poster,1.18,0,.031,hinge)
      const back=part(new T.PlaneGeometry(2.2,3.7),inside,1.18,0,-.031,hinge)
      back.rotation.y=Math.PI
      for(const s of [-1,1])part(new T.BoxGeometry(2.2,.03,.05),lip,1.18,1.86*s,-.05,hinge)
      return {box,hinge,dispose(){for(const g of made)g.dispose()}}
    },
    dispose(){
      plastic.dispose();lip.dispose();inside.dispose()
      for(const g of [shell,face,side,ridge])g.dispose()
    },
  }
}
