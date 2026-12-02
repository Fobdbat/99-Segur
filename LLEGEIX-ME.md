# 99% segur (U.P) · el joc

Joc de ritme per al navegador (mòbil vertical i ordinador), en català. La portada pren vida: 99 NO i un cor en una graella de 10 × 10. El noi de baix dispara al ritme, cada NO trencat treu un 1 % i el cor creix quan té lloc. El cor batega a 79 BPM i s'accelera als «potser».

## Com es juga

- Toca sota una columna i el noi hi dispara. Es pot disparar un cop cada dos temps (79 BPM, el ritme del cor). El tret fora de temps no fa res.
- Tret **bé**: treu 1 de vida al NO. Tret **perfecte** (±65 ms): en treu 3 i travessa el cor sense fer-li mal. Cada NO té 6 de vida.
- Un tret imperfecte al cor el fa petit i hi torna un NO (+1 %).
- El cor creix cap a les caselles buides (cada 2 compassos, i més sovint als «potser»). Quan agafes un record que cau del cor, o a l'últim vers de cada tornada, el cor batega fort: trenca fins a 3 NO que el toquen (primer els de sobre) i intenta créixer.
- Els NO baixen una fila cada 12 compassos. Si un NO arriba a la línia de baix, es torna a començar aquell tros, amb una fila de marge. Després de 3 intents al mateix tros, en aquell tros ja no baixen. Quan el cor arriba a baix, els NO ja no poden baixar més.
- Si arribes al final, sempre acaba bé: el cor omple la graella i surt «Estic X % segur», amb el botó per compartir-ho.
- Ordinador: fletxes per moure's sense disparar, espai per disparar, P o Esc per fer pausa.

## La lletra dins el joc

| Vers | Què passa |
|---|---|
| Alarmes del matí | 2 NO es tornen despertadors i deixen caure «RING» a cada compàs |
| Robar el llençol | un llençol tapa la fila de baix; calen 4 trets |
| Canvis d'humor | 3 cares que canvien a cada temps; només es trenquen quan riuen |
| Voler tenir raó | 2 NO amb escut: només els trets perfectes; els altres et tornen un NO |
| No demanar perdó | cau un «PERDÓ» que s'esvaeix abans d'arribar |
| Trucades sense contestar | 3 mòbils que s'aparten dels trets imperfectes |
| Àudios llargs de WhatsApp | una bombolla d'àudio de 3 caselles amb molta vida |
| Armaris oberts / tot pel mig | cau roba |
| No escoltar | 3 NO amb auriculars (més vida) |
| Cantar malament / arribar tard / mal gust musical | notes que cauen, «TARD» al contratemps, cassets |
| Potser i només potser | el cor s'accelera (158 BPM) i cau un record; si l'agafes, el cor batega fort |
| Intuir el teu cos entre el baf | la graella s'entela; només es veu el cor |
| Tornades | «Estic X % segur» amb el percentatge real, i onades de NO |
| Pont | els NO es pinten de colors, el cor va accelerat i cauen 5 records |
| Outro | «On estaràs?» i el final |

## Fitxers

| Fitxer | Què és |
|---|---|
| `index.html` | Pàgina, estils i pantalles |
| `nucli.js` | Base comuna: rellotge d'àudio, càrrega de l'MP3, calibratge, pausa, paràmetres de prova |
| `joc.js` | El joc |
| `nivell.js` | Tempo, inici de cada vers i baixades dels NO |
| `lletra.txt` | La lletra (65 versos, UTF-8). Si no hi és, el joc funciona sense lletra |
| `99-segur.mp3` | La cançó (MP3 256 kbps a partir del WAV v4, 7,6 MB) |
| `art/portada.jpg` | Portada de la pantalla d'inici |
| `og.jpg` | Imatge per compartir a xarxes (1200 × 630) |
| `icona-*.png`, `manifest.webmanifest` | Icones i instal·lació a la pantalla d'inici |
| `fonts/` | VT323 (llicència OFL, `OFL-VT323.txt`) |
| `eines/` | Scripts d'anàlisi (no cal pujar-los, però és bo tenir-los al repositori) |

