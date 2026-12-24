// Half-second RMS levels of the wind recording. Only the slow envelope
// steers the gusts. The flow remains continuous when audio is toggled.
const envelope=[51, 32, 59, 47, 40, 22, 36, 28, 20, 22, 22, 31, 36, 35, 19, 14, 25, 21, 30, 24, 25, 16, 26, 26, 26, 24, 16, 30, 20, 30, 28, 40, 80, 49, 31, 36, 38, 31, 31, 20, 24, 21, 33, 47, 77, 86, 100, 90, 80, 70, 27, 34, 19, 35, 53, 26, 22, 26, 34, 21, 18, 9, 26, 37, 20, 11, 21, 18, 11, 11, 16, 26]
const {sin,cos,abs,min,max,hypot,exp}=Math
const fract=x=>x-Math.floor(x)
export function weather(common,random,pen){
  const audio=document.querySelector('#wind')
  const seed=Array.from({length:340},(_,i)=>({
    x:random(),y:random(),a:random()*6.283,b:random()*6.283,
    close:i%11===0?.71+random()*.29:random()**2*.72,
    size:random(),spin:.48+random()*.8
  }))
  const flake=document.createElement('canvas')
  flake.width=flake.height=48
  const c=flake.getContext('2d'),radial=c.createRadialGradient(24,24,0,24,24,24)
  radial.addColorStop(0,'#fff')
  radial.addColorStop(.27,'#fff9')
  radial.addColorStop(.64,'#f5faff38')
  radial.addColorStop(1,'#eff9ff00')
  c.fillStyle=radial
  c.fillRect(0,0,48,48)
  let air=0,gust=.42,velocity=0
  function advance(t,dt,speed,fast){
    const u=(audio.paused?t:audio.currentTime)*2%envelope.length
    const j=Math.floor(u),k=(j+1)%envelope.length
    const swell=(envelope[j]+(envelope[k]-envelope[j])*fract(u))*.01
    const squall=(.5+.5*sin(t*.81+.68*sin(.43*t)))**2
    gust+=(min(1,.08+.74*swell+.54*squall)-gust)*(1-exp(-dt*2.6))
    velocity+=(speed-velocity)*(1-exp(-dt*13))
    if(!fast)air+=dt*(.22+1.16*gust)
    common.gust.value=fast?.25:gust
    common.wind.value=air
  }
  function draw(W,H,t,glow,travel,offsetX,offsetY){
    if(glow<=.002)return
    const scale=min(1.47,max(.8,H/790)),count=min(seed.length,Math.round(55+W*H/7700))
    for(let i=0;i<count;i++){
      const f=seed[i],z=f.close*f.close,depth=.21+1.26*z
      const u=t*f.spin+f.b,eddies=sin(u*.71+f.a)+.31*cos(t*1.08+f.y*18)
      const dx=depth*((.073+.024*f.size)*air+.039*eddies+.021*cos(f.a+t*.52))
      const dy=depth*((.023+.051*f.size)*t+.038*sin(u*.91)+.03*cos(f.a+.45*t))
      const x=fract(f.x-(dx+.009*z*offsetX)*H/W)
      const y=fract(f.y+dy-travel*(.51+depth*.99)-.017*offsetY*z)
      const spark=.56+.44*sin(u*1.29+f.a+sin(t+f.a))
      const focus=(.26+.74*spark)*min(1,x*26,(1-x)*26,y*22,(1-y)*22)
      pen.globalAlpha=min(1,glow*focus*(.72+.20*gust)*(.51+.47*f.size)/(1+z*.47))
      if(pen.globalAlpha<.036)continue
      const vx=depth*(-.092*(.22+1.16*gust)-.031*cos(u*.71+f.a)+.013*sin(f.a+t*.52))
      const vy=depth*(.023+.051*f.size+.035*f.spin*cos(u*.91)-.0135*sin(f.a+.45*t))-velocity*(.48+.96*depth)
      const w=scale*(1.67+.96*f.size+z*(3.44+f.size*4.32))
      const h=w+scale*min(27,hypot(vx,vy)*(20+36*z))
      pen.save()
      pen.translate((1.1*x-.05)*W,(1.1*y-.05)*H)
      pen.rotate(Math.atan2(-vx,vy))
      pen.drawImage(flake,-w/2,-h/2,w,h)
      pen.restore()
    }
  }
  return {advance,draw}
}
