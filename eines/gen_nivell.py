# Genera nivell.js de «99% segur» (versió 2: avís i resposta).
# Cada senyal: la columna parpelleja dues vegades (cops R-4 i R-2) i el tret és al cop R.
# R sempre cau en un cop de caixa/bombo que se sent (accents mesurats a l'àudio, eines/accents.npy).
# Ús: python3 gen_nivell.py ../nivell.js
import json, sys, numpy as np
out = sys.argv[1]
BPM, T0, DUR, REF = 158.0, 0.248, 237.603, 0.04256
P = 60 / BPM
LIN = json.load(open('eines/linies.json'))
ACC = np.load('eines/accents.npy')
kof = lambda t: (t - T0) / P
bar_of = lambda k: int(k // 4) + 1
def acc(k): return float(ACC[k]) if 0 <= k < len(ACC) else 0.0
def best_R(bar):
    """cop de resposta dins el compàs: el 3r temps (posició 2) si hi ha accent; si no, el 4t (posició 3) si l'accent hi és clar"""
    k0 = 4 * (bar - 1)
    if acc(k0 + 2) >= 0.8: return k0 + 2
    if max(acc(k0 + 1), acc(k0 + 3)) >= 0.8: return k0 + 3 if acc(k0 + 3) >= acc(k0 + 1) else k0 + 1
    return k0 + 2

CUES = []
def tret(R, lab='', h=0): CUES.append({'t': 'tret', 'k': R - 4, 'c': [R - 4, R - 2], 'r': [[R]], 'lab': lab, 'h': h})
def cor(R, lab='', h=0): CUES.append({'t': 'cor', 'k': R - 4, 'c': [R - 4, R - 2], 'r': [[R, R + 4]], 'lab': lab, 'h': h})

# 1) Pràctica a la intro (compassos 1-8)
for b in (3, 5, 7): tret(4 * (b - 1) + 2, h=1)

# 2) Moments del cor (mantenir premut)
HOLD = []
def hold_at_line(i, lab):          # i: índex de vers (1..65)
    k = kof(LIN[i - 1]); b = bar_of(k)
    R = 4 * (b - 1) + 2
    if R < k - 0.5: R += 4         # que comenci quan ja ha començat el vers
    HOLD.append((R, lab))
for i, lab in ((5, 'EL TEU COS ADORMIT'), (12, 'POSTA DE SOL AL TRABUCADOR'), (17, 'EL TEU COS ENTRE EL BAF'),
               (33, 'PELL AMB PELL'), (39, "M'AGAFES SUAU DE LA MÀ"), (27, 'ON ESTARÀS?'), (48, 'ON ESTARÀS?'), (63, 'ON ESTARÀS?'),
               (50, 'EL MEU MAL DESPERTAR'), (51, 'EL PRIMER CAFÈ'), (52, 'LES MEVES TONTERIES'), (53, 'COLORS EN UN DIA GRIS'), (54, 'EL CAP AL MEU PIT')):
    hold_at_line(i, lab)
HOLD.sort()
first_hold = HOLD[0][0]
for n, (R, lab) in enumerate(HOLD): cor(R, lab, h=1 if n == 0 else 0)

# 3) Trets: cada 2 compassos a les estrofes, cada compàs a les tornades, res al pont ni al final
def section(bar):
    if bar < 8: return 'intro'
    if 46 <= bar <= 61 or 94 <= bar <= 110 or 130 <= bar <= 155: return 'tornada'
    if 111 <= bar <= 129: return 'pont'
    if bar >= 156: return 'final'
    return 'estrofa'
busy = []
for c in CUES: busy.append((c['c'][0] - 2, c['r'][0][-1] + 2))
def free(R): return all(not (a - 0.1 <= R - 4 and R - 4 <= b + 0.1) and not (a - 0.1 <= R <= b + 0.1) for a, b in busy)
last = -99
for bar in range(9, 156):
    sec = section(bar)
    if sec in ('intro', 'pont', 'final'): continue
    if sec == 'estrofa' and bar < 62 and bar % 2 == 0: continue
    R = best_R(bar)
    if R - 4 < last or not free(R): continue
    tret(R); last = R; busy.append((R - 4, R))

# 4) Retrets de la lletra escrits damunt la columna (decoració)
LAB = {2: 'ALARMES DEL MATÍ', 3: 'EL LLENÇOL', 8: "CANVIS D'HUMOR", 9: 'VOLER TENIR RAÓ', 10: 'MAI DEMANES PERDÓ', 14: 'TRUCADES SENSE RESPOSTA',
       15: 'ÀUDIOS LLARGS', 29: 'ARMARIS OBERTS', 30: 'TOT PEL MIG', 31: "NO M'ESCOLTES", 35: 'CANTES MALAMENT', 36: 'ARRIBES TARD', 37: 'MAL GUST MUSICAL'}
CUES.sort(key=lambda c: c['r'][0][0])
for i, lab in LAB.items():
    k = kof(LIN[i - 1])
    for c in CUES:
        if c['t'] == 'tret' and not c['lab'] and k - 1 <= c['r'][0][0] <= k + 8: c['lab'] = lab; break
# comprovacions
R = [c['r'][0][0] for c in CUES]
for a, b in zip(CUES, CUES[1:]): assert b['c'][0] >= a['r'][0][-1] - 0.01, ('solapament', a, b)
BANNERS = [kof(LIN[i - 1]) for i in (19, 21, 23, 40, 42, 44, 55, 57, 59)]
N = {'bpm': BPM, 't0': T0, 'dur': DUR, 'refFirst': REF, 'linies': LIN, 'senyals': CUES, 'segur': BANNERS,
     'pont': [kof(LIN[48]), kof(LIN[54])], 'final': kof(LIN[63])}
open(out, 'w', encoding='utf-8').write(
    "/* 99% segur · nivell v2 (generat amb eines/gen_nivell.py). Temps en cops (158 BPM, cop 0 a 0,248 s).\n"
    "   senyals: c = els dos parpelleigs, r = el tret (o [inici, final] si s'ha de mantenir). */\n"
    "window.NIVELL=" + json.dumps(N, ensure_ascii=False, separators=(',', ':')) + ";\n")
print('trets', sum(c['t'] == 'tret' for c in CUES), 'cors', sum(c['t'] == 'cor' for c in CUES))
pos = [r % 4 for r in R]; print('posicions del tret dins el compàs:', {p: pos.count(p) for p in set(pos)})