## Publicar-lo a GitHub Pages

1. Crea un repositori **públic** que es digui `99-segur`.
2. **Add file → Upload files**: arrossega-hi tot el contingut d'aquesta carpeta, carpetes incloses (`art`, `fonts`, `eines`). **Commit changes**.
3. **Settings → Pages**: *Deploy from a branch*, branca `main`, carpeta `/ (root)`.
4. En un o dos minuts és a **https://fobdbat.github.io/99-segur/**.

Si li poses un altre nom al repositori, canvia les dues adreces `og:image` i `og:url` de l'`index.html` perquè la vista prèvia surti bé a WhatsApp.

No porta comptador de visites (GoatCounter), tal com vas demanar.

## Enllaços de la pantalla final

A dalt de tot de `joc.js`, objecte `LINKS`: ja hi ha Spotify i YouTube. Si en buides un, aquell botó no surt.

## Sincronia

- Tempo: **158,000 BPM**, primer cop a **0,248 s**. Graella constant de principi a final (`eines/analisi_tempo.py`).
- Inici de cada vers: s'ha aïllat la veu (model Kim_Vocal_2, `eines/separa_veu.py`), s'ha passat pel reconeixement de veu (faster-whisper, català) i s'ha alineat amb la lletra (`eines/alinea_lletra.py`). Els 65 versos s'han trobat; la precisió esperable és d'una o dues dècimes de segon.
- Per corregir algun vers: obre `index.html?lletra`, toca a l'inici de cada vers mentre sona la cançó, **Copia els temps** i desa'ls en un fitxer `temps.txt` al costat de l'`index.html` (un temps per línia, `m:ss.ss`). Si hi ha `temps.txt` amb 65 temps, el joc el fa servir en lloc dels de `nivell.js`. (Si no hi és, la consola del navegador mostra un 404 d'aquest fitxer: és normal.)
- **Calibra el ritme** (pantalla d'inici): 16 clics, toques quan els sents i es desa l'ajust en aquell aparell. A la pausa hi ha ±10 ms.
- El desfasament que alguns navegadors afegeixen en descodificar l'MP3 es mesura i es corregeix sol.

## Ajustos ràpids de dificultat

- `joc.js`, a dalt: `HP` (vida de cada tipus de NO) i `DMG` (mal d'un tret bé / perfecte), `WIN` (finestres de temps).
- `nivell.js`: `baixades` (compassos on baixen els NO).

## Proves

- `index.html?demo` — el joc es juga sol (també amb la casella «Mode passeig»).
- `index.html?t=120` — comença al segon 120.
- `index.html?dt` — mostra l'error de cada toc en mil·lisegons.
- `index.html?demo&rapid=6` — partida sencera sense so, 6 vegades més ràpida (per comprovar-lo).

## Què està comprovat i què no

**Comprovat** (Chrome sense pantalla, 390 × 844, 375 × 667 i 1280 × 800):
- Partides automàtiques senceres fins a la pantalla final, sense errors de consola.
- So real amb l'MP3: el desfasament de descodificació a Chrome és 0 ms; trets amb teclat i amb tocs de pantalla tàctil sobre el cop surten «PERFECTE».
- Pausa i continuació, caure, tornar-hi des del punt de control i l'ajuda després de 3 intents.
- En partida automàtica perfecta (cada tret perfecte), el 0 % arriba cap als 2:40. Una persona trigarà més; no ho ha provat ningú encara.

**No comprovat — cal que ho miris tu:**
- **Cap mòbil real** (ni iPhone ni Android) ni Safari ni Firefox. La latència d'àudio varia molt: per això hi ha el calibratge.
- La dificultat amb persones (vida dels NO, velocitat de les baixades, quantitat de coses que cauen).
- La sincronia de la lletra l'he comprovada només amb el reconeixement de veu, no escoltant-la.

© EMS – www.europemultimediaservice.com · Cançó: «99% segur» © U.P
