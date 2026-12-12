"""Second Orbit — 48 bars in F sharp minor at 128 BPM.
Run from the project root with g++ installed. Requires NumPy, SciPy and FFmpeg.
The hand-coded instruments, drum samples, effects and score are all original."""
import ctypes as C, math, subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np
from scipy import signal as sg
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.io import wavfile
sr=48000
st=5625  # 16th note
beat=4*st
N=48*16*st
rng=np.random.default_rng(199302)
rs=rng.random
pi=np.pi
def load_voice():
    # On Linux the loaded library remains mapped after its file is removed.
    source = Path(__file__).resolve().with_name('osc.cpp')
    with TemporaryDirectory(prefix='maelstrom-lib-') as directory:
        library = Path(directory).resolve() / 'osc.so'
        subprocess.run(['g++', '-O3', '-shared', '-fPIC', str(source),
                        '-o', str(library)], check=True)
        return C.CDLL(str(library)).voice

osc = load_voice()
osc.argtypes=[C.c_void_p,C.c_int,C.c_int]+[C.c_double]*8
osc.restype=None
def zeros():return np.zeros((N,2),np.float32)
drums,low,back,link,top,echo,room,fx=[zeros() for _ in range(8)]
def axis(d):return np.arange(int(d*sr))/sr
def noise(t):return rng.standard_normal(len(t))
def filt(x,hz,kind='lowpass',order=2):
    return sg.sosfilt(sg.butter(order,hz,fs=sr,btype=kind,output='sos'),x,axis=0).astype(np.float32)
def high(x,hz,order=2): return filt(x,hz,'highpass',order)
def band(x,lo,hi,order=2): return filt(x,[lo,hi],'bandpass',order)
def pos(i): return i*16
def gainpan(p):return (np.cos((p+1)*pi/4)*1.414,np.sin((p+1)*pi/4)*1.414)
def add(b,x,i,gain=1,pan=0,send=0,verb=0):
    a=round(i*st)%N
    n=min(len(x),N-a)
    y=x[:,None]*np.asarray(gainpan(pan),dtype=np.float32)[None,:]*gain if x.ndim==1 else x*gain
    for dest,L in ((b,1),(echo,send),(room,verb)):
        if L:
            dest[a:a+n]+=y[:n]*L
            if n<len(y):dest[:len(y)-n]+=y[n:]*L
def hz(m):return 440*2**((m-69)/12)
def synth(b,p,i,m,d,g,pan=0,base=1400,env=3400,res=.91,bend=0,send=0,v=0,spread=0):
    gate=d*st/sr
    release=[.031,.48,.095,.095,.02,.12,.06][p]
    count=math.ceil((gate+release)*sr)
    unison=[(0,0,1)] if spread==0 else [(0.,0.,.72),(-spread,-.73,.46),(spread*.89,.73,.46)]
    if p==1:unison=[(-spread,-.82,.52),(.4*spread,0,.36),(spread,.82,.52)]
    for det,pn,amp in unison:
        wav=np.empty(count,np.float32)
        osc(wav.ctypes.data,count,p,hz(m),gate,rs() if p else .045,det,base,env,res,bend)
        add(b,wav,i,g*amp,pan+pn*(1-abs(pan)),send,v)
# Percussion is synthesized once, then triggered from the pattern table.
t=axis(.465)
phase=2*pi*(47.8*t+122*.023*(1-np.exp(-t/.023))+1140*.00105*(1-np.exp(-t/.00105))+6*.12*(1-np.exp(-t/.12)))
kick=(np.sin(phase)+.16*np.sin(2*phase-.5)*np.exp(-t*14)+.25*high(noise(t),3900)*np.exp(-t*770))
kick=np.tanh(kick*1.8)*np.minimum(t*3000,1)*np.exp(-t*5.4-np.maximum(0,t-.195)*16)
t=axis(.4)
snap=np.sin(2*pi*(187*t+236*.013*(1-np.exp(-t/.013))))*np.exp(-t*28)
snare=band(noise(t),1000,11000)*np.exp(-t*16)
clap=band(noise(t),730,5950,3)
clap*=sum([np.exp(-np.maximum(0,t-a)*n)*(t>=a) for a,n in [(0,145),(.011,159),(.022,140),(.031,19)]])
sd=high(np.tanh((.54*snap+.28*snare+1.13*clap)*1.9),128)
t=axis(.42)
metal=np.prod([np.sign(np.sin(2*pi*f*t)) for f in [433,565,811,1052]],axis=0)
hh=band(.7*noise(t)+.35*metal,7070,16190,3)
oh=hh*np.exp(-t*15)*np.minimum(1,t*1200)
ch=hh[:3400]*np.exp(-t[:3400]*62)
rim=band(noise(t),1550,2350)*np.exp(-t*51)+.32*np.sin(2*pi*t*918)*np.exp(-t*62)
t=axis(2.7)
crash=band(noise(t),5500,15400)*(.65+.2*np.sin(75*t)+.1*np.sin(112*t))*np.exp(-2.65*t)*np.minimum(1,t*50)
def roll(i,b):
    for k in range(3):
        t=axis(.32)
        tom=np.sin(2*pi*((152-k*23)*t+2.55*(1-np.exp(-t/.021))))*np.exp(-t*13)
        add(drums,tom,i+k*1.5,.31+.04*k,(k-1)*.5,0,.45)
