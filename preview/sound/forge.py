"""Synthesize the workshop's original effects and build a seekable stereo sound bank.
    python3 preview/sound/forge.py
The only existing sounds are the game cues rendered by classic.mjs. No music here.
Drop in a permitted recording at overrides/<cue>.wav to try another take.
"""
import json, math, subprocess
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE=Path(__file__).parent
TEMP=HERE.parent/'out'
REF=TEMP/'reference'
WAV=TEMP/'wave'
WAV.mkdir(parents=True,exist_ok=True)
SR=44100
TAU=2*np.pi
rng=np.random.default_rng(2721)
def axis(sec):
    return np.arange(round(sec*SR))/SR
def gate(t, total, attack, release):
    return np.clip(t/attack,0,1)*np.clip((total-t)/release,0,1)
def wave(f,phase=0):
    return np.sin(TAU*np.cumsum(f)/SR + phase)
def norm(x):
    return x/max(1e-9,np.mean(x**2)**.5)
def band(x,l,h,order=2):
    if not l: typ,cut='lowpass',h
    elif not h: typ,cut='highpass',l
    else: typ,cut='bandpass',[l,h]
    return signal.sosfilt(signal.butter(order,cut,btype=typ,output='sos',fs=SR),x,axis=0)
def air(t,l,h):
    return norm(band(rng.standard_normal(len(t)),l,h))
def drift(t,span=40):
    return norm(np.interp(t,np.arange(0,len(t)/SR+2/span,1/span),
                          rng.standard_normal(len(np.arange(0,len(t)/SR+2/span,1/span)))))
class Track:
    def __init__(self,sec):
        self.length=sec
        self.mix=np.zeros((round(sec*SR),2))
    def put(self,at,signal,pan=0):
        s=int(round(at*SR))
        n=min(len(signal),len(self.mix)-s)
        if n<=0: return
        p=(pan+1)*np.pi/4
        self.mix[s:s+n,0]+=signal[:n]*np.cos(p)[:n] if np.ndim(p) else signal[:n]*np.cos(p)
        self.mix[s:s+n,1]+=signal[:n]*np.sin(p)[:n] if np.ndim(p) else signal[:n]*np.sin(p)
    def hiss(self,at,sec,level,lo,hi,a=.003,d=4,pan=0):
        t=axis(sec)
        self.put(at,level*air(t,lo,hi)*gate(t,sec,a,sec*.21)*np.exp(-d*t/sec),pan)
    def thud(self,at,sec,vol,f0=152,f1=42,pan=0):
        t=axis(sec)
        f=f1+(f0-f1)*np.exp(-t/(sec*.102))
        # The second harmonic is audible even on a small speaker.
        v=wave(f)+.31*wave(1.981*f,.16)+.19*wave(2.983*f,.75)
        self.put(at,vol*np.tanh(v*1.39)*gate(t,sec,.0017,sec*.25)*np.exp(-4.17*t/sec),pan)
        self.hiss(at,sec,vol*.26,f1,3*f1,.003,4,pan)
    def plate(self,at,pitch,vol,ring=.39,pan=0):
        # Inharmonic partials of a struck metal plate with a fast broadband excitation.
        for f,amt,rel in [(1,1,1),(1.526,.64,.84),(2.138,.51,1.16),(3.613,.25,.52),(5.944,.18,.437),(8.301,.135,.28)]:
            freq=pitch*f
            if freq>13300:continue
            sec=ring*rel
            t=axis(sec)
            v=wave(freq*(1+.018*np.exp(-t/.015)),rng.uniform(0,TAU))
            self.put(at,vol*amt*v*gate(t,sec,.0006,sec*.21)*np.exp(-5*t/sec),pan)
        self.hiss(at,min(ring,.071),vol*.87,1600,8040,.001,6,pan)
    def valve(self,at,vol,side=0):
        self.hiss(at,.042,.63*vol,1200,6530,.0007,4.89,side)
        self.plate(at+.008,852,.361*vol,.111,side)
        self.thud(at+.021,.184,.63*vol,278,69,side)
        self.hiss(at+.041,.133,.21*vol,2023,9140,.012,4,side)
        self.plate(at+.127,422,.49*vol,.17,side)
        self.hiss(at+.132,.084,.24*vol,483,3369,.001,5,side)
    def valley(self,mix=.32,scale=1):
        reflected=band(self.mix,110,3500)
        for ms,amp,side in [(63,1,0),(87,.716,1),(185,.514,1),(227,.315,0),(402,.236,1),(533,.139,0)]:
            n=int(scale*ms*.001*SR)
            self.mix[n:,side]+=reflected[:-n,1-side]*mix*amp
    def loop(self,seconds):
        # Fold an overlap through the loop seam with an equal-power taper.
        n=round(seconds*SR)
        u=np.linspace(0,np.pi/2,len(self.mix)-n)[:,None]
        self.mix[:len(u)]=self.mix[n:]*np.cos(u)+self.mix[:len(u)]*np.sin(u)
        self.mix=self.mix[:n]
        self.length=seconds
    def finish(self,seamless=False):
        x=band(self.mix,31,16150,2)
        # Gentle shared peak softening, not independent L/R normalization.
        x=np.tanh(x/(np.quantile(abs(x),.99983)*1.25+1e-9)*1.38)
        if not seamless:
            x*=gate(axis(self.length),self.length,.0012,.044)[:,None]
        return x

