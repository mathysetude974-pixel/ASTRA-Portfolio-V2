import ctypes as C, numpy as np
import os
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
sr=48000; N=52*sr; t=np.arange(N)/sr; rng=np.random.default_rng(28291)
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
# Jupiter: D pedal, darker suspended harmonies, then open D-major resolution.
segments=[(0,9,[38,45,50,57,62,69]),(8,17,[34,41,50,53,62,67]),(16,25,[43,50,55,58,62,69]),(24,33,[36,43,55,60,64,67]),(32,41,[33,45,52,57,62,67]),(40,52,[38,45,50,57,62,69])]
expr=[(0,73),(6,97),(11,80),(16,106),(22,88),(29,111),(35,91),(42,105),(48,81),(52,73)]
orch=np.zeros((N,2))
for patch,part,pan,g in [(43,0,-.16,1.1),(42,1,.32,.91),(48,2,-.46,.85),(49,3,-.58,.82),(48,4,.54,.81),(52,5,.06,.66)]:
 notes=[]
 for a,b,ch in segments:
  pitch=ch[part]
  if notes and notes[-1][2]==pitch:
   old=notes.pop();notes.append((old[0],b,pitch,old[3]))
  else:notes.append((a,b,pitch,74 if part<2 else 62))
 orch+=track(patch,notes,pan,g,expr)
# A rising four-note brass motif answered by lower strings.
orch+=track(60,[(1.2,4.0,50,70),(4.1,6.2,57,73),(6.3,8.2,62,77),(8.4,11.5,65,71),(13,15.7,62,69),(17.4,20.3,55,71),(20.4,23.5,62,77),(24.5,27.5,67,76),(28,31.5,64,70),(33.5,36.3,57,70),(36.4,39.5,62,78),(41.1,44,66,74),(44.2,47.2,69,70)],-.22,.98,expr)
orch+=track(57,[(4.2,8.2,38,59),(9,13,46,62),(19,23.4,43,62),(26,30,48,66),(34,38,45,64),(41,46,38,67)],.19,.55,expr)
orch+=track(42,[(3.2,6.5,45,63),(10.0,13.8,50,62),(18.0,21.4,50,65),(25.0,29.2,55,63),(34,37.9,52,64),(43,46.5,50,62)],.31,.54,expr)
# Sparse low orchestral percussion, no continuous beat.
orch+=track(47,[(3.8,5,38,62),(8.2,10,34,66),(16.4,18,43,64),(24.2,26,36,68),(32.5,34,33,65),(40.2,42,38,68)],0,.60)
orch+=track(46,[(2,4,74,46),(7.5,9.5,81,42),(14.2,16,77,44),(21.8,24,79,47),(29.6,32,76,43),(37.8,40,74,46),(45,47.5,81,44)],.47,.39)
# Atmospheric low pressure surges evoking a gas giant, not a literal recording.
for c in range(2):
 orch[:,c]+=.009*noise(32,115)*(.56+.44*np.sin(2*np.pi*t/13+c*.8)**2)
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
write(os.environ.get('ASTRAL_WAV','jupiter-ambience.wav'),sr,np.round(loop*32767).astype(np.int16))
