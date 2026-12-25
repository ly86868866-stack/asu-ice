import * as T from '../lib/three.module.min.js'
import {crystal} from '../ice-12/crystal.js?art=20'

// Draw a silver bound, illuminated codex on the inclusion plane in the ice.
export function illumination(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2);ctx.translate(256,256)
  const bg=ctx.createRadialGradient(0,-36,4,0,0,260)
  for(const [t,color] of [[0,'#ffe6ac'],[.17,'#93aeda'],[.49,'#314e83'],[.8,'#142743'],[1,'#324965']])bg.addColorStop(t,color)
  ctx.fillStyle=bg;ctx.fillRect(-256,-256,512,512)
  function shape(d,fill,stroke,w=3){
    const p=new Path2D(d)
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(p)}
  }
  ctx.strokeStyle='#e4eeffa7';ctx.lineWidth=2
  for(const r of [149,159]){
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke()
  }
  for(let i=0;i<72;i++){
    ctx.save();ctx.rotate(i*Math.PI/36)
    ctx.fillStyle=i%6?'#b0ddff':'#ffdd87'
    ctx.fillRect(-1.5,-165,3,i%6?5:24);ctx.restore()
  }
  // Two small constellations around the gilded pages.
  for(let i=0;i<97;i++){
    const t=i*2.39996,r=65+(i*59%150)
    ctx.fillStyle=i%3?'#e6f7ff87':'#ffe2a0be'
    ctx.beginPath();ctx.arc(r*Math.cos(t),r*Math.sin(t),i%7?.65:1.8,0,Math.PI*2);ctx.fill()
  }
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1)
    for(const [x,y,r] of [[88,-82,6],[48,-119,3],[110,-56,4],[125,97,4],[37,123,4]]){
      ctx.save();ctx.translate(x,y);ctx.scale(r,r)
      shape('M0 -1.6L.24 -.22 1 0 .24 .22 0 1.6 -.24 .22 -1 0 -.24 -.22Z','#ffefbd')
      ctx.restore()
    }
    ctx.restore()
    ctx.save();ctx.scale(s,1)
    shape('M0 21L126 -8L151 79Q53 77 0 111Z','#1c3863','#ffce70',8)
    shape('M0 8Q59 -22 117 -31L135 64Q50 60 0 96Z','#aaccec','#f4ffff',6)
    const shine=ctx.createLinearGradient(0,0,118,22)
    shine.addColorStop(0,'#929fc6');shine.addColorStop(.25,'#fff5d4');shine.addColorStop(1,'white')
    shape('M0 5Q39 -33 105 -42L128 51Q54 51 0 87Z',shine,'#fff5ca',4)
    for(let i=0;i<4;i++){
      ctx.translate(2,16);shape('M13 3Q51 -20 91 -23',null,'#465c85',5)
    }
    ctx.restore()
  }
  ctx.shadowColor='#fff7ae';ctx.shadowBlur=26
  shape('M0 -155L14 -89L66 -69L15 -56L0 12L-15 -56L-66 -69L-14 -89Z','#fff7c7','#ffd478',5)
  shape('M0 -114L8 -70L0 -35L-8 -70Z','#eea64f')
  return new T.CanvasTexture(canvas)
}

// Screen positions are shared by each crystal and its accessible hit area.
export function guidePortal(vault,common,loader){
  const compass=crystal(T,{rime:common.rime.value,frost:common.frost.value,snow:common.snow.value,
    peaks:common.peaks.value,index:1,image:loader.load(new URL('./compass.svg',import.meta.url).href)})
  compass.material.uniforms.poster.value=1
  vault.scene.add(compass)
  function portal(mesh,side,title){
    const rank=side<0
    const link=document.createElement(rank?'button':'a')
    link.className='guide-portal'
    if(rank){
      link.type='button'
      link.onclick=()=>window.Floe.view(0)
    }else link.href='guide/runs.html'
    link.setAttribute('aria-label',(rank?'查看':'进入')+title)
    link.innerHTML='<span>'+title+'<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13L13 3M4 3h9v9"/></svg></span>'
    link.hidden=true
    document.querySelector('#experience').append(link)
    mesh.name=title
    mesh.visible=false;mesh.renderOrder=2
    const u=mesh.material.uniforms
    let hovered=false,zoom=0
    link.onpointerenter=e=>{hovered=e.pointerType!=='touch'}
    link.onpointerleave=()=>{hovered=false}
    return (w,h,opacity,offset,fast,dt)=>{
      const show=opacity>.012
      mesh.visible=show
      link.hidden=!show
      if(!show){hovered=false;zoom=0;return}
      link.inert=opacity<.58||!!window.Floe.pass||window.Floe.modal
      const time=fast?0:vault.clock
      const portrait=Math.max(0,Math.min(1,(1.24-w/h)/.58))
      const size=Math.min(.333*h,.35*w)*(1-.11*portrait)*(1-.1*Math.max(0,1-Math.abs(w/h-.85)/.22))
      const edge=Math.max(size*.38+10, w*.5-Math.min(.33*w,.419*h))
      const cy=h*(.545+.177*portrait+offset*.7)+size*.025*Math.sin(1.24*time+side)
      const cx=(rank?edge:w-edge)+size*.016*Math.sin(.65*time+side)
      zoom+=((hovered||document.activeElement===link?1:0)-zoom)*(fast?1:1-Math.exp(-8*dt))
      const z=.14,span=(vault.camera.position.z-z)*2*Math.tan(vault.camera.fov*Math.PI/360)/h
      const scale=size*span/4.92*(1+.066*zoom)
      mesh.position.set((cx-w*.5)*span,(h*.5-cy)*span,z)
      mesh.scale.setScalar(scale)
      mesh.rotation.set(-.04+.052*Math.sin(.55*time),-side*(.16+.15*Math.sin(.725*time)+.14*zoom),-side*(.10+.06*Math.cos(.52*time)),'ZXY')
      if(rank){
        if(u.poster.value){
          const image=u.image.value.image
          u.crop.value.set(.446,.478/scale,.478*image.width/image.height/scale)
        }
      }else u.crop.value.set(.5,.35/scale,.35/scale)
      u.time.value=time;u.opacity.value=opacity
      const box=link.style
      box.width=Math.max(96,size*.81)+'px'
      box.height=(size*1.04+32)+'px'
      box.left=cx+'px';box.top=(cy-size*.52)+'px';box.opacity=String(opacity)
    }
  }
  const fame=portal(vault.fame,-1,'每日名望')
  const runs=portal(compass,1,'刷图攻略')
  return (...args)=>{fame(...args);runs(...args)}
}
