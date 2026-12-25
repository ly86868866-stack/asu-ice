import {guidePortal} from '../guide/portal.js?v=54'
import {createMotion} from './motion.js'
import {relief} from './relief.js'
import {valley} from './valley.js'
import {glide} from './glide.js?v=58'
import {weather} from './weather.js'
import * as T from '../lib/three.module.min.js'
import {igloo,ground,random,height} from './model.js'
import {archive} from './gallery.js?art=54'
import * as S from './shaders.js'
import {chamber} from './chamber.js'

const canvas=document.querySelector('#world'),hud=document.querySelector('#hud'),pen=hud.getContext('2d'),ui=window.Floe
const PI=Math.PI,sin=Math.sin,cos=Math.cos,min=Math.min,max=Math.max,abs=Math.abs
const mix=(a,b,p)=>a+(b-a)*p,clamp=t=>min(1,max(0,t)),ease=t=>(t=clamp(t),t*t*(3-2*t)),ramp=(a,b,t)=>ease((t-a)/(b-a))
const v=(...a)=>new T.Vector3(...a),uni=value=>({value})
async function start(){
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  renderer.autoClear=true
  const loader=new T.TextureLoader()
  const [peaks,frost,snow,rime]=await Promise.all(['whiteout','frost','snow','rime'].map(src=>loader.loadAsync('img/'+src+'.jpg')))
  for(const t of [frost,snow,rime]){t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=min(renderer.capabilities.getMaxAnisotropy(),4)}
  const camera=new T.PerspectiveCamera(34,1,.85,140)
  const scene=new T.Scene(),shell=new T.Group()
  const light=new T.OrthographicCamera(-6,6,6,-6,.1,32)
  light.position.set(10,5.35,1.65);light.lookAt(0,0,0);light.updateMatrixWorld()
  const map=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const depth=new T.MeshBasicMaterial()
  const common={aspect:uni(1),wind:uni(0),gust:uni(0),
    sun:uni(light.position.clone().normalize()),shadows:uni(map.depthTexture),lproj:uni(new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)),
    peaks:uni(peaks),frost:uni(frost),snow:uni(snow),rime:uni(rime),time:uni(0),open:uni(0),aperture:uni(v()),archLight:uni(0),wire:uni(0),ratio:uni(1),arch:uni(v(0,0,2.45))
  }
  const shader=(frag,uniforms={},opts={})=>new T.ShaderMaterial({vertexShader:S.vertex,fragmentShader:frag,uniforms:{...common,...uniforms},...opts})
  const sky=new T.Mesh(new T.SphereGeometry(95,48,26),shader(S.sky,{}, {side:T.BackSide,depthWrite:false}))
  sky.renderOrder=-5
  const land=new T.Mesh(relief(ground(),common.sun.value),shader(S.ground,{stone:uni(0)}, {vertexShader:S.snowSurface,transparent:true,depthWrite:true}));land.renderOrder=-1
  const bricks=igloo(shell,(home,id)=>shader(S.ice,{home:uni(home),id:uni(id),portal:uni(0),ignite:uni(0),leak:uni(v())}))
  scene.add(shell)
  const backdrop=new T.Mesh(valley(),shader(S.mountain))
  backdrop.renderOrder=-3
  const env=new T.Group();env.add(sky,land,backdrop);scene.add(env)
  // The powder sheets sit in world space so the near banks and arch occlude them.
  const powder=shader(S.powder,{}, {transparent:true,depthWrite:false})
  for(const [d,y,size] of [[-13.6,2.82,4.7],[-3.18,.84,2.24]]){
    const haze=new T.Mesh(new T.PlaneGeometry(64,size),powder)
    haze.position.set(-.653*d,y,.757*d)
    haze.rotation.y=-.712
    haze.renderOrder=2
    env.add(haze)
  }
  const stones=new T.Group()
  env.add(stones)
  const stoneMat=shader(S.ground,{stone:uni(1)},{vertexShader:S.snowSurface})
  stoneMat.defaultAttributeValues.terrain=[1,1]
  for(let i=0;i<31;i++){
    const geo=new T.DodecahedronGeometry(1,1),p=geo.attributes.position
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
      p.setXYZ(j,x*(1+.15*sin(5*y+z)),y*(.88+.17*cos(x*6+3*z)),z+.14*sin(x*5+y))
    }
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,stoneMat)
    let h=(random()-.5)*16,d=2.9+random()*4.8
    if(i<8)[h,d]=[[-.29,5.47],[.93,7.13],[2.21,8.58],[-1.29,7.85],[.25,8.4],[.38,5.21],[.78,5.63],[2.09,11.25]][i]
    const x=h*.757-d*.653,z=h*.653+d*.757
    const scale=i<8?[.044,.066,.164,.052,.132,.042,.06,.156][i]:.017+.143*random()**3
    mesh.position.set(x,height(x,z)-scale*.337,z)
    mesh.scale.set(scale*1.5,scale*.83,scale)
    mesh.rotation.set(.3*random(),random()*6,.18-random()*.38)
    stones.add(mesh)
  }
  const geometry=new T.BufferGeometry(),pos=[],rad=[]
  for(let k=0;k<1860;k++){pos.push(random()*28,random()*15,random()*29-14);rad.push(random())}
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('r',new T.Float32BufferAttribute(rad,1))
  const flakes=new T.Points(geometry,shader(S.flake,{}, {vertexShader:S.snowVert,transparent:true,depthWrite:false}))
  flakes.frustumCulled=false;flakes.renderOrder=4;env.add(flakes)
  // Snow crystals break away from the surface with the courses. Scrolling up reverses their paths.
  const particles=new T.BufferGeometry(),origins=[],seeds=[],burst=uni(0)
  for(let i=0;i<1200;i++){
    const angle=random()*PI*2,y=random()*3.29,rr=2.06*Math.sqrt(1-Math.pow(max(0,y-1.68)/1.65,2))
    origins.push(cos(angle)*rr,y,sin(angle)*rr)
    seeds.push(angle,random(),random()*.54+.46*(1-y/3.29),random())
  }
  particles.setAttribute('position',new T.Float32BufferAttribute(origins,3))
  particles.setAttribute('drift',new T.Float32BufferAttribute(seeds,4))
  const plume=new T.Points(particles,shader(S.snowFrag,{burst},{vertexShader:S.burstVert,transparent:true,depthWrite:false}))
  plume.frustumCulled=false;plume.renderOrder=5;env.add(plume)
  const rt=new T.WebGLRenderTarget(1,1,{samples:4})
  const galleryTarget=rt.clone()
  const b1=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),b2=b1.clone()
  const flatCamera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const quad=(frag,u)=>new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:S.flat,fragmentShader:frag,uniforms:u,depthTest:false,depthWrite:false}))
  const blur=quad(S.blur,{tex:uni(null),stepUV:uni(new T.Vector2()),pixel:uni(new T.Vector2()),extract:uni(true)}),ub=blur.material.uniforms
  const uniforms={...common,passage:uni(0),pullback:uni(-1),transition:uni(0),motion:uni(0),rise:uni(0),nextTex:uni(galleryTarget.texture),tex:uni(rt.texture),bloom:uni(b2.texture),strength:uni(.48)}
  const combined=quad(S.combine,uniforms)
  const vault=archive(common,quad,loader,renderer)
  const portal=guidePortal(vault,common,loader)
  const interior=chamber(common,quad,vault,renderer)
  let roomDelta=0
  let W,H,D,ratio,mobile,offsetX=0,offsetY=0,mx=0,my=0
  const cursor=new T.Vector2(-3,-3)
  let cap=1.8
  const travel=glide(ui,still)
  function resize(){
    travel.resize()
    W=canvas.clientWidth;H=canvas.clientHeight
    if(W<1||H<1)return
    mobile=(W<=730||W/H<1.02)&&H>530
    D=min(2,window.devicePixelRatio||1);ratio=min(D,cap,Math.sqrt(3210000/(W*H)))
    hud.width=Math.round(W*D);hud.height=Math.round(H*D);pen.setTransform(D,0,0,D,0,0)
    backdrop.scale.y=1-.187*ramp(.62,1.35,W/H)
    common.aspect.value=W/H;camera.aspect=W/H;camera.fov=26;camera.updateProjectionMatrix()
    renderer.setPixelRatio(ratio);renderer.setSize(W,H,false)
    rt.setSize(canvas.width,canvas.height)
    galleryTarget.setSize(canvas.width,canvas.height)
    b1.setSize(Math.ceil(canvas.width/4),Math.ceil(canvas.height/4));b2.setSize(b1.width,b1.height)
    common.ratio.value=ratio*min(1.28,H/720)
  }
  let resizing=false
  resize();addEventListener('resize',()=>{
    if(resizing)return
    resizing=true
    requestAnimationFrame(()=>{
      resizing=false
      if(W!==canvas.clientWidth||H!==canvas.clientHeight||D!==min(2,window.devicePixelRatio||1))resize()
      else travel.resize()
    })
  })
  // Allocate both framebuffers and compile the gallery before the first scroll.
  interior.render(rt,0,0)
  vault.update(W/H,.34,0,0,0,0,false)
  renderer.setRenderTarget(galleryTarget);renderer.render(vault.scene,vault.camera)
  renderer.setRenderTarget(null)
  const anchor=v(),tmp=v(),right=v(),front=v(),ray=new T.Raycaster()
  let touched=false,pressed=null,pointerTime=-6,current=-1,active=-1
  const setPoint=e=>{
    cursor.set(e.clientX/W*2-1,1-e.clientY/H*2)
    mx=cursor.x;my=cursor.y;pointerTime=performance.now()
    touched=e.pointerType==='touch'
  }
  document.querySelector('#experience').addEventListener('pointermove',setPoint)
  function reset(){mx=my=0;pressed=null;cursor.set(-4,-4)}
  document.querySelector('#experience').addEventListener('pointerleave',reset)
  canvas.addEventListener('pointercancel',reset)
  canvas.addEventListener('pointerdown',e=>{pressed=[e.clientX,e.clientY];setPoint(e)})
  canvas.addEventListener('pointerup',e=>{
    if(!pressed||ui.modal||Math.hypot(pressed[0]-e.clientX,pressed[1]-e.clientY)>9)return
    setPoint(e);pressed=null
    if(active>=0){
      ray.setFromCamera(cursor,vault.camera)
      if(ray.intersectObject(vault.shards[active],false).length||Math.hypot(cursor.x*W/H,cursor.y)<.55)
        ui.view(active,true)
    }else if(ui.scroll<.23&&Math.hypot(cursor.x*W/H,cursor.y)<.83)ui.jump(0)
  })
  const climate=weather(common,random,pen)
  const nodes=Array.from({length:44},(_,i)=>({a:i*2.4,dist:.81+.45*random(),s:random()}))
  const stepBlocks=createMotion(bricks)
  const links=new Map()
  function line(a,b){
    pen.beginPath();pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y);pen.stroke()
  }
  function cross(a,r){
    pen.beginPath();pen.moveTo(a.x-r,a.y);pen.lineTo(a.x+r,a.y);pen.moveTo(a.x,a.y-r);pen.lineTo(a.x,a.y+r);pen.stroke()
  }
  function web(t,weight,wide,offset=0){
    if(weight<.005)return
    const piece=wide?null:vault.shards[current]
    const pts=nodes.map(({a,dist,s},i)=>{
      const u=a+t*(.041+.029*s)
      if(wide){
        const b=bricks[i].home
        tmp.set(b.x*2.7,b.y+1.75*s,b.z*2.7).project(camera)
        return {x:W*(.5+.5*tmp.x),y:H*(.5-.5*tmp.y)}
      }
      // The gallery markings drift near the fractures, in the same local
      // space as the sculpture, with a few fragments passing behind it.
      const lift=1.16+.17*dist+.061*sin(a+t*.67)
      const r=.12*cos(u*3.)+.071*sin(t*.46+2*a)
      tmp.set((1.36+.16*s)*cos(u),1.61*sin(u)+r,.96*cos(a*4.633+t*.15)*.89)
        .multiplyScalar(lift).applyMatrix4(piece.matrixWorld)
      const depth=tmp.z-piece.position.z
      tmp.project(vault.camera)
      const visible=ramp(-.52,.6,depth)+.3*ramp(.52,.84,abs(tmp.y+2*offset))
      return {x:W*(.5+.5*tmp.x),y:H*(.5-.5*tmp.y),alpha:clamp(visible)}
    })
    pen.strokeStyle='white';pen.lineWidth=.84
    if(wide){
      pen.fillStyle='#f6fbff'
      pen.font='500 '+max(7,min(10,W*.014))+'px Menlo,monospace'
    }
    for(let i=0;i<pts.length;i++){
      const p=pts[i],alpha=p.alpha??1
      if(alpha<.003)continue
      pen.globalAlpha=weight*(.46+.38*sin(t*.88+i))*alpha
      if(i%3!==1)cross(p,wide?3.06:1.62)
      if(wide&&i%3===0)pen.fillText(String(bricks[i].id),p.x+5,p.y-4)
      for(let j=i+1;j<pts.length;j++){
        const b=pts[j],d=Math.hypot(b.x-p.x,b.y-p.y)/min(W,H)
        const range=wide?.363:.192
        if(d>range)continue
        pen.globalAlpha=weight*(wide?.671:.67)*min(alpha,b.alpha??1)*(1-d/range)
        line(p,b)
      }
    }
  }
  function labels(t,dt,factor){
    const candidates=bricks.filter(b=>b.rank>(b.fade>.34?.15:.25)).sort((a,b)=>b.rank-a.rank+.21*(b.fade-a.fade))
    const group=[]
    for(const b of bricks){
      tmp.copy(b.mesh.position).project(camera)
      b.screen.set(W*(.5+tmp.x*.5),H*(.5-.5*tmp.y))
    }
    for(const b of candidates){
      if(group.some(a=>a.screen.distanceTo(b.screen)<min(H*.076,W*.121)))continue
      group.push(b);if(group.length===5)break
    }
    pen.fillStyle='white';pen.strokeStyle='#f7fbff';pen.lineWidth=.69
    pen.font='600 '+max(8,min(11,W*.014))+'px Menlo,monospace';pen.textAlign='right'
    for(const link of links.values())link.live=false
    for(let i=1;i<group.length;i++){
      const b=group[i]
      const nearest=group.slice(0,i).sort((p,q)=>p.screen.distanceTo(b.screen)-q.screen.distanceTo(b.screen))
      for(let j=0;j<min(nearest.length,i===2||i===3?2:1);j++){
        const a=nearest[j],key=min(a.id,b.id)*100+max(a.id,b.id)
        if(a.screen.distanceTo(b.screen)>=min(W*.49,H*.41))continue
        if(!links.has(key))links.set(key,{a,b,opacity:0})
        links.get(key).live=true
      }
    }
    for(const [key,link] of links){
      const {a,b,live}=link
      link.opacity=mix(link.opacity,live?1:0,1-Math.exp(-dt*6))
      if(!live&&link.opacity<.01){links.delete(key);continue}
      pen.globalAlpha=.6*factor*link.opacity*min(a.fade,b.fade)
      line(a.screen,b.screen)
    }
    for(const b of bricks){
      b.fade=mix(b.fade,group.includes(b)?1:0,1-Math.exp(-dt*7.2))
      if(b.fade<.025)continue
      const p=b.screen
      pen.globalAlpha=b.fade*factor;pen.lineWidth=1.27
      cross(p,4.59);pen.fillText(String(b.id),p.x-6,p.y-5)
    }
  }
  let stillShadow=false,brickTime=0
  function iceField(t,dt,progress,intro,fast){
    const aspect=W/H
    const pan=.30*ramp(0,.142,progress)+.70*ramp(.002,.249,progress)
    const settle=1-ramp(.012,.136,progress)
    const fly=1-intro
    const onScreen=cursor.x>-2&&!fast&&progress<.114
    const motion=fast?0:1
    const orbit=-.712-.387*fly+.052*offsetX*settle+.081*pan+motion*settle*(.017*sin(t*.689)+.007*cos(t*.387))
    const dist=(max(18.96,15.27/aspect)+fly*7.62+.127*motion*cos(t*.75)*settle)*(1+.688*pan)
    const pitch=.094-.027*ramp(.65,1.54,aspect)+.508*fly+.014*offsetY*settle-.012*pan+motion*settle*(.00396*cos(t*.86)+.0019*sin(t*.393))
    const lookHeight=1.485+fly*.38+.102*pan
    const side=.397+.042*offsetX*settle+.065*pan-.09*max(0.,-offsetX)*settle
    // Slide the frustum vertically so the horizon, snow and house move together.
    camera.setViewOffset(W,H,0,H*uniforms.rise.value,W,H)
    right.set(cos(orbit),0,-sin(orbit))
    front.set(sin(orbit)*cos(pitch),sin(pitch),cos(orbit)*cos(pitch))
    anchor.copy(right).multiplyScalar(side);anchor.y=lookHeight
    camera.position.copy(anchor).addScaledVector(front,dist)
    camera.lookAt(anchor);camera.updateMatrixWorld()
    const unit=2/(dist*Math.tan(camera.fov*PI/360))
    const aimX=onScreen?cursor.x*aspect/unit:-.34
    const aimY=onScreen?cursor.y/unit:.16
    const duration=performance.now()-pointerTime
    const over=onScreen?(1-ramp(1.02,1.5,Math.hypot(aimX,aimY)))*settle*(touched?1-ramp(0,2400,duration):1):0
    canvas.style.cursor=over>.28?'pointer':''
    if(!fast)brickTime+=dt
    const {total,glow,archLight,centre}=stepBlocks({t:brickTime,dt,progress,intro,fast,over,aimX,aimY,camera,front,aspect,unit})
    common.aperture.value.copy(centre)
    common.archLight.value=archLight
    common.open.value=glow;common.wire.value=ramp(.14,.79,fly)*.908
    burst.value=clamp((progress-.054)/.208)
    plume.visible=!fast&&burst.value<1
    sky.position.copy(camera.position)
    // Sample shadows and geometry from exactly the same pose.
    if(!stillShadow||(!fast&&progress<.197)){
      env.visible=false;scene.overrideMaterial=depth
      renderer.setRenderTarget(map);renderer.render(scene,light)
      scene.overrideMaterial=null;env.visible=true
      stillShadow=fast||progress>=.197
    }
    renderer.setRenderTarget(rt);renderer.render(scene,camera)
    uniforms.strength.value=.184+glow*.092
    if(!fast){
      web(t,fly*.93,true)
      labels(t,dt,ramp(.208,.573,total)*(1-pan))
    }
  }
  let startTime=0,last=0,progress=0,speed=0,under=0,first=true,intro=0
  function draw(now){
    requestAnimationFrame(draw)
    if(document.hidden||(ui.modal&&!ui.pass)){last=now;return}
    if(first)startTime=now
    const fast=still.matches,dt=min(.066,(now-last)*.001)
    const phase=ui.advanceFrame(dt)
    const out=ui.pass?.out,returning=out!=null
    uniforms.pullback.value=out??-1
    if(!returning&&phase===1&&window.FloeContent.covered){last=now;return}
    // The outdoor target is free during the flight through the glass. Use
    // it for the room, then retire the expensive refraction pass at depth.
    if(returning){
      // After the frost clears, continue the pose without another render pass.
      interior.render(out<.37?rt:null,phase,dt+roomDelta)
      roomDelta=0
    }else if(phase>.356){
      roomDelta+=dt
      if(phase>=.628&&!ui.pass.leaving&&roomDelta<1/32){last=now;return}
      interior.render(rt,phase,roomDelta)
      roomDelta=0
      if(phase>=.628){
        last=now
        uniforms.passage.value=phase
        renderer.setRenderTarget(null);renderer.render(combined,flatCamera)
        return
      }
    }else roomDelta=0
    const target=ui.pass?ui.pass.anchor:travel.read()
    if(!first&&!ui.pass&&fast&&target===progress&&W===canvas.clientWidth&&H===canvas.clientHeight&&now-last<170)return

    last=now
    const elapsed=(now-startTime)*.001,t=fast?0:elapsed
    if(first||fast||ui.pass){progress=target;speed=0}
    else ({progress,speed}=travel.follow(target,dt,progress,speed))
    climate.advance(t,dt,speed,fast)
    ui.scroll=progress
    const easeIn=1-Math.exp(-dt*4.95)
    offsetX=fast?0:mix(offsetX,mx,easeIn);offsetY=fast?0:mix(offsetY,my,easeIn)
    intro=fast?1:max(intro,ramp(.12,2.98,elapsed+progress*21))
    const focus=returning?1-ramp(.035,.94,out):ramp(0,.623,phase)
    uniforms.passage.value=phase
    const blend=clamp((progress-.064)/.227)
    common.time.value=t
    uniforms.transition.value=blend
    uniforms.rise.value=.558*ramp(.129,.28,progress)
    uniforms.motion.value=mix(uniforms.motion.value,fast?0:ramp(.008,.176,abs(speed)),1-Math.exp(-dt*10))
    pen.clearRect(0,0,W,H);pen.save()
    current=active=-1
    // The last of the roof is completely covered at .79 in the composite.
    if(blend<.84)iceField(t,dt,progress,intro,fast)
    if(blend>0){
      const hold=touched?1-ramp(300,1800,now-pointerTime):1
      const pose=returning?{out,sculpt:interior.sculpt}:null
      const {idx,fade,labelY}=vault.update(W/H,progress,t,hold*mx,hold*my,focus,fast,dt,0,false,pose)
      const on=fade*ramp(.251,.315,progress)*(returning?ramp(.09,.515,out):1-ramp(.194,.502,phase))
      portal(W,H,idx===0 ? on*(1-focus) : 0,labelY,fast,dt)
      renderer.setRenderTarget(galleryTarget);renderer.render(vault.scene,vault.camera)
      current=progress>=.251?idx:-1
      active=on>.57?idx:-1
      if(progress>.16)canvas.style.cursor=active>=0&&Math.hypot(cursor.x*W/H,cursor.y)<.57?'pointer':''
      ui.update(progress,on,current,labelY)
      web(vault.clock,.89*on*(returning?ramp(.23,.585,out):1),false,labelY)
    }else{portal(W,H,0,0,fast,dt);ui.update(progress,0,-1)}
    const snowOpacity=returning?ramp(.125,.488,out):1-ramp(.20,.529,phase)
    if(!fast)climate.draw(W,H,t,(.98-.25*ease(blend))*snowOpacity,progress,offsetX,offsetY)
    pen.restore()
    // Reuse the downsample chain. The light from either scene is zero at the handoff.
    if(blend<.56){
      ub.tex.value=rt.texture
      uniforms.strength.value*=1-ramp(.25,.55,blend)
    }else{
      ub.tex.value=galleryTarget.texture
      uniforms.strength.value=.30*ramp(.59,.97,blend)
    }
    ub.pixel.value.set(1/canvas.width,1/canvas.height)
    ub.extract.value=true;ub.stepUV.value.set(1.27/b1.width,0)
    renderer.setRenderTarget(b1);renderer.render(blur,flatCamera)
    ub.tex.value=b1.texture;ub.extract.value=false;ub.stepUV.value.set(0,1.27/b2.height)
    renderer.setRenderTarget(b2);renderer.render(blur,flatCamera)
    renderer.setRenderTarget(null);renderer.render(combined,flatCamera)
    if(first){ui.ready();first=false}
    if(!ui.pass&&elapsed>3&&ratio>1.2&&!fast&&progress===target&&speed===0&&now-pointerTime>800){
      under=dt>.035?under+1:max(0,under-1)
      if(under>=25){cap=1.18;resize()}
    }
  }
  requestAnimationFrame(draw)
}
start().catch(e=>{console.error(e);window.Floe.fallback()})
