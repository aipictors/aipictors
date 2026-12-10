import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の it の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_IT: GuideLocaleText = {
  "index": {
    "title": "Guide AI Art: Prompt Anime, Tag Danbooru e Modelli",
    "heading": "Guide all'arte con IA",
    "description": "Guide gratuite per creare immagini anime con IA: come scrivere prompt e prompt negativi, usare tag Danbooru, scegliere modelli Stable Diffusion e altro su Aipictors."
  },
  "articles": {
    "features": {
      "title": "Aipictors: Guida alle Funzioni e Piani del Generatore IA",
      "description": "Scopri Aipictors: 10 immagini IA gratis al giorno, studio 3D con 8.000 pose, training LoRA, video IA e community. Guida completa.",
      "summaryTitle": "Funzioni e Piani di Aipictors",
      "summaryDescription": "Generazione immagini gratis, studio 3D, training LoRA, video IA, community e dettagli sui piani di abbonamento.",
      "coverAlt": "Illustrazione generata da IA di una donna che lavora a una scrivania con un monitor che mostra un'opera d'arte, un manichino in legno e una tavoletta grafica",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors è una piattaforma dove puoi creare immagini e video con l'IA e pubblicarli come opere. Funziona direttamente nel browser, quindi non c'è nulla da installare e non serve un PC potente. Questa guida illustra le funzioni disponibili oggi, con screenshot, e si conclude con i prezzi di ogni piano."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Un fumetto in quattro vignette di Pictor-chan, la mascotte di Aipictors: fino a 10 immagini gratis al giorno, tanti modelli e LoRA, lo studio 3D con la Composizione IA e 8.014 pose tra cui scegliere",
          "caption": "Il fumetto in 4 vignette di Pictor-chan, speciale 1: Crea su Aipictors (numero di pose a dicembre 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Un fumetto in quattro vignette di Pictor-chan: allenare e condividere LoRA, video IA con audio, oltre 700.000 opere e 16 lingue con traduzione automatica dei commenti",
          "caption": "Il fumetto in 4 vignette di Pictor-chan, speciale 2: Cresci con Aipictors"
        },
        {
          "type": "h2",
          "text": "Generatore di immagini IA: 10 immagini gratis al giorno"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Il generatore Aipictors: una singola casella di testo dove descrivi l'immagine e premi Genera",
          "title": "10 immagini gratis ogni giorno, anche da smartphone",
          "badge": "Free",
          "text": "Accedi per generare fino a 10 immagini al giorno gratuitamente. Puoi iniziare descrivendo semplicemente l'immagine in una frase; funziona allo stesso modo dal browser del tuo telefono.",
          "to": "/generation",
          "linkLabel": "Apri il generatore"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Selezione del modello nel generatore: modelli per illustrazione, semi-realistico, realistico e sfondi con esempi di stile",
          "title": "Molti modelli, oltre a LoRA e ControlNet",
          "badge": "Free",
          "text": "Scegli tra numerosi modelli, dagli stili anime a quelli fotorealistici, inclusi SDXL, Illustrious, Pony, SD1.5 e il più recente Z-Image Turbo. Aggiungi un LoRA per uno stile o un personaggio, oppure usa ControlNet per generare partendo da una posa o da un disegno al tratto. L'elenco dei LoRA mostra solo quelli compatibili con il modello selezionato, così non ne aggiungerai uno che non ha effetto.",
          "to": "/models",
          "linkLabel": "Sfoglia i modelli"
        },
        {
          "type": "h2",
          "text": "Imposta la composizione e crea i tuoi modelli"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Lo studio 3D: un manichino posizionato in una scena scolastica con controlli per spostamento e rotazione",
          "title": "Genera da una composizione 3D",
          "text": "Posiziona un manichino, imposta la posa e l'angolazione della telecamera, e trasforma quella composizione in un'immagine. Puoi anche aggiungere scene e oggetti, così da definire posizioni e angolazioni difficili da descrivere a parole.",
          "to": "/generation/studio",
          "linkLabel": "Apri lo studio 3D"
        },
        {
          "type": "list",
          "items": [
            "AI Composition (novità di dicembre 2026): descrivi una scena in una frase e l'IA posizionerà personaggi, pose, mobili, oggetti, sfondo e telecamera per te. Tutto rimane modificabile in seguito. Ogni utilizzo costa 3 monete, con un limite giornaliero che aumenta in base al tuo piano.",
            "Una libreria di 8.014 pose suddivise in 12 categorie, più 900 clip di movimento che puoi scorrere fotogramma per fotogramma per scegliere una posa (dati aggiornati a dicembre 2026).",
            "724 oggetti e scenografie da inserire nella scena, da banchi scolastici, sedie da ufficio e letti a ombrelli, ciliegi, distributori automatici, biciclette e animali (dati aggiornati a dicembre 2026).",
            "Hip IK, 52 forme della mano, copia e specchiatura delle pose, e una bacheca di immagini di riferimento per ricalcare una posa da una foto."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Lo studio 3D con un manichino in posa, utilizzato per sfogliare la libreria di riferimento delle pose",
          "title": "Libreria di pose di riferimento gratuita",
          "badge": "Free",
          "text": "Sfoglia tutte le 8.014 pose per categoria o cercale tramite parole chiave, senza bisogno di accedere. Apri qualsiasi posa nello studio 3D per usarla nella generazione o come riferimento per il disegno.",
          "to": "/generation/poses",
          "linkLabel": "Sfoglia le pose"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "La pagina Addestra un LoRA: un diagramma che mostra un LoRA di un personaggio creato da poche immagini",
          "title": "Addestra il tuo LoRA",
          "badge": "Lite e superiori",
          "text": "Crea un LoRA partendo dalle immagini delle tue opere o di un tuo personaggio originale e usalo subito per la generazione. I piani includono da 1 a 2 addestramenti gratuiti al mese; successivamente, ogni addestramento costa 450 monete.",
          "to": "/models/train",
          "linkLabel": "Informazioni sul training LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "La pagina Carica un modello: le regole di caricamento e un pulsante Aggiungi da URL",
          "title": "Carica e condividi LoRA e checkpoint",
          "text": "Carica i modelli che hai creato, o modelli che consentono la ridistribuzione, e chiunque potrà usarli nel generatore Aipictors. I modelli su Civitai possono essere importati semplicemente incollando l'URL della pagina. Il modello base (SDXL, Illustrious, Pony, SD1.5, Z-Image e altri) viene rilevato dal file, quindi i LoRA per Z-Image sono pronti all'uso con Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Carica un modello"
        },
        {
          "type": "h2",
          "text": "Strumenti utili nel generatore"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "La finestra di dialogo Seleziona dalle parole chiave con set pronti all'uso e categorie come acconciatura ed espressione",
          "title": "Scegli parole chiave, genera da un'immagine, rimuovi sfondi",
          "text": "Non c'è bisogno di scrivere un prompt da zero: costruiscine uno toccando le parole chiave (tag Danbooru) come acconciature ed espressioni. Puoi anche rimuovere lo sfondo di un'immagine generata per usarla come ritaglio.",
          "to": "/generation",
          "linkLabel": "Apri il generatore"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) e ridisegno solo della parte che vuoi correggere: Lite e superiori",
            "Generazione in tempo reale che aggiorna l'immagine mentre disegni",
            "Generazione programmata per batch a un orario stabilito e modalità veloce per attese più brevi: Standard e superiori"
          ]
        },
        {
          "type": "h2",
          "text": "Generatore di video IA"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "La pagina di generazione video IA che elenca image to video, text to video, 5, 10 e 15 secondi e altro",
          "title": "Video con audio da un'immagine o testo",
          "text": "Anima un'immagine che hai generato o un'opera che hai pubblicato, oppure crea un video partendo solo dal testo. I video durano 5, 10 o 15 secondi, in 720p o 1080p, e includono l'audio. I piani includono un credito mensile gratuito.",
          "to": "/video-generation",
          "linkLabel": "Apri la generazione video"
        },
        {
          "type": "h2",
          "text": "Pubblica le tue opere e divertiti insieme agli altri"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "La pagina Classifiche con le prime tre opere del giorno mostrate con corone",
          "title": "Oltre 700.000 opere e una community",
          "badge": "Free",
          "text": "Sono state pubblicate oltre 700.000 opere. Usa il prompt e le impostazioni di qualsiasi opera che ti piace per generare la tua, e fai notare il tuo lavoro attraverso i temi del giorno, le classifiche e gli eventi.",
          "to": "/rankings",
          "linkLabel": "Vedi le classifiche"
        },
        {
          "type": "list",
          "items": [
            "Richieste a pagamento: commissiona opere ai tuoi creatori preferiti",
            "Monete di supporto: incoraggia i tuoi creatori preferiti con le monete",
            "Traduzione automatica dei commenti: parla con persone di tutto il mondo nella tua lingua",
            "App iOS e Android per navigare e pubblicare opere"
          ]
        },
        {
          "type": "h2",
          "text": "Prezzi"
        },
        {
          "type": "p",
          "text": "La maggior parte delle funzioni sopra elencate sono gratuite. Un piano a pagamento (Aipictors+) ti offre più immagini per generazione e al giorno, e aggiunge image to image, training LoRA, assenza di pubblicità e altro. Puoi disdire in qualsiasi momento."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Leggi il prossimo articolo",
          "items": [
            {
              "label": "Confronta i piani nel dettaglio",
              "to": "/plus"
            },
            {
              "label": "Dalla generazione alla pubblicazione su Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Come scrivere prompt per immagini IA anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Come scrivere prompt per immagini IA anime: guida e esempi",
      "description": "Impara a scrivere prompt per immagini IA anime con Stable Diffusion: ordine dei tag, pesi come (tag:1.2), tag di qualità e prompt negativi.",
      "summaryTitle": "Guida ai prompt per immagini IA anime",
      "summaryDescription": "Ordine dei tag, pesi, tag di qualità ed esempi pratici per i modelli anime di Stable Diffusion.",
      "coverAlt": "Illustrazione anime generata da IA di una donna con lunghi capelli castani sotto i ciliegi in un giorno di primavera",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Un prompt è il testo che indica al modello di immagine cosa disegnare. Con lo stesso modello, un prompt diverso può produrre un risultato completamente differente. Questa guida illustra le basi per scrivere prompt per i modelli anime di Stable Diffusion (SD1.5, SDXL, Illustrious e simili) per ottenere più rapidamente l'immagine che hai in mente."
        },
        {
          "type": "h2",
          "text": "La formula base: soggetto, dettagli, scena, stile"
        },
        {
          "type": "p",
          "text": "I modelli anime funzionano meglio con brevi tag in inglese separati da virgole. Segui questo ordine: chi o cosa stai disegnando (una persona, un animale o un paesaggio), l'aspetto (acconciatura, vestiti, espressione e posa), la scena (luogo, ora e meteo) e l'aspetto generale (illuminazione, colori e angolazione della fotocamera)."
        },
        {
          "type": "code",
          "caption": "Esempio: una ragazza sotto i ciliegi",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Soggetto: 1girl, cat, scenery",
            "Aspetto: long hair, blue eyes, white dress",
            "Espressione e posa: smile, looking at viewer, sitting",
            "Scena: cherry blossoms, night sky, cafe",
            "Stile: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Stesso modello, stesso seed, prompt diversi",
          "items": [
            {
              "image": "pb-short",
              "label": "Solo prompt breve (1girl, smile)",
              "alt": "Illustrazione anime generata da IA da un prompt breve: una donna con lunghi capelli neri in un vestito scuro"
            },
            {
              "image": "pb-full",
              "label": "Prompt scritto con la formula",
              "alt": "Illustrazione anime generata da IA di una donna sorridente con lunghi capelli castani in cardigan sotto i ciliegi"
            }
          ],
          "caption": "Con un prompt breve, il modello decide per te il luogo, l'abbigliamento e l'illuminazione. Scriverli seguendo l'ordine ti avvicinerà molto di più all'immagine che avevi immaginato."
        },
        {
          "type": "p",
          "text": "Molti modelli anime sono stati addestrati su immagini etichettate con tag di siti di illustrazione (tag Danbooru), quindi i tag brevi solitamente funzionano meglio delle frasi lunghe. Alcuni modelli, come FLUX e Gemini, preferiscono invece frasi naturali, quindi controlla sempre la descrizione del modello."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Elenco dei tag Danbooru per categoria",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Ordine dei tag e pesi"
        },
        {
          "type": "p",
          "text": "I tag all'inizio del prompt tendono ad avere un effetto più forte, quindi metti per primi gli elementi più importanti. In Stable Diffusion puoi anche rafforzare un tag usando parentesi e un numero, come (tag:1.2). 1.0 è il valore normale e un intervallo tra 1.1 e 1.3 è ideale; valori molto più alti spesso rovinano l'immagine."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "La sintassi dei pesi può variare tra i diversi strumenti. Se un peso non sembra funzionare, prova a rimuovere le parentesi e a spostare il tag all'inizio."
        },
        {
          "type": "h2",
          "text": "Tag di qualità e stile"
        },
        {
          "type": "p",
          "text": "Tag di qualità come masterpiece, best quality e highly detailed vengono spesso inseriti all'inizio. Ogni famiglia di modelli ha il suo set consigliato. Ad esempio, Animagine XL suggerisce masterpiece, best quality, very aesthetic, absurdres. La pagina di download del modello o i prompt delle immagini popolari realizzate con esso sono il modo più rapido per scoprire cosa funziona."
        },
        {
          "type": "compare",
          "title": "Con e senza tag di qualità (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Senza tag di qualità",
              "alt": "Illustrazione di una donna sotto i ciliegi realizzata senza tag di qualità"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… aggiunti all'inizio",
              "alt": "Illustrazione di una donna sotto i ciliegi realizzata con tag di qualità"
            }
          ],
          "caption": "Stesso seed; cambiano solo i tag di qualità (all'inizio del prompt e nel prompt negativo). I tag raccomandati dal modello solitamente producono linee e colori più puliti."
        },
        {
          "type": "h2",
          "text": "Abbinalo sempre a un prompt negativo"
        },
        {
          "type": "p",
          "text": "Il prompt negativo elenca ciò che non vuoi vedere, come mani deformi, testo o bassa qualità. I tag comuni includono worst quality, low quality, bad hands, text e watermark. Consulta la guida ai prompt negativi per gli elenchi completi."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Prompt negativi per anime e SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Impara dai prompt delle immagini popolari"
        },
        {
          "type": "p",
          "text": "Su Aipictors puoi vedere il prompt di qualsiasi immagine se l'autore ha reso pubbliche le informazioni di generazione. Le pagine delle raccolte di prompt riassumono quali tag appaiono più spesso nelle immagini popolari, suddivisi per personaggio, tag e modello. Copia un prompt che ti piace e sostituisci un tag alla volta per vedere cosa cambia."
        },
        {
          "type": "links",
          "title": "Sfoglia le raccolte di prompt",
          "items": [
            {
              "label": "Tutte le raccolte di prompt",
              "to": "/prompts"
            },
            {
              "label": "Prompt per Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompt per paesaggi",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompt per orecchie da gatto",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Lista di controllo per la risoluzione dei problemi"
        },
        {
          "type": "list",
          "items": [
            "Troppi tag? Oltre i 30-40 tag, quelli alla fine smettono di avere molto effetto",
            "Tag contraddittori? Ad esempio short hair e long hair insieme",
            "Stile corretto per il modello? Tag per i modelli anime, frasi per FLUX o Gemini",
            "Hai confrontato diverse immagini? Ogni immagine varia molto per caso, quindi valuta un prompt dopo alcune generazioni"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Prompt negativi per immagini IA anime (SDXL e Illustrious)",
      "description": "Scopri come usare i prompt negativi per anime, SDXL e Illustrious: correggi mani, bassa qualità e testo senza esagerare.",
      "summaryTitle": "Prompt negativi per anime, SDXL e Illustrious",
      "summaryDescription": "Liste di prompt negativi pronti da copiare e consigli per non esagerare con i tag.",
      "coverAlt": "Illustrazione anime generata dall'IA di una donna che dipinge su una tela in un luminoso studio d'arte",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Il prompt negativo indica al modello cosa non vuoi vedere nell'immagine. Nei modelli Stable Diffusion, l'immagine viene allontanata da ciò che scrivi in questo campo. Viene usato principalmente per ridurre problemi come mani deformi, bassa qualità, testo indesiderato o watermark."
        },
        {
          "type": "compare",
          "title": "Con e senza prompt negativo (stesso prompt, stesso seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Senza prompt negativo",
              "alt": "Illustrazione generata dall'IA di una donna sotto i ciliegi realizzata senza prompt negativo"
            },
            {
              "image": "np-il-on",
              "label": "Con prompt negativo",
              "alt": "Illustrazione generata dall'IA di una donna sotto i ciliegi realizzata con prompt negativo"
            }
          ],
          "caption": "Un modello basato su Illustrious (flanimeIllustriousXL) con il solo prompt negativo aggiunto o rimosso."
        },
        {
          "type": "h2",
          "text": "Un prompt negativo di base da copiare"
        },
        {
          "type": "code",
          "caption": "Prompt negativo generico",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Qualità immagine: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomia: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Elementi indesiderati: text, signature, watermark, logo, username",
            "Controllo stile: 3d, realistic (quando vuoi uno stile anime) o anime (quando vuoi un look fotografico)"
          ]
        },
        {
          "type": "h2",
          "text": "Prompt negativi per modelli Illustrious e Pony"
        },
        {
          "type": "p",
          "text": "Alcune famiglie di modelli hanno i propri tag di qualità. I modelli basati su Illustrious vengono spesso usati con worst aesthetic e displeasing nel prompt negativo, mentre quelli basati su Pony con score_6, score_5, score_4. Controlla la pagina del modello per i Set consigliati."
        },
        {
          "type": "code",
          "caption": "Esempio in stile Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Non esagerare"
        },
        {
          "type": "p",
          "text": "Un prompt negativo più lungo non è sempre migliore. Troppi tag possono indebolire gli elementi che desideri e rendere l'immagine piatta. Inizia con la lista di base sopra e aggiungi un tag alla volta solo quando si presenta un problema specifico."
        },
        {
          "type": "tip",
          "text": "Molti creatori di modelli pubblicano un prompt negativo consigliato. Controlla la descrizione del modello o le impostazioni delle immagini popolari realizzate con quel modello."
        },
        {
          "type": "h2",
          "text": "Modelli in cui i prompt negativi non si applicano"
        },
        {
          "type": "p",
          "text": "I modelli che si istruiscono con frasi, come Gemini, potrebbero non avere un campo per il prompt negativo o gestirlo diversamente. In tal caso, scrivi l'istruzione nel prompt principale, ad esempio \"no text\" o \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Seleziona tag negativi nel generatore"
        },
        {
          "type": "p",
          "text": "Nel generatore di Aipictors, il prompt negativo dispone anche di un menu Seleziona dalle parole chiave con tag raggruppati per bassa qualità, anatomia, testo, loghi e altro, oltre ai Set consigliati."
        },
        {
          "type": "links",
          "title": "Leggi anche",
          "items": [
            {
              "label": "Come scrivere prompt per immagini IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Lista tag Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Come scegliere un modello",
              "to": "/guides/choose-model"
            },
            {
              "label": "Generatore di immagini IA gratuito",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Migliori modelli AI anime per Stable Diffusion: guida",
      "description": "Scopri come scegliere il modello IA perfetto: differenze tra SD1.5, SDXL, Illustrious, FLUX e Gemini per immagini anime o realistiche.",
      "summaryTitle": "Guida ai migliori modelli per Stable Diffusion",
      "summaryDescription": "Confronto tra SD1.5, SDXL, Illustrious, FLUX e Gemini in base allo stile che vuoi ottenere.",
      "coverAlt": "Paesaggio fantasy generato dall'IA con città su isole fluttuanti e cascate al tramonto",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Lo stesso prompt può dare risultati completamente diversi su modelli differenti; scegliere il modello significa definire lo stile della tua immagine. Questa guida utilizza i modelli disponibili nel generatore di immagini di Aipictors come esempio."
        },
        {
          "type": "h2",
          "text": "Famiglie di modelli"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: generazione più leggera con una vasta gamma di modelli, dagli anime al semi-realistico, molti con uno stile personale marcato.",
            "SDXL: immagini più grandi con dettagli più definiti. Qui rientrano popolari modelli anime come Animagine XL e quelli basati su Illustrious, dove i tag Danbooru funzionano molto bene.",
            "FLUX: eccelle nel seguire istruzioni complesse e nel generare testo leggibile all'interno dell'immagine.",
            "Gemini (Nano Banana): permette di dare istruzioni in linguaggio naturale ed è ottimo per modificare immagini partendo da un riferimento."
          ]
        },
        {
          "type": "p",
          "text": "Lo stile del prompt cambia in base alla famiglia. SD1.5 e SDXL preferiscono tag in inglese separati da virgole, mentre FLUX e Gemini prediligono frasi naturali. Quando cambi modello, adatta anche il prompt."
        },
        {
          "type": "compare",
          "title": "Lo stesso prompt su tre modelli",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Illustrazione anime generata dall'IA di una donna con una tazza di caffè in un bar, realizzata con un modello anime"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-realistico)",
              "alt": "Immagine semi-realistica generata dall'IA di una donna con una tazza di caffè in un bar"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realistico)",
              "alt": "Immagine realistica generata dall'IA di una donna con una tazza di caffè in un bar"
            }
          ],
          "caption": "Una donna che tiene una tazza di caffè in un bar, generata con lo stesso seed. I tag di qualità seguono le raccomandazioni di ogni modello; per i modelli realistici sono stati aggiunti 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Scegli in base a ciò che vuoi disegnare"
        },
        {
          "type": "list",
          "items": [
            "Ragazze anime e personaggi: modelli anime SDXL (Animagine, basati su Illustrious) o modelli per illustrazioni SD1.5",
            "Persone realistiche e foto: modelli semi-realistici o realistici. I tag di illuminazione e fotocamera (natural light, 35mm photo) funzionano bene",
            "Sfondi e paesaggi: modelli focalizzati sugli sfondi o con molti esempi di scenari",
            "Istruzioni dettagliate o immagini di riferimento: FLUX o Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Guarda prima le immagini di esempio"
        },
        {
          "type": "p",
          "text": "La descrizione di un modello raramente mostra cosa otterrai davvero. Aipictors registra il modello usato per ogni immagine, così puoi confrontare i risultati e i prompt più usati. Provare il modello e il prompt di un'immagine che ti piace è il modo più veloce per iniziare."
        },
        {
          "type": "links",
          "title": "Raccolte di prompt per modello",
          "items": [
            {
              "label": "Tutti i modelli",
              "to": "/prompts#models"
            },
            {
              "label": "Prompt per animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "Prompt per blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "Prompt per GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Costi e limiti giornalieri"
        },
        {
          "type": "p",
          "text": "Il generatore di Aipictors può essere usato ogni giorno con un account gratuito. Il consumo per immagine dipende dal modello e dalle dimensioni; un abbonamento aumenta il limite giornaliero e sblocca più funzioni. Consulta la pagina dei piani per i dettagli aggiornati."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Generatore di immagini IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Piani e vantaggi",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Come creare personaggi coerenti con l'IA",
      "description": "Scopri come scrivere prompt per mantenere lo stesso personaggio nelle immagini IA: descrivi capelli, occhi e abbigliamento.",
      "summaryTitle": "Prompt per personaggi IA coerenti",
      "summaryDescription": "Mantieni lo stesso volto, capelli e abbigliamento nelle tue immagini IA usando un prompt fisso per il personaggio.",
      "coverAlt": "Illustrazione anime generata dall'IA di una donna con caschetto argento e cappotto beige seduta alla finestra di un caffè",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Che tu stia disegnando un personaggio famoso o il tuo personaggio originale (OC), un problema comune è che l'aspetto cambi ogni volta. Alcuni accorgimenti nella scrittura del prompt possono ridurre notevolmente questo problema."
        },
        {
          "type": "h2",
          "text": "Non fare affidamento solo sul nome"
        },
        {
          "type": "p",
          "text": "Alcuni modelli possono disegnare un personaggio noto basandosi solo sul nome (solitamente scritto in inglese). Tuttavia, la conoscenza del modello varia, quindi descrivi sempre i tratti visivi: acconciatura, colore dei capelli, colore degli occhi, abbigliamento e accessori."
        },
        {
          "type": "code",
          "caption": "Esempio: aggiungere tratti visivi",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Tag per capelli, occhi e abbigliamento per categoria",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Personaggi originali: definire un prompt per il personaggio"
        },
        {
          "type": "list",
          "items": [
            "Decidi acconciatura, colori, colore degli occhi, corporatura e abbigliamento, e scrivili sempre con gli stessi tag e nello stesso ordine.",
            "Inserisci la scena (luogo, posa, espressione) alla fine e cambia solo quella parte.",
            "Mantieni lo stesso modello, poiché un modello diverso cambierà il volto anche con lo stesso prompt.",
            "Quando ottieni un'immagine che ti piace, salva il prompt e le impostazioni."
          ]
        },
        {
          "type": "compare",
          "title": "Tag del personaggio fissi, cambia solo la scena",
          "items": [
            {
              "image": "cp-library",
              "label": "Lettura in biblioteca",
              "alt": "Illustrazione anime generata dall'IA di una donna con caschetto argento e dolcevita nero che legge un libro in biblioteca"
            },
            {
              "image": "cp-rain",
              "label": "Notte piovosa in città",
              "alt": "Illustrazione anime generata dall'IA di una donna con caschetto argento e cappotto beige che tiene un ombrello trasparente in una notte piovosa"
            },
            {
              "image": "cp-sea",
              "label": "In riva al mare al tramonto",
              "alt": "Illustrazione anime generata dall'IA di una donna con caschetto argento e cappotto beige in riva al mare al tramonto"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings rimangono invariati in tutte e tre; cambiano solo i tag della scena alla fine. Anche il modello e il seed sono identici."
        },
        {
          "type": "code",
          "caption": "I primi 8 tag descrivono il personaggio e non cambiano mai; solo gli ultimi 2 (la scena) variano.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Nel generatore di Aipictors, le impostazioni di ogni immagine sono salvate nella tua Cronologia generazioni. Carica le impostazioni da un'immagine che ti piace e cambia solo i tag della scena per creare la successiva."
        },
        {
          "type": "h2",
          "text": "Etichetta per le fan art"
        },
        {
          "type": "p",
          "text": "Quando disegni personaggi esistenti, controlla le linee guida ufficiali e le regole del sito in cui pubblichi. Su Aipictors, aggiungere il nome del personaggio e della serie come tag aiuta gli altri fan a trovare il tuo lavoro."
        },
        {
          "type": "links",
          "title": "Raccolte di prompt per personaggi",
          "items": [
            {
              "label": "Personaggi e serie",
              "to": "/prompts#characters"
            },
            {
              "label": "Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Genshin Impact",
              "to": "/prompts/tags/原神"
            },
            {
              "label": "hololive",
              "to": "/prompts/tags/ホロライブ"
            },
            {
              "label": "Personaggi originali",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Guida ai tag Danbooru: come scrivere prompt per immagini IA",
      "description": "Scopri come usare i tag Danbooru per i tuoi prompt di immagini IA anime. Guida completa per qualità, capelli, pose, outfit e prompt negativi.",
      "summaryTitle": "Guida ai tag Danbooru per immagini IA",
      "summaryDescription": "Impara a usare i tag Danbooru per capelli, occhi, outfit, pose e sfondi per ottenere risultati migliori con i modelli anime.",
      "coverAlt": "Illustrazione anime generata dall'IA di una donna alla scrivania circondata da quaderni e post-it colorati di notte",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "I tag Danbooru sono brevi etichette in inglese utilizzate per descrivere le illustrazioni anime. La maggior parte dei modelli di immagini anime (checkpoint SD1.5, SDXL, Illustrious, NoobAI e modelli basati su Pony) è stata addestrata su immagini etichettate in questo modo; scrivere il prompt usando i tag Danbooru è quindi il metodo più affidabile per ottenere ciò che desideri. Questo elenco è organizzato per categoria e utilizza gli stessi tag presenti nella funzione Seleziona dalle parole chiave del generatore di immagini di Aipictors."
        },
        {
          "type": "h2",
          "text": "Come funzionano i tag Danbooru nei prompt"
        },
        {
          "type": "list",
          "items": [
            "Inglese in minuscolo. Spazi e trattini bassi sono equivalenti: long hair e long_hair sono lo stesso tag.",
            "Separa i tag con le virgole.",
            "Un buon ordine: numero di personaggi (1girl) → aspetto → espressione e posa → luogo → illuminazione e inquadratura.",
            "Tag come spring (season) o watercolor (medium) usano le parentesi per distinguere parole con più significati. Poiché le parentesi indicano anche il peso in molti strumenti, alcuni utenti le inseriscono come spring \\(season\\).",
            "I primi tag tendono ad avere un effetto maggiore, quindi inserisci quelli più importanti all'inizio."
          ]
        },
        {
          "type": "code",
          "caption": "Esempio: una ragazza sotto i ciliegi in fiore",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tag di qualità"
        },
        {
          "type": "p",
          "text": "Solitamente posizionati all'inizio del prompt. amazing quality, very aesthetic e newest sono comunemente consigliati per i modelli basati su Illustrious; score_9, score_8_up e source_anime appartengono ai modelli basati su Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Persone e numero di personaggi"
        },
        {
          "type": "p",
          "text": "Decidi prima chi è presente nell'immagine. Combinare 1girl con solo rende molto più probabile l'ottenimento di un singolo personaggio; no humans è il tag per paesaggi puri."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tag per l'acconciatura"
        },
        {
          "type": "p",
          "text": "Descrivi la lunghezza (long hair), come sono legati (ponytail, twintails) e la frangia (blunt bangs) come tag separati. I modelli anime rispondono molto meglio a questi tag brevi che a una frase completa."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Solo i tag dell'acconciatura cambiano",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Illustrazione anime generata dall'IA di una donna con una coda di cavallo"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Illustrazione anime generata dall'IA di una donna con un caschetto nero"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Illustrazione anime generata dall'IA di una donna con una treccia singola"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag per il colore dei capelli"
        },
        {
          "type": "p",
          "text": "Nome del colore + hair. Per più di un colore usa multicolored hair, two-tone hair o gradient hair; colored inner hair aggiunge un colore sottostante."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tag per gli occhi"
        },
        {
          "type": "p",
          "text": "Nome del colore + eyes. Alcuni tag derivano dal giapponese, come tsurime (occhi all'insù), tareme (occhi cadenti) e jitome (sguardo socchiuso)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tag per espressione e sguardo"
        },
        {
          "type": "p",
          "text": "Combina un'espressione facciale (smile, blush, pout) con la direzione dello sguardo (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tag per posa e azione"
        },
        {
          "type": "p",
          "text": "La postura del corpo (standing, sitting), i gesti delle mani (v, hand on hip) e gli oggetti tenuti (holding umbrella, holding sword) sono tutti tag separati."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tag per abbigliamento e outfit"
        },
        {
          "type": "p",
          "text": "Nomina direttamente il capo: school uniform, serafuku (sailor uniform), kimono, maid. Metti il colore davanti quando è rilevante, come in white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Solo il tag dell'outfit cambia",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Illustrazione anime generata dall'IA di una donna con una felpa con cappuccio"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Illustrazione anime generata dall'IA di una donna in kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Illustrazione anime generata dall'IA di una donna in completo da lavoro"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag per gli accessori"
        },
        {
          "type": "p",
          "text": "Ornamenti per capelli, cappelli, occhiali, ali e aureole: piccoli dettagli che rendono un personaggio riconoscibile."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tag per sfondo e luogo"
        },
        {
          "type": "p",
          "text": "simple background e white background sono adatti per le schede dei personaggi; outdoors, scenery e luoghi specifici (classroom, cafe, shrine) danno all'immagine un'ambientazione."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tag per meteo, ora del giorno e stagione"
        },
        {
          "type": "p",
          "text": "L'ora del giorno (sunset, night), il cielo (blue sky, starry sky) e i motivi stagionali (cherry blossoms, autumn leaves) cambiano l'atmosfera più di ogni altra cosa."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tag per illuminazione e colore"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field e tag di colore come pastel colors o vibrant colors controllano l'aspetto generale."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Solo i tag di illuminazione e meteo cambiano",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Illustrazione anime generata dall'IA di una donna in controluce al tramonto"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Illustrazione anime generata dall'IA di una donna in una città di notte con luci al neon"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Illustrazione anime generata dall'IA di una donna sotto la pioggia con cielo coperto"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag per composizione e inquadratura"
        },
        {
          "type": "p",
          "text": "Inquadratura (portrait, upper body, cowboy shot, full body) e posizione della fotocamera (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Tag per lo stile artistico"
        },
        {
          "type": "p",
          "text": "Rendering e tecnica: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Tag per il prompt negativo"
        },
        {
          "type": "p",
          "text": "Le cose che non vuoi devono essere scritte come tag nel prompt negativo. Non hai bisogno di tutti: inizia con i tag di qualità e aggiungi i tag per il corpo o il testo solo quando si presenta il problema."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Seleziona i tag nel generatore invece di digitarli"
        },
        {
          "type": "p",
          "text": "Nel generatore di Aipictors, il pulsante Seleziona dalle parole chiave accanto alla casella del prompt apre un selettore con 479 tag in stile Danbooru divisi per categorie. Cerca, tocca per aggiungere un tag e usa i Set consigliati o i tuoi tag Recenti. Anche il prompt negativo ha lo stesso selettore. Puoi generare gratuitamente ogni giorno con un account."
        },
        {
          "type": "links",
          "title": "Prova questi tag",
          "items": [
            {
              "label": "Genera con questo prompt",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Generatore di immagini IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Come scrivere prompt per immagini IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Prompt negativi",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Collezioni di prompt",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Come creare e pubblicare immagini IA su Aipictors (Gratis)",
      "description": "Guida passo dopo passo: crea immagini con il generatore IA di Aipictors e pubblicale includendo prompt e impostazioni.",
      "summaryTitle": "Dalla generazione alla pubblicazione su Aipictors",
      "summaryDescription": "Crea un'immagine con il generatore gratuito e pubblicala insieme al tuo prompt.",
      "coverAlt": "Illustrazione generata dall'IA di una scrivania accogliente con un laptop che mostra un'immagine anime colorata, una tavoletta grafica e piante alla luce del mattino",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors è una piattaforma per pubblicare e scoprire arte generata dall'IA, dotata di un generatore di immagini integrato. Questa guida illustra l'intero processo, dalla creazione dell'immagine alla sua pubblicazione come opera."
        },
        {
          "type": "h2",
          "text": "1. Crea un account"
        },
        {
          "type": "p",
          "text": "La registrazione è gratuita. Puoi iscriverti tramite indirizzo email o account social. Una volta effettuato l'accesso, potrai generare immagini, mettere mi piace, commentare e seguire altri creatori."
        },
        {
          "type": "h2",
          "text": "2. Crea un'immagine con il generatore"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Apri il generatore (www.aipictors.com/generation)",
            "Seleziona il modello che desideri utilizzare",
            "Inserisci un prompt e un prompt negativo",
            "Regola le dimensioni dell'immagine e le altre impostazioni, quindi premi Genera",
            "Ogni immagine viene salvata nella tua Cronologia generazioni, quindi scegli quelle che preferisci"
          ]
        },
        {
          "type": "tip",
          "text": "Le opere che condividono le Informazioni di generazione mostrano il prompt nella pagina dell'opera, così puoi imparare da esse. Nelle pagine di raccolta dei prompt, Genera con questo apre il generatore con il prompt già compilato."
        },
        {
          "type": "h2",
          "text": "3. Pubblica come opera"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Apri la pagina di pubblicazione delle immagini e usa Scegli dalle immagini generate per selezionare la tua immagine (puoi anche caricare un'immagine dal tuo dispositivo)",
            "Scrivi un titolo e una descrizione",
            "Scegli la Fascia di età (per tutti, R15, R18, ecc.)",
            "Aggiungi dei tag (fino a 10; sono disponibili suggerimenti automatici)",
            "Scegli se condividere le Informazioni di generazione (prompt e impostazioni)",
            "Pubblica subito o imposta una Pubblicazione programmata"
          ]
        },
        {
          "type": "p",
          "text": "Quando condividi le informazioni di generazione, il prompt e il modello appaiono nella pagina dell'opera aiutando gli altri utenti. I prompt condivisi possono anche essere conteggiati nelle raccolte di prompt."
        },
        {
          "type": "h2",
          "text": "4. Aiuta gli altri a trovare la tua opera"
        },
        {
          "type": "list",
          "items": [
            "Aggiungi tag con il nome del personaggio, la serie e il soggetto (cat ears, scenery, ecc.)",
            "Partecipa ai Tema del giorno e agli eventi",
            "Prova la Valutazione IA per ricevere un commento e un punteggio sulla tua opera"
          ]
        },
        {
          "type": "links",
          "title": "Leggi anche",
          "items": [
            {
              "label": "Come scrivere prompt per immagini IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Informazioni sul generatore di immagini",
              "to": "/generation/about"
            },
            {
              "label": "Aiuto",
              "to": "/help"
            },
            {
              "label": "Tema del giorno",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Guida AI Art: come evitare loghi, croci rosse e watermark",
      "description": "Scopri come evitare loghi, watermark e simboli indesiderati nelle tue immagini IA usando prompt e prompt negativo su Aipictors.",
      "summaryTitle": "Consigli utili per la tua AI Art",
      "summaryDescription": "Come evitare elementi indesiderati nelle immagini IA e cosa controllare prima di pubblicare.",
      "coverAlt": "Illustrazione generata dall'IA di una piccola galleria d'arte accogliente con quadri colorati alle pareti e luci calde",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "A volte l'IA genera elementi non richiesti. Spesso non è un problema, ma ci sono alcune cose da sapere. Un rapido controllo prima di pubblicare rende l'esperienza migliore sia per chi guarda che per chi crea."
        },
        {
          "type": "h2",
          "text": "Elementi che appaiono spesso"
        },
        {
          "type": "list",
          "items": [
            "Il simbolo della croce rossa (una croce rossa su sfondo bianco): il suo uso è limitato dalla legge. Tende ad apparire su kit di pronto soccorso o divise da infermiera; meglio optare per una croce verde o un cuore.",
            "Loghi di aziende e marchi reali: simboli simili a loghi possono apparire su vestiti, insegne e lattine.",
            "Testo quasi leggibile, firme e watermark: possono risultare fastidiosi o essere scambiati per la firma di qualcun altro.",
            "Volti troppo simili a persone reali: le immagini che ricordano celebrità possono causare problemi."
          ]
        },
        {
          "type": "h2",
          "text": "Come prevenirli durante la generazione"
        },
        {
          "type": "list",
          "items": [
            "Aggiungili al negative prompt: logo, text, watermark, signature e red cross ne riducono la probabilità di comparsa.",
            "Per scene di pronto soccorso o ospedaliere, specifica nel prompt simboli alternativi come green cross o heart symbol.",
            "Se il problema persiste, scegli un'altra immagine o genera di nuovo cambiando il seed."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Esempio di negative prompt"
        },
        {
          "type": "h2",
          "text": "Prima di pubblicare"
        },
        {
          "type": "list",
          "items": [
            "Ingrandisci l'immagine e controlla i bordi e lo sfondo per individuare eventuali elementi indesiderati.",
            "Scegli la Fascia di età adatta al contenuto (all ages, R15, R18, ecc.)."
          ]
        },
        {
          "type": "tip",
          "text": "Se hai dubbi, leggi le linee guida. Se trovi un contenuto problematico, usa Segnala un problema dal menu … sulla pagina dell'opera per avvisare il team."
        },
        {
          "type": "links",
          "title": "Leggi anche",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Linee guida",
              "to": "/guideline"
            },
            {
              "label": "Dalla generazione alla pubblicazione",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
