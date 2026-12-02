# «99% segur»: força i moment exacte de l'atac a cada cop de la graella (158 BPM, cop 0 a 0,248 s).
# Ús: python3 atacs.py mescla.wav veu.wav atacs.json
#   veu.wav: la veu aïllada (separa_veu.py), que es resta de la mescla per mesurar només la base.
# Sortida: {"on":[força de l'atac per cop], "t":[temps exacte de l'atac (s)]}
import json, sys, numpy as np, librosa, soundfile as sf
mix, veu, out = sys.argv[1:4]
a, sr = sf.read(mix); v, _ = sf.read(veu); n = min(len(a), len(v))
x = a[:n] - v[:n]; x = (x.mean(1) if x.ndim > 1 else x).astype(np.float32)
BPM, T0 = 158.0, 0.248; P = 60 / BPM
hop = 128; fr = sr / hop
on = librosa.onset.onset_strength(y=x, sr=sr, hop_length=hop); on = on / np.percentile(on, 99.5)
K = int((n / sr - T0) / P)
ON, T = [], []
for k in range(K):
    t = T0 + k * P; i0, i1 = max(0, int(round((t - 0.045) * fr))), int(round((t + 0.045) * fr)) + 1
    seg = on[i0:i1]
    if len(seg) == 0: ON.append(0.0); T.append(round(t, 4)); continue
    j = int(np.argmax(seg)); ON.append(round(float(seg[j]), 3)); T.append(round((i0 + j) / fr, 4))
json.dump({'on': ON, 't': T}, open(out, 'w'))
d = np.array(T) - (T0 + np.arange(K) * P); m = np.array(ON) > 0.6
print('cops', K, 'amb atac clar', int(m.sum()), 'desviació atac − graella: mitjana %.1f ms, p5 %.1f, p95 %.1f' % (d[m].mean() * 1e3, np.percentile(d[m], 5) * 1e3, np.percentile(d[m], 95) * 1e3))