def rush(i,d,g=.19):
    t=axis(st/sr*d)
    u=t/t[-1]
    a=noise(t)
    w=sum([band(a,f,f*2.45)*np.exp(-((u-c)/.23)**2) for f,c in [(320,.1),(750,.39),(1700,.64),(3550,.89),(5890,1.1)]])
    add(fx,w*u**2.3*np.minimum(1,(1-u)*380),i,g,.15,.08,.42)
    add(fx,crash,i+d,.14,-.35,.02,.62)
    add(fx,crash[::-1],i+d-len(crash)/st,.099,.25,.0,.21)
    t=axis(1.82)
    sub=np.sin(2*pi*(34*t+70*.177*(1-np.exp(-t/.177))))*np.exp(-t*3)*np.minimum(1,t*150)
    add(fx,sub,i+d,.17)
# (bass, four-note voicing, arpeggio)
voices={
 'f':(30,[54,57,61,68],[66,73,78,81,85,80]),
 'd':(38,[50,57,61,66],[62,69,74,78,81,85]),
 'a':(33,[52,57,61,71],[64,69,73,76,81,83]),
 'e':(28,[52,56,59,66],[64,71,76,80,83,78]),
 'b':(35,[54,59,62,69],[59,66,71,74,78,81]),
 'c':(37,[52,56,61,68],[61,68,73,76,80,83]),
 'x':(37,[53,56,61,71],[61,68,73,77,80,83])
}
# Two related 8-bar phrases, a driving filter break, then the full reprise.
changes='dfaedebx'+'dfaebecx'+'ffdafeex'+'dbfa'+ 'deex'+'dfaedebx'+'dfaebecx'
assert len(changes)==48
theme=[
 [(0,78,3.1),(4,76,.82),(5,73,1.9),(8,69,2.7),(11,73,1.66),(14,74,1.82)],
 [(0,73,4.6),(6,69,1.5),(8,66,1.94),(11,69,1.22),(13,71,1.28),(15,73,.8)],
 [(0,76,3.5),(4,73,.8),(5,69,1.84),(8,64,2.33),(11,69,1.8),(14,73,1.54)],
 [(0,71,4.2),(6,68,1.75),(8,71,2.15),(11,76,2.7),(14,80,1.35)],
 [(0,78,3.2),(4,76,.86),(5,73,1.9),(8,69,1.68),(10,73,1.65),(12,74,2.55),(15,78,.86)],
 [(0,80,3.4),(4,78,1.9),(6,76,1.7),(8,71,3.44),(12,68,1.25),(14,71,1.08)],
 [(0,74,2.6),(3,73,1.7),(6,71,2.7),(9,69,1.75),(12,66,1.6),(14,71,1.55)],
 [(0,68,3.4),(4,73,2.74),(8,77,3.1),(11,73,1.25),(13,77,2.6)],
 [(0,78,2.4),(3,74,1.5),(6,71,2.4),(9,69,1.34),(11,71,1.5),(13,74,1.7),(15,78,.73)],
 [(0,80,2.5),(3,76,1.8),(6,71,2.42),(9,68,1.47),(11,71,1.44),(13,76,2.4)],
 [(0,80,3.25),(4,76,1.18),(6,73,1.9),(8,68,2.15),(11,76,1.56),(14,73,1.43)],
 [(0,77,3.2),(4,73,1.28),(6,68,1.1),(8,73,3.52)]
]
pumps=np.ones(N,np.float32)
def pump(i):
    start=i*st
    t=axis(.35)
    pumps[start:start+len(t)]=1-.855*np.exp(-np.maximum(t-.016,0)**1.55/.049)
