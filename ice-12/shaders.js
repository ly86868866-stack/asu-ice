export const vertex=`
attribute float border; varying vec3 fixedNormal; varying float edge; varying vec3 w,n,p;
varying vec4 ls;
uniform mat4 lproj;
void main(){
  fixedNormal=normal; edge=border; vec4 pos=modelMatrix*vec4(position,1.);
  w=pos.xyz; n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);p=position;
  ls=lproj*pos;
  gl_Position=projectionMatrix*viewMatrix*pos;
}
`
const shared=`
uniform sampler2D rime,frost,snow,peaks,shadows;varying float edge;
uniform float time,open,wire,wind,gust,aspect,archLight;
float air(vec2 uv){
  vec2 drift=vec2(wind*.041,time*.0034);
  vec2 flow=uv+drift;
  float eddy=texture2D(rime,flow*vec2(.48,.42),4.85).g-.675;
  flow.y+=eddy*.65+.013*sin(time*.35+uv.x*5.);
  float f=texture2D(rime,flow,3.95).g-.675;
  float g=texture2D(snow,flow*1.95+drift*.64,2.7).g-.85;
  return smoothstep(-.048,.069,eddy*.79+f+.41*g);
}
uniform vec3 sun;
varying vec3 w,n,p;
// The distant landscape is also seen through the fine gaps in the far
// wall. Integrate the same scattered light along those longer sight lines.
float throughSnow(float luminance){
  vec3 view=w-cameraPosition;
  vec3 ray=normalize(view),c=vec3(0.,1.82,0.)-cameraPosition;
  float axial=dot(ray,c),radius=length(c-ray*axial);
  float density=(1.-smoothstep(.98,1.64,radius))*smoothstep(.76,1.75,length(view)-axial);
  return mix(luminance,.91,density*smoothstep(.028,.73,open));
}
varying vec4 ls;
// Continuous quadratic weights on the light's texel lattice. Filter the
// depth comparison and the scattering length, never the raw depths.
vec2 sunPath(float bias){
  vec3 q=ls.xyz/ls.w*.5+.5;
  vec2 pixel=q.xy*1536.;
  vec2 centre=floor(pixel)+.5;
  vec2 f=pixel-centre;
  vec2 sum=vec2(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 delta=vec2(float(i),float(j));
    vec2 d=abs(delta-f);
    vec2 u=max(vec2(0.),1.5-d);
    vec2 k=mix(.75-d*d,.5*u*u,step(.5,d));
    float z=texture2D(shadows,(centre+delta)/1536.).r-q.z;
    sum+=k.x*k.y*vec2(smoothstep(-.00058,.00058,z+bias),exp(-max(0.,-z*31.9-.006)*4.6));
  }
  return sum;
}
vec3 perturb(vec3 norm,float h,float gain){
  vec3 dx=dFdx(w), dy=dFdy(w);
  vec3 rx=cross(dy,norm),ry=cross(norm,dx);
  float dt=dot(dx,rx);
  vec3 d=dFdx(h)*rx+dFdy(h)*ry;
  return normalize(norm*max(abs(dt),.00000001)-sign(dt)*gain*d);
}
`
export const ice=shared+`
uniform vec3 home,aperture,leak;
uniform mat4 modelMatrix;
uniform float id,portal,ignite;
varying vec3 fixedNormal;
float surf(vec3 t,vec3 wt){
  return texture2D(rime,t.xy,.46).g*wt.z+texture2D(rime,t.yz,.46).g*wt.x+texture2D(rime,t.xz,.46).g*wt.y;
}
// Sample at fixed distances on the ice. This keeps the grain attached
// through motion and avoids differentiating subpixel flecks on screen.
vec2 frostSlope(vec2 u){
  vec2 e=vec2(.00285,0.);
  return vec2(texture2D(rime,u+e.xy,1.16).g-texture2D(rime,u-e.xy,1.16).g,
              texture2D(rime,u+e.yx,1.16).g-texture2D(rime,u-e.yx,1.16).g);

}
void main(){
  vec3 N=normalize(n),V=normalize(cameraPosition-w),rest=p+home;
  vec3 local=normalize(fixedNormal);
  vec3 outward=normalize(vec3(rest.x,max(0.,rest.y-1.744)*1.46,rest.z));
  vec3 tunnel=normalize(vec3(rest.x,max(.01,rest.y-1.15),.018));
  float axial=dot(local,mix(outward,tunnel,portal));
  float front=portal*smoothstep(.63,.98,local.z);
  float face=max(front,smoothstep(.67,.98,axial));
  float inside=1.-smoothstep(-.97,-.35,axial);
  float side=clamp(1.-face-inside,0.,1.);
  float cut=1.-smoothstep(.017,.125,edge);
  vec3 wt=pow(abs(local),vec3(4.));wt/=max(.001,wt.x+wt.y+wt.z);
  // Frost lives in the brick's own coordinates. Larger clumps and the
  // fine granular rind respond at different scales to grazing illumination.
  vec3 q=p+vec3(id*17.37,id*3.14,id*13.64);
  vec2 uv=vec2(.72*p.x+.69*p.z,p.y+.26*p.z-.17*p.x)+id*15.87;
  float f=texture2D(frost,uv*.43).g-.655;
  float fine=texture2D(frost,uv*1.26).g-.655;
  float crust=surf(q*.173,wt)-.675;
  float pit=surf(q*.436,wt)-.675;
  float salt=surf(q*1.17,wt)-.675;
  float line=texture2D(snow,uv*vec2(.257,.173)).g-.854;
  vec2 xy=frostSlope(q.xy*.173),yz=frostSlope(q.yz*.173),xz=frostSlope(q.xz*.173);
  vec3 slope=mat3(modelMatrix)*(wt.z*vec3(xy,0.)+wt.x*vec3(0.,yz)+wt.y*vec3(xz.x,0.,xz.y));
  vec3 b=normalize(N-1.61*(slope-N*dot(N,slope)));
  vec3 L=normalize(sun),H=normalize(L+V);
  float nv=clamp(dot(N,V),0.,1.);
  float nl=dot(N,L);
  float graz=pow(1.-nv,2.45);
  float right=dot(N,vec3(.757,0.,.653));
  float turned=smoothstep(-.11,.92,right);
  vec2 sunlight=sunPath(.00084+.00106*(1.-max(0.,nl)));
  float sh=sunlight.x;
  float diffuse=clamp(dot(b,L)*.857+.143,0.,1.);
  float wrap=clamp(nl*.65+.35,0.,1.);
  float elevation=smoothstep(.04,3.3,rest.y);
  float wall=mix(.204,.296,elevation)+.031*N.y+.029*(id-.5);
  float rimSide=smoothstep(.02,.9,rest.x);
  float pearl=pow(max(0.,dot(N,H)),9.);
  float spec=pow(max(0.,dot(b,H)),17.);
  float incident=(.213*diffuse+.135*wrap+.089*pearl+.042*spec)*(.24+.76*sh);
  float glancing=turned*(.122+.193*graz)*(.39+.61*sh);
  float val=wall+incident+glancing+.024*graz;
  float carve=.409*crust+.243*pit+.13*salt+.136*f+.043*fine+.191*line;
  val+=carve*(.553+.52*diffuse+.22*elevation+.103*front);
  // Sunlight diffusing through a shallow bevel can reach the adjacent dark
  // face. The light's first surface supplies the length inside the snow.
  float transmit=sunlight.y*(1.-smoothstep(-.22,.24,nl));
  float thin=smoothstep(.014,.94,cut)*(.45+.55*graz);
  float silver=(.031+.162*turned)*thin*transmit;
  float core=smoothstep(.02,.92,ignite);
  // Opposite edges of one brick do not see the same opening.
  float access=clamp(dot(N,leak),-.75,.95);
  float lit=clamp(.53*core+.31*open+.39*access,0.,1.);
  float base=smoothstep(.0,.24,w.y);
  float mouth=smoothstep(1.61,3.09,w.z);
  // Indirect light from the snow apron falls off towards the back wall.
  float flank=smoothstep(.06,.96,right)*smoothstep(-.26,.93,rest.x);
  float daylight=(.077+.108*flank)*smoothstep(.36,1.7,rest.y);
  val+=flank*(.046+daylight)*(.52+.48*sh);
  val+=portal*front*(.097+.073*rimSide+.037*elevation);
  val-=portal*(.013+.086*(1.-mouth))*(1.-front);
  val-=.046*(1.-smoothstep(.0,1.08,w.y));
  val-=.021*side+.042*cut*(1.-lit);
  val+=silver+.045*core+.025*lit*(.32+.68*elevation);
  val+=.013*lit*cut+.027*core*graz;
  val*=.65+.35*base;
  val=min(val,.693)+.292*(1.-exp(-max(0.,val-.693)/.292));
  // Light is scattered by the inner faces themselves. The roof and the
  // snow floor absorb light at different rates, and the recess of each
  // block loses contrast in proportion to the opening in front of it.
  vec3 toSky=mix(vec3(.53,2.12,.16),aperture,.36)-w;
  float through=smoothstep(-.52,.7,dot(N,normalize(toSky)));
  float depth=1.-smoothstep(1.54,2.05,length(vec3(rest.x,max(0.,rest.y-1.818)/.863,rest.z)));
  float altitude=smoothstep(.08,1.81,rest.y);
  float well=.59+.41*exp(-.44*dot(toSky,toSky));
  float reflectance=.36+.25*through+.14*altitude+.24*well;
  float source=.58*open+.42*core;
  float internal=.52+.47*reflectance+.22*carve+.035*(id-.5);
  internal-=.126*(1.-altitude)+.067*(1.-through);
  internal+=.053*cut;
  float back=inside*(.29+.70*smoothstep(.01,.79,open))*(.58+.42*through);
  float bounce=side*(.17+.97*lit)*(.40+.58*through+.31*depth);
  float transmission=clamp((back+bounce)*(.34+.66*smoothstep(.04,1.25,rest.y)),0.,1.);
  transmission*=mix(1.,.06+.25*archLight,portal);
  val=mix(val,internal*(.83+.17*source),transmission);
  // A ray reaching the far half of the shell has crossed a column of
  // suspended snow. Scatter light progressively through that column,
  // independent of the rear brick normal at the deep joints.
  vec3 eyeRay=normalize(cameraPosition-vec3(.0,1.74,.0));
  float behind=dot(vec3(0.,1.74,0.)-w,eyeRay);
  float rear=smoothstep(-.03,1.06,behind)*(1.-portal);
  float depthLight=smoothstep(.03,.805,open);
  float veil=rear*(.34+.64*smoothstep(.025,.56,open))*(.57+.43*altitude);
  float lateral=dot(w-aperture,vec3(.757,0.,.653));
  float lobe=exp(-.87*lateral*lateral-.58*pow(abs(w.y-aperture.y),2.));
  float gradient=smoothstep(-1.42,1.19,dot(w,vec3(.757,0.,.653)));
  float skyFill=.632+.091*well+.094*gradient+.165*lobe+.098*cut+.145*carve-.198*(1.-altitude);
  val=mix(val,skyFill*(.817+.183*depthLight),veil);
  transmission=max(veil,transmission);
  float frostLine=(.35*core+.65*lit)*(1.-portal)*(.39+.61*through)*(.34+.66*altitude);
  val+=frostLine*(.128*cut+.089*graz+.086*side);
  val+=.046*core*(1.-portal);
  val+=.099*max(0.,access)*cut*(1.-front)*(.3+.7*altitude);
  val+=.103*archLight*portal*through*(1.-front)*(.27+.73*cut);
  // The inner lip has no direct view of the sun, but receives scattered
  // skylight, strongest at the open end and the exposed outer corner.
  float lip=portal*smoothstep(.61,.986,mouth)*smoothstep(-.64,.47,rest.x);
  float arc=length(vec2(rest.x,max(0.,rest.y-1.18)));
  float radius=.569;
  float innerEdge=exp(-abs(arc-radius)*31.);
  float outerEdge=exp(-abs(arc-.991)*20.);
  // Light grazes the frost around the entrance, following the bent surface,
  // then diffuses into the wall along the tunnel. The aperture itself stays dark.
  float rim=innerEdge*(.189+.407*front)+outerEdge*(.15+.234*front);
  float scatter=lip*(.074+rim)*(.6+.4*base)*(.79+.21*archLight);
  val=mix(val,.972,min(.9,scatter));
  float throughWall=smoothstep(-.86,.83,rest.x)*portal*inside*mouth*base;
  val+=.045*throughWall;
  float bevel=1.-smoothstep(.009,.085,edge);
  val+=.73*bevel*lip*(.203+.085*archLight)*(.66+.32*inside);
  val+=portal*inside*.05*mouth*base;
  val+=.14*lip*front*innerEdge;
  float litSide=max(lip*.87,flank);
  val+=.088*litSide*(.44*graz+.56*bevel)*(.48+.52*sh);
  val+=.043*flank*core;
  val+=.019*lit*(graz+.19);
  val=min(val,.83)+.154*(1.-exp(-max(val-.83,0.)/.154));
  // A fine contour resolves into the physical bevel as the camera descends.
  float seam=1.-smoothstep(.021,.021+max(.016,1.3*fwidth(edge)),edge);
  val=mix(val,.972,wire*(.08+.92*seam));
  float blue=.011*val+.039*transmission+.011*lit*graz+.014*lip;
  gl_FragColor=vec4(val-blue,val,val+blue,1.);
}`
export const snowSurface=vertex.replace('attribute float border;', 'attribute float border; attribute vec2 terrain; varying vec2 visibility;')
    .replace('fixedNormal=normal;', 'visibility=terrain; fixedNormal=normal;')
