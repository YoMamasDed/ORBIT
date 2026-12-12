# ORBIT · Orbita

**[Apri Orbita nel browser](https://yomamasded.github.io/ORBIT/)**

![WebGL 2](https://img.shields.io/badge/WebGL-2-113458?style=flat-square) ![Web Audio API](https://img.shields.io/badge/Web_Audio-API-714d27?style=flat-square) ![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-e6bc73?style=flat-square)

Esplora gli otto pianeti del Sistema solare in 3D. Ruota Saturno per osservare l’ombra degli anelli, confronta i diametri di Terra e Giove o indossa le cuffie per ascoltare il vento registrato su Marte.

![Saturno con gli anelli e le lune nella vista Esplora](docs/saturno.jpg)

| Mappa orbitale | Tour 3D |
| --- | --- |
| ![Gli otto pianeti lungo le orbite](docs/mappa.jpg) | ![Passaggio vicino alla Terra e alla Luna](docs/terra.jpg) |
| Avvia le orbite e scegli una velocità da 1 a 30 giorni al secondo. | Vola da Mercurio a Nettuno in circa 93 secondi, attraversando la fascia degli asteroidi. |

## Prova il sito in locale

Dalla cartella del progetto, con Python 3 installato, avvia un server statico.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Apri [localhost:3000](http://127.0.0.1:3000/) in un browser moderno. Non servono compilazione o pacchetti JavaScript. Le immagini, i font e l’audio sono inclusi nella repository.

## Comandi

| Azione | Comando |
| --- | --- |
| Ruotare un pianeta | Trascina con il mouse o il dito. Con il modello selezionato, usa **W A S D**. |
| Ripristinare la vista | Doppio clic o **Invio** sul modello |
| Cambiare pianeta o tappa | **←** e **→** |
| Mettere in pausa o riprendere il tour | **Spazio** |
| Uscire dal tour | **Esc** |

In **Confronta** seleziona due pianeti dai menu. Con **Diametri in scala** i modelli rispettano il rapporto fra i diametri medi, esclusi gli anelli. Le distanze nel tour sono compresse. Le traiettorie, le lune e le posizioni iniziali sulla mappa sono illustrative.

## Cosa si ascolta

Attiva **Audio** e apri il lettore per vedere la fonte di ogni traccia. Il [vento su Marte](https://science.nasa.gov/resource/first-audio-recording-of-sounds-on-mars/) è stato registrato dal microfono SuperCam di Perseverance. Le altre tracce rendono udibili onde di plasma e segnali radio.

- Alle tappe di **Mercurio e Venere** ascolti due brillamenti del Sole rilevati da Cassini.
- **Terra, Giove e Saturno** hanno tracce basate sulle misure di Injun 3, Voyager 1 e Cassini.
- Alle tappe di **Urano e Nettuno** ascolti due misure di Voyager 1 nell’eliosfera.

Le tracce solari ed eliosferiche sono associate alle tappe del viaggio e non provengono dai quattro pianeti. I link alle singole registrazioni sono in [score.js](score.js).

## Come funziona

[renderer.js](renderer.js) usa WebGL 2 per calcolare superfici, illuminazione e ombre. [voyage.js](voyage.js) gestisce la camera, la proiezione e la fascia degli asteroidi. Sui dispositivi con rendering software il tour riutilizza viste prerenderizzate lungo la stessa traiettoria. Il sito rispetta la preferenza di sistema per la riduzione del movimento.

## GitHub Pages

Il sito è pubblicato su [GitHub Pages](https://yomamasded.github.io/ORBIT/) dalla cartella principale del ramo `gh-pages`. Per pubblicare le modifiche a `main`, aggiorna anche `gh-pages` dopo averle verificate in locale.

## Fonti e crediti

- Dati astronomici da [NASA Science](https://science.nasa.gov/solar-system/planets/). Mappe lunari e stellari da [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720/) e [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/).
- Texture da [Solar System Scope](https://www.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) e [Celestia](https://github.com/CelestiaProject/CelestiaContent/tree/master/textures/hires) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Colori, risoluzione e illuminazione adattati per la resa 3D.
- Audio di Marte da NASA/JPL-Caltech/LANL/CNES/CNRS/ISAE-Supaero. Original space audio recordings provided courtesy of NASA and The University of Iowa, [Space Audio](https://space-audio.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Estratti normalizzati e ricodificati con brevi dissolvenze.
- Carattere Geist di Vercel, [SIL Open Font License](fonts/geist-LICENSE.txt).

Le attribuzioni complete sono nella sezione **Il progetto** di [index.html](index.html).
