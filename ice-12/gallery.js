import * as T from '../lib/three.module.min.js'
import {crystal} from './crystal.js?art=20'
import {illumination} from '../guide/portal.js?v=54'
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const uni=value=>({value})
const bg=`
varying vec2 v;
uniform float time,aspect,travel,slide,wind,gust;
uniform sampler2D peaks,frost,rime;
void main(){
  vec2 p=(v-.5)*vec2(aspect,1.);
  float depth=length(p);
  vec2 q=vec2(.59,.69)+p*.36+vec2(.018*sin(time*.11),.04*travel);
  float f=texture2D(peaks,q,5.).g-.768;
  float dust=texture2D(frost,p*.36+travel*.17,5.).r-.66;
  float lum=.555+.07*f+.163*dust+.036*p.y;
  lum+=.119*exp(-dot(p-vec2(.12,.035),p-vec2(.12,.035))*8.);
  lum+=.1*exp(-dot(p-vec2(-.35,.38),p-vec2(-.35,.38))*6.);
  lum-=.119*smoothstep(.23,.98,depth);
  vec2 bank=vec2(.43*p.x-wind*.012,.84*p.y+travel*.27+.033*sin(p.x*4.+time*.2));
  float wave=texture2D(rime,bank,5.).g-.67;
  float vapor=texture2D(rime,bank*vec2(1.3,2.5)+vec2(time*-.008,.35*wave),4.65).g-.67;
  lum+=.085*slide+(.098+.088*gust)*(wave+.72*vapor);
  float mist=smoothstep(.0,.30,-travel);
  lum=mix(lum,.541+.061*f+.096*dust-.078*p.y-.071*p.x+lum*.058,mist*.84);
  gl_FragColor=vec4(lum*vec3(.967,1.,1.078),1.);
}`
export function archive(common,quad,loader,renderer){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.08,110)
  const travel=uni(0),slide=uni(0)
  const mist=quad(bg,{...common,travel,slide})
  mist.renderOrder=-5;mist.frustumCulled=false;scene.add(mist)
  const shards=[],cache=[],defaults=[window.FloeContent.posterURL,'img/lake.jpg','img/green.jpg','img/dune.jpg']
  const assets={peaks:common.peaks.value,frost:common.frost.value,rime:common.rime.value,snow:common.snow.value}
  for(let i=0;i<4;i++){
    const mesh=crystal(T,{...assets,index:i,image:assets.rime})
    mesh.renderOrder=1;scene.add(mesh);shards.push(mesh);mesh.visible=false
  }
  // Keep the DNF journal cover live on the left, including user edits.
  const fame=crystal(T,{...assets,index:2,image:assets.rime})
  fame.visible=false
  scene.add(fame)
  const book=shards[0].material.uniforms
  book.image.value=illumination()
  book.poster.value=1
  book.crop.value.set(.5,.325,.325)
  function covers(){
    for(let i=0;i<4;i++){
      const media=window.FloeContent.getCover(i)
      const src=media?.file||media?.url||defaults[i]
      if(cache[i]===src)continue
      cache[i]=src
      const file=typeof src!=='string'
      const url=file?URL.createObjectURL(src):src
      const clean=()=>{if(file)URL.revokeObjectURL(url)}
      loader.load(url,tex=>{
        clean()
        if(cache[i]!==src){tex.dispose();return}
        const u=(i===0?fame:shards[i]).material.uniforms
        if(u.image.value!==assets.rime)u.image.value.dispose()
        renderer.initTexture(tex)
        u.image.value=tex
        const w=tex.image.width/tex.image.height
        u.poster.value=src===window.FloeContent.posterURL?1:0
        if(u.poster.value)u.crop.value.set(.446,.478,.478*w)
        else u.crop.value.set(file?.5:.71, Math.min(1,w/.87)*.324/w,Math.min(1,w/.87)*.324)
      },undefined,clean)
    }
  }
  covers();addEventListener('floechange',covers)
  const lean=new T.Quaternion(),arc=new T.Quaternion(),neutral=new T.Quaternion()
  const tilt=new T.Euler(),axis=new T.Vector3()
  let az=0,el=0,vx=0,vy=0,clock=0,wasFast=false
  function update(aspect,scroll,t,x,y,focus,fast,dt=0,pan=0,portrait=false,returnPose=null){
    // Let the cursor bias the resting tilt. The ice has its own local clock
    // so reading a page or suspending the tab cannot skip a phase.
    if(!fast)clock+=dt
    t=fast?0:clock
    if(fast||wasFast){az=el=vx=vy=0}
    wasFast=fast
    const damping=Math.exp(-6.7*dt),a=vx+6.7*(az-x),b=vy+6.7*(el-y)
    az=x+(az-x+a*dt)*damping;vx=(vx-6.7*a*dt)*damping
    el=y+(el-y+b*dt)*damping;vy=(vy-6.7*b*dt)*damping
    const page=Math.max(0,Math.min(3,(scroll-.34)/.22))
    const idx=Math.round(page), whole=Math.floor(page)
    // The shot enters from the foot of the screen. Keep the same arc on the way back.
    const arrival=(1-ease((scroll-.094)/.217))*(1-focus)
    // Centre even a moving inclusion before crossing its front facet.
    const origin=whole+.62*(page-whole)+.38*ease(page-whole)
    const relative=origin+(idx-origin)*focus
    travel.value=relative-arrival*.44
    const angle=relative-idx
    slide.value=Math.sin(Math.PI*Math.abs(angle))*.45
    // Slide the principal point, not the crystal. The figure inside the
    // ice follows the same path as the cover when it opens to full width.
    if(pan>0)camera.setViewOffset(aspect,1,-.216*pan*aspect,(portrait?.181:.035)*pan,aspect,1)
    else{
      if(camera.view?.enabled)camera.clearViewOffset()
      camera.aspect=aspect;camera.updateProjectionMatrix()
    }
    // The outer face starts in front of the inner silhouette and travels
    // away continuously. Never bring the viewer back up to it mid-exit.
    const out=returnPose?.out
    const dolly=returnPose ? 1-.654*(1-out)**3.18 : 1-.104*focus-.572*focus**4
    camera.position.set(0,0,13.78*Math.max(1,.798/aspect)*dolly)
    camera.lookAt(0,0,0);camera.updateMatrixWorld()
    const span=2*Math.tan(camera.fov*Math.PI/360)
    const entryDistance=.786+.133*ease((aspect-.5)/.44)
    let labelY=0
    for(let i=0;i<4;i++){
      const mesh=shards[i],d=i-relative
      mesh.visible=Math.abs(d)<.985
      if(!mesh.visible)continue
      const first=i===0?arrival:0
      const path=d+first
      const turn=path*(1-.17*Math.abs(path))
      const offset=(.73+.095*ease((aspect-.5)/.44))*d+entryDistance*first
      const z=-1.55*path*path
      const phase=t*.384+1.632*i
      const drift=phase+.41*Math.sin(.47*phase)+.174*Math.sin(1.32*phase)
      const sway=.036*Math.sin(phase*.87)+.016*Math.sin(phase*1.92+.33)
      const heave=.064*Math.sin(1.37*phase+.2)+.025*Math.sin(phase*2.27)
      const distance=(camera.position.z-z)*span
      const balance=(1-focus)*(1-.82*Math.abs(path))
      mesh.position.set((sway+.04*az)*balance+.19*Math.sin(path*3.14),
        (heave+.033*el)*balance-offset*distance,z+.041*Math.sin(phase*.88)*balance)
      // Separate axis of travel from the slower roll of the floating object.
      const roll=-.064+.068*Math.sin(.77*phase+.64)-.035*Math.sin(1.71*phase)-.064*az
      const pitch=.078+.088*Math.sin(.74*drift+.58)+.033*Math.cos(2.06*phase)-.125*el
      const yaw=-.086+.218*Math.sin(drift)+.064*Math.sin(phase*.49+.61)+.226*az
      lean.setFromEuler(tilt.set(pitch,yaw,roll,'ZXY'))
      const swing=turn*(2.27+.49*Math.abs(path)+.96*first)
      axis.set(.37-.81*turn,.89,.43+.23*turn).normalize()
      arc.setFromAxisAngle(axis,swing)
      mesh.quaternion.copy(arc).multiply(lean)
      if(returnPose&&i===idx){
        // Match the chamber's current, still drifting pose. Approach the
        // gallery's live trajectory at zero relative velocity at both ends.
        const keep=1-ease((out-.052)/.926)
        mesh.quaternion.slerp(returnPose.sculpt.quaternion,keep)
        mesh.position.lerp(returnPose.sculpt.position,keep)
      }else mesh.quaternion.slerp(neutral,focus*.86)
      if(fast){
        mesh.rotation.set(.085,-.1,-.04)
        mesh.position.set(0,-offset*distance,z)
      }
      if(i===idx)labelY=offset
      const u=mesh.material.uniforms
      u.reveal.value=returnPose ? .5*(1-ease(out/.5)) : focus*focus
      u.time.value=t;u.opacity.value=1-ease((Math.abs(d)-.52)/.45)
    }
    return {idx,fade:1-ease((Math.abs(angle)-.047)/.26),labelY}
  }
  return {scene,camera,update,shards,fame,get clock(){return clock}}
}
