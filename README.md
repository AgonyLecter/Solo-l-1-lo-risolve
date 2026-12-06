# Solo l'1% lo risolve

Sembra uno di quei giochini delle pubblicità: tira lo spillo giusto e salva l'omino.
Poi le stanze iniziano a marcire, gli omini hanno un nome, e qualcuno le sta costruendo.

Creato da **AgonyApp**.

## Scaricare l'APK
Vai su **Releases** (a destra nella pagina del repository), apri l'ultima versione e scarica `SoloL1Percento.apk` dal telefono.
Android chiederà di consentire l'installazione da fonti sconosciute.

## Struttura
- `web/src/` — il gioco (motore fisico, livelli, storia, grafica) in HTML5/JS
- `build.py` — assembla il gioco in un unico `index.html` (per Android e per il web)
- `android/` — app Android nativa (WebView a schermo intero + funzioni native)
- `tools/make_icons.py` — genera le icone (normale, "marcia", "libera")
- `.github/workflows/build-apk.yml` — compila l'APK e crea una Release ad ogni push su `main`

## Funzioni native Android
- Schermo intero immersivo, solo verticale, schermo sempre acceso
- Vibrazioni a pattern, torcia reale (livello al buio e jumpscare), luminosità che cala con il marciume
- Batteria, ora e modello del telefono usati dal Costruttore
- Notifiche dagli omini quando chiudi il gioco
- Finestra "L'app non risponde" vera di Android
- Dopo il finale cambiano icona e nome del gioco sul telefono

## Firma
`android/keystore/agonyapp.jks` è una chiave di sviluppo per poter aggiornare l'app senza disinstallarla.
Prima di pubblicare sul Play Store, crea una chiave nuova e tienila fuori dal repository (secret `KS_PASS` + file privato).
