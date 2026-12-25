"""Original instrumental score for ASTRAL; no external samples. 32-bar loop."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
import subprocess,sys
R=48000; bpm=72; beat=60/bpm; bars=32; N=round(R*beat*4*bars)
rng=np.random.default_rng(1102)
mix=np.zeros((N,2),np.float32)
def add(x,b,pan=0):
    i=round(b*beat*R)%N; x=np.asarray(x,dtype=np.float32); n=min(len(x),N-i)
    g=np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],np.float32)
    mix[i:i+n]+=x[:n,None]*g
    if n<len(x):mix[:len(x)-n]+=x[n:,None]*g

def clock(d):return np.arange(round(R*d),dtype=np.float64)/R
def hz(n):return 440*2**((n-69)/12)
def ep(n,d,v):
    t=clock(d+.8); f=hz(n); p=2*np.pi*f*t
    env=(1-np.exp(-t/.007))*np.exp(-t/2.1)*np.exp(-np.maximum(t-d,0)/.18)
    bell=np.sin(p+(.65*np.exp(-t/.55)+.15)*np.sin(2*p))+.19*np.sin(2*p+.15*np.sin(p))+.075*np.sin(7*p)*np.exp(-t/.09)
    return v*env*bell*(1+.055*np.sin(2*np.pi*3.3*t))
def bass(n,d,v):
    t=clock(d+.25); p=2*np.pi*hz(n)*t
    env=(1-np.exp(-t/.013))*np.exp(-t/1.35)*np.exp(-np.maximum(t-d,0)/.085)
    return v*env*(np.sin(p)+.23*np.sin(2*p)+.09*np.sin(3*p))
def filt(x,lo,hi=None):
    return sosfilt(butter(2,[lo,hi] if hi else lo,fs=R,btype='bandpass' if hi else 'highpass',output='sos'),x)
def drum(kind,v):
    t=clock({'kick':.36,'snare':.23,'hat':.12}[kind]); n=rng.normal(0,1,len(t))
    if kind=='kick':return v*(np.sin(2*np.pi*(48*t+4.6*(1-np.exp(-t/.035))))*np.exp(-t/.095)+.025*filt(n,1000,3600)*np.exp(-t/.012))*(1-np.exp(-t/.003))
    if kind=='snare':return v*(.55*filt(n,650,4800)*np.exp(-t/.062)+.22*np.sin(2*np.pi*178*t)*np.exp(-t/.045))*(1-np.exp(-t/.002))
    return v*filt(n,4200,8500)*np.exp(-t/.035)*(1-np.exp(-t/.002))
# Dmaj9 / C#m7 F#7 / Bm9 / E13 / Amaj9 / G#m7 C#7 / F#m9 / A13
chords=[([54,57,61,64,69],38),([52,56,59,61,66],37),([54,57,60,64,69],35),([52,56,62,66,69],40),([52,56,59,61,71],33),([54,59,61,66,71],44),([52,54,57,61,68],42),([55,59,61,66,69],45)]
melodies=[[(.75,76),(1.75,73),(2.5,71)],[(.5,73),(2.25,69),(3.5,71)],[(0.5,74),(1.75,73),(3,69)],[(1,68),(2.5,71),(3.5,73)],[(.5,76),(1.5,78),(2.75,76)],[(1,73),(2.25,71),(3.25,68)],[(.75,69),(2.0,73),(3,76)],[(.5,74),(2,71),(3,69)]]
for bar in range(bars):
    at=bar*4; ch,root=chords[bar%8]
    for pos,d,vol in [(0,1.65,.10),(2.0 if bar%2==0 else 2.25,1.10,.068)]:
        for j,n in enumerate(ch):add(ep(n,d*beat,vol*(.85+rng.random()*.3)),at+pos+j*.018,(-.37+j*.17))
    for pos,n,d in [(0,root,1.45),(1.75,root+12,.60),(2.5,root+7,.70),(3.5,root,.36)]:add(bass(n,d*beat,.16 if pos==0 else .105),at+pos)
    if bar%16 not in [0,1]:
        for pos,n in melodies[bar%8]:
            if bar>=16 and bar%4==1:n-=12
            add(ep(n,.55*beat,.10),at+pos+.025,.27)
            add(ep(n,.40*beat,.023),at+pos+.39,-.38)
    # relaxed backbeat, swung eighths with slight human timing
    for pos in ([0,2.55] if bar%2==0 else [0,1.55,2.75]):add(drum('kick',.26),at+pos)
    for pos in [1.035,3.035]:add(drum('snare',.20),at+pos,-.06)
    for j in range(8):add(drum('hat',.038 if j%2==0 else .022),at+j*.5+(.07 if j%2 else 0)+rng.uniform(-.012,.012),.22 if j%2 else -.17)
# Short stereo room echoes, circular to retain a seamless transition.
room=mix.copy()
for delay,g in [(.071,.07),(.137,.045),(.227,.025)]:mix+=g*np.roll(room[:,::-1],round(delay*R),axis=0)
del room
mix=sosfilt(butter(2,10500,fs=R,output='sos'),mix,axis=0).astype(np.float32)
# Subtle tape saturation, no fake vinyl crackle competing with real fire.
mix=np.tanh(mix*1.8); mix*=.16/np.sqrt(np.mean(mix**2)); mix=np.tanh(mix*1.05)*.94
out=Path(sys.argv[1] if len(sys.argv)>1 else 'public/audio/beach-score.ogg')
tmp=out.with_suffix('.tmp.wav');sf.write(tmp,mix,R,subtype='PCM_24');subprocess.run(['ffmpeg','-y','-v','error','-i',str(tmp),'-c:a','libvorbis','-q:a','6',str(out)],check=True);tmp.unlink()
print('score',len(mix)/R,'s, RMS',20*np.log10(np.sqrt(np.mean(mix**2))),'dBFS, peak',20*np.log10(np.max(abs(mix))))
