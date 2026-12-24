import * as T from '../lib/three.module.min.js'
const PI=Math.PI, TAU=2*PI, cos=Math.cos, sin=Math.sin
let seed=2283
export function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const v=(...a)=>new T.Vector3(...a)
// Each point lives on a rounded cuboid before bending it to the curvature of its course.
function block(w,h,d,round,transform,seat=null){
  let geo=new T.BoxGeometry(w,h,d,w>1?23:16,15,d>1?23:14),p=geo.attributes.position;
  const r=Math.min(w*.32,h*.32,d*.32,round),a=v(w,h,d).multiplyScalar(.5),mx=a.clone().addScalar(-r),mn=mx.clone().negate()
  let pt=v(),cl=v(),seed=random()*131,edges=[];
  for(let i=0;i<p.count;i++){
    pt.fromBufferAttribute(p,i)
    cl.copy(pt).clamp(mn,mx)
    pt.sub(cl).normalize().multiplyScalar(r).add(cl)
    const x=pt.x/w,y=pt.y/h,z=pt.z/d;
    const pos=transform(x,y,z)
    // Slight chips and slowly undulating edges, scaled in world rather than UV space.
    const rough=(.0036*sin(27*pt.x+11*pt.y+10*pt.z+seed)*sin(21*pt.y+16*pt.z+7*pt.x+seed)
      +.0026*cos(22*pt.x-32*pt.y+24*pt.z+seed)*sin(12*pt.z-9*pt.y+seed)
      +sin(pt.x*7+pt.y*9+seed)*.0063+cos(seed+pt.z*10.-pt.x*5+pt.y*1.5)*.0043)
    // Coarser pits in the exposed rind. The seating faces stay flat.
    const rind=noise(5.2*pt.x+1.6*pt.y+seed,3.8*pt.z+2.9*pt.y+seed)-.5
    const pit=noise(13*pt.x+5.2*pt.z+seed,11*pt.y-4.3*pt.z)-.5
    const wear=rough+.016*rind+.007*pit
    // Preserve the cut planes at masonry joints, including on the bevels.
    const faceWear=.114+.886*ramp(.001,.072,Math.min(a.x-Math.abs(pt.x),a.y-Math.abs(pt.y)))
    pos[0]+=wear*faceWear;pos[1]+=(rough*.44+.009*pit)*faceWear;pos[2]-=wear*.79*faceWear
    if(seat)seat(pos,z)
    p.setXYZ(i,...pos)
    const gaps=[a.x-Math.abs(pt.x),a.y-Math.abs(pt.y),a.z-Math.abs(pt.z)].sort((x,y)=>x-y)
    edges.push(gaps[1])
  }
  geo.setAttribute('border',new T.Float32BufferAttribute(edges,1))
  return geo
}
function finish(geo){
  geo.computeBoundingBox()
  const center=geo.boundingBox.getCenter(v())
  geo.translate(-center.x,-center.y,-center.z)
  geo.computeVertexNormals()
  const p=geo.attributes.position,n=geo.attributes.normal, av=new Map(),keys=[]
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)*2200)+':'+Math.round(p.getY(i)*2200)+':'+Math.round(p.getZ(i)*2200)
    if(!av.has(key))av.set(key,v())
    av.get(key).add(v().fromBufferAttribute(n,i));keys.push(key)
  }
  keys.forEach((key,i)=>{const normal=av.get(key).normalize();n.setXYZ(i,normal.x,normal.y,normal.z)})
  geo.computeBoundingSphere()
  return center
}
export function igloo(scene,mat){
  const bricks=[]
  function add(geo,level,portal=false){
    if(!portal)geo.scale(1,.994,1)
    const home=finish(geo)
    const mesh=new T.Mesh(geo,mat(home,random()))
    mesh.position.copy(home)
    scene.add(mesh)
    const dir=home.clone();dir.y=(dir.y-1.25)*.98;dir.normalize()
    mesh.material.uniforms.portal.value=portal?1:0;const b={home,mesh,level,portal,dir,spin:v(random()-.5,random()-.5,random()-.5),seed:random(),tag:-1}
    bricks.push(b);mesh.userData.brick=b
    return b
  }
  const R=2.05,th=.46,base=1.83
  // Mate the back of the tunnel to the cylindrical wall and domed shoulder.
  // The mould defines both surfaces so that no rectangular ends protrude.
  const shoulder=(x,y)=>Math.sqrt(Math.max(.01,R*R-x*x-(Math.max(0,y-base+.012)/.863)**2))
  function casing(p){
    if(p[2]>1.5&&Math.abs(p[0])<1.13&&p[1]<2.30)
      p[2]=Math.min(p[2],shoulder(p[0],p[1])+.004)
  }
  function socket(p,z){
    const back=shoulder(p[0],p[1])+.018
    p[2]=Math.max(back,back+(3.16-back)*(z+.5)+(p[2]-z)*ramp(-.46,-.17,z))
  }
  for(let row=0;row<3;row++){
    const gap=.319,step=(TAU-2*gap)/11
    const sections=[gap]
    for(let i=1;i<11;i++)sections.push(gap+i*step+(row===1?(i<10?-.47:-.24)*step:0))
    sections.push(TAU-gap)
    for(let k=0;k<11;k++){
      const a=sections[k],b=sections[k+1],mid=(a+b)/2,span=b-a-.0048
      const geo=block(span*R,base/3,th,.068,(x,y,z)=>{
        const r=R+th*(z-.5),h=base/3*(row+.5)+y*(base/3-.009)-.012
        let az=mid+x*span
        if(k===0||k===10){
          const jamb=Math.asin(.569/r)
          az+=(k===0?.5-x:-.5-x)*(jamb-gap)
        }
        return [sin(az)*r,h,cos(az)*r]
      },casing)
      const br=add(geo,row);br.jamb=k===0||k===10
      if(row===1&&k===7)br.tag=2
      if(row===1&&k===0)br.tag=3
    }
  }
  const lat=[0,.405,.824,1.287],counts=[12,10,7]
  for(let row=0;row<3;row++){
    const step=TAU/counts[row],lo=lat[row],hi=lat[row+1],c=(lo+hi)/2;
    for(let k=0;k<counts[row];k++){
      const az0=step*(k+(row%2?.43:.02))
      const geo=block(step*R*cos(c),(hi-lo)*R,th,.071,(x,y,z)=>{
        const az=az0+x*(step-.005/cos(c)),l=c+y*(hi-lo-.005),r=R+th*(z-.5)
        return [sin(az)*r*cos(l),base-.012+sin(l)*r*.863,cos(az)*r*cos(l)]
      },casing)
      const br=add(geo,3+row);br.shoulder=row===0&&(k<=1||k===11)
      if(row===1&&k===7)br.tag=0
      if(row===1&&k===9)br.tag=1
    }
  }
  const pts=[[0,3.14],[.393,3.115],[.426,3.166],[.572,3.46],[.566,3.494],[.532,3.518],[.35,3.556],[.175,3.58],[0,3.587]].map(a=>new T.Vector2(...a))
  const crown=new T.LatheGeometry(pts,50).scale(.95,1,.95)
  const border=new Float32Array(crown.attributes.position.count)
  for(let i=0;i<border.length;i++)border[i]=Math.abs(i%pts.length-4)*.068
  crown.setAttribute('border',new T.BufferAttribute(border,1))
  add(crown,7)
  for(const side of [-1,1])for(let row=0;row<2;row++){
    add(block(.422,.596,1.46,.058,(x,y,z)=>[side*.78+.422*x,.600*row+.283+y*.589,z],socket),row,true)
  }
  const wedges=[0,.995,2.147,PI]
  for(let k=0;k<3;k++){
    const span=wedges[k+1]-wedges[k]
    const geo=block(.78*span,.422,1.46,.059,(x,y,z)=>{
      const az=wedges[k]+span*.5+x*(span-.017),r=.78+y*.422
      return [-cos(az)*r,1.183+sin(az)*r,z]
    },socket)
    add(geo,2,true)
  }
  return bricks
}

