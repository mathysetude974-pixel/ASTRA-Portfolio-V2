"""Original ASTRAL travel stems, deterministic synthesis. Requires NumPy, SciPy and ffmpeg."""
import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
import subprocess, tempfile
sr=48000; duration=12; N=sr*duration; t=np.arange(N)/sr; rng=np.random.default_rng(4211)
out=Path(__file__).resolve().parents[1]/'public/audio'
# All partials and modulation frequencies are integer multiples of loop frequency.
def cyc(f,phase=0): return np.sin(2*np.pi*round(f*duration)/duration*t+phase)
def band(lo,hi):
 f=np.fft.rfftfreq(N,1/sr); z=np.fft.rfft(rng.normal(size=N)); shape=(1-np.exp(-(f/lo)**4))*np.exp(-(f/hi)**2); x=np.fft.irfft(z*shape,n=N); return x/(x.std()+1e-10)
base=band(30,120); mid=band(100,480); air=band(400,2300); fine=band(1700,6900)
rush=[]; tonal=[]
for c in range(2):
 phase=c*1.8
 x=.20*base*(.84+.16*cyc(.25,phase))+.115*(.7*mid+.3*band(95,650))*(.8+.20*cyc(.5,phase))+.053*(.5*air+.5*band(600,2800))*(.75+.25*cyc(.333,phase))+.011*fine
 # low resonant engine body and wide moving harmonics, no harsh white noise
 x+=.11*cyc(44,phase*.2)*(1+.11*cyc(.333,phase))+.047*cyc(73.416,phase*.5)
 rush.append(np.tanh(x*1.3)*.72)
 y=np.zeros(N)
 for k,(m,amp) in enumerate([(38,.065),(45,.054),(50,.05),(54,.035),(57,.028),(62,.024),(64,.013)]):
  hz=440*2**((m-69)/12)
  for v in (-1,0,1):
   p=rng.uniform(0,2*np.pi); f=round(hz*2**(v*5/1200)*duration)/duration
   z=np.sin(2*np.pi*f*t+p+.22*cyc(.25+k/12,phase+p))+.19*np.sin(4*np.pi*f*t+p)+.07*np.sin(6*np.pi*f*t+p)
   y+=amp*z*(.77+.23*cyc(.167+k/12,phase+k))/3
 y+=.008*band(140,1000); tonal.append(y)
for name,channels in [('travel-rush',rush),('travel-harmonic',tonal)]:
 a=np.column_stack(channels); a*=min(1,.84/max(abs(a).max(),1e-9));
 with tempfile.TemporaryDirectory() as d:
  wav=Path(d)/'stem.wav'; write(wav,sr,np.int16(a*32767)); subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-c:a','libvorbis','-q:a','6',str(out/(name+'.ogg'))],check=True)
 print(name,'peak',abs(a).max(),'RMS',np.sqrt(np.mean(a*a)), 'boundary', abs(a[0]-a[-1]).max())
# Audition of a representative 12-second flight (not the exact interactive mix).
u=t/duration; env=np.sin(np.pi*u)**1.6; approach=np.sin(np.pi*np.clip((u-.25)/.75,0,1))**1.4
preview=np.column_stack(rush)*env[:,None]*.72+np.column_stack(tonal)*approach[:,None]*1.15
with tempfile.TemporaryDirectory() as d:
 wav=Path(d)/'preview.wav';write(wav,sr,np.int16(np.clip(preview,-.99,.99)*32767)); subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-b:a','256k', '/mnt/data/ASTRAL_VOYAGE_SATURNE.mp3'],check=True)
