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
import sys
planet=sys.argv[1]
profiles={
 'beach': ([(38,45,50,54,57,66),(35,42,54,57,62,66),(43,50,55,59,62,67),(40,47,52,55,59,64),(33,45,52,57,64,71),(38,45,50,54,57,66)], [(42,0,-.18,.55),(49,1,.32,.42),(48,2,-.48,.56),(49,3,.48,.50)], 0, [66,69,74,73,71,66,67,71,69,64,66,69,66,62], 53),
 'mars': ([(38,45,50,53,57,62),(34,41,53,57,62,65),(43,50,55,58,62,67),(36,43,55,60,64,67),(33,45,52,55,61,69),(38,45,50,53,57,62)], [(43,0,-.22,.85),(42,1,.3,.83),(48,2,-.55,.76),(49,3,.5,.72),(52,5,.04,.40)], 60, [50,53,57,62,60,57,55,58,62,64,61,57,53,50], 74),
 'moon': ([(38,45,50,54,57,66),(35,42,54,57,62,69),(43,50,55,59,62,66),(33,45,52,57,64,71),(40,47,52,55,59,66),(38,45,50,54,57,66)], [(43,0,-.14,.55),(42,1,.3,.6),(49,2,-.5,.73),(48,3,.5,.60),(52,5,.04,.48)], 73, [69,66,62,66,69,71,67,66,64,62,66,71,69,66], 55),
 'earth': ([(38,45,50,54,57,66),(35,42,54,57,62,66),(43,50,55,59,62,67),(40,47,55,59,64,67),(33,45,52,57,61,69),(38,45,50,54,57,66)], [(43,0,-.14,.72),(42,1,.3,.81),(48,2,-.52,.82),(49,3,.45,.80),(52,5,.05,.58)], 68, [62,66,69,74,71,69,67,71,74,76,73,69,66,62], 67)
}
chords,parts,lead,melody,vel=profiles[planet]
segments=[(i*8,min(52,i*8+9 if i<5 else 52),ch) for i,ch in enumerate(chords)]
expr=[(0,72),(6,94),(12,82),(19,100),(25,83),(32,106),(39,87),(45,98),(48,78),(52,72)]
orch=np.zeros((N,2))
for patch,part,pan,g in parts:
 notes=[]
 for a,b,ch in segments:
  pitch=ch[part]
  if notes and notes[-1][2]==pitch:
   old=notes.pop();notes.append((old[0],b,pitch,old[3]))
  else:notes.append((a,b,pitch,65 if part<2 else 58))
 orch+=track(patch,notes,pan,g,expr)
starts=[1.1,4.6,8.4,11.4,15.6,18.2,21.6,25,28.8,32.7,36.5,40.4,44,46.1]
orch+=track(lead,[(a,min(a+2.8,47.9),p,vel+(i%3)*3) for i,(a,p) in enumerate(zip(starts,melody))],-.18,.62 if planet=='beach' else (.83 if planet!='moon' else .65),expr)
if planet=='mars':
 orch+=track(47,[(a,a+1.5,chords[i//2][0],66+(i%2)*6) for i,a in enumerate([.8,4.8,8.8,12.8,16.8,20.8,24.8,28.8,32.8,36.8,40.8,44.8])],0,.57)
 orch+=track(57,[(a+.4,b-1,ch[0]+12,61) for a,b,ch in segments],.23,.48,expr)
else:
 orch+=track(46,[(a+.4+k*1.6,a+2+k*1.6,ch[2+k%4]+12,43+k%2*5) for a,b,ch in segments for k in range(4)],.48,.47)
 if planet=='earth':orch+=track(60,[(a+1,b-1,ch[3],62) for a,b,ch in segments],-.32,.58,expr)
 else:orch+=track(8,[(a+2,a+4,ch[5]+12,44) for a,b,ch in segments],.24,.24)
for j,(a,b,ch) in enumerate(segments):
 amp=(smooth(a,a+2) if a else np.ones(N))*(1-smooth(b-2,b) if b<52 else np.ones(N))
 for k,p in enumerate(ch):
  f=440*2**((p-69)/12); phase=rng.uniform(0,6.283)
  z=np.sin(2*np.pi*f*t+phase+.23*np.sin(2*np.pi*.13*t+phase))+.2*np.sin(2*np.pi*f*1.0017*t+phase)
  orch+=stereo(z*amp,-.55+.22*k)*.012
for c in range(2):orch[:,c]+=(.006 if planet=='mars' else .003)*noise(45,390)*(.65+.35*np.sin(2*np.pi*t/16+c*1.2)**2)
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
write(os.environ.get('ASTRAL_WAV',f'{planet}-ambience.wav'),sr,np.round(loop*32767).astype(np.int16))
