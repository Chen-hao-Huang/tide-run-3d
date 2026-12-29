import {route,rail,distances} from './tower.js'
const travel=[distances(0),distances(1)]
let canyon=false,heightScale=1,spiral=false
import * as T from './assets/three.module.min.js'
import {lagoon} from './lagoon.js'

const PI=Math.PI, V=(...xyz)=>new T.Vector3(...xyz)
const colors=[0xff540b,0x8634ff], light=[0xff9630,0xb776ff], deep=[0xb92b09,0x4415aa]
const white=0xfffbea, plank=0xf29842
const staticLayer=document.querySelector('#scenery'), canvas=document.querySelector('#motion')
const gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
const camera=new T.PerspectiveCamera(25,1,1,80)
let park,actors,group,w,h,mobile,span,amplitude,length,width,trackRadius
let lanes=[],starts=[],ends=[],pieces=[],guides=[],sparks=[]
const materials=new Map()
function paint(col){
  if(col.isMaterial)return col
  if(!materials.has(col))materials.set(col,new T.MeshPhongMaterial({color:col,shininess:36,specular:0x292929,side:T.DoubleSide}))
  return materials.get(col)
}
function mesh(geometry,color,p){
  const obj=new T.Mesh(geometry,paint(color));obj.position.copy(p);group.add(obj);return obj
}
function torus(p,r,thick,col,angle=-PI/2){
  const o=mesh(new T.TorusGeometry(r,thick,12,64),col,p)
  o.rotation.x=angle;return o
}
function cylinder(p,r,depth,col,bottom=r){
  return mesh(new T.CylinderGeometry(r,bottom,depth,48),col,p)
}
function box(p,x,y,z,col){return mesh(new T.BoxGeometry(x,y,z),col,p)}
function offset(p,x,y,z){return p.clone().add(V(x,y,z))}
function lit(){
  const scene=new T.Scene(), sun=new T.DirectionalLight(0xfff3db,2.32)
  sun.position.set(-6,11,4)
  const rim=new T.DirectionalLight(0xb6ecff,1.38)
  rim.position.set(4,6,-7)
  scene.add(new T.HemisphereLight(0xfffaff,0xffceec,1.84),sun,rim)
  return scene
}
function free(scene){
  scene?.traverse(obj=>{obj.geometry?.dispose();if(obj.material?.userData.transient)obj.material.dispose()})
}
function project(p){
  const q=p.clone().project(camera)
  return {x:(1+q.x)*w/2,y:(1-q.y)*h/2}
}
function atScreen(x,y){
  const pt=V(x*2/w-1,1-y*2/h,0).unproject(camera)
  return pt.sub(camera.position).normalize().multiplyScalar(23).add(camera.position)
}
function track(lane,t){
  if(spiral)return V(...route(lane,t)).multiply(V(1,heightScale,1))
  if(canyon){
    // The lanes trade sides twice. Alternate the high lane at each crossing.
    const a=2*PI*t, side=lane?1:-1
    const bend=Math.cos(a)*(1+.36*Math.sin(PI*t)+.36*Math.sin(a)**2)
    const lift=side*.91*Math.sin(a)**3
    return V(side*span*bend,6.72-5.75*t+lift,(t-.5)*length)
  }
  const x=(lane?1:-1)*(span+amplitude*Math.sin(4*PI*t))
  return V(x,6.72-5.75*t,(t-.5-.38*Math.sin(8*PI*t)/(8*PI))*length)
}
function cross(l,t){
  const dir=track(l,t+.0001).sub(track(l,t-.0001)).normalize()
  const right=V(dir.z,0,-dir.x).normalize(), up=dir.cross(right)
  return {right,up}
}
// Sweep each lip and the curved inner wall along the full inclined path.
function chute(l){
  const r=trackRadius, sections=360
  const section=[
    [-1.04,.4,white],[-1,.22,light[l]],[-.91,-.04,colors[l]],[-.72,-.21,colors[l]],
    [-.49,-.31,light[l]],[0,-.35,light[l]],[.49,-.31,light[l]],[.72,-.21,colors[l]],
    [.91,-.04,colors[l]],[1,.22,light[l]],[1.04,.4,white],
    [1.16,.39,white],[1.15,.06,colors[l]],[1.07,-.28,deep[l]],[.7,-.55,deep[l]],
    [0,-.62,deep[l]],[-.7,-.55,deep[l]],[-1.07,-.28,deep[l]],[-1.15,.06,colors[l]],[-1.16,.39,white],[-1.04,.4,white]
  ]
  let pos=[],cols=[],idx=[],rails=[[],[]],n=section.length
  for(let i=0;i<=sections;i++){
    const cut=canyon?.039:.026,t=cut+(1-2*cut)*i/sections,p=track(l,t),{right,up}=cross(l,t)
    p.y-=Math.max(0,1-Math.min(i,sections-i)/11)*.42*width
    section.forEach(([x,y,col],j)=>{
      const v=p.clone().addScaledVector(right,x*r).addScaledVector(up,y*r)
      pos.push(...v.toArray());cols.push(...new T.Color(col).toArray())
      const a=i*n+j
      if(i<sections&&j<n-1)idx.push(a,a+n,a+1,a+1,a+n,a+n+1)
    })
    for(let k=0;k<2;k++)rails[k].push(p.clone().addScaledVector(right,(k?1:-1)*1.08*r).addScaledVector(up,.4*r))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals()
  mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,userData:{transient:true}}),V())
  rails.forEach(pts=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),420,.097*r,8,false),white,V()))
  // Painted direction markings in the bed of the slide.
  for(let t of (canyon?[.14,.4,.59,.85]:[.238,.488,.738])){
    for(let j=0;j<2;j++){
      const a=t+j*.013, {right,up}=cross(l,a),p=track(l,a).addScaledVector(up,-.255*r)
      const forward=right.clone().cross(up)
      for(let sign of [1,-1]){
        const q=p.clone().addScaledVector(right,sign*r*.25)
        const arrow=box(q,.145*r,.032,.63*r,white)
        arrow.quaternion.setFromUnitVectors(V(0,0,1),forward.clone().multiplyScalar(.54).addScaledVector(right,-.84*sign).normalize())
      }
    }
  }
}
function post(p,r){
  const y=p.y
  cylinder(V(p.x,y/2,p.z),r,y,0xb05b29,r*1.16)
  for(let dy of [.15,y-.34,y-.44])cylinder(V(p.x,dy,p.z),r*1.18,.073,0xffcf79)
}
function station(l,end){
  const p=track(l,end),r=width*(end?1.04:1.12)
  post(offset(p,0,-.25,0),.22*width)
  cylinder(offset(p,0,-.4,0),r,.46,deep[l],r*.82)
  cylinder(offset(p,0,-.21,0),r*1.02,.2,colors[l])
  torus(offset(p,0,-.28,0),r,.053*width,white)
  cylinder(offset(p,0,-.12,0),r,.1,light[l])
  cylinder(offset(p,0,-.06,0),r*.81,.035,deep[l])
  cylinder(offset(p,0,-.04,0),r*.68,.04,end?colors[l]:0x13294b)
  torus(offset(p,0,.012,0),r*.93,.124*width,colors[l])
  torus(offset(p,0,.075,0),r*.77,.057*width,white)
  if(!end){
    for(let i=0;i<2;i++){
      const q=offset(p,0,.94*width-i*.13*width,-.21),size=.44*width
      for(let s of [-1,1]){
        const piece=box(offset(q,s*size/2,0,0),size*1.23,.21*width,.18*width,i===0?0xffe536:deep[l])
        piece.rotation.z=s*.55
      }
    }
  }
}
function deck(end){
  const y=track(0,end).y-.57,z=track(0,end).z-(end?0:.79*width),r=width
  const len=2*(span+1.5*r)
  box(V(0,y-.23,z),len-.32,.25,1.98*r,0x98502c)
  for(let j=-3;j<=3;j++){
    box(V(0,y-.088,z+j*.338*r),len,.155,.322*r,[plank,0xffb64f,0xe68a36][(j+3)%3])
  }
  for(let s of [-1,1])for(let k of [-1,1]){
    if(!end&&k>0)continue
    const p=V(s*(len/2-.13),y+.29,z+k*1.02*r)
    post(p,.15*r);cylinder(p,.156*r,.07,0xffc268)
  }
  if(!end)for(let side of [-1,1]){
    const p=V(side*(len/2-.13),y+1.8*r,z-.99*r)
    cylinder(offset(p,0,-.84*r,0),.047*r,r*1.74,white)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.87*side*r,-.27*r,.18,0,-.58*r,0],3));g.computeVertexNormals()
    mesh(g,colors[side===-1?0:1],p)
  }
}
function support(l,t){
  const p=track(l,t);post(offset(p,0,(canyon?-.54:-.42)*width,0),.126*width)
  cylinder(offset(p,0,(canyon?-.59:-.476)*width,0),.32*width,.14*width,deep[l])
}
function shadows(c){
  // Broad projected shadows on the lagoon floor.
  c.save()
  c.filter='blur('+Math.max(2,Math.round(w/210))+'px)'
  c.fillStyle=c.strokeStyle='#005e91';c.globalAlpha=.32;c.lineCap='round'
  for(let l=0;l<2;l++){
    c.beginPath()
    for(let j=0;j<=160;j++){
      let p=track(l,j/160)
      const q=project(V(p.x+p.y*.22,0,p.z))
      c.lineTo(q.x,q.y)
    }
    c.lineWidth=Math.abs(project(V(0,0,0)).x-project(V(width*1.4,0,0)).x)
    c.stroke()
  }
  c.restore()
  for(let l=0;l<2;l++)for(let t of (canyon?[.13,.36,.53,.67,.87]:[.125,.375,.625,.875])){
    const p=track(l,t), q=project(V(p.x,0,p.z)),s=Math.abs(q.x-project(V(p.x+.47,0,p.z)).x)
    c.strokeStyle='#cbffffa6';c.lineWidth=2;c.beginPath();c.ellipse(q.x,q.y,s,s*.32,0,.18,5.5);c.stroke()
  }
}
function texture(draw){
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;draw(cv.getContext('2d'))
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t
}
const ballPaint=colors.map((col,l)=>{
  const map=texture(c=>{
    c.fillStyle=l?'#8233fa':'#ff5206';c.fillRect(0,0,512,256)
    c.fillStyle='#fffdf6'
    for(let j=0;j<4;j++)c.fillRect(j*128,0,36,256)
    c.fillStyle=l?'#5a0bcf':'#e43408';c.fillRect(0,0,512,34);c.fillRect(0,222,512,34)
    c.fillStyle='#fffdee';c.fillRect(0,0,512,19);c.fillRect(0,237,512,19)
  })
  return new T.MeshPhongMaterial({map,shininess:68,specular:0xeeeeee})
})
const shade=texture(c=>{
  let g=c.createRadialGradient(256,128,0,256,128,126)
  g.addColorStop(0,'#290b3dda');g.addColorStop(.5,'#290b3d78');g.addColorStop(1,'#290b3d00')
  c.fillStyle=g;c.fillRect(0,0,512,256)
})
const contact=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,side:T.DoubleSide})
const darkBall=new T.MeshPhongMaterial({color:0x121627,shininess:45,specular:0xffffff})
function createBall(l){
  const sphere=mesh(new T.SphereGeometry(.505*width,40,28),ballPaint[l],V())
  const shadow=mesh(new T.PlaneGeometry(3.2*width,1.6*width),contact,V())
  const countdown=mesh(new T.RingGeometry(width*(spiral?1.22:1.075),width*(spiral?1.42:1.19),96,1,PI/2),new T.MeshBasicMaterial({color:0xffffff,userData:{transient:true}}),V())
  countdown.visible=false;shadow.visible=false;return {sphere,shadow,countdown}
}
function buildGuide(l){
  const ring=torus(offset(track(l,0),0,.13,0),1.19*width,.067*width,new T.MeshBasicMaterial({color:0xffff77,userData:{transient:true}}),-.92)
  return ring
}
function makeTower(){
  const ivory=0xffedc6, pewter=0x718490, brass=0xf6b248
  const point=(l,t,s=0)=>V(...rail(l,t,s))
  const board=V(-.4,-.22,.34)
  box(board,10.6,.36,10.5,0x834328)
  for(let i=0;i<14;i++)box(offset(board,0,.225,(i-6.5)*.743),10.52,.104,.733,[0xc48241,0xe19750,0xd48c43][i%3])
  for(const x of [-5.3,4.5])for(const z of [-4.51,5.14])cylinder(V(x,.066,z),.075,.05,brass)
  for(let l=0;l<2;l++){
    const start=l?.485:0
    for(let sign of [-1,1]){
      const n=l?425:1250
      const pts=Array.from({length:n+1},(_,k)=>point(l,start+(1-start)*k/n,sign*.232))
      const path=new T.CatmullRomCurve3(pts)
      mesh(new T.TubeGeometry(path,n,.056,8,false),ivory,V())
    }
    // Narrow U-shaped rail ties under the rolling surface.
    for(let t=start+.021;t<.996;t+=!l&&t>.925?.004:.019){
      const p=point(l,t),q=point(l,t,.23).sub(p)
      let tie=box(offset(p,0,-.125,0),.6,.085,.142,pewter)
      tie.rotation.y=Math.atan2(-q.z,q.x)
      for(let s of [-1,1]){
        const clip=box(offset(p,s*q.x,-.057,s*q.z),.134,.185,.14,0xded3b7)
        clip.rotation.y=tie.rotation.y
      }
    }
  }
  // Three sets of stanchions, with collars at each revolution.
  for(let [l,start,increment] of [[0,.025,.184],[0,.562,.1472],[1,.562,.1472]]){
    for(let i=0;i<4;i++){
      const t=start+increment*(.07+i*.25),p=point(l,t,.43)
      const center=point(l,t),out=p.clone().sub(center)
      if(Math.hypot(p.x+.28,p.z-2)<.35)continue
      cylinder(V(p.x,p.y*.5,p.z),.095,p.y+.29,pewter)
      cylinder(V(p.x,.136,p.z),.185,.17,pewter,.295)
      cylinder(offset(p,0,.16,0),.103,.075,ivory)
      for(let j=0;j<(i<2?3:2);j++){
        const r=point(l,t+increment*j)
        cylinder(offset(p,0,r.y-p.y,0),.12,.115,brass)
        const brace=box(offset(r,out.x*.5,-.128,out.z*.5),.96,.085,.142,pewter)
        brace.rotation.y=Math.atan2(-out.z,out.x)
      }
    }
  }
  for(let j=0;j<7;j++){
    const t=.944+.044*(j+.5)/7
    const p=point(0,t,-.432)
    cylinder(V(p.x,p.y*.5,p.z),.077,p.y+.1,pewter)
    cylinder(V(p.x,.136,p.z),.147,.17,pewter,.245)
  }
  const inlet=point(0,0),catcher=point(0,1)
  for(let sign of [-1,1]){
    cylinder(offset(inlet,0,-.45,sign*.32),.064,1.02,pewter)
    cylinder(offset(catcher,sign*.38,-.268,0),.07,.63,pewter)
  }
  for(let [p,r] of [[inlet,.59],[catcher,.66]]){
    cylinder(offset(p,0,-.069,0),r,.153,pewter)
    cylinder(offset(p,0,.012,0),r*.87,.021,0x102539)
    torus(offset(p,0,.047,0),r*.88,.087,brass)
    torus(offset(p,0,.083,0),r*.75,.03,ivory)
  }
  for(let s of [-1,1])box(offset(inlet,s*.15,.66,0),.439,.139,.159,0xffcf15).rotation.z=s*.67
}
// Bake transforms into one indexed geometry and keep the depth buffer live
// for balls that pass under bridges or behind another level of rails.
function batchCourse(){
  let pos=[],normal=[],cols=[],indices=[]
  const parts=park.children.filter(o=>o.isMesh)
  for(const part of parts){
    part.updateMatrix()
    const geo=part.geometry.applyMatrix4(part.matrix),at=geo.attributes,base=pos.length/3
    for(let i=0;i<at.position.count;i++){
      pos.push(at.position.getX(i),at.position.getY(i),at.position.getZ(i))
      normal.push(at.normal.getX(i),at.normal.getY(i),at.normal.getZ(i))
      if(at.color)cols.push(at.color.getX(i),at.color.getY(i),at.color.getZ(i))
      else cols.push(part.material.color.r,part.material.color.g,part.material.color.b)
    }
    const count=geo.index?.count??at.position.count
    for(let i=0;i<count;i++)indices.push(base+(geo.index?geo.index.getX(i):i))
    park.remove(part);geo.dispose()
    if(part.material.userData.transient)part.material.dispose()
  }
  const geo=new T.BufferGeometry()
  for(const [key,arr] of [['position',pos],['normal',normal],['color',cols]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  geo.setIndex(indices)
  return mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,userData:{transient:true}}),V())
}
function frameTower(home){
  heightScale=mobile&&!home?1.27:1
  const target=V(-.38,4.6*heightScale,.1)
  camera.position.copy(target).add(V(-10.4,18.6,29))
  camera.lookAt(target);camera.updateMatrixWorld();camera.clearViewOffset()
  camera.aspect=w/h;camera.fov=28;camera.updateProjectionMatrix()
  makeTower()
  const bulk=batchCourse()
  if(mobile&&!home)bulk.geometry.scale(1,1.27,1)
  const coords=bulk.geometry.attributes.position,q=V()
  let x0=w,y0=h,x1=0,y1=0
  for(let i=0;i<coords.count;i++){
    const {x,y}=project(q.fromBufferAttribute(coords,i))
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  const a=home?(mobile?.217:.06):Math.max(.117,Math.min(.24,96/h))
  const b=home?(mobile?.764:.977):1-Math.max(.074,Math.min(.2,68/h))
  const scale=Math.min(h*(b-a)/(y1-y0),w*(home&&!mobile?.582:.96)/(x1-x0))
  camera.fov=Math.atan(Math.tan(14*PI/180)/scale)*360/PI
  camera.setViewOffset(w,h,(x0+x1-w)*.5*scale+(home&&!mobile?-.18*w:0),(y0+y1-h)*.5*scale+(1-a-b)*.5*h,w,h)
  camera.updateProjectionMatrix()
  actors=group=park;park=null
  guides=[buildGuide(0),buildGuide(1)]
  starts=[0,1].map(l=>project(track(l,0)));ends=[0,1].map(l=>project(track(l,1)))
}

export function layout(home,tower=spiral,desert=canyon){
  canyon=desert
  spiral=tower
  w=innerWidth;h=innerHeight;mobile=w<=h
  const ratio=Math.min(2.35,devicePixelRatio,Math.sqrt(3000000/(w*h)))
  staticLayer.width=Math.round(w*ratio);staticLayer.height=Math.round(h*ratio)
  const ctx=staticLayer.getContext('2d')
  ctx.scale(ratio,ratio);lagoon(ctx,w,h,mobile,home,canyon)
  gpu.setPixelRatio(ratio);gpu.setSize(w,h,false)
  free(park);free(actors);pieces=[];sparks=[]
  park=group=lit()
  if(spiral){width=.572;return frameTower(home)}
  const aspect=w/h, tall=mobile&&aspect<.68
  length=tall?(home?12.7:16.2):11.8
  if(canyon)length+=.9
  const stretch=mobile?Math.min(1.31,aspect*(home?2.25:1.95)):Math.min(1.53,aspect*(home?.86:1.3))
  width=Math.max(.76,Math.min(1.24,stretch**.65))
  span=2.77*stretch;amplitude=1.54*stretch;trackRadius=.59*width
  const elev=(mobile?40:34)*PI/180,dist=34
  const target=V(0,3.84,0)
  camera.position.set(0,target.y+Math.sin(elev)*dist,Math.cos(elev)*dist)
  camera.lookAt(target);camera.updateMatrixWorld()
  camera.clearViewOffset()
  camera.aspect=aspect;camera.fov=26;camera.updateProjectionMatrix()
  const a=project(track(0,0)),b=project(track(0,1))
  const edge=canyon?Math.max(project(track(0,.5)).x,project(track(1,1)).x)-w/2+Math.abs(project(V(width*1.46,0,5)).x-w/2):project(track(1,.625)).x-w/2+Math.abs(project(V(trackRadius*1.5,0,3)).x-w/2)
  const top=home?(mobile?.253:.144):Math.max(.17,Math.min(.25,106/h))
  const bottom=home?(mobile?.708:.885):1-Math.max(.125,Math.min(.23,83/h))
  const factor=Math.min((bottom-top)*h/(b.y-a.y),w*(mobile?.472:home?.289:.46)/edge)
  camera.fov=360/PI*Math.atan(Math.tan(13*PI/180)/factor);camera.updateProjectionMatrix()
  const cx=home&&!mobile?.681:.5
  const cy=(top+bottom)/2
  camera.setViewOffset(w,h,(.5-cx)*w,(project(track(0,0)).y+project(track(0,1)).y)/2-cy*h,w,h)
  camera.updateProjectionMatrix()
  shadows(ctx)
  deck(0);deck(1)
  for(let l=0;l<2;l++){
    chute(l);station(l,0);station(l,1)
    for(let t of (canyon?[.13,.36,.53,.67,.87]:[.125,.375,.625,.875]))support(l,t)
  }
  if(canyon){
    batchCourse()
    actors=group=park
  }else{
    gpu.render(park,camera)
    ctx.drawImage(canvas,0,0,w,h)
    free(park)
    actors=group=lit()
  }
  park=null
  guides=[buildGuide(0),buildGuide(1)]
  starts=[0,1].map(l=>project(track(l,0)));ends=[0,1].map(l=>project(track(l,1)))
  lanes=[0,1].map(l=>{
    // Arc length lookup keeps the ball moving evenly around each bend.
    const samples=[0];let total=0
    for(let i=1;i<=800;i++){
      total+=track(l,i/800).distanceTo(track(l,(i-1)/800));samples.push(total)
    }
    let j=1
    return Array.from({length:1001},(_,k)=>{
      const distance=total*k/1000
      while(j<800&&samples[j]<distance)j++
      return (j-1+(distance-samples[j-1])/(samples[j]-samples[j-1]))/800
    })
  })
}
function position(b){
  if(spiral){
    const n=b.progress*1000,i=Math.min(999,Math.floor(n)),lut=travel[b.lane]
    return offset(track(b.lane,T.MathUtils.lerp(lut[i],lut[i+1],n-i)),0,.23,0)
  }
  let f=Math.min(999.999,b.progress*1000),k=Math.floor(f),lane=lanes[b.lane]
  const t=b.progress>=1?1:T.MathUtils.lerp(lane[k],lane[k+1],f-k)
  const p=track(b.lane,t),{up}=cross(b.lane,t)
  const base=.305+.21*Math.max(0,(Math.abs(t-.5)-.448)/.052)
  return p.addScaledVector(up,base*width)
}
export function ballPoint(b){return project(position(b))}
export function inlet(l){return starts[l]}
export function outlet(l){return ends[l]}
export function radius(){if(spiral)return Math.max(40,Math.min(h*.09,75));return Math.max(39,Math.min(82,(ends[1].x-ends[0].x)*.27))}
export function burst(l){
  for(let i=0;i<16;i++){
    const obj=mesh(new T.OctahedronGeometry(width*.089),i%3?white:0xffdf19,track(l,0))
    const velocity=V(Math.cos(i*2.4)*3,1+Math.random()*5,Math.sin(i*2.4)*3)
    sparks.push({obj,velocity,age:0})
  }
}
export function draw(balls,dt,now){
  for(const part of pieces)for(const m of Object.values(part))m.visible=false
  for(let l=0;l<2;l++){
    guides[l].visible=balls.some(b=>b.lane===l&&b.drag)
    guides[l].scale.setScalar(1.08+.075*Math.sin(now*.012))
  }
  balls.forEach((b,i)=>{
    const {sphere,shadow,countdown}=pieces[i]??=createBall(b.lane)
    const pos=position(b)
    sphere.material=spiral?darkBall:ballPaint[b.lane];sphere.visible=true
    sphere.position.copy(b.drag?atScreen(b.drag.x,b.drag.y):pos)
    sphere.rotation.set(b.progress*38+.7,b.progress*9+.6,Math.sin(b.progress*13)*.95)
    sphere.scale.setScalar(b.drag?1.1:1)
    if(!b.drag){
      shadow.visible=!spiral;shadow.rotation.x=-1.26
      shadow.position.copy(offset(pos,.054,-.41*width,.02))
      if(b.progress>=1){
        countdown.visible=true
        countdown.position.copy(track(b.lane,1));countdown.rotation.x=-.84
        countdown.geometry.setDrawRange(0,6*Math.ceil(96*(1-b.wait/3)))
        countdown.material.color.set(b.wait>2?0xff2343:0xffff78)
      }
    }
  })
  sparks=sparks.filter(s=>{
    s.age+=dt;s.obj.position.addScaledVector(s.velocity,dt)
    s.velocity.y-=16*dt;s.obj.scale.setScalar(Math.max(0,1-s.age*1.7))
    if(s.age<.6)return true
    actors.remove(s.obj);s.obj.geometry.dispose();return false
  })
  gpu.render(actors,camera)
}