export function noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,s=a*a*(3-2*a),t=b*b*(3-2*b)
  const h=(px,py)=>{let n=Math.imul(px,16777619)^Math.imul(py,1376312589);n=Math.imul(n^n>>>15,2246822507);return ((n^n>>>13)>>>0)/4294967296}
  return (h(ix,iy)*(1-s)+h(ix+1,iy)*s)*(1-t)+(h(ix,iy+1)*(1-s)+h(ix+1,iy+1)*s)*t
}
function ramp(a,b,x){let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function height(x,z){
  const r=Math.hypot(x,z),hole=ramp(3.5,10,r)
  let f=0,amp=1,fr=.4
  for(let i=0;i<7;i++){f+=amp*(noise(x*fr,fr*z)-.5);amp*=.49;fr*=2.11}
  const h=x*.764+z*.645,d=-x*.645+z*.764
  const gaussian=(x,y)=>Math.exp(-x*x-y*y)
  const front=.51*gaussian((d-6.23-.79*h)/1.66,(h+3.31)/2.41)
  const rim=1.112*gaussian((h-3.32)/1.1,(d+2.81)/1.58)+.845*gaussian((h+2.51)/.86,(d+1.09)/1.17)
  const range=hole*(.22+noise(x*.18,z*.26))*ramp(3,6.7,Math.abs(h))
  const rough=ramp(2.22,4.65,r)*ramp(1.03,2.55,Math.hypot(x,z-2.53))
  const hill=gaussian((h-3.4)/1.55,(d-6.2)/1.8)+.88*gaussian((h+6.2)/1.9,(d-4.3)/1.62)
  // Two wind-scoured lips carry on past the original camera mark. The
  // channel between them opens up as we track backwards across it.
  const cut=.613*gaussian((h+1.77-.38*(d-8))/2.32,(d-8.65)/3.68)
    +.649*gaussian((h-3.09+.12*(d-8))/1.13,(d-11.33)/2.36)
    -.31*gaussian((h-1.78+.127*(d-7))/1.13,(d-7.95)/3.49)
    +.45*gaussian((h-1.5)/3.24,(d-15.95+.45*h)/3.31)
  const streak=.076*(noise(1.27*h-.63*d,2.68*d+.36*h)-.5)
  return .004+(.035+.118*rough+.184*hole+.27*rim+.21*front+.23*hill)*f+rim+front+range*.84
    +rough*(.048*sin(h*1.37+d*1.3)+.064*cos(h*1.27+d*.48)+streak)+hill*.235+cut
    -ramp(9,24,r)*(3.1-2.8*ramp(0,3,d))
}
export function ground(){
  const n=310,g=new T.PlaneGeometry(2,2,n,n)
  const p=g.attributes.position
  function spread(a){return a*(7+21*a*a)}
  for(let i=0;i<p.count;i++){
    const x=spread(p.getX(i)),z=-spread(p.getY(i))
    p.setXYZ(i,x,height(x,z),z)
  }
  g.computeVertexNormals()
  return g
}