def horn():
    a=Track(3.256)
    a.valve(.012,.183,-.15)
    a.hiss(.076,.889,.058,1148,6708,.084,1.62,.25)
    # As air pressure builds the three bells start at slightly different times.
    for onset,dur,gain in [(.107,.377,.87),(.691,1.338,1.)]:
        for i,(hz,vol,side) in enumerate([(221.3,.90,-.29),(282.8,.72,.1),(347.6,.61,.26),(447.4,.12,.06)]):
            attack=.048+.006*i
            t=axis(dur+.167)
            pressure=gate(t,dur+.167,attack,.234)**.7
            vib=drift(t,33)
            f=hz*(1.0-.056*np.exp(-t/.034)-.048*(1-pressure)+.0023*vib+.0019*np.sin(t*49+i))
            phase=TAU*np.cumsum(f)/SR
            v=np.zeros_like(t)
            for k,w in enumerate([1,.806,.478,.381,.317,.207,.122,.094,.052,.027,.02],1):
                v+=w*np.sin(k*phase+i*.581+k*.37+vib*.029*k)
            v=np.tanh(v*.896)
            v+=air(t,819,4400)*.095
            v*=pressure*(1+.063*drift(t,21)+.13*np.exp(-t/.186))
            a.put(onset+.009*i,v*gain*vol*.274,side)
        a.hiss(onset+dur,.5,.077,2187,9436,.024,4,-.305)
    a.hiss(2.061,1.12,.057,360,4800,.15,3,.39)
    a.valley(.475,1.48)
    return a.finish()

def travel():
    # A 4 s loop at 12 m/s. One rail joint every 6 m, one pair of bogies per half second.
    a=Track(4.66)
    t=axis(a.length)
    a.put(0,.061*air(t,39,134)+.022*air(t,180,306))
    for s in [-1,1]:
        runout=1+.127*drift(t,9)+.18*np.sin(t*TAU*4+s*.271)
        a.put(0,runout*(air(t,92,423)*.029+.018*air(t,1031,7026)+.012*air(t,2434,3376)),s*.84)
        f=51.25+.53*np.sin(TAU*.75*t)+.263*drift(t,10)
        a.put(0,.043*wave(f)+.015*wave(f*2.14)+.006*wave(f*3.99),s*.46)
    for i in range(10):
        at=i*.5
        for j,(delta,vol,pan) in enumerate([(.0,.96,-.36),(.113,.69,.18),(.244,.422,.26),(.345,.314,-.23)]):
            v=vol*rng.uniform(.82,1.08)
            a.thud(at+delta,.156,v*.297,179,66,pan)
            a.hiss(at+delta,.138,v*.179,330,2487,.001,5.3,pan)
            a.plate(at+delta+.008,374+rng.uniform(-4,6),.098*v,.20,pan)
            a.plate(at+delta+.015,1108+rng.uniform(-9,7),.029*v,.19,-pan)
        a.hiss(at+.005,.317,.05,622,5079,.053,2.2,.52*(-1)**i)
    for at in (.81,2.72):
        sec=.619
        t=axis(sec)
        a.put(at,.023*wave(1833+drift(t,11)*19)*np.sin(t*np.pi/sec)**2,.718)
    a.loop(4)
    return a.finish(seamless=True)

def draft():
    a=Track(5.17)
    for s in (-.93,.93):
        t=axis(a.length)
        breath=(1+.17*drift(t,1.51)+.045*drift(t,5))
        a.put(0,(.033*air(t,67,385)+.016*air(t,332,1177)+.005*air(t,1423,5802))*breath,s)
    a.loop(4.5)
    return a.finish(seamless=True)

