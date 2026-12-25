import ctypes as C, numpy as np
import os
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
sr=48000; N=52*sr; t=np.arange(N)/sr; rng=np.random.default_rng(1185)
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
# Original slow orchestral score, D(add9) at both ends for the handoff.
segments=[(0,10,[38,45,54,57,64,69]),(9,20,[35,42,54,57,61,69]),(19,30,[43,50,54,59,62,69]),(29,40,[33,45,52,57,62,69]),(39,52,[38,45,54,57,64,69])]
expr=[(0,74),(6,91),(13,76),(22,93),(30,72),(37,89),(44,78),(52,74)]
orch=np.zeros((N,2))
for patch,part,pan,g in [(42,0,-.20,.75),(49,1,-.48,1.05),(48,2,.35,.72),(49,3,-.57,.92),(49,4,.55,.74),(52,5,.08,.65)]:
 notes=[]
 for a,b,ch in segments:
  notes.append((a,b,ch[part],69 if part<2 else 61))
 orch+=track(patch,notes,pan,g,expr)
# A restrained motif, not a second trailer climax.
orch+=track(60,[(4.5,7.8,69,62),(12.3,15.5,66,64),(16.2,18.7,64,60),(23,26.5,67,65),(32,35.3,69,65),(41,44.6,66,60),(45,47.8,64,56)],-.18,.57,expr)
orch+=track(46,[(2,4,76,52),(6.8,9,81,47),(14,16,73,49),(18,20,76,46),(24,26,74,50),(27.5,29.7,81,45),(34,36,76,48),(42,44,78,46),(46,48,81,43)],.4,.52)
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
loop*=.14/max(np.sqrt(np.mean(loop**2)),1e-9)
if np.max(np.abs(loop))>.82:loop*=.82/np.max(np.abs(loop))
print('length',len(loop)/sr,'peak',np.max(np.abs(loop)),'RMS',np.sqrt(np.mean(loop**2)),'seam delta',np.max(np.abs(loop[0]-loop[-1])))
write(os.environ.get('ASTRAL_WAV','galaxy-ambience.wav'),sr,np.round(loop*32767).astype(np.int16))
