# Genera nivell.js de «99% segur» (versió 3: trets a la caixa, al 2n i 4t temps).
# Graella: 158 BPM, cop 0 a 0,248 s. Compassos reals: dos cops d'entrada (0-1), compassos de 4/4 des del cop 2,
# UN COMPÀS DE 5/4 als cops 310-314 (1:58,0-1:59,9) i 4/4 des del cop 315 fins al final.
# El 5/4 es troba amb tres proves que coincideixen: els acords de la 2a estrofa i de la 2a tornada van un cop
# més tard que els de la 1a; la caixa passa dels cops senars als parells; i «No trobaré a faltar» comença al cop 315.
# Cada senyal: dos avisos (cops R-4 i R-2) i el tret al cop R; tots tres al 2n o 4t temps (la caixa).
# El temps del tret és l'atac mesurat (eines/atacs.json), no la graella.
# Ús (des de la carpeta del joc): python3 eines/gen_nivell.py nivell.js
import json, sys
out = sys.argv[1]
BPM, T0, DUR, REF = 158.0, 0.248, 237.603, 0.04256
P = 60 / BPM
LIN = json.load(open('eines/linies.json'))
A = json.load(open('eines/atacs.json')); ON, AT = A['on'], A['t']
K = len(ON)
CINC = 310                      # primer cop del compàs de 5/4 (cops 310-314)
DOWN = list(range(2, CINC + 1, 4)) + list(range(CINC + 5, K, 4))       # primers temps
kof = lambda t: (t - T0) / P
def backbeat(k):                # 2n o 4t temps d'un compàs
    s = max(d for d in DOWN if d <= k) if k >= 2 else None
    return s is not None and (k - s) in (1, 3)
def ok_R(R):                    # els tres cops (R-4, R-2, R) a la caixa i sense creuar el 5/4
    if R <= CINC + 3: return R % 2 == 1 and R - 4 >= 3 and all(backbeat(k) for k in (R - 4, R - 2, R))
    return R % 2 == 0 and R - 4 >= CINC + 6 and all(backbeat(k) for k in (R - 4, R - 2, R))
def t_of(k): return round(AT[k] - 0.002, 4) if ON[k] >= 0.45 else round(T0 + k * P, 4)

CUES = []
def last_end(): return max([c['r'][0][-1] for c in CUES], default=-99)
def add(kind, R, lab='', h=0, length=4):
    assert ok_R(R), ('fora de la caixa', R)
    c = {'t': kind, 'k': R - 4, 'c': [R - 4, R - 2], 'r': [[R, R + length]] if kind == 'cor' else [[R]], 'rt': t_of(R), 'lab': lab, 'h': h}
    CUES.append(c); return c
def near(k, after=True):
    """el 2n o 4t temps vàlid més proper a k (o el primer després de k)"""
    cands = [R for R in range(int(k) - 4, int(k) + 8) if ok_R(R) and (not after or R >= k - 0.5)]
    return min(cands, key=lambda R: abs(R - k)) if cands else None

# 1) Pràctica a la intro: tres trets
for R in (11, 19, 27): add('tret', R, h=1)

# 2) Moments del cor (mantenir premut 4 cops), en començar el vers
HOLD = [(5, 'EL TEU COS ADORMIT'), (12, 'POSTA DE SOL AL TRABUCADOR'), (17, 'EL TEU COS ENTRE EL BAF'), (27, 'ON ESTARÀS?'),
        (33, 'PELL AMB PELL'), (39, "M'AGAFES SUAU DE LA MÀ"), (48, 'ON ESTARÀS?'),
        (50, 'EL MEU MAL DESPERTAR'), (51, 'EL PRIMER CAFÈ'), (52, 'LES MEVES TONTERIES'), (53, 'COLORS EN UN DIA GRIS'), (54, 'EL CAP AL MEU PIT'),
        (63, 'ON ESTARÀS?')]
holds = sorted((near(kof(LIN[i - 1])), lab) for i, lab in HOLD)
busy = []
for n, (R, lab) in enumerate(holds):
    if busy and R - 4 < busy[-1][1]: R = near(busy[-1][1] + 4)          # que no es trepitgin
    add('cor', R, lab, h=1 if n == 0 else 0); busy.append((R - 4, R + 4))

