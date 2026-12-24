// Bounds are in object space. These are fracture surfaces, not rings of bevels.
// The same planes describe the exit faces for rays travelling through the ice.
const faces=[
 [ .11, .045, 1, 1.07],[-.16,.09,-1,1.11],
 [-.119, 1,.124,1.92],[.28,-1,-.04,2.01],
 [-1,.27,.06,1.32],[-1,-.21,-.16,1.30],
 [1,.026,.15,1.29],[1,-.21,-.35,1.38],
 [1,.71,-.20,1.99],[-.67,1,-.45,2.04],
 [-.91,-1,.22,1.89],[1,-.59,.18,1.32],
 [.88,.72,.86,2.03],[-.37,.79,1,2.06],
 [-.84,-.61,1,1.76],[.94,-.23,1,1.69],
 [-1,.09,.84,1.618],[.16,-.85,1,1.93],
 [-.91,.48,-.79,1.64],[.78,.23,-1,1.65],
 [.32,-.89,-.76,1.99],[-.91,-.71,-.96,2.02]
]
const clamp=x=>Math.min(1,Math.max(x,0))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const a=ease(x-i),b=ease(y-j),c=ease(z-k)
  const h=i+j*157+k*1927
  function hash(n){
    let v=Math.imul(n^(n>>>16),0x7feb352d)
    v=Math.imul(v^(v>>>15),0x846ca68b)
    return ((v^(v>>>16))>>>0)/2147483648-1
  }
  function plane(n){return (hash(n)*(1-a)+hash(n+1)*a)*(1-b)+(hash(n+157)*(1-a)+hash(n+158)*a)*b}
  return plane(h)*(1-c)+plane(h+1927)*c
}
export function fracture(T,k,rand){
  const V=(...a)=>new T.Vector3(...a)
  const planes=faces.map(([x,y,z,d],i)=>{
    if(k){
      if(i>1){
        x+=.28*(rand()-.5);z+=.29*(rand()-.5)
        y+=.38*(rand()-.5);d*=.915+.21*rand()
        if(k===1&&i===10)d*=1.42
        if(k===2&&i===2)x+=.66
        if(k===3&&i===11)d*=1.39
      }
      if(k%2)x=-x
      if(k===3)y=-y
    }
    const n=V(x,y,z)
    return {n:n.clone().normalize(),d:d/n.length(),pts:[]}
  })
  const corners=[]
  for(let a=0;a<planes.length;a++)for(let b=0;b<a;b++){
    const A=planes[a],B=planes[b],ab=V().crossVectors(A.n,B.n)
    for(let c=0;c<b;c++){
      const C=planes[c],den=ab.dot(C.n)
      if(Math.abs(den)<.00001)continue
      const p=V().crossVectors(B.n,C.n).multiplyScalar(A.d)
        .addScaledVector(V().crossVectors(C.n,A.n),B.d).addScaledVector(ab,C.d).divideScalar(den)
      if(planes.some(pl=>pl.n.dot(p)>pl.d+.000001))continue
      corners.push(p);A.pts.push(p);B.pts.push(p);C.pts.push(p)
    }
  }
  const bounds=new T.Box3().setFromPoints(corners),origin=bounds.getCenter(V())
  const size=V([2.67,2.51,2.89,2.63][k],[4.08,3.85,3.94,4.01][k],[2.28,2.38,2.12,2.25][k])
  const scale=size.clone().divide(bounds.getSize(V()))
  for(const p of corners)p.sub(origin).multiply(scale)
  const walls=planes.map(({n,d})=>{
    const distance=d-n.dot(origin)
    n.divide(scale)
    const w=distance/n.length()
    n.normalize()
    return new T.Vector4(n.x,n.y,n.z,w)
  })
  // Separate stress fields localise spalling to a few damaged edges.
  const pockets=[
    [-1.10,.78,.31,.41,.44,.95,.385],
    [-1.07,.89,-.34,.26,.29,.64,.16],
    [1.17,-.31,.37,.36,.48,.71,.242],
    [-.31,-1.57,.73,.64,.46,.79,.205],
    [.87,1.32,-.84,.45,.32,.53,.09],
    [-.77,-.64,-.86,.53,.48,.65,.21],
    [.28,-1.83,-.36,.31,.39,.54,.174]
  ]
  function damage(p){
    const x=p.x*(k%2?-1:1),y=p.y*(k===3?-1:1),z=p.z
    let zone=0,cut=0
    for(const f of pockets){
      const dx=(x-f[0])/f[3],dy=(y-f[1])/f[4],dz=(z-f[2])/f[5]
      const r=dx*dx+dy*dy+dz*dz
      zone=Math.max(zone,ease(1.25-.51*r))
      cut+=f[6]*ease(1-r)
    }
    return [zone,cut]
  }
  const positions=[],indices=[],mass=[],coarse=[]
  function shade(p,i){
    const [zone,cut]=damage(p),{x,y,z}=p
    let edge=10
    for(let j=0;j<walls.length;j++)if(j!==i){
      const w=walls[j]
      edge=Math.min(edge,w.w-x*w.x-y*w.y-z*w.z)
    }
    const ridge=1-ease(edge/.148)
    const u=x+4.18*k
    const a=noise(3.76*u,3.94*y,3.12*z)
    const b=noise(9.83*u,11.14*y,8.43*z)
    const c=noise(24.3*u,28.4*y,26.5*z)
    const d=noise(56.45*u,63.2*y,61.9*z)
    const e=noise(2.12*u-.8,2.5*y+.5,3.23*z)
    const crush=clamp(zone*(1.01+.56*b+.35*a)+.13*ridge)
    // Slanted cleavage cuts produce steps at several scales. Keep the very
    // fine noise in the normal rather than growing a fringe of long spikes.
    const r=Math.abs(.76*a-.59*b+.47*c)
    const split=clamp((r-.324)*6)
    const rough=.095*a+.053*b+.023*c+.012*d-.098*split
    const shift=.015*e+.004*a+.003*b-.014*ridge+(rough+.009)*crush-cut
    const amount=1+shift/p.length()
    positions.push(x*amount,y*amount,z*amount)
    mass.push(zone,Math.max(0,edge),rough)
    coarse.push(...planes[i].n.toArray())
  }
  // Subdivide at the longest over-budget edge. Both neighbours use its midpoint
  // to select the same resolution, even across a sharp change of face normal.
  for(let i=0;i<planes.length;i++){
    const {n,pts}=planes[i]
    if(pts.length<3)continue
    const mid=pts.reduce((a,b)=>a.add(b),V()).divideScalar(pts.length)
    const u=pts[0].clone().sub(mid).normalize(),v=V().crossVectors(n,u)
    const angle=p=>{const d=p.clone().sub(mid);return Math.atan2(v.dot(d),u.dot(d))}
    pts.sort((a,b)=>angle(a)-angle(b))
    const points=[],edges=new Map(),first=positions.length/3
    function add(p){shade(p,i);return points.push(p)-1}
    const center=add(mid),ring=pts.map(add)
    function split(a,b){
      const A=points[a],B=points[b],l=A.distanceToSquared(B)
      if(l<.00042)return null
      const key=Math.min(a,b)*1000000+Math.max(a,b)
      if(edges.has(key))return edges.get(key)
      const p=A.clone().lerp(B,.5),zone=damage(p)[0]
      const h=.122-.089*Math.sqrt(zone)
      const e=l>h*h?{id:add(p),l}:null
      edges.set(key,e)
      return e
    }
    function refine(a,b,c){
      const x=split(a,b),y=split(b,c),z=split(c,a)
      if(!x&&!y&&!z){indices.push(first+a,first+b,first+c);return}
      if(x&&(!y||x.l>=y.l)&&(!z||x.l>=z.l)){
        refine(a,x.id,c);refine(x.id,b,c)
      }else if(y&&(!z||y.l>=z.l)){
        refine(b,y.id,a);refine(y.id,c,a)
      }else{
        refine(c,z.id,b);refine(z.id,a,b)
      }
    }
    for(let j=0;j<ring.length;j++)refine(center,ring[j],ring[(j+1)%ring.length])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('faceN',new T.Float32BufferAttribute(coarse,3))
  geo.setAttribute('stress',new T.Float32BufferAttribute(mass,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingBox();geo.computeBoundingSphere()
  return {geo,walls,size}
}
