# 99% segur (U.P) · el joc — versió 2

Joc de ritme per al navegador (mòbil vertical i ordinador), en català. La portada pren vida: 99 NO i un cor. Aquesta versió substitueix la primera: el joc t'avisa i tu respons, sense res que caigui i sense perdre.

## Com es juga

- Una columna de NO **parpelleja dues vegades** (1, 2…) i el noi s'hi posa a sota.
- Al **tercer cop** toques la pantalla (o l'espai): el noi dispara i el NO cau. Un anell vermell es tanca just al moment de tocar, i a sota hi ha tres punts que s'omplen: 1, 2 i el tret.
- Quan **el cor batega dues vegades** (als «Potser i només potser», als «On estaràs?» de les tornades i als cinc versos del pont), **mantens premut** fins que l'anell s'omple. El cor creix (fins a 9 × 9 caselles) i es menja els NO del voltant.
- A sota de la pantalla hi ha sempre una indicació del que toca fer.
- Cada NO que cau treu un 1 %. Al final surt «Estic X % segur». Si es fa tot perfecte, s'arriba just al 0 % a l'últim compàs.

## Com s'ha fet la partitura

- Tempo: 158,000 BPM constant, primer cop a 0,248 s.
- **El tret sempre cau en un cop de bateria que se sent.** He mesurat la força del bombo i la caixa a cada temps de la cançó (`eines/accents.npy`). A la majoria de compassos el tret cau al 3r temps; on l'accent fort canvia de lloc (sobretot del 1:59 al 2:14, i en 7 compassos solts més), cau al 4t (o, una vegada, al 2n). Els dos parpelleigs són sempre dos temps abans i quatre temps abans: «1… 2… TRET», tot a la mateixa distància.
- 54 trets i 13 moments del cor. Tres trets de pràctica a la intro, amb indicacions.
- Els retrets de la lletra (alarmes, llençol, canvis d'humor…) surten escrits damunt la columna que parpelleja, però no canvien les regles.
- Per canviar-la: `eines/gen_nivell.py` i després `python3 eines/gen_nivell.py nivell.js` (des d'aquesta carpeta).

## Sons

Per defecte no hi ha cap so afegit a la cançó. A la pantalla d'inici hi ha l'opció «Sons de tret» per sentir un clic suau en encertar.

## Publicar-lo

Puja tot el contingut al repositori `99-segur` substituint els fitxers que ja hi havia (Add file → Upload files). Quan acabis, pots esborrar `temps.txt` del repositori si hi és: aquesta versió ja no el fa servir. Spotify i YouTube ja hi són (`LINKS` a dalt de `joc.js`).

## Proves

- `index.html?demo` — es juga sol. `?t=120` — comença al segon 120. `?dt` — mostra l'error de cada toc en ms. `?demo&rapid=8` — partida sencera sense so.

## Què està comprovat i què no

**Comprovat** (Chrome sense pantalla, 390 × 844): partida automàtica sencera sense errors; amb tot perfecte acaba al 0 %; captures de la pràctica, d'un tret amb retret, d'un moment del cor i del pont.

**No comprovat:** cap mòbil real, ni que la dificultat sigui la bona per a una persona. Si notes que el «tret» no et cau a la caixa en algun tros, digues-me el minut i ho canvio.

© EMS – www.europemultimediaservice.com · Cançó: «99% segur» © U.P
