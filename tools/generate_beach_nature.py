import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
sr=48000; dur=40; n=sr*dur; t=np.arange(n)/sr; rng=np.random.default_rng(49182)
def band(lo,hi):
    x=sosfilt(butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=n)); return x/(np.std(x)+1e-9)
def smooth(x): return np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def save(name,x,rms):
    # circular crossfade across the final 2 seconds, output 38 s
    l=2*sr; w=(.5-.5*np.cos(np.linspace(0,np.pi,l)))[:,None]; a=x[:-l].copy();a[:l]=x[-l:]*(1-w)+a[:l]*w
    a*=rms/(np.sqrt(np.mean(a*a))+1e-9);a=np.tanh(a);write('/tmp/astral11m-'+name+'.wav',sr,(a*32767).astype(np.int16));print(name,a.shape,np.max(abs(a)),np.sqrt(np.mean(a*a)))
# Multiple rolling wave fronts: low surge, breaking foam, and slower wash returning to sea.
waves=np.zeros((n,2)); shared=band(55,510); hiss=band(360,4800)
for c in range(2):
    surge=np.zeros(n); foam=np.zeros(n)
    for start in [-5,1.8,8.4,15.7,23.1,29.5,36.6]:
        q=t-start-c*.16; surge+=np.exp(-((q-1.6)/2.0)**2); foam+=smooth(q/1.05)*np.exp(-np.maximum(q-1.05,0)/1.55)*(q>0)
    waves[:,c]=shared*(.15+.55*surge)+band(90,920)*(.10+.30*surge)+hiss*(.05+.19*foam)+band(750,6500)*(.035+.20*foam)
save('waves',waves,.135)
wind=np.zeros((n,2)); common=band(95,720)
for c in range(2):
    swell=.45+.26*np.sin(2*np.pi*t/12.1+c*.6)+.14*np.sin(2*np.pi*t/4.7+c*.9)
    wind[:,c]=(common*.7+band(180,1400)*.3)*swell+band(1100,3600)*.065
save('wind',wind,.07)
fire=np.column_stack([band(170,1800),band(170,1800)])*.016
for a in rng.uniform(.01,dur-.09,390):
    length=rng.uniform(.012,.12); k=min(int(length*sr),n-int(a*sr)); z=np.arange(k)/sr
    raw=sosfilt(butter(2,[rng.uniform(250,900),rng.uniform(2200,7000)],btype='bandpass',fs=sr,output='sos'),rng.normal(size=k))
    raw/=max(np.std(raw),.001); pop=raw*(1-np.exp(-z/.00065))*np.exp(-z/rng.uniform(.004,.026))*rng.uniform(.035,.21)
    pan=rng.uniform(-.15,.65); i=int(a*sr);fire[i:i+k]+=pop[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])
save('fire',fire,.095)
