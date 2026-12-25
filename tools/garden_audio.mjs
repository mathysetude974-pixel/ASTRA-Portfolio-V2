// Garden sounds, entirely synthesised here (no sample, no third-party rights). Needs ffmpeg. node tools/garden_audio.mjs
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const SR=44100,OUT=path.resolve(import.meta.dirname,'../public/audio'),TAU=Math.PI*2;
let seed=1;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},white=()=>rnd()*2-1;
const buf=s=>new Float32Array(Math.round(s*SR));
// Band-pass / low-pass (state variable filter), cutoff may vary with time.
const filter=(x,kind,f,q=.7)=>{let lo=0,bd=0;const y=new Float32Array(x.length);for(let i=0;i<x.length;i++){const g=Math.tan(Math.PI*Math.min(.45,(typeof f==='function'?f(i/SR):f)/SR)),k=1/q,a=1/(1+g*(g+k)),v=x[i]-lo,b=a*(bd+g*v),l=lo+g*b;bd=2*b-bd;lo=2*l-lo;y[i]=kind==='low'?l:kind==='band'?b*k:x[i]-k*b-l;}return y;};
const noise=s=>buf(s).map(white);
// Slow periodic curve (whole number of cycles over the loop, hence seamless).
const slow=(T,parts)=>{const p=parts.map(([n,a])=>[n,a,rnd()*TAU]);return t=>p.reduce((s,[n,a,o])=>s+a*Math.sin(TAU*n*t/T+o),0);};
const add=(y,x,at=0,g=1)=>{const o=Math.round(at*SR);for(let i=0;i<x.length;i++)y[(o+i)%y.length]+=x[i]*g;return y;};
// Continuous noise becomes a loop by crossfading its tail into its head.
const loop=(make,T,fade=1.5)=>{const x=make(T+fade),n=Math.round(T*SR),m=x.length-n,y=x.slice(0,n);for(let i=0;i<m;i++){const k=i/m;y[i]=x[i]*Math.sqrt(k)+x[n+i]*Math.sqrt(1-k);}return y;};
const shape=(x,f)=>x.map((v,i)=>v*f(i/SR));
const mode=(T,list)=>{const y=buf(T);for(const [f,a,d] of list)for(let i=0;i<y.length;i++){const t=i/SR;y[i]+=a*Math.sin(TAU*f*t)*Math.exp(-t/d);}return y;};
function save(name,channels,peak=.8,q=4){let m=0;for(const c of channels)for(const v of c)m=Math.max(m,Math.abs(v));const n=channels[0].length,b=Buffer.alloc(n*channels.length*4);for(let i=0;i<n;i++)channels.forEach((c,k)=>b.writeFloatLE(c[i]*peak/m,(i*channels.length+k)*4));
 const r=spawnSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar',SR,'-ac',channels.length,'-i','-','-c:a','libvorbis','-q:a',q,`${OUT}/${name}.ogg`],{input:b,maxBuffer:1e8});if(r.status)throw Error(String(r.stderr));console.log(name,(n/SR).toFixed(1)+' s');}
{ // breeze in the foliage, stereo
 seed=11;const T=24,g=slow(T,[[1,.28],[2,.2],[5,.1]]),r=slow(T,[[3,.2],[7,.16],[11,.1]]);
 const side=()=>loop(s=>{const a=filter(noise(s),'low',t=>360+150*g(t),.6),b=filter(filter(noise(s),'high',1700),'low',5200),c=filter(noise(s),'band',t=>900+260*g(t),.8);return a.map((v,i)=>{const t=i/SR,k=Math.max(.1,.55+g(t));return v*1.5*k+c[i]*.34*k*k+b[i]*.15*Math.max(.05,.5+g(t)+r(t))**2;});},T);
 save('garden-wind',[side(),side()],.7,3);}
{ // bamboo grove: rustle and hollow knocks
 seed=23;const T=18,g=slow(T,[[1,.3],[3,.22],[5,.14]]);
 const side=()=>{const y=loop(s=>filter(filter(noise(s),'high',2400),'low',7200).map((v,i)=>v*.32*Math.max(.05,.45+g(i/SR))**1.6),T);for(let k=0;k<13;k++){const f=300+rnd()*420,a=.10+rnd()*.24;add(y,mode(.35,[[f,a,.045],[f*2.72,a*.45,.022],[f*5.1,a*.18,.010]]),rnd()*T);}return y;};
 save('garden-bamboo',[side(),side()],.62,3);}
{ // stream: a bed of filtered noise under thousands of small bubbles
 seed=37;const T=14,y=loop(s=>{const a=filter(noise(s),'band',620,.5),b=filter(noise(s),'high',3000);return a.map((v,i)=>v*.16+b[i]*.020);},T);
 for(let k=0;k<2600;k++){const f=420*2**(rnd()*2.6),d=.010+rnd()*.045,a=.02+.16*rnd()**3,x=buf(d*5);let p=0;for(let i=0;i<x.length;i++){const t=i/SR;p+=TAU*f*(1+t*(3+rnd()*.01)*1.6)/SR;x[i]=a*Math.sin(p)*Math.exp(-t/d)*Math.min(1,t/.0015);}add(y,x,rnd()*T);}
 save('garden-water',[y],.62,3);}
// deer-scarer: the tube falls back on its stone
{seed=5;const T=1.1,y=mode(T,[[388,.9,.085],[1010,.45,.042],[1720,.24,.022],[2630,.12,.012],[172,.35,.06]]);add(y,shape(filter(noise(.03),'band',2300,.8),t=>Math.exp(-t/.005)),0,.9);for(const [d,g] of [[.061,.15],[.113,.09],[.187,.05],[.29,.025]])add(y,filter(y.slice(0,Math.round(.4*SR)),'low',1500),d,g);save('garden-shishi',[y],.85,4);}
// birds: warbler (long whistle then a flick), tit, wagtail
const whistle=(T,f,env)=>{const y=buf(T);let p=0;for(let i=0;i<y.length;i++){const t=i/SR;p+=TAU*f(t)/SR;y[i]=(Math.sin(p)+.10*Math.sin(2*p)+.03*Math.sin(3*p))*env(t);}return y;},bell=(a,b,k=.012)=>t=>t<a||t>b?0:Math.min(1,(t-a)/k)*Math.min(1,(b-t)/k);
{const y=whistle(2.1,t=>t<1.02?1890+14*Math.sin(TAU*5*t):t<1.17?2300+(t-1.02)*13500:t<1.30?4150-(t-1.17)*9500:2720+(t-1.30)*1600+90*Math.sin(TAU*24*t),t=>.72*bell(.02,1.0,.25)(t)+bell(1.04,1.165)(t)+.9*bell(1.18,1.29)(t)+.7*bell(1.31,1.62,.05)(t));save('garden-bird-1',[y],.7,3);}
{const y=buf(1.9);for(let k=0;k<5;k++){add(y,whistle(.13,t=>5200-1500*t/.13,bell(0,.12)),.05+k*.33);add(y,whistle(.12,t=>3900+180*Math.sin(TAU*40*t),bell(0,.11)),.20+k*.33,.8);}save('garden-bird-2',[y],.6,3);}
{const y=buf(1.3);for(const [t,f] of [[.03,3600],[.16,4300],[.30,3300],[.62,3900],[.74,4600]])add(y,whistle(.09,q=>f+900*Math.sin(Math.PI*q/.09),bell(0,.085,.02)),t);save('garden-bird-3',[y],.6,3);}
// footsteps: heel then sole, by surface, three variants each
const thump=(f,a,d)=>shape(mode(.18,[[f,a,d],[f*1.7,a*.4,d*.6]]),t=>Math.min(1,t/.003));
for(let v=1;v<=3;v++){seed=100+v*7;
 const stone=buf(.32);add(stone,thump(105+v*6,.5,.022));add(stone,shape(filter(noise(.09),'band',2300+v*180,.7),t=>Math.exp(-t/.010)),0,.8);add(stone,shape(filter(noise(.16),'high',2600),t=>.32*Math.exp(-(((t-.055)/.03)**2))),.03);for(let k=0;k<26;k++)add(stone,shape(filter(noise(.02),'band',2600+rnd()*3800,1.4),t=>Math.exp(-t/.003)),rnd()*.17,.10+rnd()*.25);save('step-pierre-'+v,[stone],.6,3);
 const wood=buf(.4);add(wood,mode(.3,[[118+v*9,.9,.05],[241+v*13,.55,.038],[512+v*21,.22,.02]]));add(wood,shape(filter(noise(.05),'band',1300,.7),t=>Math.exp(-t/.006)),0,.6);add(wood,shape(filter(noise(.12),'band',900,.6),t=>.25*Math.exp(-(((t-.05)/.025)**2))),.04);save('step-bois-'+v,[wood],.65,3);
 const moss=buf(.32);add(moss,thump(74+v*5,.7,.03));add(moss,shape(filter(noise(.22),'low',1500+v*150),t=>.75*Math.exp(-(((t-.05)/.045)**2))),.005);add(moss,shape(filter(noise(.2),'high',3400),t=>.12*Math.exp(-(((t-.07)/.04)**2))),.01);save('step-mousse-'+v,[moss],.5,3);}
