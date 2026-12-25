// Sunset beach: one full-screen shader (sand, surf, sky, rocks, camp fire). Also seen through the garden's moon gate.
import {ok} from './type.js';
import {filmGLSL} from './film.js';
import {programAsync} from './gl.js';
export const ENTRY=11,BEACH_LENGTH=7.6;
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// d = metres walked since the gate. entry = how the visitor crossed it, released during the approach. look = small free glance.
export function beachCamera(d,entry={side:0,yaw:0,pitch:0},look=[0,0]){d=Math.max(0,Math.min(BEACH_LENGTH,d));
 const q=ease(d/BEACH_LENGTH),k=1-ease(d/4.6),a=.20*q+entry.yaw*k+look[0]*q,y=(-.045+.025*q)*(1-k)+entry.pitch*k+look[1]*q,f=[Math.sin(a)*Math.cos(y),Math.sin(y),-Math.cos(a)*Math.cos(y)],r=norm(cross(f,[0,1,0]));
 return {eye:[entry.side*k,1.62,ENTRY-d],forward:f,right:r,up:cross(r,f)};}
// The approach slows down gently before the final point of view.
export const beachAdvance=(d,dt)=>Math.min(BEACH_LENGTH,d+Math.min(2.7,.12+(BEACH_LENGTH-d)*1.15)*Math.max(0,dt));
export const screenVertex=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const TEXTURES=['sable','roche','ecorce'];
export const worldGLSL=`
uniform sampler2D tSable,tRoche,tEcorce,tBruit;uniform int uDetail,uZero; // uZero is always 0: it keeps the Windows compiler from unrolling the loops (19 s otherwise)
const vec3 FIRE=vec3(1.65,0.,-1.3),SUNLIGHT=vec3(1.,.50,.22);
vec3 sunDir(){return normalize(vec3(-.28,.072,-1.));}
#define TET(i) (vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*1.1547-.57735)
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// The four corners of each lattice cell sit in one texel of a small table (noiseTable).
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texelFetch(tBruit,ivec2(i)&255,0);vec2 m=mix(c.xz,c.yw,f.x);return mix(m.x,m.y,f.y);}
const mat2 ROT=mat2(1.6,-1.2,1.2,1.6);
float fbm(vec2 p){float v=0.,a=.5;for(int i=uZero;i<5;i++){v+=a*noise(p);p=ROT*p;a*=.48;}return v;}
float fbm3(vec2 p){return .55*noise(p)+.29*noise(ROT*p)+.16*noise(ROT*ROT*p);}
vec3 photo(sampler2D t,vec2 uv){vec3 c=texture(t,uv).rgb;return c*c;}
vec3 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return photo(t,p.yz)*w.x+photo(t,p.xz)*w.y+photo(t,p.xy)*w.z;}
// ---- sky: gradient, two cloud decks lit from below by the setting sun
vec3 clear(vec3 r){vec3 s=sunDir();float h=max(r.y,0.),sd=max(dot(r,s),0.);vec3 c=mix(vec3(.95,.40,.16),vec3(.52,.29,.30),smoothstep(0.,.16,h));c=mix(c,vec3(.13,.17,.36),smoothstep(.07,.52,h));c=mix(c,vec3(.045,.085,.24),smoothstep(.4,1.,h));c*=.72;
 float side=1.-.42*smoothstep(1.,-.6,dot(normalize(r.xz+1e-4),normalize(s.xz)));return c*side+vec3(1.,.42,.12)*pow(sd,9.)*.55+vec3(1.,.62,.26)*pow(sd,64.)*1.1;}
vec3 sky(vec3 r,float t){vec3 s=sunDir(),c=clear(r);float sd=max(dot(r,s),0.);
 vec3 disk=vec3(1.,.66,.30)*(smoothstep(.99915,.99945,sd)*16.+pow(sd,1400.)*3.);float cover=0.;
 if(r.y>.004){vec2 q=r.xz/(r.y+.10);
  float wisps=fbm(vec2(q.x*.55,q.y*1.5)+vec2(t*.004,7.));float hi=smoothstep(.46,.84,wisps)*smoothstep(.05,.24,r.y);c=mix(c,mix(vec3(.62,.30,.30),vec3(1.5,.70,.36),pow(sd,3.)),hi*.62);
  vec2 k=q*1.05+vec2(t*.0085,t*.003);float d=fbm(k+vec2(fbm3(k*.7),2.)*.7),lit=fbm(k+vec2(fbm3(k*.7),2.)*.7+normalize(s.xz)*.16);
  float body=smoothstep(.52,.74,d)*smoothstep(.012,.10,r.y)*(1.-.55*smoothstep(.5,1.,r.y));float rim=clamp((d-lit)*3.6+.32,0.,1.);
  vec3 cc=mix(vec3(.17,.115,.21),mix(vec3(1.05,.42,.25),vec3(2.3,1.02,.40),pow(sd,4.)),rim);c=mix(c,cc,body*.90);cover=max(body,hi*.35);}
 return c+disk*(1.-cover*.93);}
vec3 skyLow(vec3 r,float t){vec3 c=clear(r);if(r.y>.01){vec2 k=r.xz/(r.y+.10)*1.05+vec2(t*.0085,t*.003);float d=fbm3(k+.35);c=mix(c,mix(vec3(.17,.115,.21),vec3(1.2,.55,.30),.35+.4*pow(max(dot(r,sunDir()),0.),4.)),smoothstep(.50,.74,d)*.7);}return c;}
// ---- ground
float shoreline(float x){return -8.6+.9*sin(x*.13+.6)+.35*sin(x*.41);}
float sandHeight(vec2 p){float s=p.y-shoreline(p.x);float h=.030*s-.10;h=min(h,.10+.012*s);h+=(fbm3(p*.55+3.)-.5)*.22*smoothstep(.5,5.,s);h-=.16*exp(-dot(p-FIRE.xz,p-FIRE.xz)*.55)*smoothstep(0.,1.,s);return h;}
float ripples(vec2 p){float w=p.x*.9+p.y*3.1+1.6*fbm3(p*.8);float r=abs(sin(w*2.6));return (1.-r*r)*smoothstep(.35,.65,noise(p*.45+9.));}
float swell(vec2 p,float t){float s=shoreline(p.x)-p.y,near=smoothstep(26.,3.,s);float a=.10*sin(p.y*.55+p.x*.10+t*.85)+.055*sin(p.y*1.15-p.x*.32+t*1.25)+.03*sin(p.x*.9+p.y*1.9-t*1.7);
 // rollers: they rise, sharpen and break as they reach the shore
 float ph=s*.62-t*.78+.9*noise(vec2(p.x*.16,floor((s*.62-t*.78)/6.283)*3.));float c=.5+.5*cos(ph);return a*(1.-.5*near)+near*smoothstep(.3,3.2,s)*.34*pow(c,5.);}
float swash(float x,float t){return .55+.75*sin(t*.55+1.7*noise(vec2(x*.22,1.)))+.35*noise(vec2(x*.9,t*.18));}
// ---- solid things: hearth, drift log, sea rocks
float capsule(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
vec2 hearth(vec3 p){vec3 q=p-FIRE;q.y+=.06;vec2 hit=vec2(1e3,0.);float a=atan(q.z,q.x),n=11.;float id=floor(a/6.283185*n+.5);
 for(int k=uZero-1;k<=1;k++){float i=mod(id+float(k)+n,n),b=i/n*6.283185;vec3 v=(q-vec3(cos(b)*.70,.10+.03*hash(vec2(i,3.)),sin(b)*.70));float c=cos(b*2.+i),s=sin(b*2.+i);v.xz=mat2(c,-s,s,c)*v.xz;v/=vec3(1.+.25*hash(vec2(i,1.)),.72+.25*hash(vec2(i,7.)),.86);
  vec3 o=abs(v);float d=(max(o.x,max(o.y,o.z))*.52+length(v)*.48-.195)*.72+.012*(noise(v.xy*9.+i*7.)+noise(v.yz*11.))-.012;if(d<hit.x)hit=vec2(d,1.);}
 for(int i=uZero;i<5;i++){float b=float(i)*2.39996;vec3 v=vec3(cos(b),0.,sin(b));float h=float(i%2)*.12;float d=capsule(q,-v*.50+vec3(0,.12+h,0),v*.44+vec3(0,.30+h,0),.075+.012*sin(float(i)*4.))+.008*noise(q.xz*26.+q.y*20.);if(d<hit.x)hit=vec2(d*.9,2.);}
 vec3 l=p-vec3(-1.05,.10,-2.35);float d=capsule(l,vec3(-1.15,.02,.34),vec3(1.05,.06,-.26),.185-.025*l.x)+.022*(noise(vec2(atan(l.y,l.z)*3.,l.x*1.4))-.5);d=max(d,abs(l.x*.955-l.z*.295+.03)-1.13);d=min(d,capsule(l,vec3(.35,.1,-.1),vec3(.68,.44,-.20),.05-.02*clamp((l.y-.1)*2.5,0.,1.)));if(d<hit.x)hit=vec2(d*.85,3.);return hit;}
vec3 grain(vec3 p){vec3 l=p-vec3(-1.05,.13,-2.35);float a=atan(l.y,l.z)*2.6,x=l.x*1.1;float f=.55*noise(vec2(x*.9,a*7.)+vec2(0.,noise(vec2(x*1.6,a))*2.2))+.30*noise(vec2(x*2.5,a*21.))+.15*noise(vec2(x*6.,a*50.));float crack=smoothstep(.30,.16,noise(vec2(x*1.3+4.,a*11.)));return mix(vec3(.24,.185,.145),vec3(.42,.35,.285),f)*(1.-.34*crack);}
float reef(vec3 p){vec3 q=p-vec3(-8.4,-.55,-13.8);float d=1e3;for(int i=uZero;i<5;i++){float f=float(i);vec3 c=vec3(f*1.35-2.6+.7*sin(f*3.),.12*sin(f*5.),1.3*sin(f*2.3)),r=vec3(1.25,1.0+.75*hash(vec2(f,2.)),1.1)*(1.-.12*f);vec3 v=(q-c)/r;d=min(d,(length(v)-1.)*min(r.x,r.y));}
 return d+.52*(fbm3(q.xz*1.2+q.y*.9)-.5)+.26*abs(noise(q.xy*2.3+q.z)-.5)+.05*noise(q.zy*8.);}
vec2 ball(vec3 ro,vec3 rd,vec3 c,float r){vec3 o=ro-c;float b=dot(o,rd),h=b*b-dot(o,o)+r*r;if(h<0.)return vec2(1e5,-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
float flicker(float t){return .86+.09*sin(t*9.7)+.06*sin(t*17.3+1.)+.05*sin(t*4.1);}
vec3 glow(vec3 p,vec3 n,float t){vec3 l=FIRE+vec3(0.,.42,0.)-p;float d2=dot(l,l);return vec3(1.,.34,.07)*max(dot(n,l)/sqrt(d2)*.8+.2,0.)*flicker(t)*2.1/(.35+d2*1.5);}
vec3 shade(vec3 a,vec3 n,vec3 p,float sun,float t){vec3 l=sunDir();return a*(SUNLIGHT*2.3*max(dot(n,l),0.)*sun+vec3(.34,.27,.36)*(.55+.45*n.y)+vec3(.30,.13,.06)*(.5+.5*dot(n,normalize(vec3(l.x,.3,l.z))))+glow(p,n,t));}
vec3 renderWorld(vec3 ro,vec3 rd,float t){
 vec3 L=sunDir(),c;float far=1e5,hitT=1e5;
 // headlands on the horizon
 bool down=rd.y<-.0004;c=down?vec3(0.):sky(rd,t);
 if(!down&&rd.y<.09){float a=atan(rd.x,-rd.z);for(int i=uZero;i<2;i++){float f=float(i);float h=(.020+.030*f*0.+.026*fbm3(vec2(a*(6.+f*5.)+f*20.,2.)))*smoothstep(.30+.18*f,.85+.1*f,abs(a+.12-.3*f));c=mix(c,mix(vec3(.50,.25,.21),vec3(.25,.16,.21),f*.7),(1.-smoothstep(h-.0014,h+.0004,rd.y))*.92);}}
 if(down){
  float gt=-ro.y/rd.y;for(int i=uZero;i<5;i++){vec3 q=ro+rd*gt;gt=min(gt+(sandHeight(q.xz)-q.y)/min(rd.y,-.05)*.9,400.);gt=max(gt,.02);}
  vec3 p=ro+rd*gt;float shore=shoreline(p.x),s=p.z-shore,run=swash(p.x,t);
  if(s>-1.2){
   float px=gt*.0016/max(-rd.y,.05);vec2 e=vec2(max(.03,px*2.),0.);float h0=sandHeight(p.xz);vec3 n=normalize(vec3(h0-sandHeight(p.xz+e.xy),e.x,h0-sandHeight(p.xz+e.yx)));
   float wet=1.-smoothstep(run+.1,run+1.5,s),damp=1.-smoothstep(run+.8,run+3.2,s);float fine=exp(-gt*.16);
   if(gt<26.){float g=.022;float r0=ripples(p.xz);n=normalize(n+vec3(r0-ripples(p.xz+vec2(g,0.)),0.,r0-ripples(p.xz+vec2(0.,g)))*.9*exp(-gt*.07)*(1.-damp));vec3 a=texture(tSable,p.xz*.62).rgb,b=texture(tSable,p.xz*.62+vec2(.004,.004)).rgb;n=normalize(n+vec3((a.g-b.g)*2.2,0.,(a.r-b.r)*2.2)*fine*(1.-damp*.8));}
   vec3 col=mix(photo(tSable,p.xz*.33),photo(tSable,p.zx*.081+.3),.45);col=mix(col,vec3(dot(col,vec3(.4,.5,.1))),.25)*vec3(1.72,1.42,1.12)*(.80+.42*fbm3(p.xz*.42));col*=.93+.16*hash(floor(p.xz*190.))*fine;col*=1.-.60*damp;
   // long shadows of the hearth and the log, towards the viewer
   vec2 back=-normalize(L.xz),rel=p.xz-FIRE.xz;float along=dot(rel,back),across=dot(rel,vec2(-back.y,back.x));float sh=smoothstep(.95,.55,abs(across))*smoothstep(-.2,.5,along)*exp(-max(along,0.)*.42);rel=p.xz-vec2(-1.05,-2.35);along=dot(rel,back);across=dot(rel,vec2(-back.y,back.x));sh=max(sh,smoothstep(1.35,1.05,abs(across))*smoothstep(-.05,.3,along)*exp(-max(along,0.)*.62));
   float ring=length(p.xz-FIRE.xz);col*=mix(1.,.32+.4*noise(p.xz*13.),smoothstep(.80,.25,ring));float contact=1.-.55*exp(-pow((ring-.70)/.20,2.));contact*=1.-.6*exp(-pow(max(0.,capsule(vec3(p.x+1.05,.0,p.z+2.35),vec3(-1.15,0.,.34),vec3(1.05,0.,-.26),.0)-.05)/.16,2.));
   c=shade(col,n,p,1.-.85*sh,t)*contact;
   vec3 rr=reflect(rd,normalize(mix(n,vec3(0.,1.,0.),wet)));rr.y=abs(rr.y);float f=.03+.97*pow(1.-max(dot(-rd,vec3(0.,1.,0.)),0.),5.);c=mix(c,skyLow(rr,t)+SUNLIGHT*pow(max(dot(rr,L),0.),220.)*7.,wet*clamp(f*1.05,0.,.92));
   c+=SUNLIGHT*pow(max(dot(rr,L),0.),40.)*.10*damp;hitT=gt;
   // last thin sheet of water and its lace of foam
   float sheet=1.-smoothstep(run-.10,run+.02,s),lace=smoothstep(.42,.70,fbm(p.xz*vec2(2.1,2.9)+vec2(0.,t*.22)));float lip=exp(-pow((s-run+.05)/.085,2.));c=mix(c,vec3(.93,.70,.58)*(.62+.5*glow(p,vec3(0,1,0),t)),clamp(lip*(.45+.5*lace)+sheet*lace*.45*smoothstep(-2.5,run,s),0.,.9));
  }
  if(s<.9){
   float wt=(-.02-ro.y)/rd.y;float w=0.;for(int i=uZero;i<4;i++){vec3 q=ro+rd*wt;w=swell(q.xz,t)*(1.-smoothstep(30.,120.,wt));wt=(-.02+w-ro.y)/rd.y;}
   vec3 q=ro+rd*wt;float ws=shoreline(q.x)-q.z;if(ws>-.9){
    float lod=wt*.02+.03;vec2 e=vec2(lod,0.);float h=swell(q.xz,t);vec2 g=vec2(h-swell(q.xz+e.xy,t),h-swell(q.xz+e.yx,t))/lod;
    vec2 k=q.xz*vec2(1.5,2.6);float dn=.16*exp(-wt*.018)+.035;float n0=fbm3(k+vec2(t*.35,t*.6)),n1=fbm3(k+vec2(.22,0.)+vec2(t*.35,t*.6)),n2=fbm3(k+vec2(0.,.22)+vec2(t*.35,t*.6));vec2 m=vec2(n0-n1,n0-n2)*4.5*dn;
    vec3 n=normalize(vec3(g.x*.8+m.x,1.,g.y*.8+m.y)),r=reflect(rd,n);r.y=abs(r.y)+.004;float f=.02+.98*pow(1.-max(dot(-rd,n),0.),5.);f*=1.-.42*smoothstep(8.,160.,wt);
    vec3 deep=mix(vec3(.055,.125,.135),vec3(.014,.040,.066),smoothstep(0.,9.,ws));deep+=vec3(.05,.10,.075)*smoothstep(.10,.34,h)*(.5+.5*pow(max(dot(rd,L),0.),3.));vec3 sea=mix(deep,skyLow(r,t),clamp(f,0.,1.));
    // glitter: many small facets, tighter near the horizon
    float sp=max(dot(r,L),0.);float facets=.45+1.3*smoothstep(.45,.75,noise(q.xz*vec2(5.,9.)/(1.+wt*.035)+t*1.6));sea+=SUNLIGHT*(pow(sp,240.)*9.+pow(sp,46.)*1.0)*facets;
    float ph=ws*.62-t*.78+.9*noise(vec2(q.x*.16,floor((ws*.62-t*.78)/6.283)*3.));float crest=pow(.5+.5*cos(ph-.35),7.)*smoothstep(9.,2.5,ws)*smoothstep(.2,1.4,ws),trail=pow(.5+.5*cos(ph+.55),2.)*smoothstep(7.,1.,ws);
    float web=fbm(q.xz*vec2(2.3,3.1)+vec2(0.,t*.25)),lace=smoothstep(.40,.66,web);float foam=clamp(crest*(.55+.7*web)*1.5+trail*lace*.55,0.,1.)*exp(-wt*.008);
    sea=mix(sea,(vec3(.62,.43,.42)+SUNLIGHT*.50+glow(q,vec3(0,1,0),t))*(.75+.4*web),foam*.93);
    sea=mix(sea,clear(vec3(rd.x,.012,rd.z))*.92,1.-exp(-wt*.0021));
    float shallow=smoothstep(-.15,.75,ws+run*.0);float a=s>-1.2?smoothstep(.05,1.,-s+.15):1.;c=mix(c,sea,a);if(a>.5)hitT=min(hitT,wt);}}
 }
 if(uDetail>0){ // sea rocks
  vec2 b=ball(ro,rd,vec3(-8.4,-.2,-13.8),4.4);if(b.y>0.&&b.x<hitT+1.5){float a=max(b.x,.05);for(int i=uZero;i<34;i++){vec3 p=ro+rd*a;float d=reef(p);if(d<.012||a>b.y)break;a+=d*.72;}
   vec3 p=ro+rd*a;if(a<b.y&&p.y>-.10+swell(p.xz,t)*.6&&a<hitT+3.){vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=TET(i);n+=e*reef(p+e*.05);}n=normalize(n);vec3 col=tri(tRoche,p*.42,n)*1.25;float tide=smoothstep(.55,.05,p.y);col*=1.-.55*tide;vec3 r=reflect(rd,n);
    c=shade(col,n,p,1.,t)+skyLow(vec3(r.x,abs(r.y),r.z),t)*.10*tide;c=mix(c,vec3(.85,.62,.52),smoothstep(.16,.0,p.y-swell(p.xz,t)*.6-.05*noise(p.xz*5.+t))*.7);c=mix(c,clear(vec3(rd.x,.012,rd.z)),.10);hitT=a;}}}
 {vec2 b=ball(ro,rd,FIRE+vec3(-1.25,.2,-.5),2.75);if(b.y>0.&&b.x<hitT){float a=max(.02,b.x);vec2 h=vec2(1.,0.);for(int i=uZero;i<46;i++){h=hearth(ro+rd*a);if(h.x<.0035||a>min(b.y,hitT+.05))break;a+=max(.006,h.x*.85);}
  if(h.x<.012&&a<hitT){vec3 p=ro+rd*a;vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=TET(i);n+=e*hearth(p+e*.006).x;}n=normalize(n);vec3 col=h.y<1.5?tri(tRoche,p*1.6,n)*2.3+.012:h.y<2.5?tri(tEcorce,p*2.2,n)*.55:grain(p);
   float ao=smoothstep(-.05,.28,p.y);c=shade(col,n,p,.8,t)*(.45+.55*ao);
   if(h.y>1.5&&h.y<2.5){float ember=smoothstep(.52,.78,noise(p.xz*17.+p.y*23.+t*.25))*smoothstep(.55,.10,length(p.xz-FIRE.xz));c+=vec3(2.6,.42,.05)*ember*flicker(t);}hitT=a;}}}
 // flames: a small emissive volume
 {vec2 b=ball(ro,rd,FIRE+vec3(0.,.72,0.),.86);if(b.y>0.&&b.x<hitT){float a=max(0.,b.x),z=min(b.y,hitT),n=uDetail>0?30.:18.,dt=(z-a)/n;vec3 acc=vec3(0.);float tr=1.,j=hash(gl_FragCoord.xy+fract(t)*61.);
  for(float i=float(uZero);i<n;i++){vec3 q=ro+rd*(a+(i+j)*dt)-FIRE-vec3(0.,.10,0.);float h=q.y;if(h<0.)continue;vec2 v=q.xz;
   // four tongues leaning and breathing on their own, their edges eaten by rising noise
   float shape=0.,k=1.;for(int m=uZero;m<4;m++){float o=float(m)*1.93+.4,tall=(m==0?.98:.50+.16*sin(o*5.))*(.82+.18*sin(t*(2.1+o)+o*4.));if(h>tall)continue;float y=h/tall;vec2 c=vec2(cos(o*2.4),sin(o*2.4))*(m==0?.02:.17)*(1.-.55*y)+vec2(sin(t*2.7+o*3.-h*5.),cos(t*2.2+o*2.-h*4.5))*.075*y;float q=1.-length(q.xz-c)/((m==0?.20:.145)*pow(1.-y,.62)*(.55+.45*smoothstep(0.,.25,y))+.004);if(q>shape){shape=q;k=y;}}
   if(shape<=0.)continue;float g=atan(v.y,v.x),turb=noise(vec2(g*2.2+h*2.,h*7.-t*5.2))*.55+noise(v*15.+vec2(0.,h*9.-t*7.))*.45;float den=smoothstep(.10,.75,shape*1.25+(turb-.62)*(.35+.9*k))*smoothstep(0.,.05,h);float al=1.-exp(-den*dt*19.);
   vec3 e=mix(vec3(6.2,2.9,.72),vec3(3.4,.50,.045),smoothstep(.15,.95,k*.8+.5*(1.-shape)));acc+=tr*al*e;tr*=1.-al*.80;}
  c=c*tr+acc;}
  float d=length(cross(rd,FIRE+vec3(0.,.45,0.)-ro));if(dot(rd,FIRE-ro)>0.)c+=vec3(1.,.36,.08)*exp(-d*3.1)*.13*flicker(t);}
 for(int i=uZero;i<(uDetail>0?18:8);i++){float id=float(i),age=fract(t*(.16+.07*hash(vec2(id,2.)))+hash(vec2(id,5.)));vec3 e=FIRE+vec3(sin(id*7.1+age*5.)*.30*age+age*.22,.32+age*2.3,cos(id*2.9+age*4.)*.32*age),v=e-ro;float z=dot(v,rd);if(z>0.&&z<hitT){float d=length(v-rd*z);c+=vec3(3.,.85,.12)*exp(-d*d/(.000035+.00006*age))*(1.-age)*smoothstep(0.,.06,age);}}
 return c;}
`;
export const beachFragment=`#version 300 es
precision highp float;precision highp int;in vec2 uv;uniform vec2 res;uniform vec3 eye,right,up,forward;uniform float clock,fade;out vec4 outColor;
${worldGLSL}${filmGLSL}
void main(){vec2 q=uv*2.-1.;vec3 rd=normalize(forward+right*q.x*res.x/res.y/1.8+up*q.y/1.8);vec3 c=renderWorld(eye,rd,clock);c*=1.-.24*smoothstep(.4,1.5,length(q*vec2(min(res.x/res.y,1.9)*.75,1.)));c=film(c*1.12);c+=(hash(gl_FragCoord.xy+fract(clock)*37.)-.5)*.012;outColor=vec4(mix(c,vec3(1.,.80,.55),fade),1.);}`;
function noiseTable(gl){const n=256,v=new Uint8Array(n*n),d=new Uint8Array(n*n*4);let x=90127;for(let i=0;i<v.length;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;v[i]=x>>>24;}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)[[0,0],[1,0],[0,1],[1,1]].forEach(([a,b],k)=>d[(j*n+i)*4+k]=v[((j+b)%n)*n+(i+a)%n]);
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return t;}
// Textures are needed at once (moon gate); `ready` resolves when the beach itself can be drawn.
export async function createBeach(gl,detail=1){
 let p,u;const ready=programAsync(gl,screenVertex,beachFragment).then(q=>{p=q;u=Object.fromEntries(['res','eye','right','up','forward','clock','fade','uDetail','uZero','tSable','tRoche','tEcorce','tBruit'].map(n=>[n,gl.getUniformLocation(p,n)]));}),empty=gl.createVertexArray(),ext=gl.getExtension('EXT_texture_filter_anisotropic'),textures={bruit:noiseTable(gl)};
 await Promise.all(TEXTURES.map(async n=>{const im=await createImageBitmap(await ok(await fetch(`beach/${n}.webp`)).blob()),t=textures[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);im.close();gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,8);}));
 return {ready,textures,setDetail(v){detail=v;},draw(w,h,c,t,fade=0){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(p);gl.uniform2f(u.res,w,h);for(const k of ['eye','right','up','forward'])gl.uniform3fv(u[k],c[k]);gl.uniform1f(u.clock,t);gl.uniform1f(u.fade,fade);gl.uniform1i(u.uDetail,detail);
  ['tSable','tRoche','tEcorce','tBruit'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[[...TEXTURES,'bruit'][i]]);gl.uniform1i(u[n],i);});gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);}};
}
