# 99% segur (U.P) · el joc — versió 3

Joc de ritme per al navegador (mòbil vertical i ordinador), en català. La portada pren vida: 99 NO i un cor. El joc t'avisa i tu respons, sense res que caigui i sense perdre.

## Què canvia respecte de la versió 2

- **Els trets cauen a la caixa**, al 2n i al 4t temps del compàs, i els dos avisos també (abans anaven sobretot amb el bombo).
- **El compàs de 5/4** de la meitat de la cançó (1:58,0–1:59,9) ja es té en compte. Abans el joc comptava 4/4 de cap a cap, i a partir d'aquell punt anava un temps desplaçat.
- **El cor és molt més fàcil:**
  - es pot començar a prémer fins a 0,35 s abans o 0,45 s després del cop;
  - l'anell s'omple mentre el dit és a la pantalla;
  - si l'aixeques, surt «TORNA A PRÉMER!» i pots continuar;
  - creix si l'has mantingut com a mínim el 60 % de l'estona.
- **Pantalla tàctil:** el joc compta els dits que hi ha a la pantalla. Un «pointercancel» del mòbil o el menú d'una pulsació llarga ja no deixen anar el cor.
- **Les indicacions de sota surten dins d'un requadre**, en color crema per als trets i en vermell per al cor. Si el text no hi cap, es fa més petit.

## Com es juga

- Una columna de NO **parpelleja dues vegades** (1, 2…) i el noi s'hi posa a sota.
- Al **tercer cop** toques la pantalla (o l'espai): el noi dispara i el NO cau. Els tres cops són a la caixa.
- Quan **el cor batega dues vegades**, poses el dit a la pantalla i el deixes: el cor creix (fins a 9 × 9 caselles) i es menja els NO del voltant.
- Cada NO que cau treu un 1 %. Al final surt «Estic X % segur». Amb tot perfecte s'arriba al 0 %.

## Com s'ha fet la partitura

- Graella: 158 BPM, primer cop a 0,248 s. Els compassos reals comencen al cop 2: hi ha dos cops d'entrada, 4/4 fins al cop 309, **un compàs de 5/4 als cops 310–314** i 4/4 des del cop 315.
- **Com s'ha trobat el 5/4.** Hi ha tres proves que coincideixen:
  - Els acords de la 2a meitat de la 2a estrofa i de la 2a tornada encaixen amb els de la 1a amb un cop de desfasament: 237 cops (similitud 0,94–0,96) i 221 cops (0,98). En canvi, el començament de la 2a estrofa encaixa amb 224 cops, sense desfasament.
  - La caixa cau als cops senars fins al cop 313 i als parells des del 314. Al cop 314, el 5è temps d'aquest compàs, hi ha un cop de caixa, i just després un redoble.
  - «No trobaré a faltar» comença just al primer temps després del 5/4 (1:59,83).
  - Amb aquest mapa de compassos, «segur» cau al 3r temps del compàs a totes tres tornades, tant abans com després del 5/4.
- **El moment del tret** és l'atac mesurat a la base, sense la veu (`eines/atacs.py` → `eines/atacs.json`), no la graella. Els atacs arriben de mitjana 3,5 ms abans de la graella.
- Força mitjana de l'atac per temps del compàs:

  | Tram | 1r | 2n | 3r | 4t |
  |---|---|---|---|---|
  | Abans del 5/4 | 0,83 | 0,94 | 0,54 | 0,91 |
  | Després del 5/4 | 0,64 | 0,62 | 0,51 | 0,65 |
- **Repartiment dels trets:**
  - Dins de cada tram, el tret va sempre al mateix temps (el 2n o el 4t, el que se sent més), perquè el ritme sigui regular.
  - Cap senyal no travessa el compàs de 5/4.
  - Totes les respostes tenen un atac clar (força ≥ 0,45).
- **Quantitat:** 70 trets i 13 moments del cor.
  - A la intro, tres trets de pràctica.
  - A les estrofes, un tret cada dos compassos; a les tornades, un per compàs; al pont, només cors.
- Per canviar-la: `eines/gen_nivell.py` i després `python3 eines/gen_nivell.py nivell.js` (des d'aquesta carpeta).

## Sons

Per defecte no hi ha cap so afegit a la cançó. A la pantalla d'inici hi ha l'opció «Sons de tret».

## Proves

- `index.html?demo` — es juga sol.
- `index.html?t=120` — comença al segon 120.
- `index.html?dt` — mostra l'error de cada toc en ms.
- `index.html?demo&rapid=8` — partida sencera sense so.

## Què està comprovat i què no

**Comprovat** (Chrome sense pantalla, 390 × 844):
- Partida automàtica sencera: 83 de 83 perfectes, acaba al 0 % i sense errors.
- Un cor amb el dit (simulació tàctil): s'ha premut 0,25 s abans, s'ha aixecat el dit 0,2 s a mig cor i s'ha tornat a prémer. El cor ha crescut (1,23 s mantinguts, quan en calien 0,91).
- Captures d'un cor, d'un tret i del tram de després del 5/4.

**No comprovat:**
- Cap mòbil real.
- No he escoltat la cançó amb el joc: la posició de la caixa i del 5/4 surt de l'anàlisi de l'àudio. Si en algun tros el tret no et cau a la caixa, digues-me el minut i ho reviso.

© EMS – www.europemultimediaservice.com · Cançó: «99% segur» © U.P
