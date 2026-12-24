import * as T from '../lib/three.module.min.js'

// Bake sky and sunlight visibility on the static snow mesh. The dynamic
// shadow map remains independent so moving blocks cast their own shadows.
export function relief(geometry,sun){
  const cols=geometry.parameters.widthSegments+1,rows=geometry.parameters.heightSegments+1
  const xyz=geometry.attributes.position.array,n=geometry.attributes.normal.array
  const field=new Float32Array(cols*rows*2)
  const directions=[1,0,1,1,0,1,-1,1,-1,0,-1,-1,0,-1,1,-1]
  const sunSteps=[1,2,3,4,6,8,11,15,20,27,36,48,64,84]
  const slope=sun.y/sun.x,skew=sun.z/sun.x
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=i+cols*j,p=k*3,x=xyz[p],y=xyz[p+1],z=xyz[p+2]
    const nx=n[p],ny=n[p+1],nz=n[p+2]
    let blocked=0
    // Horizon angles relative to the local tangent plane. All distances
    // are measured after displacement because grid spacing is non-uniform.
    for(let a=0;a<16;a+=2){
      const u=directions[a],v=directions[a+1]
      let highest=0
      for(let s=1;s<=32;s*=2){
        const b=i+u*s,c=j+v*s
        if(b<0||b>=cols||c<0||c>=rows)break
        const m=3*(b+c*cols)
        const dx=xyz[m]-x,dy=xyz[m+1]-y,dz=xyz[m+2]-z
        const gap=nx*dx+ny*dy+nz*dz-.004
        if(gap<=0)continue
        const d2=dx*dx+dy*dy+dz*dz
        highest=Math.max(highest,gap/(Math.sqrt(d2)+.25*d2))
      }
      blocked+=highest
    }
    field[k*2]=1-Math.min(.68,blocked*.216)

    // The sun is in the +X/+Z quadrant. Track its ray between consecutive
    // rows by interpolating both heights in Z, then soften the horizon.
    let row=j,visibility=1
    for(let a=0;a<sunSteps.length;a++){
      const col=i+sunSteps[a]
      if(col>=cols)break
      const dx=xyz[col*3]-x
      if(dx>6)break
      const rz=z+dx*skew
      while(row+1<rows&&xyz[(row+1)*cols*3+2]<rz)row++
      if(row+1>=rows)break
      const m=(col+row*cols)*3,r=m+cols*3
      const w=(rz-xyz[m+2])/(xyz[r+2]-xyz[m+2])
      const h=xyz[m+1]+w*(xyz[r+1]-xyz[m+1])
      const clearance=y+slope*dx-h+.008
      visibility=Math.min(visibility,.5+clearance/(.018+.305*dx))
      if(visibility<=0){visibility=0;break}
    }
    field[k*2+1]=visibility*visibility*(3-2*visibility)
  }
  geometry.setAttribute('terrain',new T.Float32BufferAttribute(field,2))
  return geometry
}
