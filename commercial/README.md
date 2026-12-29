# Pacchetto commerciale – ROCKK STYLE

Contenuto del pacchetto per la vendita del prodotto.

```
commercial/
├─ README.md                  Questo file
├─ GUIDA_RAPIDA_CLIENTE.md    Guida rapida da consegnare al cliente
├─ LICENZA_USO_TEMPLATE.md    Licenza d'uso da adattare
├─ box/
│  ├─ box-cover-1024.jpg      Copertina box (1024×1024), pronta per SL
│  └─ README_BOX.md           Istruzioni box + testo di vendita
├─ images/
│  ├─ promo-wide-1600x900.jpg     Banner orizzontale (web, Marketplace, social)
│  ├─ promo-square-1024.jpg       Immagine quadrata (Marketplace, post)
│  ├─ promo-story-1080x1920.jpg   Immagine verticale (storie, smartphone)
│  └─ demo-banner-1600x600.jpg    Banner versione demo
└─ tools/
   └─ make-promo-images.ps1   Rigenera box e immagini (Windows, GDI+)
```

Le immagini sono generate dal progetto: fondi notturni, fuochi d'artificio e testo sono disegnati dallo script. Sono libere da diritti di terzi.

## 1. Versioni e limiti

| Funzione | DEMO (`--demo`) | COMPLETA (default) |
|---|---|---|
| Livelli per progetto | 6 | 40 |
| Elementi nella timeline | 10 | 400 |
| Punti per figura (prim costellazione) | 16 | 64 |
| Progetti salvati | 1 | 200 |
| Spettacoli automatici programmati | no | sì |
| Texture PNG esportata | scritta DEMO | pulita |

La versione demo si avvia con `node server/server.js --demo` o `npm run demo`. La versione completa con `node server/server.js` o `npm start`.
I limiti sono controllati dal backend (`server/lib/limits.js`), quindi non si aggirano dal browser. Il Web mostra un banner giallo con i limiti attivi.

## 2. Come consegnare al cliente

1. Consegna la cartella `rockk-style/` (o un archivio zip).
2. Allega `commercial/GUIDA_RAPIDA_CLIENTE.md`.
3. Se vendi la demo: avvia con `--demo` e indica i limiti nella scheda prodotto.
4. Se vendi la versione completa: avvia senza `--demo` e consegna canale e chiave del cliente.
5. Per Second Life serve un URL HTTPS pubblico del backend (vedi guida rapida, sezione 2).

## 3. Uso delle immagini

| Immagine | Dove usarla |
|---|---|
| `box/box-cover-1024.jpg` | Box in Second Life, immagine principale Marketplace, copertina |
| `images/promo-wide-1600x900.jpg` | Sito, banner, pagina Facebook, post |
| `images/promo-square-1024.jpg` | Post quadrato, Marketplace, catalogo |
| `images/promo-story-1080x1920.jpg` | Storie social, schermo smartphone |
| `images/demo-banner-1600x600.jpg` | Annuncio versione demo |

Per rigenerarle: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File commercial/tools/make-promo-images.ps1` (solo Windows).

## 4. Da fare prima di pubblicare (checklist)

- [ ] Prova reale in Second Life: ricevitore, HUD, PLAY, STOP, immagine in modalità punti e texture.
- [ ] Prezzo e condizioni nella scheda prodotto.
- [ ] Licenza d'uso compilata (`LICENZA_USO_TEMPLATE.md`).
- [ ] Canale e chiave dedicati per ogni cliente.
- [ ] URL HTTPS pubblico stabile per il backend.

## 5. Stato delle verifiche

- Backend, Web Creator, limiti demo e protocollo: verificati con test automatici (`node --test tests/`, 22 test).
- Immagini commerciali: generate e controllate a vista.
- Script LSL: completi, ma non eseguiti in Second Life in questo ambiente.
