import ctypes as C, numpy as np
import os
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
sr=48000; N=52*sr; t=np.arange(N)/sr; rng=np.random.default_rng(1197)
lib=C.CDLL('libfluidsynth.so.3')
def bind(name,restype,args):
 f=getattr(lib,name); f.restype=restype; f.argtypes=args; return f
P=C.c_void_p; I=C.c_int; D=C.c_double; F=C.c_float; S=C.c_char_p
settings=bind('new_fluid_settings',P,[])()
setnum=bind('fluid_settings_setnum',I,[P,S,D]); setint=bind('fluid_settings_setint',I,[P,S,I]); setnum(settings,b'synth.sample-rate',sr);setnum(settings,b'synth.gain',.7);setint(settings,b'synth.reverb.active',0);setint(settings,b'synth.chorus.active',0)
synth=bind('new_fluid_synth',P,[P])(settings)
sfid=bind('fluid_synth_sfload',I,[P,S,I])(synth,os.environ.get('ASTRAL_SOUNDFONT','/usr/share/sounds/sf2/TimGM6mb.sf2').encode(),0);assert sfid>=0
select=bind('fluid_synth_program_select',I,[P,I,I,I,I]); noteon=bind('fluid_synth_noteon',I,[P,I,I,I]); noteoff=bind('fluid_synth_noteoff',I,[P,I,I]); cc=bind('fluid_synth_cc',I,[P,I,I,I]); alloff=bind('fluid_synth_all_sounds_off',I,[P,I]); render=bind('fluid_synth_write_float',I,[P,I,P,I,I,P,I,I]);
def smooth(a,b):
 x=np.clip((t-a)/(b-a),0,1);return x*x*(3-2*x)
def bp(x,lo,hi):return sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),x)
def noise(lo,hi):
 x=bp(rng.standard_normal(N),lo,hi);return x/(np.std(x)+1e-12)
def envelope(a,attack,decay):
 q=np.maximum(t-a,0);return (1-np.exp(-q/attack))*np.exp(-q/decay)*(t>=a)
def stereo(x,pan=0):
 return np.column_stack((x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)))
# Render each instrument as its own track, with expression shaping and staggered ensemble entries.
def track(patch,notes,pan,gain,expression=None):
 alloff(synth,0);select(synth,0,sfid,0,patch);cc(synth,0,7,105);cc(synth,0,10,64);cc(synth,0,11,100);cc(synth,0,91,0);cc(synth,0,93,0)
 events=[]
 for a,b,p,v in notes:
  events.append((int(a*sr),1,p,v));events.append((int(b*sr),0,p,0))
 if expression:
  xx,yy=zip(*expression)
  for tt in np.arange(0,52,.025):events.append((int(tt*sr),2,11,int(np.interp(tt,xx,yy))))
 events.sort();out=np.zeros((N,2),dtype=np.float32);pos=0
 def segment(end):
  global unused
  if end<=0:return
  l=np.empty(end,dtype=np.float32);r=np.empty(end,dtype=np.float32)
  render(synth,end,l.ctypes.data,0,1,r.ctypes.data,0,1);out[pos:pos+end,0]=l;out[pos:pos+end,1]=r
 for k,kind,p,v in events:
  if k>=N:break
  segment(k-pos);pos=k
  if kind==1:noteon(synth,0,p,v)
  elif kind==0:noteoff(synth,0,p)
  else:cc(synth,0,p,v)
 segment(N-pos);alloff(synth,0)
 # narrow mono stems positioned across the stage; stereo room added in mix
 x=out.mean(axis=1);return stereo(x,pan)*gain
# Saturn: stately, spacious D major / B minor colour. Six independent voices.
segments=[(0,10,[38,45,54,57,64,69]),(9,20,[43,50,54,59,62,66]),(19,30,[40,47,55,59,66,71]),(29,40,[35,42,54,57,62,69]),(39,52,[38,45,54,57,64,69])]
expr=[(0,72),(7,93),(13,78),(22,96),(30,77),(37,94),(45,83),(52,72)]
orch=np.zeros((N,2))
for patch,part,pan,g in [(43,0,-.12,.77),(42,1,.38,.78),(48,2,-.45,.76),(49,3,-.57,.88),(49,4,.54,.70),(52,5,.08,.48)]:
 notes=[]
 for a,b,ch in segments:
  pitch=ch[part]
  if notes and notes[-1][2]==pitch:
   old=notes.pop();notes.append((old[0],b,pitch,old[3]))
  else:notes.append((a,b,pitch,68 if part<2 else 58))
 orch+=track(patch,notes,pan,g,expr)
