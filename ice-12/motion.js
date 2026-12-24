import * as T from '../lib/three.module.min.js'
const {abs,min,max,exp,sin,cos,sqrt,atan2}=Math
const clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k
const ramp=(a,b,x)=>(x=clamp((x-a)/(b-a)),x*x*(3-2*x))
const v=(...a)=>new T.Vector3(...a)
function rand(i){
  let n=Math.imul(i,0x45d9f3b)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
// Smooth, independent angular currents. No new random inputs during a frame.
function current(t,key){
  const i=Math.floor(t),f=t-i
  return mix(rand(key+i),rand(key+i+1),f*f*f*(10+f*(6*f-15)))*2-1
}
function gust(i){
  const k=i*913+171
  return {k,start:i*5.47+.91+2.04*rand(k),
    x:i===0?-.33:rand(k+1)*1.14-.85,y:i===0?.39:.09+.63*rand(k+2),
    dx:rand(k+3)>.51?1:-1,dy:rand(k+4)>.52?1:-1,
    span:1.07+.46*rand(k+5),strength:.78+.22*rand(k+6)}
}
// A second, softer gust comes round the entrance on its own clock.
function eddy(i){
  const g=gust(i+803)
  g.start=i*8.63+4.2+2.66*rand(g.k+8)
  g.x=.36+.32*rand(g.k+11)
  g.y=-.18+.44*rand(g.k+10)
  g.span=.84+.19*rand(g.k+9)
  g.strength*=.84
  return g
}
function passage(g,b,t){
  const {x,y,key}=b,dx=x-g.x,dy=y-g.y,token=key+g.k
  const lag=1.06*dx*g.dx+1.21*dy*g.dy+1.33*rand(token)+.22*rand(token+1)
  const u=t-g.start-lag
  if(u<0||u>7.7)return 0
  const reach=g.span*(.89+.24*rand(token+2))
  const weight=1-ramp(.16,reach,Math.hypot(dx*.87,dy*.97))
  const up=1.15+1.15*rand(token+3)
  const hold=.56+1.62*rand(token+4)
  const down=1.51+1.46*rand(token+5)
  const lift=ramp(0,up,u)*(1-ramp(up+hold,up+hold+down,u))
  return lift*weight*g.strength*(.65+.69*rand(token+6))
}
// The courses meet on horizontal planes at the base and cones on the roof.
// Retain the bearing faces of the actual mesh to constrain lift after rotation.
function bearing(b){
  const {mesh,home,level}=b,attr=mesh.geometry.attributes.position
  const slopes=[0,0,0,0,.863*Math.tan(.405),.863*Math.tan(.824),.863*Math.tan(1.287)]
  const low=slopes[min(level,6)],high=slopes[min(level+1,6)]
  const p=v(),a=[],c=[]
  let left=0,right=0,lo=Infinity,hi=-Infinity
  const angle=atan2(home.x,home.z)
  for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(attr,i).add(home)
    const r=Math.hypot(p.x,p.z),d=atan2(p.x,p.z)-angle
    const u=atan2(sin(d),cos(d))
    left=min(left,u);right=max(right,u)
    lo=min(lo,p.y-low*r);hi=max(hi,p.y-high*r)
  }
  // A compact sampling of each bearing surface, including its rounded ends.
  for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(attr,i).add(home)
    const r=Math.hypot(p.x,p.z)
    const bottom=p.y-low*r<lo+.072,top=p.y-high*r>hi-.072
    if(!bottom&&!top)continue
    if(bottom)a.push(p.clone().sub(home))
    if(top)c.push(p.clone().sub(home))
  }
  Object.assign(b,{angle,left,right,low,high,bottom:a,top:c})
}
const point=v()
function limit(b,upper){
  let result=upper?-Infinity:Infinity
  const slope=upper?b.high:b.low
  const samples=upper?b.top:b.bottom
  for(const sample of samples){
    const p=point.copy(sample).applyQuaternion(b.mesh.quaternion).add(b.mesh.position)
    const y=p.y-slope*sqrt(p.x*p.x+p.z*p.z)
    result=upper?max(result,y):min(result,y)
  }
  return result
}
export function createMotion(bricks){
  const vertical=v(0,1,0),q=new T.Quaternion(),tmp=v()
  const shell=bricks.filter(b=>!b.portal),door=bricks.filter(b=>b.portal)
  for(const [i,b] of bricks.entries()){
    b.id=(i*29+21)%89+10;b.key=3681+i*14957
    b.spring=0;b.velocity=0;b.rank=0;b.fade=0;b.screen=new T.Vector2()
    b.shift=v();b.lightDir=v();b.side=b.home.clone().setY(0).normalize()
    b.tangent=v(b.side.z,0,-b.side.x)
    b.joints=bricks.filter(n=>n!==b&&n.home.distanceTo(b.home)<1.25).map(n=>{
      const dir=n.home.clone().sub(b.home).normalize()
      return {n,dir}
    })
    if(b.portal)continue
    bearing(b)
    b.supports=shell.filter(n=>{
      if(n.level!==(b.level===7?5:b.level-1))return false
      if(b.level===7)return true
      const d=atan2(sin(n.angle-b.angle),cos(n.angle-b.angle))
      return d+n.right>b.left-.052&&d+n.left<b.right+.052
    })
  }
  let glow=0,archLight=0,slot=-100,second=-100,events=[]
  let aimU=0,aimV=0,held=0,hover=0
  const centre=v(0,1.84,0),focus=v()
  return function step({t,dt,progress,intro,fast,over,aimX,aimY,camera,front,aspect,unit}){
    const settle=1-ramp(.012,.136,progress)
    const idle=settle*ramp(.52,.995,intro)
    const crossing=ramp(.005,.074,progress)*(1-ramp(.079,.171,progress))
    const timeSlot=Math.floor(t/5.47),minor=Math.floor(t/8.63)
    if(timeSlot!==slot||minor!==second){
      slot=timeSlot;second=minor
      events=[gust(slot-2),gust(slot-1),gust(slot),gust(slot+1),eddy(minor-2),eddy(minor-1),eddy(minor)]
    }
    // A still pointer excites a patch of moving snow, not a constant
    // displacement. Let neighbouring eddies wander across that patch.
    if(over>.08&&Math.hypot(aimX-aimU,aimY-aimV)<.028)held+=dt
    else {held=0;aimU=aimX;aimV=aimY}
    hover=fast?0:mix(hover,over*ramp(.12,1.2,held),1-exp(-dt*4.5))
    const dx=.33*current(t*.41+1.4,377)+.14*current(t*.91,488)
    const dy=.24*current(t*.51+.3,759)+.11*current(t*.74,1735)
    let total=0
    for(const b of bricks){
      const {home,portal,level,seed,key}=b
      tmp.copy(home).project(camera)
      b.x=tmp.x*aspect/unit;b.y=tmp.y/unit
      const face=b.face=portal||level===7?1:ramp(-.15,.58,b.side.dot(front))
      const influence=1-ramp(.05,1.06,Math.hypot(b.x-aimX,b.y-aimY))
      let field=0
      for(const g of events)field+=passage(g,b,t)
      const drift=current(t*(.49+.13*seed)+seed*8,key+384)
      const curl=current(t*(.53+.28*rand(key+25))+seed*17,key+2253)
      const tide=current(t*(.31+.19*rand(key+12))+seed*9,key+3787)
      // Higher blocks are freer to escape upward. Let them roll even
      // while a neighbouring wall brick is still descending.
      const dome=ramp(1.74,2.87,home.y)
      const patch=1-ramp(.17,1.18+.215*dome,Math.hypot(b.x-aimX-dx,b.y-aimY-dy-.267*dome))
      const proximity=.44*influence+.56*patch
      const wave=ramp(-.74,.63,drift*.57+curl*.73+tide*.6)
      const liftReach=proximity*(.128+1.04*wave)+dome*.138*patch
      const reach=over*mix(influence*.68,liftReach,hover)
      const auto=idle*field*(1.-.57*hover)*(.96+.215*drift)
      b.free=hover*proximity
      const force=crossing*(.26+.52*clamp(home.y/3.4))*(.56+.44*face)*(.56+.44*rand(key))
      const response=level===0?0:level===1?.77:1
      const target=fast?0:response*clamp(force+face*(auto+reach*intro*(1-.49*auto)))
      const w=target>b.spring?6.4+3.6*seed:4.9+2.4*seed
      const d=b.spring-target,z=b.velocity+w*d,f=exp(-w*dt)
      b.spring=fast?0:target+(d+z*dt)*f;b.velocity=fast?0:(b.velocity-z*w*dt)*f
      b.lift=b.spring*(1-ramp(.099,.197,progress))
      b.rank=b.lift*face*(.78+.22*influence)*(b.jamb?.46:b.portal?.58:1)
      total=max(total,b.rank)
    }
    let neck=0
    for(const b of shell){
      const {mesh,side,home,level,spin,seed,key,lift,tangent}=b
      const k=t*(.62+.24*rand(key+883))+seed*11
      const a=.77*current(k,key+451)+.32*current(k*1.47+4,key+304)
      const c=.79*current(t*(.61-.19*seed)+seed*4,key+729)+.29*current(k*1.46,key+181)
      const r=current(t*(.45+.23*seed)+seed*7,key+914)
      const out=lift*(.83+.26*seed+.09*a+.16*b.free)
      const h=lift*(.89+.24*seed+.09*c)
      mesh.position.copy(home)
      mesh.quaternion.identity()
      if(b.jamb){
        // Give the head block its own pitch before it clears the arch.
        // Moving it toward the tunnel leaves room for its tapered sides.
        mesh.position.y+=h*(level===1?.085:.336)
        if(level===2){
          mesh.position.z+=.127*lift
          mesh.rotation.set(.182*c*lift,.048*r*lift,.127*a*lift)
          neck=max(neck,lift*.178+h*.092)
        }
      }else if(b.shoulder){
        const breadth=abs(home.x)>.5
        const push=out*(breadth?.332:.123)
        mesh.position.addScaledVector(side,push)
        mesh.position.y+=h*(breadth?.704:.414)
        const roll=lift*(breadth?1:.36)
        mesh.quaternion.setFromAxisAngle(side,(.231*a+.146*spin.z)*roll)
        mesh.quaternion.multiply(q.setFromAxisAngle(tangent,(.235*c+.14*spin.x)*roll))
        neck=max(neck,push+.067*lift)
      }else if(level===7){
        mesh.position.y+=h*.87
        mesh.position.x+=lift*.124*a;mesh.position.z+=lift*.108*r
        mesh.rotation.set(.27*c*lift,.51*r*lift,.31*a*lift)
      }else if(level){
        const radial=out*[0,.86,1.08,1.08,.96,.656][level]
        const gain=lift*[0,.72,.81,1.02,1.16,1.04][level]
        mesh.position.addScaledVector(side,radial).addScaledVector(tangent,radial*(.055*c+.056*spin.y))
        mesh.position.y+=h*[0,.234,.39,.626,.90,1.01][level]
        if(level>=4)mesh.position.y+=b.free*lift*(.18+.13*r)
        // Yaw, roll and pitch are out of phase. Rotation vanishes as a
        // brick slides back into its tapered slot between its neighbours.
        mesh.quaternion.setFromAxisAngle(side,(spin.z*.43+.356*a+.126*b.free*c+(level>=3?.124*b.free:0))*gain)
        mesh.quaternion.multiply(q.setFromAxisAngle(tangent,(spin.x*.64+.32*c)*gain))
        mesh.quaternion.multiply(q.setFromAxisAngle(vertical,(spin.y*.25+.129*r)*gain))
      }
      if(b.supports.length){
        let floor=-Infinity
        for(const n of b.supports)floor=max(floor,n.ceiling)
        mesh.position.y+=max(0,floor+.0055-limit(b,false))
      }
      if(level!==7)b.ceiling=limit(b,true)
      b.shift.copy(mesh.position).sub(home)
    }
    // Jambs stay planted. The three voussoirs slide clear of the dome
    // before spreading away from one another along the arch normals.
    let sill=0,crest=0
    for(const b of shell)if(b.jamb&&b.level===2)neck=max(neck,b.shift.y*.215)
    for(const b of door){
      const {level,mesh,home,lift}=b
      mesh.position.copy(home)
      if(level===1){
        mesh.position.y+=.129*lift
        mesh.position.z+=.025*lift
        sill=max(sill,.129*lift)
      }else if(level===2){
        const centre=abs(home.x)<.3
        const rise=centre?.436*lift:.226*lift
        mesh.position.y+=sill+rise
        mesh.position.x+=centre?0:Math.sign(home.x)*.146*lift
        mesh.position.z+=neck*1.29+sill*.4+lift*(centre?.185:.148)
        if(!centre)crest=max(crest,.112*lift)
      }
    }
    for(const b of door){
      if(b.level===2&&abs(b.home.x)<.3)b.mesh.position.y+=crest
      b.shift.copy(b.mesh.position).sub(b.home)
    }
    let sum=0,entrance=0
    focus.set(0,1.84,0)
    for(const b of bricks){
      let gap=0
      b.lightDir.set(0,0,0)
      for(const {dir,n} of b.joints){
        const dilation=tmp.copy(n.shift).sub(b.shift).dot(dir)
        const width=max(0,min(.54,dilation))
        gap+=width
        b.lightDir.addScaledVector(dir,width)
      }
      const aperture=gap/max(1,b.joints.length)
      const energy=.69*ramp(.012,.262,aperture)+.31*ramp(.053,.68,b.shift.length())
      const {ignite:local,leak}=b.mesh.material.uniforms
      b.lightDir.multiplyScalar(1/(.23+gap*.72))
      if(leak)leak.value.lerp(b.lightDir,fast?1:1-exp(-dt*6.6))
      local.value=fast?0:mix(local.value,energy,1-exp(-dt*5.6))
      if(b.portal)entrance+=local.value
      else {
        const weight=local.value*b.face
        sum+=weight;focus.addScaledVector(b.home,weight)
      }
    }
    glow=fast?0:mix(glow,1-exp(-sum*.106),1-exp(-dt*4.1))
    archLight=fast?0:mix(archLight,1-exp(-entrance*.47),1-exp(-dt*4.7))
    centre.lerp(focus.multiplyScalar(1/(1+sum)),1-exp(-dt*2.62))
    return {glow,total,archLight,centre}
  }
}
