import ctypes as C, numpy as np
import os
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
sr=48000; N=14*sr; t=np.arange(N)/sr; rng=np.random.default_rng(1128)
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
  for tt in np.arange(0,14,.025):events.append((int(tt*sr),2,11,int(np.interp(tt,xx,yy))))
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
# Harmony: Dm(add9) -> Bbmaj7(#11) -> C(add9) -> D(add9), a bright suspended resolution.
# The score is original and locked to visual landmarks, not a stock music loop.
segments=[(.22,3.50,[38,45,50,57,64,65]),(3.46,6.47,[34,41,50,57,64,65]),(6.43,9.32,[36,43,52,55,62,67]),(9.28,13.05,[38,45,54,57,64,69])]
expr=[(0,50),(.32,98),(1.5,62),(3.4,76),(5.6,99),(6.5,83),(8.2,104),(9.3,119),(10.7,103),(12.0,72),(13.1,32),(14,0)]
orch=np.zeros((N,2))
# Low strings and upper divisi, four sections staggered subtly.
for i,(patch,part,pan,g) in enumerate([(42,0,-.22,.95),(48,1,-.45,.85),(49,2,.42,1.12),(48,3,-.58,.9),(49,4,.58,.75)]):
 notes=[]
 for a,b,ch in segments:
  p=ch[part];notes.append((a+.025*i,b-.10,p,82 if i<2 else 74));
  if part==3:notes.append((a+.11,b-.22,ch[5],67))
 orch+=track(patch,notes,pan,g,expr)
# Horns enter with a deliberate three-note motif, then return in full at formation.
mel=[(1.36,2.25,57,76),(2.25,3.38,62,81),(3.6,4.7,65,80),(4.74,6.34,64,78),(6.65,7.55,67,87),(7.6,8.95,64,82),(9.35,10.5,69,98),(10.55,12.8,66,86)]
orch+=track(60,mel,-.13,1.45,[(0,65),(1,75),(4,85),(7,91),(9.3,116),(11,98),(13,40),(14,0)])
# Lower horn chords, subtle trombone in climax, no constant fanfare.
horn=[]
for a,b,ch in segments:
 for p in [ch[1],ch[2]+12]:horn.append((a+.17,b-.14,p,72 if a<9 else 90))
orch+=track(60,horn,.20,.85,expr)
orch+=track(57,[(.03,.7,38,93),(6.48,7.4,43,78),(9.28,10.65,38,95),(9.32,10.7,45,85)],.05,.56,expr)
# Wordless sampled choir behind the strings and a sparse harp pattern.
choir=[]
for a,b,ch in segments:
 for p in ch[3:]:choir.append((max(.8,a+.3),b-.12,p,68 if a<9 else 82))
orch+=track(52,choir,.0,.75,[(0,0),(.8,40),(3.5,67),(6.4,78),(9.3,100),(11.8,67),(13.2,0)])
harp=[(3.52,4.55,62,57),(3.8,4.75,69,58),(4.08,5.1,76,59),(6.5,7.5,67,56),(6.8,7.85,74,59),(7.1,8.15,79,52),(9.33,10.4,62,66),(9.58,10.7,69,61),(9.84,10.9,76,64),(10.08,11.3,81,57),(11.24,12.8,76,45)]
orch+=track(46,harp,.4,.6)
orch+=track(47,[(.015,1.2,38,115),(3.45,4.3,34,78),(6.42,7.3,36,83),(8.52,9.16,38,70),(9.30,10.8,38,108)],-.15,.85)
# A wide hybrid score bed, lightly detuned and filtered; adds orchestral depth without a stock soundtrack.
for j,(a,b,ch) in enumerate(segments):
 amp=smooth(a,a+.6)*(1-smooth(b-.36,b+.32))
 for k,p in enumerate(ch):
  f=440*2**((p-69)/12); z=np.zeros(N)
  for m in [-1,0,1]:
   phase=rng.uniform(0,6.283);ff=f*2**(m*3.7/1200)
   z+=np.sin(2*np.pi*ff*t+phase+.18*np.sin(2*np.pi*(.19+.03*k)*t+phase))+.19*np.sin(4*np.pi*ff*t+phase)
  orch+=stereo(z/3*amp,(-.6+.24*k))*.012*(1+.14*j)