# Original measured horn motif, answered by cellos and high harp overtones.
orch+=track(60,[(2.2,5.8,57,65),(6.4,9.0,66,64),(11.0,14.5,62,66),(15.2,18.0,59,61),(21.3,25.1,64,66),(26,28.8,66,63),(31.0,34.6,62,65),(35.2,38.0,61,60),(41,44.8,57,63),(45.5,48.1,66,59)],-.22,.78,expr)
orch+=track(42,[(5.0,8.6,50,60),(15.0,19.2,54,61),(24.0,28.3,55,60),(34.0,38.2,54,59),(44.0,47.7,50,58)],.26,.48,expr)
orch+=track(46,[(1.6,4,74,50),(5.8,8.1,81,44),(10.8,13.1,78,49),(17.2,19.3,74,44),(22.4,24.9,79,47),(27.1,29.4,83,43),(32,34.8,78,48),(37.0,39.3,74,44),(42.1,44.6,76,48),(46,48.5,81,42)],.47,.55)
# Ring shimmer: sparse metallic resonances with controlled decay.
for a,p,pan in [(4.5,86,-.55),(12.8,81,.55),(22.2,83,-.34),(33.6,78,.38),(43.5,86,-.47)]:
 f=440*2**((p-69)/12);q=np.maximum(t-a,0);env=envelope(a,.075,1.9)
 z=sum(np.sin(2*np.pi*f*r*q)*v*np.exp(-q*d) for r,v,d in [(1,1,.1),(2.003,.36,.8),(3.01,.13,1.8)])
 orch+=stereo(z*env,pan)*.013
# Wide, slow-moving harmonic pad underneath the ensemble.
for j,(a,b,ch) in enumerate(segments):
 amp=(smooth(a,a+2) if a else np.ones(N))*(1-smooth(b-2,b) if b<52 else np.ones(N))
 for k,p in enumerate(ch):
  f=440*2**((p-69)/12);z=np.zeros(N)
  for m in [-1,0,1]:
   phase=rng.uniform(0,6.283);ff=f*2**(m*3.3/1200)
   z+=np.sin(2*np.pi*ff*t+phase+.21*np.sin(2*np.pi*(.13+.019*k)*t+phase))+.12*np.sin(4*np.pi*ff*t+phase)
  orch+=stereo(z/3*amp,-.55+.22*k)*.013
for c in range(2):
 orch[:,c]+=.0045*noise(110,680)*(.65+.35*np.sin(2*np.pi*t/23+c*1.2))
# Diffuse hall, preserving space and low dynamics.
rev=np.zeros_like(orch);L=int(3.3*sr);rt=np.arange(L)/sr
for c in range(2):
 ir=bp(rng.standard_normal(L),140,6500)*np.exp(-rt/.66)*(1-np.exp(-rt/.055));ir[:int(.04*sr)]=0
 ir*=.30/(np.sqrt(np.sum(ir**2))+1e-12)
 for delay,amp in [(.05,.10),(.085,.075),(.14,.055),(.21,.04)]:ir[int((delay+c*.009)*sr)]+=amp
 rev[:,c]=fftconvolve(orch[:,c]*.72+orch[:,1-c]*.28,ir)[:N]
full=np.tanh((orch+rev)*1.25)
# Wrap the four-second tail into the start, with raised-cosine overlap.
# Last sample -> first sample is the same continuous recording at t=48s.
loop=full[:48*sr].copy();n=4*sr;w=(.5-.5*np.cos(np.linspace(0,np.pi,n)))[:,None]
loop[:n]=full[48*sr:52*sr]*(1-w)+loop[:n]*w
loop*=.13/max(np.sqrt(np.mean(loop**2)),1e-9)
if np.max(np.abs(loop))>.82:loop*=.82/np.max(np.abs(loop))
print('length',len(loop)/sr,'peak',np.max(np.abs(loop)),'RMS',np.sqrt(np.mean(loop**2)),'seam delta',np.max(np.abs(loop[0]-loop[-1])))
write(os.environ.get('ASTRAL_WAV','saturn-ambience.wav'),sr,np.round(loop*32767).astype(np.int16))
