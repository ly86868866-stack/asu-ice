// Read the inclusion from inside its shell. Reuse the actual chipped mesh,
// lighting its silhouette from behind with a softer, moving bank of mist.
import * as T from '../lib/three.module.min.js'
const uniform=value=>({value})
const atmosphere=`
varying vec2 v;
uniform sampler2D frost,rime;
uniform float clock,aspect;
void main(){
  vec2 p=(v-.5)*vec2(aspect,1.);
  vec2 drift=vec2(.017*clock,.007*clock);
  vec2 uv=.6+p*vec2(.43,.67);
  vec2 cloud=vec2(texture2D(rime,uv+drift,5.).g,
                  texture2D(frost,uv*.65-drift*.61,5.5).g)-.67;
  float mist=dot(cloud,vec2(.106,.117));
  vec2 beam=p-vec2(.52+.09*sin(clock*.23),.57);
  float top=exp(-1.69*dot(beam,beam));
  vec2 pool=p+vec2(.56+.06*cos(clock*.27),.19);
  float left=exp(-18.*dot(pool,pool));
  vec3 col=vec3(.089,.107,.152)+v.y*vec3(.054,.058,.063);
  col+=vec3(.117,.125,.132)*top+vec3(.031,.044,.056)*left;
  col+=mist*(.26+.86*top+.34*left);
  col-=.023*smoothstep(.45,1.,length(p));
  gl_FragColor=vec4(col,1.);
}`
const stoneVert=`
attribute vec3 faceN,stress;
varying vec3 local,normalEye,planeEye,eye,damage;
void main(){
  local=position;damage=stress;
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;normalEye=normalMatrix*normal;planeEye=normalMatrix*faceN;
  gl_Position=projectionMatrix*p;
}`
const stoneFrag=`
uniform sampler2D rime,frost,snow,plate,lastPlate;
uniform vec3 crop,lastCrop;
uniform float change,clock,lightUp;
varying vec3 local,normalEye,planeEye,eye,damage;
vec3 imprint(sampler2D pic,vec2 st,vec3 frame){
  vec2 uv=vec2(frame.x,.45)+st*frame.yz;
  vec3 rgb=texture2D(pic,clamp(uv,.003,.997),.72).rgb;
  float l=dot(rgb,vec3(.22,.68,.10));
  return mix(vec3(l),rgb,.46);
}
void main(){
  vec2 st=local.xy+.21*local.z;
  float a=texture2D(rime,st*.29).g-.672;
  float b=texture2D(frost,vec2(st.y,-st.x)*.34+.056*a).r-.652;
  float f=texture2D(snow,st*.72).g-.842;
  float vein=1.-smoothstep(.0,.106+.15*abs(b),damage.y);
  vec3 F=normalize(planeEye);
  vec3 N=normalize(mix(normalize(normalEye),F,.24)+vec3(b,f,a)*(.31+.46*damage.x));
  vec3 E=normalize(eye);
  float edge=pow(1.-clamp(dot(N,E),0.,1.),2.35);
  float shoulder=1.-smoothstep(.36,.92,abs(F.z));
  float frostLine=clamp(vein*.6+damage.x*.76,0.,1.);
  vec3 L=normalize(vec3(.91,.54+.14*sin(.38*clock),-.37));
  float ice=max(0.,dot(L,N));
  float glint=pow(max(0.,dot(reflect(-E,N),L)),13.);
  float scuff=clamp(.49+2.65*a+2.06*b+2.3*f,.0,1.);
  vec2 q=local.xy+vec2(b+f,a+b)*(.082+.23*frostLine)+N.xy*.087;
  vec3 photo=mix(imprint(lastPlate,q,lastCrop),imprint(plate,q,crop),change);
  float radius=length(local.xy*vec2(.709,.46));
  float glass=(1.-.72*shoulder)*(1.-smoothstep(.68,1.21,radius+.21*b));
  vec3 col=vec3(.082,.101,.145)+.018*local.y+.023*N.x;
  col+=.039*max(0.,dot(F,normalize(vec3(.69,.77,.27))));
  col+=photo*vec3(.234,.256,.286)*glass*lightUp;
  float rim=(.052*edge+.086*ice+.039*frostLine+.022*shoulder)*(.52+.75*scuff);
  rim+=.124*glint*(.32+.68*scuff)+(.084*a+.071*b+.062*f)*(.4+.76*frostLine);
  col+=vec3(.84,.931,1.)*rim*lightUp;
  gl_FragColor=vec4(col,.78+.13*edge);
}`
const motesVert=`
attribute float size;
uniform float clock,ratio,aspect;
varying float weight;
void main(){
  float z=position.z;
  vec2 drift=vec2(.014*clock+.038*sin(clock*.36+7.*z),-.016*clock);
  vec2 p=fract(position.xy+drift*vec2(1./aspect,1.)*(.27+.81*z));
  gl_Position=vec4(p*2.-1.,0.,1.);
  gl_PointSize=ratio*(1.3+1.74*size+10.3*pow(z,9.));
  weight=(.043+.16*size)*(.65+.35*sin(clock*.84+size*87.))*(1.-.64*z);
}`
const motesFrag=`
varying float weight;
void main(){
  float d=distance(gl_PointCoord,vec2(.5));
  gl_FragColor=vec4(.81,.898,1.,weight*(1.-smoothstep(.04,.5,d)));
}`
export function chamber(common,quad,vault,renderer){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.08,100)
  const clock=uniform(0),src=vault.shards[0],start=src.material.uniforms
  const u={...common,clock,change:uniform(1),lightUp:uniform(1),
    plate:uniform(start.image.value),crop:uniform(start.crop.value.clone()),
    lastPlate:uniform(start.image.value),lastCrop:uniform(start.crop.value.clone())}
  const sky=quad(atmosphere,u)
  sky.frustumCulled=false;sky.renderOrder=-2;scene.add(sky)
  const sculpt=new T.Mesh(src.geometry,new T.ShaderMaterial({uniforms:u,
    vertexShader:stoneVert,fragmentShader:stoneFrag,transparent:true,depthWrite:false}))
  scene.add(sculpt)
  const loc=[],sizes=[]
  for(let j=0;j<165;j++){loc.push(Math.random(),Math.random(),Math.random());sizes.push(Math.random())}
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(loc,3))
  dust.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
  const dots=new T.Points(dust,new T.ShaderMaterial({uniforms:u,vertexShader:motesVert,
    fragmentShader:motesFrag,transparent:true,depthTest:false,depthWrite:false}))
  dots.renderOrder=2;dots.frustumCulled=false;scene.add(dots)
  const target=new T.Vector2(),pointer=new T.Vector2(),owned=new Set()
  let entered=false
  function drop(tex){
    if(owned.delete(tex))tex.dispose()
  }
  function select(tex,crop,instant){
    if(tex!==u.plate.value||instant){
      if(u.lastPlate.value!==u.plate.value)drop(u.lastPlate.value)
      u.lastPlate.value=instant?tex:u.plate.value
      u.lastCrop.value.copy(instant?crop:u.crop.value)
      u.change.value=instant?1:0
      u.plate.value=tex;u.crop.value.copy(crop)
    }
  }
  addEventListener('floedialog',({detail})=>{
    if(detail.open&&window.Floe.pass){
      const mesh=vault.shards[window.Floe.pass.source]
      sculpt.geometry=mesh.geometry
      select(mesh.material.uniforms.poster.value?common.rime.value:mesh.material.uniforms.image.value,mesh.material.uniforms.crop.value,true)
      clock.value=0;target.set(0,0);pointer.set(0,0);entered=true
    }else if(!detail.open){
      entered=false
      for(const tex of owned)drop(tex)
      u.plate.value=u.lastPlate.value=common.rime.value
    }
  })
  addEventListener('floeplate',({detail:{photo,index,cover}})=>{
    if(!entered||window.Floe.pass?.leaving)return
    const cached=vault.shards[index].material.uniforms
    if(cover&&cached.poster.value)return
    if(cover&&cached.image.value!==common.rime.value){
      select(cached.image.value,cached.crop.value,false)
    }else if(photo?.naturalWidth){
      const tex=new T.Texture(photo);tex.needsUpdate=true;owned.add(tex)
      const w=photo.naturalWidth/photo.naturalHeight,s=Math.min(1,w/.87)*.29
      select(tex,new T.Vector3(photo.src.startsWith('blob:')?.5:.71,s/w,s),false)
    }
  })
  document.addEventListener('pointermove',e=>{
    if(entered&&!window.Floe.pass?.leaving&&e.pointerType!=='touch')target.set(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
  },{capture:true,passive:true})
  function render(rt,phase,dt){
    clock.value+=dt
    const t=clock.value,asp=common.aspect.value
    pointer.lerp(target,1-Math.exp(-dt*3.8))
    u.change.value=Math.min(1,u.change.value+dt*1.8)
    if(u.change.value===1&&u.lastPlate.value!==u.plate.value){
      drop(u.lastPlate.value);u.lastPlate.value=u.plate.value;u.lastCrop.value.copy(u.crop.value)
    }
    camera.aspect=asp;camera.position.z=10.78*Math.max(1,.77/asp)
    camera.updateProjectionMatrix()
    const settle=Math.exp(-2.46*t)
    u.lightUp.value=.86-.38*settle
    sculpt.scale.setScalar(1+.19*settle)
    sculpt.position.set(.058*Math.sin(t*.396)+.095*pointer.x,.061*Math.cos(t*.47)-.05*pointer.y,0)
    sculpt.rotation.set(.078+.064*Math.sin(t*.386)+.165*pointer.y,
      -.074+.284*Math.sin(t*.305+.63)+.27*pointer.x-.17*settle,
      -.11+.068*Math.cos(.43*t)-.054*pointer.x,'ZXY')
    // Once the frost is opaque only the continuing 3D pose is needed.
    if(rt){renderer.setRenderTarget(rt);renderer.render(scene,camera)}
  }
  return {render,sculpt}
}
