import numpy as np, wave
SR=44100; BPM=118; beat=60/BPM; bar=4*beat
TOTAL=280.0
N=int(SR*TOTAL); out=np.zeros((N,2))
rng=np.random.default_rng(7)
def midi(m): return 440*2**((m-69)/12)
def add(sig,t0,pan=0.0,gain=1.0):
    i=int(t0*SR); j=min(N,i+len(sig))
    if i>=N: return
    s=sig[:j-i]*gain
    out[i:j,0]+=s*(1-pan)/1; out[i:j,1]+=s*(1+pan)/1
def env(n,a=0.005,r=0.1):
    e=np.ones(n); na=int(a*SR); nr=int(r*SR)
    e[:na]=np.linspace(0,1,na); e[-nr:]=np.linspace(1,0,nr); return e
def kick():
    t=np.arange(int(0.35*SR))/SR
    f=50+90*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*9)
def hat(open_=False):
    n=int((0.18 if open_ else 0.05)*SR); x=rng.standard_normal(n)
    x=np.diff(np.concatenate([[0],x]))
    return x*np.exp(-np.arange(n)/SR*(18 if open_ else 70))*0.35
def clap():
    n=int(0.2*SR); x=rng.standard_normal(n)
    e=np.exp(-np.arange(n)/SR*25); return x*e*0.5
def bass(m,dur):
    t=np.arange(int(dur*SR))/SR; f=midi(m)
    s=np.sign(np.sin(2*np.pi*f*t))*0.3+np.sin(2*np.pi*f*t)*0.7
    # simple lowpass
    k=np.ones(12)/12; s=np.convolve(s,k,'same')
    return s*env(len(t),0.005,0.05)*0.5
def pad(notes,dur):
    t=np.arange(int(dur*SR))/SR; s=np.zeros(len(t))
    for m in notes:
        for d in (-0.08,0.08):
            s+=np.sin(2*np.pi*midi(m)*(1+d/100)*t)+0.3*np.sin(2*np.pi*2*midi(m)*t)
    return s/len(notes)*env(len(t),0.4,0.6)*0.18
def pluck(m,dur=0.25):
    t=np.arange(int(dur*SR))/SR
    s=(np.sin(2*np.pi*midi(m)*t)+0.4*np.sin(2*np.pi*2*midi(m)*t))*np.exp(-t*12)
    return s*0.22
# Am F C G
prog=[(57,[57,60,64],45),(53,[53,57,60],41),(48,[48,52,55,60],36),(55,[55,59,62],43)]
nbars=int(TOTAL/bar)
K=kick(); H=hat(); HO=hat(True); C=clap()
for b in range(nbars):
    t0=b*bar; root,ch,bn=prog[b%4]
    intro=b<8; outro=b>=nbars-8; breakdown=(nbars//2-4)<=b<(nbars//2)
    add(pad([n+12 for n in ch],bar+0.3),t0,0,1.0)
    if not intro:
        for i in range(8):
            add(bass(bn if i%2==0 else bn+12,beat/2*0.9),t0+i*beat/2,0,0.9 if not breakdown else 0.4)
    if not intro and not breakdown:
        for i in range(4): add(K,t0+i*beat,0,0.9)
        for i in (1,3): add(C,t0+i*beat,0.1,0.5)
        for i in range(8): add(HO if i%2 else H,t0+i*beat/2+ (beat/2 if False else 0),-0.3,0.6 if i%2 else 0.4)
    if b>=16 and not breakdown and not outro:
        arp=[ch[0]+24,ch[1]+24,ch[2]+24,ch[1]+24]
        for i in range(8): add(pluck(arp[i%4]),t0+i*beat/2,0.35*(1 if i%2 else -1),1.0)
# master: fade in/out, normalize, soft limit
t=np.arange(N)/SR
fade=np.minimum(1,t/3)*np.minimum(1,(TOTAL-t)/6)
out*=fade[:,None]
out=np.tanh(out*1.2); out/=np.max(np.abs(out))*1.12
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
