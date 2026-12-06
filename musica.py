import numpy as np,wave,sys
SR=44100;BPM=100;beat=60/BPM;DUR=float(sys.argv[1]) if len(sys.argv)>1 else 100
N=int(SR*DUR);L=np.zeros(N);R=np.zeros(N)
rng=np.random.default_rng(7)
def nota(m):return 440*2**((m-69)/12)
def add(sig,t0,pan=0.5,g=1.0):
    i=int(t0*SR);j=min(N,i+len(sig))
    if i>=N:return
    L[i:j]+=sig[:j-i]*g*(1-pan)*2**.5*.7;R[i:j]+=sig[:j-i]*g*pan*2**.5*.7
def marimba(f,d=0.6):
    t=np.arange(int(SR*d))/SR
    s=np.sin(2*np.pi*f*t)*np.exp(-t*7)+0.35*np.sin(2*np.pi*f*4*t)*np.exp(-t*22)+0.12*np.sin(2*np.pi*f*10*t)*np.exp(-t*45)
    s[:60]*=np.linspace(0,1,60);return s
def bajo(f,d):
    t=np.arange(int(SR*d))/SR;s=np.sin(2*np.pi*f*t)+.25*np.sin(2*np.pi*2*f*t)
    env=np.minimum(1,t/0.01)*np.exp(-t*2.2);return s*env
def pad(fs,d):
    t=np.arange(int(SR*d))/SR;s=sum(np.sin(2*np.pi*f*t+np.sin(2*np.pi*.3*t)*.5)+.5*np.sin(2*np.pi*f*1.003*t) for f in fs)/len(fs)
    env=np.minimum(1,t/0.6)*np.minimum(1,(d-t)/0.6);return s*env
def shaker(d=0.08):
    n=rng.standard_normal(int(SR*d));n=np.diff(n,prepend=0);t=np.arange(len(n))/SR;return n*np.exp(-t*60)
def kick():
    t=np.arange(int(SR*.25))/SR;f=110*np.exp(-t*18)+45;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*12)
# progresión C - G - Am - F  (en Do mayor, cálida)
prog=[(48,[60,64,67]),(43,[59,62,67]),(45,[60,64,69]),(41,[60,65,69])]
melo=[[72,76,79,76, 74,72,74,76],[74,71,74,79, 77,76,74,71],[72,76,81,79, 76,74,72,74],[72,77,81,77, 76,74,72,74]]
bar=4*beat;t=0;b=0
while t<DUR:
    raiz,acorde=prog[b%4]
    add(pad([nota(m) for m in acorde],bar+0.3),t,0.5,0.10)
    add(bajo(nota(raiz),beat*1.5),t,0.5,0.32);add(bajo(nota(raiz),beat*1.5),t+beat*2,0.5,0.26);add(bajo(nota(raiz+7),beat),t+beat*3.5,0.5,0.18)
    sec=(b//4)%4
    if b>=2:
        for k,m in enumerate(melo[b%4]):
            if sec==3 and k%2:continue
            add(marimba(nota(m)),t+k*beat/2,0.35+0.3*(k%2),0.22)
    for k in range(4):
        if b>=1:add(kick(),t+k*beat,0.5,0.28 if k%2==0 else 0.18)
    for k in range(8):add(shaker(),t+k*beat/2+beat/4,0.7,0.05)
    t+=bar;b+=1
# fades
fi=int(SR*1.5);fo=int(SR*3);L[:fi]*=np.linspace(0,1,fi);R[:fi]*=np.linspace(0,1,fi);L[-fo:]*=np.linspace(1,0,fo);R[-fo:]*=np.linspace(1,0,fo)
st=np.stack([L,R],1);st/=np.abs(st).max()*1.12
w=wave.open('musica.wav','w');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((st*32767).astype(np.int16).tobytes());w.close()
print('ok',DUR)
