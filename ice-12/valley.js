import * as T from '../lib/three.module.min.js'
import {noise} from './model.js'

const gauss=x=>Math.exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){
  const q=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return q*q*(3-2*q)
}
// Three successive watersheds. Give the nearer crest a broad windward
// shoulder and a steeper lee face, breaking the regularity in world space.
function elevation(h,d){
  const meander=noise(.116*h+9,.107*d)-.5
  let x=h+4.42+meander*.82
  const crest=7.43-.262*Math.hypot(x,1.68)-.28*Math.max(0,-x)
  const saddle=3.47+2.1*gauss((h-14)/5.7)+3.06*gauss((h+18.7)/5.6)
  const main=mix(crest,saddle,smooth(7.4,12.6,Math.abs(x)))*
    gauss((d-23.9-.25*h-1.62*meander)/(7.08-.88*Math.sin(.62*h)))
  const high=(4.29+2.63*gauss((h-12.47)/7.6)+3.1*gauss((h+23.4)/9)+1.12*noise(.23*h,1.5))*
    gauss((d-45.3+.18*h-2.7*meander)/9.3)
  const glen=(1.08+.42*Math.sin(h*.22-.21)+1.29*gauss((h+8.)/3.6)+1.81*gauss((h-8.29)/4.1))*
    gauss((d-11.36+.33*h+meander*.72)/3.42)
  const lip=(.26+.9*gauss((h-6)/4.42)+.77*gauss((h+5.47)/2.88))*
    gauss((d-6.87-.14*h-.56*Math.sin(h*.47))/1.69)
  const rise=main+high+glen+lip
  let amp=1.0,fx=.206*h+meander*.3,fz=.148*d+.081*h,rock=0
  for(let i=0;i<6;i++){
    rock+=amp*(noise(fx,fz)-.5)
    amp*=.525
    const t=fx;fx=1.99*fx+.60*fz;fz=-.59*t+1.97*fz
  }
  return rise+(rock+.32*meander)*(.135+.084*rise)
    +1.16*gauss((h-4.72)/2.5)*gauss((d-19.1)/3.9)
    -1.4*(1-smooth(3.3,6.1,d))
}
export function valley(){
  const g=new T.PlaneGeometry(1,1,426,246),p=g.attributes.position
  // Concentrate vertices on the skyline and in the valley behind the house.
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=.5+p.getY(i)
    const h=u*(23+43*u*u),d=3.28+v*(26+34*v*v)
    p.setXYZ(i,.7571*h+.6533*d,elevation(h,d),.6533*h-.7571*d)
  }
  g.computeVertexNormals()
  return g
}