def charge():
    a=Track(.458)
    t=axis(.344)
    opening=np.clip(t/.33,0,1)
    f=126*9.4**opening
    p=TAU*np.cumsum(f+drift(t,88)*5)/SR
    arc=np.sin(p+.214*np.sin(p*1.61))+.42*np.sin(p*2.034)+.2*np.sin(3.17*p)
    a.put(0,(arc*.171+.12*air(t,466,8442)+.15*wave(97-59*opening))*gate(t,.344,.076,.017)*(.62+.89*opening))
    for i,at in enumerate((.005,.117,.199,.265)):
        s=(-1)**i*.347
        a.hiss(at,.082,.191,2043,10441,.002,4,s)
        a.plate(at,538+143*i,.094,.15,s)
        a.thud(at,.087,.231,184,78,s)
    a.hiss(.262,.103,.18,120,888,.061,1)
    return a.finish()

def discharge():
    a=Track(1.63)
    a.thud(.003,.675,1.219,187,46)
    a.thud(.088,.563,.701,98,37,.16)
    a.hiss(0,.064,1.157,631,11673,.0006,5)
    a.hiss(.006,.312,.71,96,2251,.002,5.5)
    a.hiss(.028,.726,.359,52,423,.015,4.3)
    a.plate(.012,272,.41,.287)
    a.plate(.023,1787,.152,.376)
    t=axis(.429)
    p=TAU*np.cumsum(93+2413*np.exp(-t/.049))/SR
    # Doppler sweep: the bolt passes the camera and vanishes into the valley.
    a.put(.014,(np.sin(p)+.27*np.sin(2.17*p))*.39*gate(t,.422,.009,.201)*np.exp(-5*t),np.tanh((t-.044)*12)*.665)
    a.hiss(.051,.304,.225,2013,7831,.012,3,.58)
    a.valve(.239,.368,-.44)
    a.hiss(.278,1.286,.134,191,2062,.062,4.46,.35)
    a.hiss(.346,1.09,.113,76,355,.042,3.15,-.46)
    a.valley(.383,1.17)
    return a.finish()


def ricochet(a,at,lev,side):
    for j in range(3):
        tm=at+rng.uniform(.008,.054)+(.099*j)
        a.plate(tm,rng.uniform(1146,2427),lev*(.62**j),rng.uniform(.12,.51),side)
    a.hiss(at,.34,lev*.35,2818,9159,.017,4,side)
def contact(kind,i):
    a=Track(2.29 if kind=='destroy' else 1.15)
    base=[337,430,274][i]
    a.plate(.002,base,.658,.407,-.087)
    a.plate(.017,base*1.92,.227,.613,.094)
    a.thud(.012,.471,.752,181,52)
    a.hiss(.001,.153,.566,512,6750,.001,5)
    a.hiss(.004,.37,.43,106,1140,.004,5)
    if kind=='destroy':
        for j,(at,gain) in enumerate([(.012,1.26),(.175,.877),(.285,.564)]):
            p=(j-1)*.448
            a.thud(at,.923,gain*1.2,153-j*20,35,p)
            a.hiss(at,1.017,.706*gain,43,333,.008,5,p)
            a.hiss(at,1.399,.269*gain,462,4753,.012,5,p)
        a.hiss(.186,1.97,.162,128,901,.21,2.744,.274)
        for j in range(16):
            ricochet(a,rng.uniform(.314,1.412),rng.uniform(.015,.084),rng.uniform(-.94,.94))
        a.valley(.414,1.22)
    elif kind=='hurt':
        a.thud(.019,.8,1.1,91,39)
        a.plate(.038,133,.391,.784,.427)
        a.hiss(.061,.792,.209,154,3970,.007,3,-.41)
        a.valve(.312,.255,.541)
    else:
        for j in range(3):
            ricochet(a,rng.uniform(.075,.378),rng.uniform(.041,.121),rng.uniform(-.925,.925))
        t=axis(.412)
        a.put(.033,.19*wave(1009+4416*np.exp(-t/.079))*np.exp(-7*t)*gate(t,.41,.004,.079),-.56)
        a.valley(.301,.63)
    return a.finish()
def vent(stop):
    a=Track(1.841 if stop else 1.443)
    a.valve(.008,.438,-.319)
    if stop:
        t=axis(1.218)
        v=1+.176*drift(t,33)
        f=1217+119*np.cos(2.5*t)+12*drift(t,19)
        sound=(wave(f)+wave(f*1.021)*.32+wave(f*.472)*.75)*.108+.064*air(t,1701,6692)
        a.put(.044,sound*gate(t,1.218,.141,.429)*v, .51)
        a.thud(.717,.518,.35,178,51)
        a.plate(.785,295,.132,.574,-.404)
        a.hiss(.69,1.065,.184,676,7812,.051,3,-.419)
    else:
        t=axis(1.402)
        a.put(0,(.127*air(t,76,460)+.04*air(t,814,2781))*np.sin(t*np.pi/1.402)**1.79,-np.cos(t*np.pi/1.402)*.916)
        a.put(.108,.156*wave(46+174*np.exp(-t/.181))*gate(t,1.15,.061,.807))
        a.thud(.104,.69,.527,123,39)
        for s in [-1,1]:
            a.hiss(.168+s*.061,.933,.143,1772,10174,.058,3.29,.74*s)
        a.hiss(.106,.564,.26,243,1373,.021,3.57)
    a.valley(.217)
    return a.finish()