for bar,s in enumerate(changes):
    i=pos(bar); r,chord,arp=voices[s]
    body=bar<16 or bar>=32
    peak=bar>=32
    stop=bar in [15,31,47]
    bridge=24<=bar<=31
    for q in range(4):
        j=i+4*q
        if (not bridge or (bar>=28 and bar<31) or (bar==24 and q==0)) and not(stop and q>=3) and not(bar in (7,23,39) and q==3):
            add(drums,kick,j,.643)
            pump(j)
        if q%2 and (not bridge or bar>=28) and not(stop and q==3):
            add(drums,sd,j+.038,.332,-.033,.018,.35)
        if not bridge and not(stop and q>=2):
            add(drums,oh,j+2,.214+.021*(q%2),.22,0,.15)
            add(drums,ch,j+.06,.127,-.33)
            if bar%8>=2 or peak:
                add(drums,ch,j+3.039,.117+rs()*.053,-.23,0,.08)
            if q%2 or peak:add(drums,ch,j+1.035,.092+rs()*.033,.38)
        if not bridge and (bar%8 in [3,5,7] or not body) and q%2==0:add(drums,rim,j+3.05,.162,-.26,.24,.37)
    if bar in (7,23,39):roll(i+12,bar)
    if bar in (3,11,19,35,43):add(drums,sd,i+15,.18,.4,.27,.15)
    if bar in (15,47):
        for j in [8,10,11,12,12.5,13,13.5]:add(drums,sd,i+j,.13+.021*(j-8),.08,.12,.21)
    if 28<=bar<=31:
        for q in range([4,8,16,26][bar-28]):
            m=i+q*[4,2,1,.5][bar-28]
            add(drums,sd[::1],m,.09+.056*(bar-28+q/26),.33*math.sin(m*pi*.72),0,.24)
    if bar in [0,8,16,24,32,40]:
        add(fx,crash,i,.21,.33,.065,.40)
    if not bridge:
        # Root pedals and octave pickups.
        for j in range(0,16,4):
            if stop and j>=12:break
            if bar in (7,23,39) and j==12:break
            synth(low,0,i+j+.01,r,1.47,.30,0,150,345,.87)
            synth(low,0,i+j+2,r,1.65 if body and bar%4<2 else .96,.61,0,215,690+(j%8)*63,1.31)
            if bar%4>=2 or not body:
                synth(low,0,i+j+3.02,r+12 if (j%8==4 or rs()>.47) else r,.82,.32,0,190,846,1.16)
            if not body or (peak and j==8):
                synth(low,0,i+j+1,r+12,.81,.25,0,212,935,1.3)
    else:
        synth(low,0,i,r,13.8,.30,0,93,148,.8)
    # Warm sweeping chorus strings under the beat, or syncopated brass stabs.
    for k,m in enumerate(chord):
        if body or bridge:
            synth(back,1,i,m,14.5 if not stop else 11,.139 if not bridge else .134,(k%2-.5)*.36,1250 if peak else 930,1875 if not bridge else 960,.76,0,0,.245,9.5)
        if peak or bar%8>=4 or 16<=bar<=23:
            for j in ([2,6,9,12] if not bridge else [2,6,10,14]):
                if stop and j>9: break
                synth(back,5,i+j,m,1.54 if j!=9 else 1,.083 if not peak else .098,.2*(-1)**k,540,3150,.88,0,.087,.22,5.7)
    # Rapid pulse-width arpeggio, inspired by the SID. Filter opens every four bars.
    for j in range(16):
        if stop and j>=12:break
        step=[0,1,3,2,0,1,4,3,1,2,3,1,0,3,2,4][j]
        pitch=arp[step]
        if body or bridge:
            lvl=(.073 if peak else .061) if not bridge else .112
            if bar%8 in (0,1) and not peak and body and j%2==1: continue
            synth(link,4 if not bridge else 3,i+j,pitch,.71 if not bridge else .95,lvl*(.62+.35*int(j%2==0)),.75*math.sin(j*.87+.52*bar),1130+(bar%4)*476,2400,1.05,0,.33,.35)
        elif j not in (4,7,10,15) or (bar%4>=2 and j!=15):
            note=r+([12,24,12,24,12,19,12,12,24,12,24,12,19,12,24,12][j])
            if j in (6,14):note=chord[2]
            sweep=.5+.5*math.sin((j/16+bar)*pi*.49-1.25)
            synth(link,6,i+j,note,.84 if j not in (3,9) else 1.83,.217 if j%3==0 else .16,.1,152+sweep*540,500+sweep**2*(5350 if j%3==0 else 2600),2.35,0,.32,.24)
    # A stereo echo passes between the two upper registers.
    if bar%8 in (1,3,5) and not bridge:
        for j,k in [(3,1),(6,0),(10,2),(12,3),(15,1)]:
            synth(link,3,i+j+.04,arp[k]+(12 if k<2 else 0),.81,.079, .63*(-1)**k,1890,4370,1.2,0,.38,.55,5.3)
    if body:
        row=bar%16
        row=row if row<8 else (row-8 if row<12 else row-4)
        for j,m,d in theme[row]:
            vol=.222 if peak else .210
            synth(top,2,i+j,m,d,vol*(1 if d>=1.5 else .81),0,2470 if peak else 1950,3240,1.04,-.124 if d>2.2 else -.038,.285,.38,11.9)
            if peak or (8<=bar and d>2.2):
                synth(top,4,i+j+.021,m+12,d*.91,.043,.04,2460,2440,.87,-.085,.175,.32)
    elif not bridge:
        if bar%2==1:
            for j,k in [(1,2),(3,4),(6,3),(10,1),(12,2)]:
                synth(top,3,i+j,arp[k],1.9,.173,.17,1720,4280,1.48,-.029,.47,.56,7.5)
    else:
        for j,k in [(0,2),(3,3),(6,4),(10,2),(14,1)]:
            synth(top,2,i+j,arp[k]-12,2.41,.147,-.05,1760,2110,.94,-.072,.42,.62,12.3)
