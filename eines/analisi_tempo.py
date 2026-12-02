# Analisi del tempo de 99% segur: busca el BPM i la fase que millor encaixen amb els atacs (onsets).
# Us: python3 analisi_tempo.py canco.wav   (cal: pip install librosa)
import librosa, numpy as np, sys
y, sr = librosa.load(sys.argv[1], sr=44100, mono=True)
hop=128; fr=sr/hop
oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
t = np.arange(len(oenv))/fr
def comb(P, t0):
    g = np.arange(t0, t[-1]-0.1, P); fi=np.round(g*fr).astype(int); return oenv[fi].mean()
best=None
for b in np.arange(157.8,158.2,0.005):
    P=60/b
    for t0 in np.arange(0,P,0.001):
        s=comb(P,t0)
        if best is None or s>best[0]: best=(s,b,t0)
print("best", best)
s,b,t0=best; P=60/b
# phase check: beat vs offbeat strength
print("on-beat", comb(P,t0), "off-beat", comb(P,(t0+P/2)%P))
# low band (kick) and mid (snare) per beat-in-bar
S=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop)); f=librosa.fft_frequencies(sr=sr,n_fft=2048)
low=S[(f>30)&(f<120)].sum(0); mid=S[(f>1500)&(f<5000)].sum(0)
lowd=np.maximum(0,np.diff(low,prepend=low[0])); midd=np.maximum(0,np.diff(mid,prepend=mid[0]))
beats=np.arange(t0,t[-1]-0.2,P)
for name,sig in (("kick",lowd),("snare",midd)):
    acc=np.zeros(4); 
    for i,bt in enumerate(beats):
        fi=int(round(bt*fr)); acc[i%4]+=sig[max(0,fi-2):fi+4].max()
    print(name, np.round(acc/acc.max(),3))
# first audible sound
a=np.abs(y); thr=10**(-50/20)*a.max(); i=np.argmax(a>thr); print("first sound (-50 dBFS rel):", i/sr)
# where do drums start? kick strength per bar
for bar in range(0,12):
    seg=[lowd[int(round((t0+(bar*4+k)*P)*fr))-2:int(round((t0+(bar*4+k)*P)*fr))+4].max() for k in range(4)]
    print(bar, np.round(np.array(seg)/lowd.max(),2))
