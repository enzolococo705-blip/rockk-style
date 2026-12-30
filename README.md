# FIRE IN THE SKY - Fireworks Art Creator
Programma per PC Windows per creare spettacoli di fuochi d'artificio in **Second Life**: fuochi multipli, testi, figure disegnate, immagini su schermo, sequenze fino a 15+ minuti e audio sincronizzato.
## Edizioni disponibili
- **FIRE IN THE SKY DEMO** (`FIRE-IN-THE-SKY-DEMO-win64.zip`): versione dimostrativa (max 1 progetto, 6 livelli, 10 elementi timeline, 16 punti per figura, **durata max 60s**, nessuno spettacolo programmato, watermark `DEMO` sulle texture).
- **FIRE IN THE SKY PREMIUM** (`FIRE-IN-THE-SKY-PREMIUM-win64.zip`): versione completa (200 progetti, 200 livelli, 5000 elementi timeline, **244 punti per figura**, spettacoli lunghi fino a 15+ minuti, programmazione attiva, nessun watermark).
## Come funziona
- Il programma gira sul tuo PC (`127.0.0.1:8080`, senza server esterni ne abbonamenti).
- Il **ricevitore** in Second Life (`gener 1`) fornisce la stringa `ROCKK1|http://...|canale|chiave`.
- La dashboard trasmette in streaming live (`EXEC` / **TRASMETTI IN SL**) verso Second Life.
## Contenuto della cartella `lsl\`
| File | Contenuto |
|---|---|
| `lsl/rockk_receiver.lsl` (v5.1) | ricevitore HTTP-in, timeline e fix `S+` (`gener 1`, Mono) |
| `lsl/rockk_engine.lsl` (v5.7) | motore particelle `FX1..FX10`, schermo `SCREEN` e audio (`gener 1`, Mono) |
| `lsl/rockk_shapes.lsl` (v5.1) | costellazioni `P1..P244`, Morph e `ALL_SIDES` (`gener 1`, Mono) |
| `lsl/rockk_hud.lsl` (v6.1) | HUD con effetti rapidi, `Link PC`, audio `-774422` e tasto `Dashboard` |
| `lsl/rockk_builder.lsl` | costruttore automatico 1-clic (12..256 prim) |
| `lsl/rockk_config.txt` | notecard `rockk_config` con i 4 UUID Mixkit |
## Suoni (`rockk_config`)
```
sound_burst=431a8260-e280-2055-6c7b-a6f58d7d034b
sound_launch=562e9953-25eb-9e8f-607e-da1774103abf
sound_crackle=497544bc-e876-3833-e61f-65a1b931e0a6
sound_finale=cf808bb0-3e6e-4ee3-2fee-7ca03d60a0aa
sound_volume=1.0
```
