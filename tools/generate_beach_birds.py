"""Original procedural distant seabird calls; not a field recording."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
import subprocess
sr=48000; dur=58; rng=np.random.default_rng(42137); out=np.zeros((sr*dur,2),np.float32)
def call(start,length,base,pan,level):
    t=np.arange(int(sr*length))/sr; u=t/length
    # Mew / laughing gull-like contour, irregular vibration and breath.
    f=base*(.72+.43*np.sin(np.pi*u)**.7+.12*np.sin(2*np.pi*u))*(1+.027*np.sin(2*np.pi*19*t)+.012*np.sin(2*np.pi*37*t))
    ph=2*np.pi*np.cumsum(f)/sr
    x=sum(a*np.sin(k*ph+.11*np.sin(2*np.pi*26*t)*k) for k,a in enumerate([.46,.82,.52,.24,.13,.065],1))
    breath=sosfilt(butter(2,[850,3300],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    env=np.sin(np.pi*u)**.8*(.82+.18*np.sin(2*np.pi*15*t))
    x=(x+.28*breath)*env*level
    x=sosfilt(butter(2,[400,3900],fs=sr,btype='bandpass',output='sos'),x)
    i=int(start*sr); p=np.clip(pan+.15*(u-.5),-.9,.9); stereo=x[:,None]*np.column_stack((np.sqrt((1-p)/2),np.sqrt((1+p)/2)))
    out[i:i+len(t)]+=stereo
    # faint diffuse echoes, no hard loop boundary
    for delay,gain in [(.065,.11),(.14,.065),(.24,.035)]:
        j=i+int(delay*sr);out[j:j+len(t)]+=stereo[:,::-1]*gain
for start,l,b,p,v in [(2.1,.58,760,-.48,.72),(2.85,.45,890,-.37,.51),(12.8,.73,660,.58,.58),(13.78,.42,810,.50,.40),(24.1,.54,950,-.2,.53),(24.83,.36,830,-.05,.45),(25.43,.46,710,.13,.36),(39.4,.87,740,.62,.65),(40.5,.39,860,.45,.41),(50.1,.68,630,-.62,.53)]:call(start,l,b,p,v)
out*=.42/max(np.max(np.abs(out)),1e-9)
path=Path(__file__).resolve().parents[1]/'public/audio/beach-birds.ogg'
write('/tmp/astral-beach-birds.wav',sr,(out*32767).astype(np.int16));subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/astral-beach-birds.wav','-c:a','libvorbis','-q:a','5',str(path)],check=True)
print(path, 'peak',np.max(abs(out)))