for b,d in [(8,16),(16,32),(24,18),(32,64),(40,15),(48,30)]:rush(b*16-d,d,.23)
print('Mixing',flush=True)
def rms(y):return round(20*np.log10((np.mean(y*y))**.5),2)
def report(label,b):print(label,rms(b),round(float(abs(b).max()),3),flush=True)
# Circular ping-pong delay and convolution reverb preserve the tails on repeat.
wet=zeros()
taps=band(echo,438,5700)
for j in range(1,6):
    wet+=np.roll(taps[:,::(-1 if j%2 else 1)],j*3*st,axis=0)*.54**(j-1)
room+=wet*.39
irT=axis(1.95)
for c in range(2):
    ir=band(noise(irT),250,7360,1)*np.exp(-irT*3.9)*(1-np.exp(-irT*19))*(irT>.023)
    ir=ir/(ir@ir)**.5
    rv=sg.oaconvolve(room[:,c],ir.astype(np.float32))
    rv[:len(rv)-N]+=rv[N:]
    wet[:,c]+=rv[:N]*.77
for label,b in zip(['drums','bass','chord','arp','lead','echo','fx'],[drums,low,back,link,top,wet,fx]):report(label,b)
pumpEnv=pumps.reshape(-1,1)
mix=drums+low*pumpEnv+high(back,159)*(.26+.74*pumpEnv)+high(link,152)*(.43+.57*pumpEnv)+high(top,190)*(.68+.32*pumpEnv)+high(wet,258)*(.57+.43*pumpEnv)+fx
mix=band(mix,27,18800)
report('before mastering',mix)
# Soft bus drive followed by a linked stereo lookahead limiter.
mix=np.tanh(mix*.998)
level=maximum_filter1d(abs(mix).max(axis=1),5100,mode='wrap',origin=2020)
gain=uniform_filter1d(.83/np.maximum(level,.79),size=840,mode='wrap')
mix*=gain[:,None]
report('master',mix)
with TemporaryDirectory(prefix='maelstrom-wav-') as directory:
    master = str(Path(directory).resolve() / 'orbit.wav')
    wavfile.write(master,sr,(mix*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',master,'-codec:a','libmp3lame','-b:a','224k','-metadata','title=Second Orbit','-metadata','album=Maelstrom II','dist/second-orbit.mp3'],check=True)
