# Stato del progetto

App web di mobilità: test ogni 30 giorni, flussi da 8/15/22 minuti sulle zone più rigide, sessioni prima e dopo lo sport da 3/7/15 minuti. HTML, CSS e JavaScript senza build. Ogni push su `main` aggiorna la pagina.

## File
- `data.js`: zone, 44 esercizi con animazione disegnata, sport, 13 prove del test (`TESTS`) e quelle della prima versione (`OLD`, solo per leggere i test salvati).
- `data2.js`: 135 esercizi in una tabella, senza animazione (si vedono solo col video).
- `videos.js`: per ogni esercizio i tratti YouTube `video:inizio:fine` in secondi.
- Le prove del test hanno i loro video in `videos.js` (voci `test-…`), scelti da canali YouTube di fisioterapia. Mai pubblicare spezzoni dell'app GOWOD.
- `flow.js`: punteggi e costruzione dei flussi. Blocchi da 60 o 120 secondi, anche per lato.
- `sensor.js`: angoli dai sensori del telefono (inclinazione e rotazione), con riconoscimento di partenza e punto massimo.
- `app.js`: schermate, lettore, allenamento guidato, dati salvati sul telefono.
- `figure.js`: figura animata. `sw.js`: uso senza internet, cambiare il nome della cache a ogni versione.

## Scelte
- Testi originali. I video si mostrano solo col lettore ufficiale di YouTube e non si scaricano.
- Nessun lato preferito (tolto su richiesta il 31 dic). Solo se il test trova 15 punti di differenza, il lato più rigido fa 2 minuti contro 1. I consigli degli esercizi non parlano di un lato.
- Test: 60 = media delle persone sane, 20 punti = una deviazione standard. Senza studio adatto (`src` assente) la scala è una stima. Rotazione interna dell'anca: media a metà tra PMC8971043 (40) e PMC9657721 (27).
- 8 prove si misurano in gradi col telefono: 5 secondi per mettersi in posizione, si azzera da fermo e conferma il valore solo se il numero mostrato resta uguale per 3 secondi (se cambia il conto riparte). Senza sensori si risponde a occhio.
- Zona con più prove: metà media, metà prova peggiore. Gli esercizi in `fav` passano avanti se quella prova è sotto 60.
- Lo squat a braccia alte è una prova d'insieme: non entra nel totale e non cambia i flussi.
- Ogni esercizio è attivo, passivo o massaggio (`typeOf` in `data2.js`).
- Il codice è pubblico: niente dati personali qui dentro.

## Da fare
0. Provare i sensori su un iPhone vero: finora provati solo con dati simulati.
1. App vera per iPhone (in attesa della scelta sull'account Apple).
2. Altri esercizi, verso i 300.
3. Staccarsi da YouTube: aggiungere a `videos.js` la possibilità di usare un file video proprio, un esercizio alla volta.

## Controllo del 31 dicembre 2026 (versione 9)
Confrontati testo, disegno e fotogrammi del video per le 13 prove e i 179 esercizi. Ogni nuovo esercizio va controllato allo stesso modo: posizione (in piedi, in ginocchio, sdraiato), mani, lato, attrezzo e tratto esatto. Nei video oltre 120 s i fotogrammi di YouTube sono ogni 2 s, non ogni secondo. Mai riusare per una prova il disegno di un esercizio senza confrontare la posizione.
- Braccio sopra la testa: si misura l'asse lungo del telefono nel piano di partenza (armBetween), non la sola inclinazione. Se il braccio esce di più di 35 gradi il conto si ferma. Gomito piegato e schiena inarcata i sensori non li vedono: li spiega il testo.
- Prova 11: "Gamba che pende dal letto" tolta (il letto è troppo basso e morbido, serviva un tavolo). Al suo posto "Tallone al sedere" a pancia in giù (chiave `quad`), col telefono nel calzino. Media 130 e scarto 11 sono stime, vicine a studi simili ma non identici (PMC6357869, PMC10069384).
- Le prove col telefono si fanno 3 volte di fila per lato (`VOLTE`), poi vale la media; le singole misure restano in `v.m`. Se distano più di 10 gradi l'app consiglia di rifarle. Prove in cm o a occhio: una volta sola.
- `evita` in ogni prova: i trucchi che migliorano il numero senza più mobilità. Si leggono e la voce li ripete durante il movimento.
- Colori: petrolio scuro, blu acciaio, arancione. Variabili in `style.css`, colori della figura in `figure.js`.
- Tempo di stretching: `minuti()` somma le sessioni salvate per settimana (dal lunedì), mese e anno. Nel file di "Salva una copia" ci sono `riassunto` e `tempo`, solo da leggere: il ripristino usa `tests` e `sessions` e li ricalcola.
- `data3.js`: per ogni esercizio com'è fatto bene, trucchi da evitare e dove si sente (tira, lavora, preme, movimento). Obbligatorio per ogni esercizio nuovo. La voce legge dove si sente e poi i trucchi, uno alla volta (`frasi`).
- "Diario personale" in Progressi (`cfg.diario`, spento in partenza): copia negli appunti `{app, sessions}` per il diario di chi lo usa. Non cambiare i campi delle sessioni.
- Con l'indirizzo del diario salvato ('cfg.dlink', solo sul telefono, mai nel codice) c'è "Manda al diario": link con le ultime 30 sessioni dopo '#sess-' ('diarioUrl').
