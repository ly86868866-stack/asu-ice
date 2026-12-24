import {fracture} from '../fracture.js?v=5'
import {vertex,fragment} from './optics.js?art=20'
export function crystal(T,{rime,frost,snow,peaks,image,index=0}){
  const k=((index%4)+4)%4,V=(...a)=>new T.Vector3(...a)
  let s=1973+k*9323
  const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const {geo,walls,size:extent}=fracture(T,k,random)
  // Sparse dendritic fracture map. Discontinuous branch lengths, occasional
  // broken tips and dust deposits avoid a uniform tiled cellular pattern.
  const size=768,field=new Uint8Array(size*size)
  function dab(x,y,rad,val){
    const ix=Math.floor(x),iy=Math.floor(y),rr=Math.ceil(rad)
    for(let j=iy-rr;j<=iy+rr;j++)for(let i=ix-rr;i<=ix+rr;i++){
      if(i<0||j<0||j>=size||i>=size)continue
      const f=Math.max(0,1-Math.hypot(i-x,j-y)/rad)
      field[j*size+i]=Math.max(field[j*size+i],Math.min(255,Math.round(f*val)))
    }
  }
  function branch(x,y,angle,len,thick,depth){
    let turn=angle
    for(let j=0;j<len;j++){
      if(j%7===0)turn+=.38*(random()-.5)
      const f=j/len,rad=thick*(1-.62*f)
      x+=Math.cos(turn);y+=Math.sin(turn)
      dab(x,y,.78+rad,135+115*random())
      if(random()>.85)dab(x+7*random()-3.5,y+7*random()-3.5,1.6*random()+.4,160)
      if(depth&&random()<3.3/len)branch(x,y,turn+(random()>.5?1:-1)*(.27+random()*.79),len*(.08+random()*.32),thick*.59,depth-1)
    }
  }
  for(let i=0;i<23;i++){
    const a=(i+random())*Math.PI*2/23
    const x=size*(.5+Math.cos(a)*(.319+random()*.08)),y=size*(.5+Math.sin(a)*(.39+random()*.075))
    branch(x,y,a+Math.PI+random()*2.45-1.225,46+random()**2*180,.57+random()*1.19,3)
  }
  const cracks=new T.DataTexture(field,size,size,T.RedFormat)
  cracks.generateMipmaps=true;cracks.minFilter=T.LinearMipmapLinearFilter;cracks.magFilter=T.LinearFilter;cracks.needsUpdate=true
  const material=new T.ShaderMaterial({
    uniforms:{poster:{value:0},crop:{value:V(.679,.143,.254)},image:{value:image},time:{value:0},
      rime:{value:rime},snow:{value:snow},frost:{value:frost},peaks:{value:peaks},
      seed:{value:k*3.43+.9},cracks:{value:cracks},opacity:{value:1},
      walls:{value:walls},extent:{value:extent},reveal:{value:0}},
    transparent:true,depthWrite:true,toneMapped:false,vertexShader:vertex,fragmentShader:fragment
  })
  material.addEventListener('dispose',()=>cracks.dispose())
  const mesh=new T.Mesh(geo,material)
  mesh.name='Ice inclusion '+k
  return mesh
}