# Room: separate stereo diffuse IR with pre-delay, early reflections and decaying tail.
rev=np.zeros_like(orch); L=int(2.8*sr); rt=np.arange(L)/sr
for c in range(2):
 ir=bp(rng.standard_normal(L),180,7200)*np.exp(-rt/0.48)*(1-np.exp(-rt/.045));ir[:int(.035*sr)]=0
 ir*=.20/(np.sqrt(np.sum(ir**2))+1e-12)
 for delay,amp in [(0.046,.11),(.078,.075),(.12,.06),(.19,.038)]:ir[int((delay+c*.006)*sr)]+=amp
 rev[:,c]=fftconvolve(orch[:,c]*.75+orch[:,1-c]*.25,ir)[:N]
orch=(orch+rev*.95)*1.05
# Cinematic effects: instant sub impact and a broadband shock, a secondary formation swell,
# final large low drum accent and glitter instead of a simple white-noise rush.
q=t
impact=(.34*np.sin(2*np.pi*(37*q+79*.082*(1-np.exp(-q/.082))))+.18*noise(26,115))*envelope(0,.006,.61)
crack=.12*noise(150,1450)*envelope(0,.004,.25)+.065*noise(1200,6500)*envelope(0,.002,.14)
rumble=.052*noise(38,185)*envelope(.04,.08,1.9)
fx=stereo(impact+crack+rumble)
for c in range(2):
 fx[:,c]+=.038*noise(160,3100)*smooth(.04,.55)*(1-smooth(1.6,4.1))
 fx[:,c]+=.026*noise(500,4600)*smooth(5.7,9.25)*(1-smooth(9.4,10.4))
 fx[:,c]+=.065*noise(900,6800)*envelope(9.28,.013,.77)
 # subdued trailing spatial texture
 fx[:,c]+=.014*noise(180,900)*smooth(3.1,5.0)*(1-smooth(11.6,14))
q=np.maximum(t-9.28,0);fx+=stereo(.20*np.sin(2*np.pi*(43*q+45*.1*(1-np.exp(-q/.1))))*envelope(9.28,.008,.7))
# A handful of bell-like stars, harmonically related and placed across stereo.
for at,p,pan,amp in [(3.9,81,-.67,.009),(5.4,76,.65,.008),(7.3,79,-.55,.010),(9.6,81,.55,.012),(10.9,88,-.25,.009),(11.5,85,.7,.008)]:
 q=np.maximum(t-at,0);f=440*2**((p-69)/12);x=(np.sin(2*np.pi*f*q)+.28*np.sin(2*np.pi*f*2.01*q))*envelope(at,.022,.65);fx+=stereo(x,pan)*amp
mix=orch+fx
# Master, soft peaks, stereo balance and final seamless silence.
mix*= (1-smooth(12.65,14))[:,None];mix[:96]*=np.linspace(0,1,96)[:,None]
print('orch peak/rms',np.max(np.abs(orch)),np.sqrt(np.mean(orch**2)),'fx peak/rms',np.max(np.abs(fx)),np.sqrt(np.mean(fx**2)))
# Broad soft limiter avoids overloading on the click, while preserving orchestral dynamics.
mix=np.tanh(mix*1.8);mix*=.89/max(np.max(np.abs(mix)),.89);print('master peak',np.max(np.abs(mix)),'RMS',np.sqrt(np.mean(mix**2)))
for sec in range(14): print(sec,round(20*np.log10(np.sqrt(np.mean(mix[sec*sr:(sec+1)*sr]**2))+1e-9),1))
write(os.environ.get('ASTRAL_WAV','astral_orchestral.wav'),sr,np.round(mix*32767).astype(np.int16))