def console(which):
    a=Track({'warning':.97,'lock':.36,'reload':.72,'tick':.226}[which])
    if which=='reload':
        a.valve(.006,.619,.34)
        a.plate(.212,397,.182,.418,-.33)
        a.hiss(.179,.312,.104,521,4915,.011,4,-.28)
        a.thud(.244,.288,.519,250,77)
        a.plate(.26,1913,.075,.42)
    elif which=='warning':
        for at in [0,.299,.598]:
            t=axis(.215)
            f=610+209*np.exp(-t/.046)
            a.put(at,.216*(wave(f)+.268*wave(f*1.993))*gate(t,.215,.011,.136))
            a.hiss(at,.103,.045,2812,4179,.01,3.32)
    else:
        a.valve(.001,.246,.14)
        a.plate(.037,1136,.112,.122,-.101)
        if which=='lock':
            a.plate(.092,1748,.077,.20)
            a.thud(.084,.141,.24,374,188)
    return a.finish()

def override(key,signal):
    path=HERE/'overrides'/(key+'.wav')
    if not path.exists(): return signal
    fs,x=wavfile.read(path)
    if x.dtype.kind=='i': x=x.astype(float)/(2**(x.dtype.itemsize*8-1))
    elif x.dtype.kind!='f': raise ValueError('Use signed PCM or float WAV')
    if x.ndim==1: x=np.column_stack([x,x])
    if x.shape[1]!=2: raise ValueError('Need mono or stereo')
    if fs!=SR: x=resample(x,fs)
    if key in ['rail','air','wind'] and abs(len(x)-len(signal))>32:
        raise ValueError(key+' requires exactly %.3f seconds to match its loop or envelope'%(len(signal)/SR))
    if len(x)<.03*SR or len(x)>10*SR: raise ValueError('Unsupported length for '+key)
    return x
def resample(x,fs):
    g=math.gcd(fs,SR)
    return signal.resample_poly(x,SR//g,fs//g,axis=0)
def legacy(name):
    file=next(REF.glob(name+'-*.raw'))
    x=np.fromfile(file,dtype='<f4').astype(float)
    rate=int(file.stem.split('-')[-1])
    if rate!=SR: x=resample(x,rate)
    return np.column_stack([x,x])

# Approximate K-weighted energy in the loudest 200 ms, so A/B comparisons
# are not simply a loud vs quiet choice. Final mixes are checked with ebur128.
def level(x):
    y=band(x,67,None)+.473*band(x,1580,None,1)
    n=min(len(x),round(.20*SR))
    power=np.concatenate([[0],np.cumsum(np.mean(y*y,axis=1))])
    return np.sqrt(np.max(power[n:]-power[:-n])/n)
def match(x):
    gain=min(.84/np.max(abs(x)),.131/level(x))
    return x*gain

if __name__=='__main__':
    cues={'horn':horn(),'rail':travel(),'air':draft(),'boost':vent(False),'brake':vent(True),
          'wind':charge(),'launch':discharge(),'destroy':contact('destroy',2),'hurt':contact('hurt',1)}
    for index in range(3): cues['impact'+str(index)]=contact('impact',index)
    for k in ['tick','warning','lock','reload']: cues[k]=console(k)
    block=np.zeros((round(SR*.125),2))
    stream=[block]
    cue_times={}
    cursor=len(block)
    for bank in ['old','new']:
        for key in cues:
            if bank=='old' and (key in ['air','impact1','impact2']): continue
            raw=legacy('impact' if key=='impact0' else key) if bank=='old' else override(key,cues[key])
            assert np.all(np.isfinite(raw)) and np.max(np.abs(raw))>0,key
            data=match(raw)
            cue_times[bank+'/'+key]=[cursor,len(data)]
            cursor+=len(data)+len(block)
            stream.extend([data,block])
            print(bank,key,len(data),round(20*np.log10(level(data)),2),round(np.max(abs(data)),3))
            wavfile.write(WAV/(bank+'-'+key+'.wav'),SR,(data*32767).astype('<i2'))
    full=TEMP/'stereo.wav'
    wavfile.write(full,SR,(np.vstack(stream)*32767).astype('<i2'))
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(full),'-map_metadata','-1',
                    '-codec:a','libmp3lame','-b:a','192k','-ar',str(SR),str(HERE/'effects.mp3')],check=True)
    (HERE/'cues.json').write_text(json.dumps({'rate':SR,'samples':cursor,'timing':cue_times},indent=2)+'\n')
