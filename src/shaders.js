export const backgroundVertex=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const backgroundFragment=`#version 300 es
precision highp float;out vec4 outColor;uniform vec2 res;uniform float t;uniform float journey;uniform vec3 travelCam;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*noise(p);p=m*p*2.05+7.3;a*=.48;}return s;}
// Distant stars: a few per cell, rare bright ones, blue to gold; clustered along a faint galactic band.
vec3 stars(vec2 p,float px,float density){vec2 i=floor(p),f=p-i;vec3 c=vec3(0.);float h=hash(i),m=hash(i+17.3);vec2 o=.15+.7*vec2(hash(i+3.1),hash(i+9.7));if(h<density){float d=length(f-o),s=px*(.62+1.3*pow(m,14.));c=mix(vec3(.62,.76,1.),vec3(1.,.80,.56),smoothstep(.45,.95,hash(i+5.5)))*exp(-d*d/(s*s))*(.10+.9*pow(m,5.))*(.86+.14*sin(t*(1.+2.*m)+h*90.));}return c;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;float r=length(uv);float a=atan(uv.y,uv.x);float e=exp(-t*2.5);float fade=1.-smoothstep(3.,7.5,t);float formed=smoothstep(5.,10.,t);vec3 c=vec3(.004,.006,.017);
vec2 q=uv*4.+vec2(travelCam.x*.18,travelCam.z*.009);float n=fbm(q+vec2(fbm(q+4.),fbm(q-3.))*2.);float dust=pow(max(n-.22,0.),2.4);c+=dust*vec3(.10,.15,.36)*(.7+fade*1.8);
float band=exp(-pow((uv.x*.42+uv.y*.91-.10+.16*(n-.4))/.34,2.));vec2 sky=uv+vec2(travelCam.x*.010,travelCam.z*.0009);c+=band*vec3(.020,.021,.040)*(.35+1.5*n*n)*formed;c+=(stars(sky*46.,46.*.95/res.y,.10+.30*band)+stars(sky*90.+7.,90.*.80/res.y,.08+.42*band)*.62)*formed*1.25;
vec2 w=vec2(cos(a),sin(a));
float ringR=.055+t*.38;float turbulence=(fbm(w*4.2+vec2(r*7.-t*1.1,t*.7-r*5.))-.5)*.09;float ring=exp(-pow((r-ringR+turbulence)/(.016+.028*t),2.))*fade*exp(-t*.55);float shell=exp(-pow((r-ringR*.74+turbulence)/(.09+.03*t),2.))*fade*exp(-t*.45);float fil=pow(fbm(w*7.+w*(r*3.-t*.5)+vec2(t*.3,3.)),3.);c+=ring*(.5+fil*4.)*vec3(1.0,.53,.19)+shell*fil*2.4*vec3(.31,.42,1.);
float core=exp(-r*r/(.00009+.0007*e));float halo=exp(-r/(.025+.10*e));float flare=exp(-abs(uv.y)*95.)*exp(-abs(uv.x)*5.)+exp(-abs(uv.x)*140.)*exp(-abs(uv.y)*12.);float rays=pow(noise(w*17.+7.),12.)*exp(-r*3.8)*smoothstep(.015,.075,r);float sparks=pow(noise(w*41.+11.),18.)*exp(-r*2.8)*smoothstep(.03,.10,r);c+=e*(core*vec3(12.,10.,7.)+halo*vec3(2.1,1.0,.52)+flare*vec3(.8,.35,.13)+rays*vec3(1.7,.8,.32)+sparks*vec3(.9,1.1,1.8));
float held=smoothstep(1.2,3.2,t)*(1.-smoothstep(7.5,12.,t));if(held>0.){float tw=r*2.6-t*.32;vec2 g=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*uv*(2.1+.16*t);float m=fbm(g+vec2(fbm(g*1.4+2.),fbm(g*1.4-5.))*1.5),wide=.60-.030*t;float lane=exp(-pow(r/wide,2.))*(.35+.65*smoothstep(.03,.22,r));c+=held*lane*(pow(max(m-.24,0.),1.7)*mix(vec3(2.1,.86,.34),vec3(.36,.56,1.75),smoothstep(.08,.46,r+.25*(m-.45)))*1.5+exp(-r*13.)*vec3(.85,.42,.18));}
float warm=exp(-r*6.)*formed*(1.-smoothstep(0.,.28,journey));c+=warm*vec3(.055,.028,.018);c*=1.-.35*smoothstep(.23,.95,r);c=1.-exp(-c);c=pow(c,vec3(.9));c+=(hash(gl_FragCoord.xy+floor(t*24.))-.5)*.011;outColor=vec4(c,1.);}`;
export const particleVertex=`#version 300 es
precision highp float;layout(location=0) in vec3 target;layout(location=1) in vec4 original;layout(location=2) in vec4 seed;uniform vec2 res;uniform float t;uniform float dpr;uniform int field;uniform vec2 mouse;uniform float journey;uniform vec3 travelCam;uniform int targetIndex;uniform vec4 view;uniform float motion;out vec3 vColor;out float vAlpha;out float vHot;out float vCoreTint;out vec2 vTrailDir;out float vTrail;flat out highp int vField;
// Coherent, model-space nebular clouds: no uniform hue filter.
float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cloudNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cloudHash(i),cloudHash(i+vec2(1.,0.)),f.x),mix(cloudHash(i+vec2(0.,1.)),cloudHash(i+1.),f.x),f.y);}
float cloudFbm(vec2 p){return .57*cloudNoise(p)+.28*cloudNoise(p*2.1+13.7)+.15*cloudNoise(p*4.4-7.1);}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
void main(){float f=smoothstep(3.1,9.3,t);float explosion=1.-exp(-max(t,.075)*1.7);float angle=seed.x*6.2831853;float z=seed.y*2.-1.;vec3 dir=vec3(sqrt(1.-z*z)*cos(angle),z,sqrt(1.-z*z)*sin(angle));float speed=.20+pow(seed.z,.7)*1.25;vec3 p;float cam=3.45-.63*smoothstep(7.,13.,t);float orient=.55+.31*smoothstep(5.,12.,t);float live=max(t-9.,0.);float finalMix=smoothstep(8.0,13.7,t);float spin=.19*min(t,9.)+.055*live+.135*3.*(1.-exp(-live/3.));float size=1.;vField=field;vCoreTint=0.;vTrail=0.;vTrailDir=vec2(1.,0.);
if(field!=1 && field!=4){vec3 boom=dir*speed*explosion*(1.3+.12*t);boom.xz=rot(-f*2.6*(1.-clamp(length(target),0.,1.)))*boom.xz;p=mix(boom,target,f);float rad=length(target.xz);float twist=finalMix*.038*sin(t*.33+rad*7.);p.xz=rot(spin+twist)*p.xz;orient=mix(orient,1.10+.11*sin(live*.16),finalMix);p.yz=rot(orient+mouse.y*.14*finalMix)*p.yz;p.xz=rot(mouse.x*.13*finalMix)*p.xz;p.xy=rot(finalMix*(-.22+.10*sin(live*.11)))*p.xy;// Fit the entire galaxy and dust inside the short screen axis, even while orbiting.
float aspect=res.x/res.y;float boundsRadius=1.95;float frameLimit=.94*min(1.,aspect);float fitCam=boundsRadius*sqrt(1.+pow(2.5/frameLimit,2.));cam=mix(cam,fitCam+.06*(1.+cos(live*.12)),finalMix);p.x+=mouse.x*.08*finalMix;p.y+=mouse.y*.045*finalMix;vColor=mix(mix(vec3(1.,.38,.12),vec3(.32,.55,1.),seed.w),original.rgb,f);vHot=pow(seed.z,12.);vAlpha=mix((.09+.38*pow(seed.w,2.))*(.035+.965*smoothstep(0.,.65,t)),.18+.55*pow(seed.w,3.),f);size=1.0+2.6*pow(seed.z,14.);
float coreWarm=exp(-rad*rad*18.);vec3 natural=original.rgb*mix(mix(vec3(.85,1.02,1.34),vec3(1.4,.93,.56),coreWarm),mix(vec3(1.05,1.20,1.44),vec3(1.50,1.20,.83),coreWarm),smoothstep(10.,14.,t));
// Detail is introduced only after the formation: preserve every original point.
float detail=smoothstep(10.,14.,t);vCoreTint=detail*(1.-smoothstep(.10,.40,rad));float scint=mix(.88,.92,detail)+mix(.12,.08,detail)*sin(t*(1.2+seed.y*2.)+seed.x*40.);
vColor=mix(vColor,natural,finalMix);vAlpha=mix(vAlpha,(.19+.78*pow(seed.w,3.))*scint,finalMix);size=mix(size,.78+3.8*pow(seed.z,19.),finalMix);
if(field==0){vAlpha=mix(vAlpha,(.38+.60*pow(seed.w,2.))*scint,detail);size=mix(size,1.55+2.65*pow(seed.z,14.),detail);}
if(field==2){size=mix(5.5+17.*pow(seed.z,2.5),3.8+9.*pow(seed.z,2.5),detail);vAlpha=finalMix*mix(.008+.025*pow(seed.w,2.),.024+.049*pow(seed.w,2.),detail)*mix(1.,.66,coreWarm);vColor=natural*mix(mix(vec3(.38,.62,1.0),vec3(1.0,.61,.22),coreWarm),mix(vec3(.58,.78,1.0),vec3(1.0,.83,.54),coreWarm),detail);vHot=0.;}
// Fine stellar granulation sampled exclusively from the supplied GLB.
if(field==3){size=1.18+1.55*pow(seed.z,9.);vAlpha=detail*(.11+.33*pow(seed.w,2.))*scint;vColor=mix(natural,vec3(.88,.94,1.0),.30)*mix(1.,1.12,coreWarm);vHot=.10*pow(seed.z,5.);}
// Keep the golden nucleus intact. Violet belongs to localized dust clouds,
// while stellar light is predominantly neutral white and blue.
float outer=detail*smoothstep(.25,.60,rad)*(1.-smoothstep(1.25,1.8,rad));
vec2 q=target.xz*5.2;float gas=cloudFbm(q+vec2(cloudFbm(q*.72+6.2),cloudFbm(q*.68-4.3))*1.7);
float cloud=outer*smoothstep(.38,.70,gas);
if(field==2){
  float mist=outer*smoothstep(.25,.65,gas);
  vec3 gasColor=mix(vec3(.28,.43,.88),vec3(.55,.35,.82),smoothstep(.48,.73,gas));
  vColor=mix(vColor,gasColor*(.38+.48*length(vColor)),mist*.64);
  size*=1.+mist*.80;
  vAlpha*=1.+mist*.42;
}else{
  vec3 tinted=vColor*vec3(1.28,.91,1.07);
  vColor=mix(vColor,tinted,cloud*.32*(.35+.65*seed.w));
}
}
else {p=target;if(field==1){p.xz=rot(.025*min(t,9.)+.012*live+.013*3.*(1.-exp(-live/3.)))*p.xz;p.x-=mouse.x*.16*finalMix;p.y-=mouse.y*.10*finalMix;p.yz=rot(.20)*p.yz;}vColor=mix(vec3(.45,.62,1.),vec3(1.,.83,.64),seed.z);vHot=pow(seed.w,20.);vAlpha=(.13+pow(seed.w,5.)*.65)*smoothstep(.15,2.4,t);size=.75+pow(seed.w,12.)*1.9;cam=5.8;if(field==4){float enter=smoothstep(.015,.16,journey);vAlpha=(.26+.70*pow(seed.w,3.))*enter;size=1.30+3.2*pow(seed.w,8.);vColor=mix(vec3(.52,.66,1.),vec3(1.,.92,.79),seed.z);}}
// Original foreground stars give way to a persistent deep background.
vec3 offset=travelCam;
if(field==1){offset=vec3(travelCam.xy*.065,.45*(1.-exp(-travelCam.z*.08)));}
p.xy-=offset.xy;float depth=cam-p.z-offset.z;float flightZoom=mix(1.15,1.,smoothstep(.20,.58,journey));float finalZoom=field==1?1.:(field==4?flightZoom:mix(1.,1.15,smoothstep(12.,14.,t))*flightZoom/1.15);// Real camera rotation in view space, shared with Saturn's mesh shader.
float vx=p.x*cos(view.x)-depth*sin(view.x);depth=p.x*sin(view.x)+depth*cos(view.x);p.x=vx;
float vy=p.y*cos(view.y)-depth*sin(view.y);depth=p.y*sin(view.y)+depth*cos(view.y);p.y=vy;
p.xy=vec2(cos(view.z)*p.x-sin(view.z)*p.y,sin(view.z)*p.x+cos(view.z)*p.y);
float k=2.5/max(depth,.1)*finalZoom*view.w;gl_Position=vec4(p.x*k*res.y/res.x,p.y*k,0.,1.);if(journey>0.){vAlpha*=smoothstep(.12,1.0,depth);if(field==4){vAlpha*=1.-smoothstep(44.,90.,depth);if(target.z< -294.)vAlpha*=smoothstep(3.,3.12,journey);}}if(field==0 && gl_VertexID==targetIndex && journey>0.){
 float focus=smoothstep(0.,.085,journey);
 vAlpha=mix(vAlpha,.95*smoothstep(.12,1.0,depth),focus);size=mix(size,2.7,focus);
 vHot=mix(vHot,.32,focus);
}
if(depth<.1)gl_Position=vec4(3.,3.,0.,1.);if(field!=1&&field!=4){float alive=smoothstep(1.2,3.,t)*(1.-smoothstep(5.,8.5,t));vAlpha*=1.+1.5*alive;size*=1.+.35*alive;if(field==2)vAlpha*=1.+.75*finalMix;}float px=mix(dpr,max(dpr,res.y/950.),finalMix);gl_PointSize=clamp(size*px*((field==1||field==4)?1.0:1.25)*3.3/max(depth,1.),.75,(field==2?48.:12.)*px);if(field==4){gl_PointSize=clamp(size*px*5.8/max(depth,2.),1.3*px,6.5*px);
 float flight=motion*(journey<=1.?smoothstep(.09,.24,journey)*(1.-smoothstep(.64,.87,journey)):(journey<=2.?smoothstep(1.10,1.30,journey)*(1.-smoothstep(1.72,1.94,journey)):journey<=3.?smoothstep(2.10,2.30,journey)*(1.-smoothstep(2.72,2.94,journey)):journey<=4.?smoothstep(3.10,3.30,journey)*(1.-smoothstep(3.72,3.94,journey)):0.));
 vec2 radial=p.xy/max(depth,.15);vTrailDir=normalize(vec2(radial.x,-radial.y)+vec2(.00001));
 vTrail=flight*smoothstep(.012,.13,length(radial))*(1.-smoothstep(8.,45.,depth))*(.35+.65*seed.w);
 gl_PointSize*=1.+vTrail*3.2;
}if(field==0 && gl_VertexID==targetIndex && journey>0.){float focus=smoothstep(0.,.085,journey);gl_PointSize=clamp(gl_PointSize,mix(.75,2.5*px,focus),5.0*px);}}`;
export const particleFragment=`#version 300 es
precision highp float;in vec3 vColor;in float vAlpha;in float vHot;in float vCoreTint;in vec2 vTrailDir;in float vTrail;flat in highp int vField;out vec4 outColor;void main(){vec2 p=gl_PointCoord-.5;if(vField==4){vec2 across=vec2(-vTrailDir.y,vTrailDir.x);p=vec2(dot(p,vTrailDir),dot(p,across)*(1.+vTrail*3.2));}float r=length(p)*2.;float a=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));float core=exp(-r*r*22.);if(vField==2){a=exp(-r*r*6.5)*(1.-smoothstep(.65,1.,r));}vec3 light=vColor*(.7+vHot*1.3)+core*vHot*.35;light*=mix(vec3(1.),vec3(.96,.73,.49),vCoreTint);outColor=vec4(light,a*vAlpha);}`;

