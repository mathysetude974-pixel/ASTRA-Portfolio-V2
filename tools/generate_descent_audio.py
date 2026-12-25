"""Original periodic synthesized sound design; no external samples. Requires numpy and ffmpeg."""
import numpy as np
import subprocess
from pathlib import Path
SR=48000
OUT=Path(__file__).resolve().parents[1]/'public/audio'
rng=np.random.default_rng(11011)
def period_noise(n, low, high):
    f=np.fft.rfftfreq(n,1/SR)
    w=(f/np.maximum(f,low))**3/(1+(f/high)**6)
    w*=1/(1+(low/np.maximum(f,.01))**6)
    a=np.fft.rfft(rng.standard_normal(n))*w
    a[0]=0
    x=np.fft.irfft(a,n);return x/(np.std(x)+1e-9)
def write(name,a):
    a=np.asarray(a,dtype=np.float32);a=np.tanh(a*1.15)*.85
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libvorbis','-q:a','5',str(OUT/(name+'.ogg'))],input=a.tobytes(),check=True)
    print(name, 'peak', np.max(abs(a)), 'RMS', np.sqrt(np.mean(a*a)))
D=24;n=SR*D;t=np.arange(n)/SR
# Low pressure wave, broadband turbulence and high-frequency air hiss; smoothly periodic.
base=period_noise(n,24,110);mid=period_noise(n,100,550);hiss=period_noise(n,600,2500)
st=[]
for k in range(2):
    gust=.72+.19*np.sin(2*np.pi*3*t/D+k*.75)+.09*np.sin(2*np.pi*11*t/D+k*1.2)
    pulse=np.sin(2*np.pi*39*t+.65*np.sin(2*np.pi*7*t/D))+.42*np.sin(2*np.pi*54*t+.4*k)
    st.append(gust*(.14*base+.11*mid+.025*hiss+.035*pulse+.05*period_noise(n,80,1100)))
write('descent-rush',np.stack(st,axis=1))
# Long, dark harmonic resonance; all frequencies and envelopes repeat at 24 s.
st=[]
for k in range(2):
    x=np.zeros(n)
    for i,f in enumerate([55,82.4069,110,164.8138,220,329.6276]):
        f=round(f*D)/D
        phase=2*np.pi*f*t+.25*np.sin(2*np.pi*(i+2)*t/D+k*.8)
        env=.62+.24*np.sin(2*np.pi*t/D+i*.85)+.09*np.sin(2*np.pi*3*t/D+i)
        x+= (.085/(1+i*.40))*env*(np.sin(phase)+.20*np.sin(2*phase+.4*k))
    x+=.026*period_noise(n,90,500)
    st.append(x)
write('descent-harmonic',np.stack(st,axis=1))
# A gentle forest dusk bed: wind moving through leaves and sparse synthetic bird calls.
D=40;n=D*SR;t=np.arange(n)/SR
common=period_noise(n,90,420);st=[]
for k in range(2):
    gust=.58+.22*np.sin(2*np.pi*3*t/D+k*.8)+.10*np.sin(2*np.pi*7*t/D+k)
    x=gust*(.036*common+.028*period_noise(n,500,2000)+.015*period_noise(n,1800,4600))
    st.append(x)
a=np.stack(st,axis=1)
for i,when in enumerate([2.6,7.9,12.4,18.3,23.5,29.1,35.2]):
    pan=rng.uniform(.12,.88);freq=rng.uniform(1600,2800)
    for j in range(2+i%3):
        length=.15+.035*(j%2);m=int(SR*length);u=np.arange(m)/SR;f=freq*(1+.12*j)
        env=np.sin(np.pi*np.arange(m)/(m-1))**2
        phase=2*np.pi*(f*u+350*u*u/length)+.4*np.sin(2*np.pi*24*u)
        call=.047*env*(np.sin(phase)+.15*np.sin(2*phase))
        start=int((when+j*.23)*SR)
        for k,g in enumerate([np.sqrt(1-pan),np.sqrt(pan)]):a[start:start+m,k]+=call*g
write('forest-arrival',a)