export const ground=shared+`
uniform float stone;
varying vec2 visibility;
float penumbra(){
  vec3 q=ls.xyz/ls.w*.5+.5;
  float extent=max(abs(q.x-.5),abs(q.y-.5));
  if(extent>.495)return 1.;
  // Estimate the gap to the nearest blocker. A planted brick gets a tight
  // shadow, whereas a brick floating above the roof casts a soft one.
  mat2 spiral=mat2(-.73736,.67549,-.67549,-.73736);
  vec2 dir=vec2(.897,.441);
  float gap=0.;
  for(int i=0;i<6;i++){
    float depth=texture2D(shadows,q.xy+dir*.0072).r;
    gap+=max(0.,q.z-depth-.0008);
    dir=spiral*dir;
  }
  float spread=.0016+min(.030,gap*.081);
  float shade=0.;
  for(int i=0;i<16;i++){
    vec2 uv=q.xy+dir*sqrt(float(i)+.36)*.25*spread;
    float sampleZ=texture2D(shadows,uv).r;
    shade+=smoothstep(-.0019,.00052,sampleZ-q.z+.00088);
    dir=spiral*dir;
  }
  return mix(shade/16.,1.,smoothstep(.43,.494,extent));
}
void main(){
  vec2 uv=w.xz;
  vec2 valley=vec2(.757*uv.x+.653*uv.y,.757*uv.y-.653*uv.x);
  float x=valley.x,z=valley.y;
  float dist=length(uv);
  float d=length(cameraPosition-w)-length(cameraPosition)+11.5;
  vec3 V=normalize(cameraPosition-w),N=normalize(n),L=normalize(sun);
  vec2 vis=mix(visibility,vec2(1.),stone);
  vec2 path=vec2(abs(uv.x)-.8,uv.y-clamp(uv.y,1.66,3.148));
  float jamb=length(path);
  float footprint=min(dist-2.03,jamb-.191);
  float apron=smoothstep(.05,2.35,footprint);
  float bank=smoothstep(2.,5.17,z);
  float erosion=texture2D(rime,uv*.092).g-.675;
  float dust=texture2D(snow,uv*.111).g-.854;
  vec2 flow=vec2(x+.28*z,z-.15*x);
  float ripples=texture2D(rime,flow*vec2(.089,.217)+.069*erosion,.48).g-.675;
  float scour=texture2D(snow,flow*vec2(.114,.32)+ripples*.049).g-.855;
  float powder=texture2D(rime,uv*.381).g-.675;
  float quartz=texture2D(frost,flow*.747).g-.65;
  float ridges=.99*erosion+.81*dust+.74*ripples+.54*scour+.34*powder+.15*quartz;
  // Low-frequency wind ridges carry the normal, finer crystals affect
  // only albedo. The tiny exposed rocks retain their geometric normals.
  vec2 e=vec2(.021,0.);
  vec2 slope=vec2(texture2D(rime,(uv+e.xy)*.092,.83).g-texture2D(rime,(uv-e.xy)*.092,.83).g,
                  texture2D(rime,(uv+e.yx)*.092,.83).g-texture2D(rime,(uv-e.yx)*.092,.83).g);
  vec3 norm=normalize(N-vec3(slope.x,0.,slope.y)*(.8+1.54*apron+.58*bank)*(1.-stone));
  float lit=vis.y;
  if(dist<8.1)lit*=penumbra();
  float ndl=max(0.,dot(norm,L));
  float key=clamp(.144+.69*ndl+.17*dot(N,L),0.,1.);
  float glitter=(1.-stone)*pow(max(0.,dot(normalize(V+L),norm)),23.);
  float towardSky=smoothstep(-3.85,4.45,x-.28*z);
  float contact=smoothstep(-.021,.164,footprint);
  float shade=smoothstep(-.18,.837,footprint);
  float ambient=(.341+.048*N.y+.124*towardSky)*(.18+.82*vis.x);
  // Broad right-hand spill follows the relief and gets occluded by the
  // arch, the lower courses and the snowbanks. It moves with their shadows.
  float trough=exp(-.247*pow(abs(z+.478*x-1.74),2.));
  float spill=towardSky*trough;
  float basin=smoothstep(-1.07,2.68,x)*trough*(1.-bank);
  float exposure=(.81+.19*gust)*(.817+.32*archLight);
  float sunlit=lit*(.282*key+.034*glitter+.139*spill+.129*basin*exposure);
  float bounce=(.081*spill+.022*towardSky)*(1.-bank)*vis.x;
  float v=ambient+sunlit+bounce;
  v-=.058*bank+.048*stone;
  v-=.062*(1.-towardSky)*smoothstep(1.,4.,z)*(1.-smoothstep(6.,10.,z));
  v+=.064*bank*max(0.,dot(N,L));
  float lip=smoothstep(.095,.53,w.y)*smoothstep(.8,3.3,z);
  v+=.104*lip*lit*smoothstep(.19,.64,dot(N,L));
  v-=.052*lip*(1.-smoothstep(.06,.45,dot(N,L)));
  v-=.079*basin*smoothstep(.13,.63,w.y);
  v+=(ridges*(.233+.194*apron+.138*bank)+.106*erosion+.031*quartz)*(1.-.61*stone);
  v-=.074*(1.-shade);
  v*=.68+.32*contact;
  v*=.733+.267*shade;
  // Light escaping from joint openings grazes the snow near the wall.
  float edgeLight=exp(-max(footprint,0.)*2.45)*contact;
  v+=edgeLight*(.064*open+.138*archLight*smoothstep(1.41,2.9,uv.y));
  v+=.103*exp(-max(0.,jamb-.214)*2.66)*contact*basin*(.53+.47*lit);
  float spindrift=air(vec2(x*.076,z*.34+.14*w.y));
  v=mix(v,.865,(.011+.055*gust)*spindrift*smoothstep(2.16,4.42,dist));
  float fog=smoothstep(12.4,20.,d);
  v=mix(v,.563+.161*smoothstep(-5.,6.,x),fog*.69);
  v=min(v,.784)+.203*(1.-exp(-max(0.,v-.784)/.203));
  v+=.173*(powder+erosion)*smoothstep(.743,.946,v);
  v=mix(v,.697,wire*(.78+.147*(1.-apron)));

  gl_FragColor=vec4(vec3(throughSnow(v)),1.-smoothstep(14.7,19.9,d));
}`
export const mountain=shared+`
void main(){
  vec2 atlas=mat2(.757,.653,.653,-.757)*w.xz;
  float h=atlas.x,d=atlas.y,y=w.y;
  float sunward=smoothstep(-7.,8.,h);
  float farBank=smoothstep(29.,42.,d);
  float nearBank=1.-smoothstep(7.,17.,d);
  vec3 normal=normalize(n);
  vec2 uv=vec2(.079*h,.084*d+.027*y);
  float erode=texture2D(rime,uv*.65,.37).g-.676;
  float f=texture2D(rime,uv*vec2(1.97,1.13)+.022*erode,.26).g-.676;
  float ice=texture2D(snow,uv*.62,.24).g-.852;
  float r=erode+.56*f+.91*ice;
  vec3 N=perturb(normal,r,.055);
  float key=dot(N,normalize(vec3(.828,.345,.442)));
  float tilt=dot(normal,normalize(vec3(.92,.14,.40)));
  float rock=smoothstep(.02,.68,1.-normal.y);
  float val=.404+.092*sunward+.132*key+.134*tilt+.459*r-.048*rock;
  float high=smoothstep(3.55,7.4,y);
  float sweep=air(vec2(h*.047,y*.27+d*.021));
  float fog=.16+.166*sunward+.264*farBank+.195*(1.-high);
  float settling=exp(-.221*pow(abs(y-2.27+.069*h),2.));
  fog+=(.117+.087*sunward)*settling;
  fog+=sweep*(.061+.149*gust)*(.42+.58*settling);
  float depth=mix(.676,.828,sunward)+.035*farBank;
  float right=smoothstep(-1.,7.,h);
  fog+=.156*right*(1.-nearBank);
  fog-=.147*nearBank;
  val-=.031*nearBank;
  val=mix(val,depth,clamp(fog,.08,.914));
  val-=.018*nearBank*(1.-sunward);
  val=mix(val,.693,wire*.854);
  gl_FragColor=vec4(vec3(throughSnow(val)),1.);
}`
export const powder=shared+`
void main(){
  vec2 coord=mat2(.757,.653,.653,-.757)*w.xz;
  float farSheet=smoothstep(6.,10.,coord.y);
  float altitude=(w.y-.84-1.98*farSheet)/(1.12+1.23*farSheet);
  float x=coord.x+.023*time;
  float field=x*.054+wind*(.068-.022*farSheet);
  float roll=.14*sin(7.*field+time*.16)+.09*sin(1.09*x+.21*time);
  float y=altitude+roll-.061*x;
  float billow=air(vec2(field*.86,y*.29+.07*time));
  float wave=texture2D(snow,vec2(.53*field,y*.53+billow*.054),2.6).g-.85;
  float density=(.32+.63*billow+1.21*wave);
  float soft=1.-smoothstep(.34,.97,abs(altitude));
  float suspended=exp(-4.9*y*y)*(.073+.195*gust);
  float loose=exp(-42.*pow(abs(y+.18-.15*billow),2.))*(.073+.28*gust);
  gl_FragColor=vec4(.878,.907,.961,soft*density*(suspended+loose));
}`
export const sky=shared+`
void main(){
  vec3 eye=normalize(w-cameraPosition);
  float a=atan(eye.x,-eye.z)-.712;
  float h=asin(eye.y);
  float spread=.116+.11*smoothstep(.55,1.79,aspect);
  float sun=smoothstep(-spread,spread*1.24,a+h*.125);
  float cloud=sin(a*9.-wind*.18+sin(h*10.+time*.045));
  float sky=.593+.248*sun+.025*smoothstep(-.12,.21,h);
  sky+=.005*cloud;
  float rim=texture2D(peaks,vec2(.52+a*.45,.45+h*.79),1.67).g-.72;
  float cap=1.-smoothstep(-.17,.024,h);
  sky=mix(sky,.579+.16*sun+.39*rim,cap);
  gl_FragColor=vec4(vec3(throughSnow(sky)),1.);
}`
export const flat=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const blur=`
varying vec2 v;
uniform sampler2D tex;
uniform vec2 stepUV,pixel;
uniform bool extract;
vec3 fetchLight(vec2 st){
  if(!extract)return texture2D(tex,st).rgb;
  // Four bilinear samples cover a 4x4 source footprint. Narrow seams
  // contribute proportionally as they cross adjacent pixels.
  vec3 c=.25*(texture2D(tex,st+pixel).rgb+texture2D(tex,st-pixel).rgb+
              texture2D(tex,st+vec2(pixel.x,-pixel.y)).rgb+
              texture2D(tex,st+vec2(-pixel.x,pixel.y)).rgb);
  return c*smoothstep(.689,.984,dot(c,vec3(.34,.51,.15)));
}
void main(){
  vec3 x=fetchLight(v)*.227;
  x+=(fetchLight(v+stepUV*1.38)+fetchLight(v-stepUV*1.38))*.3162;
  x+=(fetchLight(v+stepUV*3.23)+fetchLight(v-stepUV*3.23))*.0703;
  gl_FragColor=vec4(x,1.);
}
`
export const combine=`
varying vec2 v;
uniform sampler2D tex,nextTex,bloom,rime,snow;
uniform float strength,transition,rise,motion,aspect,passage,pullback;
float rand(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711,.005838))));}
vec3 cold(vec3 c){
  float Y=dot(c,vec3(.24,.66,.10));
  vec3 chroma=c-vec3(Y);
  Y=clamp((Y-.50)*1.045+.483,0.,1.);
  vec3 low=vec3(.005,.030,.101);
  vec3 ice=Y*vec3(.975,.997,1.028)+low*(1.-Y)+.74*chroma;
  ice=mix(ice,vec3(.91,.957,.985),smoothstep(.881,1.05,Y)*.86);
  float haze=smoothstep(.37,.94,v.x)*smoothstep(.26,.79,v.y);
  return mix(ice,vec3(.922,.942,.982),.083*haze*smoothstep(.18,.74,Y));
}
vec3 light(vec3 c,vec3 glow){
  return c+glow*(vec3(1.)-.72*c);
}
// Look through the optical centre. At incidence the rim breaks into a
// fan of dispersed rays while the inclusion stays legible in the middle.
vec3 crossLens(float p,float grain,vec3 glow){
  vec2 ray=v-.5;
  vec2 q=ray*vec2(aspect,1.);
  float rad=length(q)*max(1.,.798/aspect);
  float edge=smoothstep(.034,.54,rad);
  float build=smoothstep(.018,.474,p);
  float speed=build*(1.-smoothstep(.56,.727,p));
  float crack=smoothstep(.19,.51,p);
  vec2 uv=q*vec2(.683,.873)*(1.-.26*p)+vec2(.49,.67);
  vec2 rind=vec2(texture2D(rime,uv,1.25).g,texture2D(rime,uv.yx*1.96+.192,1.).r)-.664;
  float fleck=rand(floor(uv*163.))-.5;
  vec2 shiver=vec2(grain,rand(gl_FragCoord.yx)-.5);
  float lens=speed*(.053+.947*edge);
  vec2 glint=ray*(.315+.57*rind.x+.096*fleck)*lens;
  vec2 sampleAt=v+crack*(rind*(.023+.12*edge)+shiver*.006*edge);
  vec3 sum=vec3(0.),weights=vec3(0.);
  for(int i=0;i<11;i++){
    float h=(float(i)+.5+.97*grain)/11.;
    vec3 w=max(vec3(.0),1.-abs(vec3(.215,.50,.785)-h)*2.04);
    sum+=texture2D(nextTex,sampleAt+(h-.651)*glint).rgb*w;
    weights+=w;
  }
  vec3 c=light(sum/weights,glow*(1.-.82*crack));
  c+=lens*(.041+.067*grain+.10*rind.x);
  // Refraction decays continuously as the eye passes the front surface.
  float inside=smoothstep(.403,.586,p+.069*clamp(rind.y,-.4,.4)*crack);
  if(p<=.356)return c;
  vec2 after=v+(1.-inside)*crack*(.124*rind+.009*shiver);
  vec3 chamber=texture2D(tex,after).rgb;
  return mix(c,chamber,inside);
}
// Exiting the inclusion: light penetrates the close ice first, then the
// centre resolves while the rim still scatters along the receding rays.
vec3 leaveGlass(float x,float grain,vec3 glow){
  vec2 ray=v-.5;
  vec2 fit=vec2(aspect,1.)*max(1.,.798/aspect);
  vec2 q=ray*fit;
  float radius=length(q);
  float rim=smoothstep(.083,.405,radius);
  float pass=smoothstep(0.,.125,x);
  float rough=pass*(1.-smoothstep(.153,.452,x));
  float rush=pass*(1.-smoothstep(.182,.846,x));
  vec2 uv=q*vec2(.61,.84)*(.56+1.58*x)+vec2(.407,.659);
  vec2 frost=vec2(texture2D(rime,uv,1.72).g,texture2D(rime,uv.yx*1.57+.163,1.56).g)-.669;
  vec2 facets=vec2(texture2D(snow,uv*.72,1.).r,texture2D(snow,vec2(-uv.y,uv.x)*.91,1.).r)-.842;
  frost=frost*.68+facets*.61;
  vec2 grit=vec2(grain,rand(gl_FragCoord.yx)-.5);
  float lens=rush*(.046+.954*rim);
  vec2 shift=frost*rough*(.061+.131*rim);
  vec2 st=v+(shift+grit*(.0016*rough+.007*lens))/fit;
  vec2 spread=ray*lens*(.248+.42*frost.r+.14*grain);
  vec3 col=vec3(0.),wt=vec3(0.);
  for(int i=0;i<11;i++){
    float f=(float(i)+.5+.96*grain)/11.;
    vec3 w=max(vec3(.0),1.-abs(vec3(.216,.50,.784)-f)*2.15);
    col+=w*texture2D(nextTex,st+(f-.438)*spread).rgb;
    wt+=w;
  }
  col=light(col/wt,glow*(1.-.66*rush));
  col+=lens*(.021+.067*grain+.071*frost.y);
  col+=rough*(.059*facets.y+.026*frost.x);
  if(x>=.37)return col;
  // Let the ambient light arrive around the silhouette first. The
  // inclusion stays centred while the two projections meet in scale.
  float lightAt=x+pass*(.029*rim+.075*clamp(frost.x,-.43,.43));
  float through=smoothstep(.005,.287,lightAt-.039*(1.-rim)*pass);
  vec2 insideUV=v+(shift*.78+.007*rough*grit)/fit;
  vec3 room=texture2D(tex,insideUV).rgb;
  return mix(room,col,through);
}
void main(){
  float k=transition;
  vec3 glow=texture2D(bloom,v).rgb*strength;
  float grain=rand(gl_FragCoord.xy)-.5;
  vec3 c;
  if(pullback>=0.){
    c=leaveGlass(pullback,grain,glow);
  }else if(passage>=.621){
    c=texture2D(tex,v).rgb;
  }else if(passage>0.){
    c=crossLens(passage,grain,glow);
  }else if(k<=0.){
    c=cold(light(texture2D(tex,v).rgb,glow));
  }else if(k>=1.){
    c=light(texture2D(nextTex,v).rgb,glow);
  }else{
    // The near snow loses focus first, then the ridge and finally the roof.
    vec2 p=v-vec2(.5,.503+rise);
    vec2 q=vec2(p.x*aspect,p.y);
    float radius=length(q*vec2(1.,.86));
    vec2 st=q*vec2(.73,.43)+vec2(.67,.37+k*.127);
    vec2 frost=vec2(texture2D(rime,st,2.).g,texture2D(rime,st*2.69+.33,1.).g)-.674;
    float column=rand(vec2(floor(q.x*290.),7.))-.5;
    float chips=rand(floor(q*vec2(135.,95.)))-.5;
    float curve=min(.09,.47*q.x*q.x);
    float front=-.138+.813*k+.64*k*k+curve;
    float edge=front-v.y;
    float band=1.-smoothstep(.015,.255,abs(edge));
    float mixIn=smoothstep(.01,.39,k);
    float veil=smoothstep(-.217,.159,edge+mixIn*(.221*frost.x+.085*frost.y+.017*chips+.006*column));
    veil=mix(veil,1.,smoothstep(.50,.79,k));
    veil*=smoothstep(0.,.14,k);
    vec3 snow=vec3(0.);
    if(veil<1.){
      float lens=smoothstep(.093,.403,radius);
      float soft=mixIn*(1.02*lens+.49*band+.69*smoothstep(.42,.69,k))*(.21+.79*motion);
      vec2 ray=p*( .369*soft/(1.+radius*1.1));
      ray.y+=soft*(.011*band+.067*smoothstep(.53,.805,k))*smoothstep(-.081,.153,p.y);
      vec2 refractUV=v+soft*(vec2(frost.x*.014,frost.y*.024)+
        vec2(.001*grain,(column*.004+chips*.006)*band));
      vec3 w=vec3(0.);
      for(int i=0;i<10;i++){
        float d=(float(i)+.5+grain*.93)/10.;
        vec3 lobe=max(vec3(.0),1.-abs(vec3(.217,.5,.783)-d)*1.91);
        snow+=texture2D(tex,refractUV+ray*(d-.59)).rgb*lobe;
        w+=lobe;
      }
      snow=cold(light(snow/w,k<.56?glow:vec3(0.)));
    }
    vec3 gallery=vec3(0.);
    if(veil>0.){
      gallery=texture2D(nextTex,v).rgb;
      // Refracted vertical streaks lead the first facet through the mist.
      float trail=smoothstep(.23,.42,k)*(1.-smoothstep(.51,.925,k));
      if(trail>.001){
        vec3 streak=vec3(.0);
        vec3 w=vec3(.0);
        for(int j=0;j<7;j++){
          float d=(float(j)+.5+grain*.96)/7.;
          vec2 at=v-vec2(.005*frost.x,d*(.068+.029*column)+.013*frost.y)*trail;
          vec3 weight=(1.-.64*d)*vec3(.73+.56*d,1.,1.28-.56*d);
          streak+=texture2D(nextTex,at).rgb*weight;
          w+=weight;
        }
        gallery=mix(gallery,streak/w,.57*trail*(.19+.81*motion));
      }
      gallery=light(gallery,k>=.56?glow:vec3(0.));
    }
    c=mix(snow,gallery,veil);
    c+=mixIn*(1.-smoothstep(.6,.86,k))*(.014+.015*grain+.083*frost.x)*band;
  }
  c*=1.-.099*dot(v-.5,v-.5);
  c+=.011*grain;
  gl_FragColor=vec4(c,1.);
}`
export const burstVert=`
attribute vec4 drift;
uniform float time,burst,ratio;
varying float opacity;
void main(){
  float t=clamp((burst-drift.z*.36)*1.64,0.,1.);
  float strength=1.-pow(1.-t,2.);
  vec3 p=position;
  float a=drift.x+strength*.68+.08*sin(time+drift.x*4.);
  vec3 dir=vec3(cos(a),.0,sin(a));
  p+=dir*strength*(1.25+drift.w*2.85);
  p.y+=t*(1.3+drift.y*3.3)-2.8*t*t+.061*sin(time*1.4+drift.x*11.);
  p.x+=.09*sin(time*1.3+drift.w*15.)*strength;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=ratio*clamp((16.+drift.y*37.)/max(.2,-eye.z),.94,5.);
  opacity=.96*sin(t*3.14159)*(.36+.64*abs(sin(drift.x*17.+time*2.4)));
}`
export const snowVert=`
attribute float r;
uniform float time,ratio,wind,gust;
varying float opacity;
varying vec2 streak;
void main(){
  float phase=position.z*2.5+sin(position.x);
  float spin=time*(.68+.5*r)+phase;
  float drift=sin(time*.65+phase)*.76+.24*sin(spin*1.54);
  float y=mod(position.y-time*(.26+r*.52)+.28*cos(spin)+.34*drift,15.)-2.27;
  float x=mod(position.x-wind*(.42+.53*r)+drift,28.)-14.;
  float z=position.z+.54*cos(spin*.51);
  vec3 p=vec3(.757*x-.653*z,y,.653*x+.757*z);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float size=(13.+r*38.)/max(.8,-eye.z);
  gl_PointSize=ratio*clamp(size,1.1,6.)*1.45;
  float fleck=.63+.37*sin(1.7*spin+sin(phase+time));
  opacity=(.42+.49*r)*fleck*smoothstep(.0,1.,y)*smoothstep(.3,2.,-eye.z);
  streak=normalize(vec2(-.32-gust+.36*cos(spin),.52+r*.28+.49*sin(spin)));
}
`
export const flake=`
varying float opacity;
varying vec2 streak;
void main(){
  vec2 p=gl_PointCoord-.5;
  float d=length(vec2(dot(p,streak),dot(p,vec2(streak.y,-streak.x))*1.51));
  gl_FragColor=vec4(.96,.98,1.,opacity*(1.-smoothstep(.043,.53,d)));
}
`
export const snowFrag=`
varying float opacity;
void main(){
  float r=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.98,.994,1.,opacity*(1.-smoothstep(.05,.51,r)));
}
`