# 3) Trets: un cada dos compassos a les estrofes, un per compàs a les tornades; res al pont ni al final
def section(k):
    if k < 30: return 'intro'
    if 180 <= k < 248 or 372 <= k < 444 or 516 <= k < 620: return 'tornada'
    if 444 <= k < 516: return 'pont'
    if k >= 620: return 'final'
    return 'estrofa'
def free(R): return all(R < a or R - 4 >= b - 0.01 for a, b in busy)
# dins de cada tram (estrofa o tornada, abans o després del 5/4) el tret va sempre al mateix temps, el 2n o el 4t:
# el que té, de mitjana, l'atac més clar. Així el ritme és regular i previsible.
runs, cur = [], None
for n, s in enumerate(DOWN):
    if s + 4 >= K: break
    key = (section(s), s > CINC)
    if cur is None or cur[0] != key: cur = [key, []]; runs.append(cur)
    cur[1].append((n, s))
last = 27
for (sec, _), bars in runs:
    if sec in ('intro', 'pont', 'final'): continue
    off = max((1, 3), key=lambda o: sum(ON[s + o] for _, s in bars if s + o < K) / len(bars))
    for n, s in bars:
        if sec == 'estrofa' and n % 2 == 1: continue          # estrofes: un tret cada dos compassos
        R = s + off
        if not (ok_R(R) and R - 4 >= last and free(R) and ON[R] >= 0.45): continue
        add('tret', R); last = R; busy.append((R - 4, R))

# 4) Retrets de la lletra escrits damunt la columna (decoració)
LAB = {2: 'ALARMES DEL MATÍ', 3: 'EL LLENÇOL', 8: "CANVIS D'HUMOR", 9: 'VOLER TENIR RAÓ', 10: 'MAI DEMANES PERDÓ', 14: 'TRUCADES SENSE RESPOSTA',
       15: 'ÀUDIOS LLARGS', 29: 'ARMARIS OBERTS', 30: 'TOT PEL MIG', 31: "NO M'ESCOLTES", 35: 'CANTES MALAMENT', 36: 'ARRIBES TARD', 37: 'MAL GUST MUSICAL'}
CUES.sort(key=lambda c: c['r'][0][0])
for i, lab in LAB.items():
    k = kof(LIN[i - 1])
    for c in CUES:
        if c['t'] == 'tret' and not c['lab'] and k - 1 <= c['r'][0][0] <= k + 8: c['lab'] = lab; break
# comprovacions
for a, b in zip(CUES, CUES[1:]): assert b['c'][0] >= a['r'][0][-1] - 0.01, ('solapament', a, b)
weak = [(c['r'][0][0], round(ON[c['r'][0][0]], 2)) for c in CUES if ON[c['r'][0][0]] < 0.45]
BANNERS = [kof(LIN[i - 1]) for i in (19, 21, 23, 40, 42, 44, 55, 57, 59)]
N = {'bpm': BPM, 't0': T0, 'dur': DUR, 'refFirst': REF, 'cinc': CINC, 'linies': LIN, 'senyals': CUES, 'segur': BANNERS,
     'pont': [kof(LIN[48]), kof(LIN[54])], 'final': kof(LIN[63])}
open(out, 'w', encoding='utf-8').write(
    "/* 99% segur · nivell v3 (generat amb eines/gen_nivell.py). Temps en cops (158 BPM, cop 0 a 0,248 s).\n"
    "   Compàs de 5/4 als cops 310-314 (cinc). senyals: c = els dos avisos, r = el tret (o [inici, final] si s'ha de mantenir),\n"
    "   rt = atac mesurat del cop del tret (s). Tots els avisos i trets cauen al 2n o 4t temps (la caixa). */\n"
    "window.NIVELL=" + json.dumps(N, ensure_ascii=False, separators=(',', ':')) + ";\n")
pos = {}
for c in CUES:
    R = c['r'][0][0]; s = max(d for d in DOWN if d <= R); pos[R - s + 1] = pos.get(R - s + 1, 0) + 1
print('trets', sum(c['t'] == 'tret' for c in CUES), 'cors', sum(c['t'] == 'cor' for c in CUES), '· temps del compàs on cau la resposta:', pos)
print('respostes sense atac clar:', weak)
