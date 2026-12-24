// Reflection, transmission and the inclusion are evaluated in the solid's local
// coordinates. World-space light stays fixed as the object turns.
export const vertex=`
  attribute vec3 faceN,stress;
  varying vec3 wall,nrm,pos,eye,wear;
  varying vec2 posterPlane;
  void main(){
    pos=position;
    nrm=normal;wall=faceN;wear=stress;
    vec4 wp=modelMatrix*vec4(position,1.);
    eye=(cameraPosition-wp.xyz)*mat3(modelMatrix);
    vec4 eyeSpace=viewMatrix*wp;
    // The still artwork sits on a separate, flat display plane. Only
    // the ice around the image turns and refracts the environment.
    vec4 centre=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);
    posterPlane=(eyeSpace.xy/eyeSpace.z)*centre.z-centre.xy;
    gl_Position=projectionMatrix*eyeSpace;
  }
`
export const fragment=`
  uniform mat4 modelMatrix;
  uniform vec4 walls[22];
  uniform vec3 crop,extent;
  uniform sampler2D image,rime,snow,frost,cracks,peaks;
  uniform float seed,opacity,reveal,poster;
  varying vec3 wall,nrm,pos,eye,wear;
  varying vec2 posterPlane;
  float sq(float x){return x*x;}
  float sat(float x){return clamp(x,0.,1.);}
  float hash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float air(vec2 uv,float layer){
    vec2 grid=floor(uv),g=fract(uv);
    float v=hash(grid+layer);
    vec2 delta=g-.19-.62*vec2(hash(grid+4.3),hash(grid+9.21));
    float r=.022+.075*pow(v,5.);
    float px=clamp(length(fwidth(uv))*.49,.012,.23);
    float ring=1.-smoothstep(.003,px+.021,abs(length(delta)-r));
    float glint=1.-smoothstep(.004,px+.02,length(delta-vec2(.66,.70)*r));
    return (ring*.28+glint*.81)*step(.67,v)*min(1.,r/(.48*px));
  }
  vec3 field(vec3 d,float detail){
    vec2 plane=vec2(.5+.446*d.x+.10*d.z,.525+.445*d.y);
    float mountain=texture2D(peaks,plane,detail).g-.697;
    float ridge=d.y+.14*d.x+.12*sin(3.2*d.z-1.37*d.x);
    float light=.46+.185*d.x+.105*d.y-.12*d.z+
      .18*smoothstep(-.13,.41,ridge)+mountain*.71;
    light+=.17*exp(-8.*abs(ridge-.18));
    light-=.21*smoothstep(.42,.93,-d.x-.22*d.z);
    float sun=pow(max(0.,dot(d,normalize(vec3(.81,.41,-.33)))),12.);
    float slit=pow(max(0.,dot(d,normalize(vec3(.74,.19,.62)))),24.);
    return vec3(.036,.064,.125)+vec3(.865,.866,.871)*light+
      vec3(1.,.939,.84)*(.47*sun+.64*slit);
  }
  // Exit distance and normal at the first boundary encountered inside the hull.
  vec4 traceHull(vec3 p,vec3 d){
    vec4 result=vec4(-wall,5.);
    for(int i=0;i<22;i++){
      vec4 pl=walls[i];
      float cosine=dot(d,pl.xyz);
      float delta=pl.w-dot(p,pl.xyz);
      float u=max(.001,delta)/max(.00001,cosine);
      if(u<result.w)result=vec4(pl.xyz,u);
    }
    return result;
  }
  void main(){
    vec3 E=normalize(eye),F=normalize(wall),G=normalize(nrm);
    vec3 geom=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 P=2.*pos/extent;
    // Project along the dominant plane, preserving detail on steep faces.
    vec3 W=abs(F);
    vec2 st=W.z>max(W.x,W.y)?pos.xy:W.x>W.y?pos.zy:pos.xz;
    vec2 warp=mat2(.76,-.65,.65,.76)*st+vec2(seed,.81);
    st+=seed;
    float a=texture2D(rime,st*.386).g-.674;
    float b=texture2D(frost,warp*.341).r-.655;
    float f=texture2D(frost,st*.48+a*.045).g-.655;
    float g=texture2D(rime,warp*.811).g-.674;
    float dust=texture2D(snow,st*.72).g-.843;
    float ridge=1.-smoothstep(.0,.116+abs(a)*.21,wear.y);
    float spall=sat(wear.x*(.97+2.3*f)+.085*ridge);
    float side=smoothstep(.08,.65,1.-abs(F.z));
    float frostiness=sat(.27+2.1*a+2.68*f+2.02*dust+.49*spall+.11*side+.145*ridge);
    float rind=smoothstep(.42,1.18,length(P.xy)+.27*b+.11*f);
    vec3 N=normalize(mix(F,G,.48+.31*spall));
    N=normalize(mix(N,geom,.09+.32*spall)+
      vec3(a,b,f)*(.121+.166*rind+.163*side)+
      vec3(g,f,dust)*(.12+frostiness*.32+spall*.21+ridge*.17));
    float nv=clamp(dot(N,E),.0,1.);
    vec3 reflected=normalize(mat3(modelMatrix)*reflect(-E,N));
    vec3 exterior=field(reflected,1.8+2.6*frostiness);
    vec3 ray=refract(-E,N,.76336);
    vec4 other=traceHull(pos*.977,ray);
    float lengthInIce=other.w;
    vec3 rear=pos+ray*lengthInIce;
    vec2 back=rear.xy+vec2(.36,-.51)*rear.z+seed;
    vec2 splinter=vec2(texture2D(frost,back*.39).r-.66,texture2D(rime,back*.53).g-.67);
    vec3 backN=normalize(other.xyz+vec3(splinter*.59,0.));
    float incidence=max(0.,dot(ray,backN));
    vec3 bounce=reflect(ray,backN);
    vec3 refracted=refract(ray,-backN,1.31);
    float pass=smoothstep(.608,.702,incidence);
    vec3 internal=field(mat3(modelMatrix)*bounce,3.1);
    vec3 skylight=field(mat3(modelMatrix)*refracted,3.5);
    vec3 under=mix(internal*.67,skylight,pass);
    vec3 transmit=exp(-vec3(.405,.35,.303)*lengthInIce);
    vec3 glass=transmit*under+vec3(.124,.176,.26)*(1.-transmit);
    glass+=vec3(.112,.119,.122)*(.48+.52*pass)+splinter.x*.169;
    // Project the embedded image onto a curved layer inside the solid; the
    // optical distance varies across each fracture and at the damaged edges.
    float toCore=clamp((pos.z-.114*P.x+.15*dot(P.xy,P.xy))/max(.21,-ray.z),0.,lengthInIce);
    vec3 core=pos+ray*mix(.49*lengthInIce,toCore,.73);
    float fog=texture2D(rime,(core.xy+.25*core.z)*.42+seed).g-.668;
    vec2 q=core.xy*vec2(.981,.954);
    float reflectedBeam=smoothstep(-.12,.88,reflect(-E,backN).y);
    glass+=vec3(.045,.047,.05)*reflectedBeam;
    float radial=length(q/vec2(1.24,1.64));
    float soft=smoothstep(.36,1.2,radial+.28*a+.14*ridge);
    float occlusion=smoothstep(.46,1.13,radial+.44*f+.59*fog+.16*ridge);
    float windowMask=(1.-occlusion)*smoothstep(.22,1.63,lengthInIce)*(.99-.59*spall);
    windowMask*=1.-.86*smoothstep(.045,.63,1.-abs(F.z));
    float milk=sat(.06+frostiness*.31+.28*soft+.58*spall+.23*ridge);
    q+=vec2(a+g,b+f)*(.044+.168*milk)+splinter*.059;
    vec2 art=mix(q,posterPlane,poster);
    vec2 uv=clamp(vec2(crop.x,.451+.045*poster)+art*crop.yz,.004,.996);
    windowMask=mix(windowMask,max(windowMask,.97*(1.-smoothstep(.55,.975,radial))*(1.-spall*.4)),poster);
    vec2 prism=(N.xy-ray.xy)*(.002+.007*milk)*(1.-poster);
    float scatter=(.40+milk*1.82+soft*.93)*(1.-.84*reveal)*(1.-.8*poster);
    vec3 album=vec3(texture2D(image,uv+prism,scatter).r,texture2D(image,uv,scatter).g,
                    texture2D(image,uv-prism,scatter).b);
    float Y=dot(album,vec3(.27,.63,.10));
    vec3 entry=mix(vec3(Y),album,mix(.32+.50*reveal,.89,poster));
    entry=entry*vec3(.797,.814,.815)+vec3(.038,.066,.123);
    entry+=.104*fog+.06*f;
    entry=mix(entry,album*vec3(.965,.97,1.)+vec3(.0,.012,.03),poster*.7);
    vec3 color=mix(glass,entry,windowMask*mix(.81-.19*milk+.162*reveal,.979,poster));
    float coat=.038+.91*pow(1.-nv,4.);
    float edge=smoothstep(.52,1.06,radial);
    float reflectivity=sat(coat+.055+.13*side+.074*edge+.062*ridge);
    color=mix(color,exterior,reflectivity*.83);
    // A mottled, light-scattering rind. Only small pieces of a rim catch light.
    vec3 sunDir=normalize(vec3(.92,.29,.36));
    float sun=sat(dot(mat3(modelMatrix)*N,sunDir));
    float bright=pow(max(0.,dot(reflected,normalize(vec3(.78,.39,.49)))),26.);
    float line=pow(max(0.,dot(reflected,normalize(vec3(-.91,.214,-.44)))),55.);
    float glint=pow(max(0.,dot(reflected,normalize(vec3(.77,.61,-.24)))),91.);
    float shine=bright*.37+line*.51+glint*.72;
    // Broad oblique light passes across the submerged inclusion, while a thin
    // moving reflection catches individual wet edges on its way past.
    float slit=exp(-sq(10.*(reflected.x-.43+.24*reflected.y)));
    float caustic=exp(-sq(3.05*(core.x-.53+.22*core.y+.75*E.x+.49*f+.53*g)));
    float occluded=exp(-sq(1.93*(core.x+.69+.33*core.y+.37*E.x)));
    color+=vec3(1.,.975,.94)*caustic*(.172+.145*frostiness)*(.3+.7*windowMask);
    color-=vec3(.132,.119,.09)*occluded*(.41+.59*windowMask);
    color+=vec3(.72,.817,.985)*slit*(.08+.16*pow(1.-nv,2.))*(.45+sat(reflected.y));
    float veil=milk*(.045+.098*edge+.11*spall);
    vec3 rimeTint=vec3(.49,.53,.622)+.186*sun+.11*bright;
    color=mix(color,rimeTint,veil);
    color+=vec3(.941,.944,1.)*(.225*dust+.43*g+.23*f)*(.074+.40*milk+.53*spall);
    color+=vec3(.998,.94,.846)*shine*(.35+frostiness*.48+spall*.14);
    float fault=texture2D(cracks,(pos.xy+ray.xy*.26)*.215+.5).r;
    float faultB=texture2D(cracks,(core.xy+vec2(f,b)*.14)*.22+.5).r;
    float bubble=air((st+.23*ray.xy)*12.3,2.);
    bubble+=air((core.xy+splinter*.096)*21.+seed,7.)*.64;
    color+=vec3(.895,.932,.993)*((fault*.28+faultB*.19)*(.17+spall+.46*ridge)+
             bubble*(.06+.32*milk+.083*ridge));
    color+=vec3(.09,.082,.067)*ridge*(sun+.11)*(frostiness+.1);
    color=mix(color,vec3(.937,.952,.98),smoothstep(.888,1.17,color.g)*.83);
    // Preserve the moon and the blade against the bright ice rim.
    vec3 printDetail=album*vec3(.97,.985,1.)-.20*album*(1.-album);
    color=mix(color,printDetail,poster*windowMask*(.19+.35*smoothstep(.64,.97,color.g)));
    // Sample the moon in the bundled print's UV space. Its upper arc
    // ends above the hairline; neither pose nor camera changes move it.
    float moon=smoothstep(.81,.88,uv.y)*smoothstep(.62,.92,Y);
    vec3 blossom=vec3(1.08*color.r+.18*(color.b-color.g)+.088,
      .89*color.g+.035,.67*color.b+.25*color.g+.046*color.r+.023);
    color=mix(color,blossom,poster*windowMask*moon);
    float alpha=1.-(.082+.196*edge+.172*spall)*(.55+.45*pass);
    // Small ripples alternately catch the silver glint or disappear into the
    // environment. Preserve a few clean patches between grainy fracture zones.
    float grain=hash(floor(st*398.))-.5;
    float pitting=smoothstep(.12,.61,frostiness+.19*rind+.18*spall);
    float sheen=smoothstep(.022,.071,abs(f)+.29*abs(dust)+.21*abs(g));
    float speckle=pitting*sheen*(.11+.66*spall+.29*edge);
    color+=grain*(.015+.184*speckle);
    float wet=pow(max(0.,dot(reflected,normalize(vec3(.61,.11,.72)))),80.);
    color+=vec3(.825,.938,1.)*wet*(.078+.44*speckle);
    vec3 cool=vec3(.072,.064,.039)*smoothstep(.0,.98,edge)*(.39+.61*side);
    color-=cool*(.78+.22*pass);
    color=mix(color,vec3(dot(color,vec3(.24,.68,.08))),.12);
    gl_FragColor=vec4(color,opacity*alpha);
  }`
