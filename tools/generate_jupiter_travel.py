"""Original looped stereo Jupiter travel effects. NumPy, SciPy, ffmpeg."""
import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
import tempfile, subprocess, sys
sr=48000; duration=16; N=sr*duration; t=np.arange(N)/sr; rng=np.random.default_rng(64181)
out=Path(__file__).resolve().parents[1]/'public/audio'
def osc(f,phase=0):return np.sin(2*np.pi*round(f*duration)/duration*t+phase)
def noise(lo,hi):
 f=np.fft.rfftfreq(N,1/sr); z=np.fft.rfft(rng.normal(size=N)); a=np.fft.irfft(z*(1-np.exp(-(f/lo)**4))*np.exp(-(f/hi)**2),n=N);return a/(a.std()+1e-10)
low=noise(24,100); body=noise(70,280); wind=noise(210,1150); high=noise(1200,4400)
rush=[]; harmonic=[]
for c in range(2):
 p=c*1.75; swell=.5+.5*osc(.1875,p); turbulence=.64+.36*osc(.4375,p+.5)*osc(.8125,p*.8)
 x=.18*low*(.8+.2*swell)+.13*body*turbulence+.07*(.65*wind+.35*noise(180,1450))*(.45+.55*swell)+.014*high
 # Slow doppler-like pressure surges, paired subharmonic resonance.
 x+=.09*np.sin(2*np.pi*36*t+.60*osc(.25,p)+p*.15)*(.6+.4*swell)+.045*np.sin(2*np.pi*54*t+1.4*osc(.1875,p))*turbulence
 x+=.035*noise(330,780)*(.5+.5*osc(.3125,p+1))**3
 rush.append(np.tanh(x*1.18)*.8)
 y=np.zeros(N)
 # D/A pedal with expanding suspended upper harmony; layered bowed-like partials.
 for k,(note,amp) in enumerate([(38,.078),(45,.064),(50,.058),(57,.047),(62,.032),(64,.021),(67,.023),(69,.016)]):
  f=440*2**((note-69)/12)
  for voice in range(3):
   hz=round(f*2**((voice-1)*6/1200)*duration)/duration; ph=rng.uniform(0,2*np.pi)
   angle=2*np.pi*hz*t+ph+.20*osc(.1875+k/16,p+ph)
   env=.70+.30*osc(.125+(k%4)/16,p+k+voice)
   y+=amp*env*(np.sin(angle)+.22*np.sin(2*angle)+.09*np.sin(3*angle))/3
 # Delicate distant resonance with smooth periodic envelope.
 y+=.022*osc(293.66,p*.4)*(.5+.5*osc(.25,p+1))**4+.009*noise(130,900)
 harmonic.append(y)
def encode(name,a,kind):
 a=np.asarray(a); a*=min(1,.82/max(np.abs(a).max(),1e-9));
 with tempfile.TemporaryDirectory() as d:
  wav=Path(d)/'stem.wav';write(wav,sr,np.int16(a*32767));subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),*(['-c:a','libvorbis','-q:a','6'] if kind=='ogg' else ['-b:a','256k']),str(name)],check=True)
 print(name.name, 'peak',round(float(np.abs(a).max()),4),'rms',round(float(np.sqrt(np.mean(a*a))),4),'seam',round(float(np.abs(a[0]-a[-1]).max()),4))
r=np.column_stack(rush);h=np.column_stack(harmonic)
encode(out/'jupiter-travel-rush.ogg',r,'ogg');encode(out/'jupiter-travel-harmonic.ogg',h,'ogg')
u=t/duration; env=np.sin(np.pi*u)**1.7; rise=np.sin(np.pi*np.clip((u-.15)/.85,0,1))**1.2
encode(Path(sys.argv[1]) if len(sys.argv)>1 else out/'jupiter-travel-preview.mp3',r*env[:,None]*.74+h*rise[:,None]*.8,'mp3')
