import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の de の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_DE: GuideLocaleText = {
  "index": {
    "title": "KI-Bilder Guides: Anime Prompts, Danbooru-Tags & Modelle",
    "heading": "KI-Bilder Guides",
    "description": "Kostenlose Guides für Anime-KI-Bilder: Lerne, wie man Prompts schreibt, Negativ-Prompts nutzt, Danbooru-Tags einsetzt und die besten Stable Diffusion Modelle für Aipictors findet."
  },
  "articles": {
    "features": {
      "title": "Aipictors: Funktionen & Preise des KI-Bildgenerators",
      "description": "Alles zu Aipictors: 10 kostenlose KI-Bilder täglich, 3D-Pose-Studio, LoRA-Training, KI-Videos mit Sound und eine große Community.",
      "summaryTitle": "Aipictors: Funktionen & Preise im Überblick",
      "summaryDescription": "Kostenlose Bildgenerierung, 3D-Studio, LoRA-Training, KI-Videos, Community-Funktionen und Plan-Übersicht.",
      "coverAlt": "KI-generierte Illustration einer Frau am Schreibtisch mit Monitor, einer hölzernen Zeichenpuppe und einem Grafiktablett",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors ist eine Plattform, auf der Sie mit KI Bilder und Videos erstellen und als Werke veröffentlichen können. Da alles im Browser läuft, müssen Sie nichts installieren und benötigen keinen leistungsstarken PC. Dieser Leitfaden führt Sie durch die Funktionen und zeigt die Preise der verschiedenen Pläne."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Ein Vier-Bilder-Comic von Pictor-chan, dem Aipictors-Maskottchen: bis zu 10 kostenlose Bilder pro Tag, viele Modelle und LoRAs, das 3D-Studio mit KI-Komposition und 8.014 Posen zur Auswahl",
          "caption": "Pictor-chans 4-Panel-Comic, Special 1: Erschaffen mit Aipictors (Anzahl der Posen: Stand Dezember 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Ein Vier-Bilder-Comic von Pictor-chan: LoRAs trainieren und teilen, KI-Videos mit Ton, über 700.000 Werke und 16 Sprachen mit automatisch übersetzten Kommentaren",
          "caption": "Pictor-chans 4-Panel-Comic, Special 2: Wachsen mit Aipictors"
        },
        {
          "type": "h2",
          "text": "KI-Bildgenerator: 10 kostenlose Bilder pro Tag"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Der Aipictors-Generator: Ein einfaches Textfeld, in dem Sie Ihr Bild beschreiben und auf Generieren klicken",
          "title": "10 kostenlose Bilder täglich, auch auf dem Smartphone",
          "badge": "Free",
          "text": "Nach der Anmeldung können Sie täglich bis zu 10 Bilder kostenlos generieren. Beschreiben Sie das Bild einfach in einem Satz; dies funktioniert genauso im Browser Ihres Smartphones.",
          "to": "/generation",
          "linkLabel": "Generator öffnen"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Modellauswahl im Generator: Illustration, Semi-Real, Real und Hintergrund-Modelle mit Stilbeispielen",
          "title": "Zahlreiche Modelle, plus LoRA und ControlNet",
          "badge": "Free",
          "text": "Wählen Sie aus vielen Modellen, von Anime-Stilen bis hin zu Fotorealismus, darunter SDXL, Illustrious, Pony, SD1.5 und das neuere Z-Image Turbo. Fügen Sie eine LoRA für einen Stil oder Charakter hinzu oder nutzen Sie ControlNet, um aus einer Pose oder Strichzeichnung zu generieren. Die LoRA-Liste zeigt nur Modelle an, die mit dem gewählten Basismodell kompatibel sind.",
          "to": "/models",
          "linkLabel": "Modelle durchsuchen"
        },
        {
          "type": "h2",
          "text": "Komposition festlegen und eigene Modelle erstellen"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Das 3D-Studio: Eine Zeichenpuppe in einer Klassenzimmerszene mit Bewegungs- und Rotationswerkzeugen",
          "title": "Generieren aus einer 3D-Komposition",
          "text": "Platzieren Sie eine Zeichenpuppe, legen Sie Pose und Kamerawinkel fest und verwandeln Sie diese Komposition in ein Bild. Sie können Szenen und Requisiten hinzufügen, um Positionen und Winkel zu realisieren, die schwer in Worte zu fassen sind.",
          "to": "/generation/studio",
          "linkLabel": "3D-Studio öffnen"
        },
        {
          "type": "list",
          "items": [
            "KI-Komposition (neu ab Dezember 2026): Beschreiben Sie eine Szene in einem Satz, und die KI platziert Figuren, Posen, Möbel, Requisiten, Hintergrund und Kamera für Sie. Alles bleibt nachträglich bearbeitbar. Jede Nutzung kostet 3 Coins, mit einem täglichen Limit, das mit Ihrem Plan steigt.",
            "Eine Posen-Bibliothek mit 8.014 Posen in 12 Kategorien sowie 900 Bewegungsclips, die Sie Bild für Bild durchsuchen können, um die perfekte Pose zu finden (Stand Dezember 2026).",
            "724 Requisiten und Szenenelemente, von Klassenzimmertischen, Bürostühlen und Betten bis hin zu Regenschirmen, Kirschbäumen, Verkaufsautomaten, Fahrrädern und Tieren (Stand Dezember 2026).",
            "Hip IK, 52 Handformen, Kopieren und Spiegeln von Posen sowie ein Referenz-Board, um Posen aus Bildern abzuzeichnen."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Das 3D-Studio mit einer posierenden Zeichenpuppe zur Durchsicht der Posen-Bibliothek",
          "title": "Kostenlose Posen-Referenzbibliothek",
          "badge": "Free",
          "text": "Durchsuchen Sie alle 8.014 Posen nach Kategorie oder Schlagwort, ohne Anmeldung. Öffnen Sie jede Pose im 3D-Studio für die Generierung oder als Zeichenvorlage.",
          "to": "/generation/poses",
          "linkLabel": "Posen durchsuchen"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "Die Seite zum Trainieren einer LoRA: Ein Diagramm zeigt eine Charakter-LoRA, die aus wenigen Bildern erstellt wurde",
          "title": "Eigene LoRA trainieren",
          "badge": "Lite und höher",
          "text": "Erstellen Sie eine LoRA aus Bildern Ihrer eigenen Kunst oder eines Originalcharakters und nutzen Sie diese sofort für die Generierung. Pläne beinhalten 1 bis 2 kostenlose Trainings pro Monat; danach kostet jedes Training 450 Coins.",
          "to": "/models/train",
          "linkLabel": "Über LoRA-Training"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "Die Seite zum Hochladen von Modellen: Upload-Regeln und ein Button zum Hinzufügen per URL",
          "title": "LoRAs und Checkpoints hochladen und teilen",
          "text": "Laden Sie eigene oder zur Weitergabe erlaubte Modelle hoch, damit jeder sie im Aipictors-Generator nutzen kann. Modelle von Civitai können einfach per URL importiert werden. Das Basismodell (SDXL, Illustrious, Pony, SD1.5, Z-Image etc.) wird automatisch erkannt, sodass Z-Image LoRAs direkt mit Z-Image Turbo kompatibel sind.",
          "to": "/models/upload",
          "linkLabel": "Modell hochladen"
        },
        {
          "type": "h2",
          "text": "Praktische Werkzeuge im Generator"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "Der Dialog Aus Schlagwörtern auswählen mit fertigen Sets und Kategorien wie Frisur und Ausdruck",
          "title": "Schlagwörter wählen, aus Bildern generieren, Hintergründe entfernen",
          "text": "Kein mühsames Schreiben von Prompts: Erstellen Sie diese durch Auswahl von Schlagwörtern (Danbooru-Tags) wie Frisuren oder Gesichtsausdrücken. Sie können zudem den Hintergrund eines generierten Bildes entfernen, um es freizustellen.",
          "to": "/generation",
          "linkLabel": "Generator öffnen"
        },
        {
          "type": "list",
          "items": [
            "Image-to-Image (img2img) und gezieltes Nachzeichnen von Bildbereichen: Lite und höher",
            "Echtzeit-Generierung, die das Bild während des Zeichnens aktualisiert",
            "Geplante Generierung für Batches zu einer festgelegten Zeit und Fast-Modus für kürzere Wartezeiten: Standard und höher"
          ]
        },
        {
          "type": "h2",
          "text": "KI-Videogenerator"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "Die Seite zur KI-Videogenerierung mit Optionen für Image-to-Video, Text-to-Video, 5, 10 und 15 Sekunden und mehr",
          "title": "Videos mit Sound aus Bild oder Text",
          "text": "Animieren Sie ein generiertes Bild oder ein veröffentlichtes Werk oder erstellen Sie ein Video nur aus Text. Videos sind 5, 10 oder 15 Sekunden lang, in 720p oder 1080p und enthalten Sound. Pläne beinhalten ein monatliches kostenloses Kontingent.",
          "to": "/video-generation",
          "linkLabel": "Videogenerierung öffnen"
        },
        {
          "type": "h2",
          "text": "Werke veröffentlichen und gemeinsam genießen"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "Die Ranking-Seite mit den drei besten Werken des Tages, markiert mit Kronen",
          "title": "Über 700.000 Werke und eine Community",
          "badge": "Free",
          "text": "Über 700.000 Werke wurden bereits veröffentlicht. Nutzen Sie die Prompts und Einstellungen anderer Werke für eigene Kreationen und machen Sie Ihre Arbeit durch Heutiges Tagesthema, Rankings und Events bekannt.",
          "to": "/rankings",
          "linkLabel": "Rankings ansehen"
        },
        {
          "type": "list",
          "items": [
            "Bezahlte Anfragen: Beauftragen Sie Künstler, die Sie mögen",
            "Support-Coins: Unterstützen Sie Ihre Lieblingskünstler mit Coins",
            "Automatische Kommentarübersetzung: Kommunizieren Sie mit Menschen weltweit in Ihrer eigenen Sprache",
            "iOS- und Android-Apps zum Durchsuchen und Veröffentlichen von Werken"
          ]
        },
        {
          "type": "h2",
          "text": "Preise"
        },
        {
          "type": "p",
          "text": "Die meisten Funktionen sind kostenlos. Ein kostenpflichtiger Plan (Aipictors+) bietet mehr Bilder pro Generierung und Tag, Image-to-Image, LoRA-Training, Werbefreiheit und mehr. Sie können jederzeit kündigen."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Weiterlesen",
          "items": [
            {
              "label": "Pläne im Detail vergleichen",
              "to": "/plus"
            },
            {
              "label": "Vom Generieren bis zum Veröffentlichen auf Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Wie man KI-Anime-Prompts schreibt",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "KI-Bilder Prompts schreiben: Grundlagen & Beispiele",
      "description": "Erfahre, wie du Prompts für Anime-KI-Bilder schreibst: Tag-Reihenfolge, Gewichtung (tag:1.2), Quality-Tags und Negativ-Prompts.",
      "summaryTitle": "KI-Bilder Prompts schreiben",
      "summaryDescription": "Tag-Reihenfolge, Gewichtung, Quality-Tags und Beispiele für Stable Diffusion Anime-Modelle",
      "coverAlt": "KI-generierte Anime-Illustration einer Frau mit langem braunen Haar unter Kirschblüten an einem Frühlingstag",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Ein Prompt ist der Text, der dem Bildmodell vorgibt, was es zeichnen soll. Mit demselben Modell kann ein anderer Prompt ein völlig anderes Bild erzeugen. Dieser Leitfaden behandelt die Grundlagen für das Schreiben von Prompts für Stable Diffusion Anime-Modelle (SD1.5, SDXL, Illustrious und ähnliche), damit du schneller zu deinem Wunschbild gelangst."
        },
        {
          "type": "h2",
          "text": "Die Grundformel: Motiv, Details, Szene, Stil"
        },
        {
          "type": "p",
          "text": "Anime-Modelle funktionieren am besten mit kurzen, englischen Tags, die durch Kommas getrennt sind. Denke in dieser Reihenfolge: Wer oder was ist zu sehen (Person, Tier oder Landschaft), wie sieht es aus (Frisur, Kleidung, Ausdruck und Pose), die Szene (Ort, Zeit und Wetter) und der Gesamtstil (Beleuchtung, Farben und Kamerawinkel)."
        },
        {
          "type": "code",
          "caption": "Beispiel: Ein Mädchen unter Kirschblüten",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Motiv: 1girl, cat, scenery",
            "Aussehen: long hair, blue eyes, white dress",
            "Ausdruck und Pose: smile, looking at viewer, sitting",
            "Szene: cherry blossoms, night sky, cafe",
            "Stil: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Gleiches Modell, gleicher Seed, unterschiedliche Prompts",
          "items": [
            {
              "image": "pb-short",
              "label": "Nur kurzer Prompt (1girl, smile)",
              "alt": "KI-generierte Anime-Illustration aus einem kurzen Prompt: eine Frau mit langem schwarzen Haar in einem dunklen Kleid"
            },
            {
              "image": "pb-full",
              "label": "Prompt nach der Formel geschrieben",
              "alt": "KI-generierte Anime-Illustration einer lächelnden Frau mit langem braunen Haar in einer Strickjacke unter Kirschblüten"
            }
          ],
          "caption": "Bei einem kurzen Prompt entscheidet das Modell Ort, Outfit und Beleuchtung für dich. Wenn du sie in der richtigen Reihenfolge ausschreibst, kommst du dem Bild, das du im Kopf hattest, viel näher."
        },
        {
          "type": "p",
          "text": "Viele Anime-Modelle wurden mit Bildern trainiert, die mit Tags von Illustrationsseiten (Danbooru-Tags) versehen sind, daher funktionieren kurze Tags meist besser als lange Sätze. Einige Modelle wie FLUX und Gemini bevorzugen hingegen natürliche Sätze; prüfe daher auch die Modellbeschreibung."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Danbooru-Tag-Liste nach Kategorie",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag-Reihenfolge und Gewichtung"
        },
        {
          "type": "p",
          "text": "Tags am Anfang des Prompts haben meist einen stärkeren Effekt, setze also das Wichtigste zuerst. In Stable Diffusion kannst du einen Tag auch mit Klammern und einer Zahl verstärken, z. B. (tag:1.2). 1.0 ist der Standardwert, 1.1 bis 1.3 ist ein guter Bereich; höhere Werte führen oft zu Bildfehlern."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "Die Syntax für die Gewichtung kann je nach Tool variieren. Wenn eine Gewichtung nicht zu funktionieren scheint, versuche, die Klammern zu entfernen und den Tag stattdessen an den Anfang zu setzen."
        },
        {
          "type": "h2",
          "text": "Quality-Tags und Stil"
        },
        {
          "type": "p",
          "text": "Quality-Tags wie masterpiece, best quality und highly detailed werden oft an den Anfang gestellt. Jede Modellfamilie hat ihre eigenen empfohlenen Sets. Animagine XL schlägt zum Beispiel masterpiece, best quality, very aesthetic, absurdres vor. Die Download-Seite des Modells oder die Prompts beliebter Bilder, die mit diesem Modell erstellt wurden, sind der schnellste Weg, um herauszufinden, was funktioniert."
        },
        {
          "type": "compare",
          "title": "Mit und ohne Quality-Tags (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Keine Quality-Tags",
              "alt": "KI-generierte Illustration einer Frau unter Kirschblüten ohne Quality-Tags"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… am Anfang hinzugefügt",
              "alt": "KI-generierte Illustration einer Frau unter Kirschblüten mit Quality-Tags"
            }
          ],
          "caption": "Gleicher Seed; nur die Quality-Tags (am Anfang des Prompts und im Negativ-Prompt) ändern sich. Die vom Modell empfohlenen Tags sorgen meist für sauberere Linien und Farben."
        },
        {
          "type": "h2",
          "text": "Kombiniere es immer mit einem Negativ-Prompt"
        },
        {
          "type": "p",
          "text": "Der Negativ-Prompt listet auf, was du nicht sehen möchtest, wie z. B. fehlerhafte Hände, Text oder niedrige Qualität. Häufige Tags sind worst quality, low quality, bad hands, text und watermark. Siehe den Leitfaden für Negativ-Prompts für vollständige Listen."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Negativ-Prompts für Anime und SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Lerne von den Prompts beliebter Bilder"
        },
        {
          "type": "p",
          "text": "Auf Aipictors kannst du den Prompt jedes Bildes sehen, dessen Ersteller die Generierungsinfo öffentlich gemacht hat. Die Prompt-Sammlungen fassen zusammen, welche Tags in beliebten Bildern am häufigsten vorkommen, unterteilt nach Charakter, Tag und Modell. Kopiere einen Prompt, der dir gefällt, und tausche einen Tag nach dem anderen aus, um zu sehen, was jeder Tag bewirkt."
        },
        {
          "type": "links",
          "title": "Prompt-Sammlungen durchstöbern",
          "items": [
            {
              "label": "Alle Prompt-Sammlungen",
              "to": "/prompts"
            },
            {
              "label": "Hatsune Miku Prompts",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Landschafts-Prompts",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Katzenohren-Prompts",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Checkliste zur Fehlerbehebung"
        },
        {
          "type": "list",
          "items": [
            "Zu viele Tags? Nach etwa 30 bis 40 Tags verlieren die hinteren Tags an Wirkung.",
            "Widersprüchliche Tags? Zum Beispiel short hair und long hair zusammen.",
            "Richtiger Stil für das Modell? Tags für Anime-Modelle, Sätze für FLUX oder Gemini.",
            "Hast du mehrere Bilder verglichen? Jedes Bild variiert auch durch Zufall stark, beurteile einen Prompt also über einige Generierungen hinweg."
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Negative Prompts für Anime-KI-Bilder (SDXL & Illustrious)",
      "description": "Erfahre, wie Negative Prompts funktionieren und nutze die besten Listen für Anime, SDXL und Illustrious, um Fehler zu beheben.",
      "summaryTitle": "Negative Prompts für Anime, SDXL und Illustrious",
      "summaryDescription": "Kopierfertige Negative-Prompt-Listen und Tipps, um es nicht zu übertreiben.",
      "coverAlt": "KI-generierte Anime-Illustration einer Frau, die in einem hellen Kunstatelier auf einer Leinwand malt",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Ein Negative Prompt teilt dem Modell mit, was nicht im Bild erscheinen soll. Bei Stable Diffusion Modellen wird das Bild von allem weggelenkt, was dort steht. Er wird meist verwendet, um fehlerhafte Hände, niedrige Qualität sowie störenden Text oder Wasserzeichen zu reduzieren."
        },
        {
          "type": "compare",
          "title": "Mit und ohne Negative Prompt (gleicher Prompt, gleicher seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Ohne Negative Prompt",
              "alt": "KI-generierte Illustration einer Frau unter Kirschblüten, erstellt ohne Negative Prompt"
            },
            {
              "image": "np-il-on",
              "label": "Mit Negative Prompt",
              "alt": "KI-generierte Illustration einer Frau unter Kirschblüten, erstellt mit Negative Prompt"
            }
          ],
          "caption": "Ein auf Illustrious basierendes Modell (flanimeIllustriousXL), bei dem nur der Negative Prompt hinzugefügt oder entfernt wurde."
        },
        {
          "type": "h2",
          "text": "Ein grundlegender Negative Prompt zum Kopieren"
        },
        {
          "type": "code",
          "caption": "Allgemeiner Negative Prompt",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Bildqualität: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomie: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Unerwünschte Elemente: text, signature, watermark, logo, username",
            "Stilkontrolle: 3d, realistic (wenn Anime gewünscht ist) oder anime (wenn ein Fotostil gewünscht ist)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative Prompts für Illustrious und Pony Modelle"
        },
        {
          "type": "p",
          "text": "Einige Modellfamilien haben eigene Qualitäts-Tags. Illustrious-basierte Modelle werden oft mit worst aesthetic und displeasing im Negative Prompt verwendet, Pony-basierte Modelle mit score_6, score_5, score_4. Überprüfe die Modellseite für das Empfohlene Sets."
        },
        {
          "type": "code",
          "caption": "Beispiel im Illustrious-Stil",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Nicht übertreiben"
        },
        {
          "type": "p",
          "text": "Ein längerer Negative Prompt ist nicht immer besser. Zu viele Tags können die gewünschten Elemente schwächen und das Bild flach wirken lassen. Beginne mit der obigen Grundliste und füge nur dann Tags hinzu, wenn ein spezifisches Problem auftritt."
        },
        {
          "type": "tip",
          "text": "Viele Modellersteller veröffentlichen einen empfohlenen Negative Prompt. Schaue in die Modellbeschreibung oder in die Einstellungen beliebter Bilder, die mit diesem Modell erstellt wurden."
        },
        {
          "type": "h2",
          "text": "Modelle, bei denen Negative Prompts nicht anwendbar sind"
        },
        {
          "type": "p",
          "text": "Modelle, die mit Sätzen instruiert werden, wie etwa Gemini, haben möglicherweise kein Feld für Negative Prompts oder behandeln es anders. Schreibe die Anweisung in diesem Fall in den Haupt-Prompt, zum Beispiel \"no text\" oder \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Negative Tags im Generator auswählen"
        },
        {
          "type": "p",
          "text": "Im Aipictors Generator verfügt der Negative Prompt ebenfalls über ein Aus Schlagwörtern auswählen Menü mit Tags, die nach Qualität, Anatomie, Text und Logos gruppiert sind, sowie Empfohlene Sets."
        },
        {
          "type": "links",
          "title": "Weiterlesen",
          "items": [
            {
              "label": "Wie man Anime-KI-Prompts schreibt",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Danbooru-Tag-Liste",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Wie man ein Modell auswählt",
              "to": "/guides/choose-model"
            },
            {
              "label": "Kostenloser KI-Bildgenerator",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Beste Anime-Modelle für Stable Diffusion: So wählst du aus",
      "description": "Erfahre, wie du das richtige KI-Modell wählst: Unterschiede zwischen SD1.5, SDXL, Illustrious, FLUX und Gemini für Anime und mehr.",
      "summaryTitle": "Beste Anime-Modelle für Stable Diffusion",
      "summaryDescription": "SD1.5, SDXL, Illustrious, FLUX und Gemini im Vergleich: Welches Modell eignet sich für dein Wunschbild?",
      "coverAlt": "KI-generierte Fantasy-Landschaft einer Stadt auf schwebenden Inseln mit Wasserfällen bei Sonnenuntergang",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Derselbe Prompt kann auf einem anderen Modell völlig anders aussehen. Die Wahl des Modells bestimmt also maßgeblich den Stil deines Bildes. Dieser Leitfaden nutzt die im Aipictors-Bildgenerator verfügbaren Modelltypen als Beispiele."
        },
        {
          "type": "h2",
          "text": "Modellfamilien"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: Ein leichteres Modell mit einer riesigen Auswahl, von Anime bis semi-realistisch, viele davon mit einem starken, individuellen Stil.",
            "SDXL: Größere Bilder mit feineren Details. Beliebte Anime-Modelle wie Animagine XL und Illustrious-basierte Modelle gehören dazu, und Danbooru-Tags funktionieren hier hervorragend.",
            "FLUX: Besonders gut darin, Anweisungen in ganzen Sätzen zu folgen und lesbaren Text innerhalb des Bildes zu zeichnen.",
            "Gemini (Nano Banana): Du kannst Anweisungen in natürlichen Sätzen geben; es eignet sich zudem gut für Bearbeitungen mit einem Referenzbild."
          ]
        },
        {
          "type": "p",
          "text": "Der Prompt-Stil ändert sich je nach Modellfamilie. SD1.5 und SDXL bevorzugen durch Kommas getrennte englische Tags, während FLUX und Gemini natürliche Sätze bevorzugen. Wenn du das Modell wechselst, solltest du auch den Prompt anpassen."
        },
        {
          "type": "compare",
          "title": "Derselbe Prompt auf drei Modellen",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (Anime)",
              "alt": "KI-generierte Anime-Illustration einer Frau mit einer Kaffeetasse in einem Café, erstellt mit einem Anime-Modell"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-realistisch)",
              "alt": "KI-generiertes semi-realistisches Bild einer Frau mit einer Kaffeetasse in einem Café"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realistisch)",
              "alt": "KI-generiertes realistisches Bild einer Frau mit einer Kaffeetasse in einem Café"
            }
          ],
          "caption": "Eine Frau mit einer Kaffeetasse in einem Café, generiert mit demselben seed. Qualitäts-Tags folgen den Empfehlungen des jeweiligen Modells, und die realistischen Modelle erhalten zusätzlich 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Wähle basierend auf deinem Motiv"
        },
        {
          "type": "list",
          "items": [
            "Anime-Mädchen und Charaktere: SDXL-Anime-Modelle (Animagine, Illustrious-basiert) oder SD1.5-Illustrationsmodelle",
            "Realistische, fotorealistische Personen: Semi-realistische oder realistische Modelle. Licht- und Kamera-Tags (natural light, 35mm photo) funktionieren hier gut",
            "Hintergründe und Landschaften: Auf Hintergründe spezialisierte Modelle oder Modelle mit vielen Landschaftsbeispielen",
            "Detaillierte Anweisungen in Sätzen oder Referenzbilder: FLUX oder Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Schau dir zuerst Beispielbilder an"
        },
        {
          "type": "p",
          "text": "Eine Modellbeschreibung allein zeigt selten, was du tatsächlich erhältst. Aipictors speichert das für jedes Bild verwendete Modell, sodass du Bilder und häufig verwendete Prompts nach Modell vergleichen kannst. Das Modell und den Prompt eines Bildes auszuprobieren, das dir gefällt, ist der schnellste Weg zum Start."
        },
        {
          "type": "links",
          "title": "Prompt-Sammlungen nach Modell",
          "items": [
            {
              "label": "Alle Modelle",
              "to": "/prompts#models"
            },
            {
              "label": "animagine-xl-3.0 Prompts",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "blue_pencil-v10 Prompts",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "GeminiNanoBanana Prompts",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Kosten und tägliche Limits"
        },
        {
          "type": "p",
          "text": "Der Aipictors-Generator kann mit einem kostenlosen Konto täglich genutzt werden. Der Verbrauch pro Bild hängt vom Modell und der Bildgröße ab. Ein Abonnement erhöht das tägliche Limit und schaltet weitere Funktionen frei. Details findest du auf der Seite mit den Tarifen."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Kostenloser KI-Bildgenerator",
              "to": "/generation"
            },
            {
              "label": "Tarife und Vorteile",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "KI-Bilder: Konsistente Charaktere mit Prompts erstellen",
      "description": "Erfahre, wie du konsistente KI-Charaktere erstellst: Nutze präzise Prompts für Haare, Augen und Outfits, um deinen Charakter beizubehalten.",
      "summaryTitle": "Konsistente KI-Charakter-Prompts",
      "summaryDescription": "Behalte das gleiche Gesicht, die Frisur und das Outfit bei, indem du deine Charakter-Prompts fixierst.",
      "coverAlt": "KI-generierte Anime-Illustration einer Frau mit silbernem Bob und beigem Mantel, die an einem regnerischen Café-Fenster sitzt",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Egal, ob du einen bekannten Charakter oder deinen eigenen Originalcharakter (OC) zeichnest, ein häufiges Problem ist, dass die Figur jedes Mal anders aussieht. Mit ein paar Änderungen an deiner Prompt-Struktur lässt sich das deutlich verbessern."
        },
        {
          "type": "h2",
          "text": "Verlasse dich nicht nur auf den Namen"
        },
        {
          "type": "p",
          "text": "Einige Modelle können bekannte Charaktere allein anhand ihres Namens (meist in Englisch) darstellen. Da das Wissen des Modells über einen Charakter jedoch variieren kann, solltest du zusätzlich visuelle Merkmale beschreiben: Frisur, Haarfarbe, Augenfarbe, Outfit und Accessoires."
        },
        {
          "type": "code",
          "caption": "Beispiel: Visuelle Merkmale hinzufügen",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Haar-, Augen- und Outfit-Tags nach Kategorie",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Originalcharaktere: Einen Charakter-Prompt fixieren"
        },
        {
          "type": "list",
          "items": [
            "Lege Frisur, Farben, Augenfarbe, Körperbau und Outfit fest und verwende jedes Mal dieselben Tags in der gleichen Reihenfolge.",
            "Setze die Szene (Ort, Pose, Ausdruck) an das Ende und ändere nur diesen Teil.",
            "Behalte das gleiche Modell bei, da ein anderes Modell das Gesicht selbst bei identischem Prompt verändert.",
            "Wenn du ein Bild erhältst, das dir gefällt, speichere den zugehörigen Prompt und die Einstellungen."
          ]
        },
        {
          "type": "compare",
          "title": "Fixierte Charakter-Tags, nur die Szene ändert sich",
          "items": [
            {
              "image": "cp-library",
              "label": "Lesend in einer Bibliothek",
              "alt": "KI-generierte Anime-Illustration einer Frau mit silbernem Bob und schwarzem Rollkragenpullover, die in einer Bibliothek ein Buch liest"
            },
            {
              "image": "cp-rain",
              "label": "Eine regnerische Nacht in der Stadt",
              "alt": "KI-generierte Anime-Illustration einer Frau mit silbernem Bob und beigem Mantel, die in einer regnerischen Nacht einen transparenten Regenschirm hält"
            },
            {
              "image": "cp-sea",
              "label": "Am Meer bei Sonnenuntergang",
              "alt": "KI-generierte Anime-Illustration einer Frau mit silbernem Bob und beigem Mantel, die bei Sonnenuntergang am Meer steht"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings bleiben in allen drei Bildern gleich; nur die Szenen-Tags am Ende ändern sich. Auch das Modell und der seed sind identisch."
        },
        {
          "type": "code",
          "caption": "Die ersten 8 Tags beschreiben den Charakter und ändern sich nie; nur die letzten 2 (die Szene) variieren.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Im Aipictors-Generator werden die Einstellungen jedes Bildes in deinem Generierungsverlauf gespeichert. Lade die Einstellungen eines Bildes, das dir gefällt, und ändere nur die Szenen-Tags für das nächste Bild."
        },
        {
          "type": "h2",
          "text": "Etikette für Fan-Art"
        },
        {
          "type": "p",
          "text": "Wenn du existierende Charaktere zeichnest, beachte die offiziellen Richtlinien und die Regeln der Seite, auf der du postest. Auf Aipictors hilft das Hinzufügen des Charakternamens und des Seriennamens als Tags anderen Fans dabei, deine Werke zu finden."
        },
        {
          "type": "links",
          "title": "Sammlungen von Charakter-Prompts",
          "items": [
            {
              "label": "Charaktere und Serien",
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
              "label": "Originalcharaktere",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Danbooru-Tags für KI-Bilder: Der ultimative Prompt-Guide",
      "description": "Lerne Danbooru-Tags für Anime-KI-Prompts nach Kategorien: Qualität, Haare, Augen, Posen, Outfits, Hintergründe und Negativ-Prompts.",
      "summaryTitle": "Danbooru-Tags für KI-Bilder: Prompt-Guide",
      "summaryDescription": "Haare, Augen, Outfits, Posen, Hintergründe, Lichteffekte und Negativ-Tags für Anime-Modelle.",
      "coverAlt": "KI-generierte Anime-Illustration einer Frau an einem Schreibtisch voller Notizbücher und bunter Haftnotizen bei Nacht",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru-Tags sind kurze englische Schlagwörter, die zur Beschreibung von Anime-Illustrationen verwendet werden. Die meisten Anime-Modelle (SD1.5 Anime-Checkpoints, SDXL, Illustrious, NoobAI und Pony-basierte Modelle) wurden mit Bildern trainiert, die so verschlagwortet sind. Daher ist die Verwendung von Danbooru-Tags der zuverlässigste Weg, um genau das gewünschte Ergebnis zu erzielen. Diese Liste ist nach Kategorien sortiert und verwendet dieselben Tags wie die Funktion Aus Schlagwörtern auswählen im Aipictors-Bildgenerator."
        },
        {
          "type": "h2",
          "text": "Wie Danbooru-Tags in einem Prompt funktionieren"
        },
        {
          "type": "list",
          "items": [
            "Kleingeschriebenes Englisch. Leerzeichen und Unterstriche haben die gleiche Bedeutung: long hair und long_hair sind identische Tags.",
            "Trenne Tags mit Kommas.",
            "Eine gute Reihenfolge: Anzahl der Charaktere (1girl) → Aussehen → Ausdruck und Pose → Ort → Licht und Kamera.",
            "Tags wie spring (season) oder watercolor (medium) verwenden Klammern, um Begriffe mit mehreren Bedeutungen zu unterscheiden. Da Klammern in vielen Tools auch für die Gewichtung stehen, schreiben manche Nutzer sie als spring \\(season\\).",
            "Frühere Tags haben meist einen stärkeren Effekt, setze die wichtigsten daher an den Anfang."
          ]
        },
        {
          "type": "code",
          "caption": "Beispiel: Ein Mädchen unter Kirschblüten",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Qualitäts-Tags"
        },
        {
          "type": "p",
          "text": "Werden meist ganz an den Anfang des Prompts gestellt. amazing quality, very aesthetic und newest werden häufig für Illustrious-basierte Modelle empfohlen; score_9, score_8_up und source_anime gehören zu Pony-basierten Modellen."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Personen und Anzahl der Charaktere"
        },
        {
          "type": "p",
          "text": "Lege zuerst fest, wer auf dem Bild zu sehen ist. Die Kombination von 1girl mit solo macht ein Einzelbild sehr wahrscheinlich; no humans ist das Tag für reine Landschaftsbilder."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Frisuren-Tags"
        },
        {
          "type": "p",
          "text": "Beschreibe die Länge (long hair), die Art der Bindung (ponytail, twintails) und den Pony (blunt bangs) als separate Tags. Anime-Modelle reagieren deutlich besser auf diese kurzen Tags als auf ganze Sätze."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Nur die Frisuren-Tags ändern sich",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "KI-generierte Anime-Illustration einer Frau mit Pferdeschwanz"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "KI-generierte Anime-Illustration einer Frau mit schwarzem Bob-Haarschnitt"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "KI-generierte Anime-Illustration einer Frau mit einem einzelnen Zopf"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Haarfarben-Tags"
        },
        {
          "type": "p",
          "text": "Farbname + hair. Für mehr als eine Farbe verwende multicolored hair, two-tone hair oder gradient hair; colored inner hair fügt eine Farbe im Unterhaar hinzu."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Augen-Tags"
        },
        {
          "type": "p",
          "text": "Farbname + eyes. Einige Tags stammen aus dem Japanischen, wie tsurime (nach oben gezogene Augen), tareme (hängende Augen) und jitome (halb geschlossener, stechender Blick)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Ausdrucks- und Blick-Tags"
        },
        {
          "type": "p",
          "text": "Kombiniere einen Gesichtsausdruck (smile, blush, pout) mit der Blickrichtung (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Pose- und Aktions-Tags"
        },
        {
          "type": "p",
          "text": "Körperhaltung (standing, sitting), Handgesten (v, hand on hip) und gehaltene Gegenstände (holding umbrella, holding sword) sind jeweils eigene Tags."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Kleidungs- und Outfit-Tags"
        },
        {
          "type": "p",
          "text": "Benenne das Kleidungsstück direkt: school uniform, serafuku (sailor uniform), kimono, maid. Setze die Farbe davor, wenn sie wichtig ist, z. B. white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Nur das Outfit-Tag ändert sich",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "KI-generierte Anime-Illustration einer Frau in einem Hoodie"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "KI-generierte Anime-Illustration einer Frau in einem Kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "KI-generierte Anime-Illustration einer Frau in einem Business-Anzug"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Accessoire-Tags"
        },
        {
          "type": "p",
          "text": "Haarschmuck, Hüte, Brillen, Flügel und Heiligenscheine: kleine Details, die einen Charakter wiedererkennbar machen."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Hintergrund- und Orts-Tags"
        },
        {
          "type": "p",
          "text": "simple background und white background eignen sich für Charakterbögen; outdoors, scenery und spezifische Orte (classroom, cafe, shrine) geben dem Bild einen Rahmen."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Wetter-, Tageszeit- und Saison-Tags"
        },
        {
          "type": "p",
          "text": "Tageszeit (sunset, night), Himmel (blue sky, starry sky) und saisonale Motive (cherry blossoms, autumn leaves) verändern die Stimmung stärker als fast alles andere."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Licht- und Farb-Tags"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field und Farbtags wie pastel colors oder vibrant colors steuern den Gesamteindruck."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Nur die Licht- und Wetter-Tags ändern sich",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "KI-generierte Anime-Illustration einer Frau im Gegenlicht des Sonnenuntergangs"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "KI-generierte Anime-Illustration einer Frau in einer Stadt bei Nacht mit Neonlichtern"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "KI-generierte Anime-Illustration einer Frau im Regen unter bewölktem Himmel"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Kompositions- und Kamera-Tags"
        },
        {
          "type": "p",
          "text": "Bildausschnitt (portrait, upper body, cowboy shot, full body) und Kameraposition (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Kunststil-Tags"
        },
        {
          "type": "p",
          "text": "Rendering und Medium: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Negativ-Prompt-Tags"
        },
        {
          "type": "p",
          "text": "Dinge, die du nicht sehen möchtest, werden ebenfalls als Tags in den Negativ-Prompt geschrieben. Du brauchst nicht alle: Beginne mit den Qualitäts-Tags und füge Körper- oder Text-Tags nur hinzu, wenn das entsprechende Problem auftritt."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Tags im Generator auswählen statt tippen"
        },
        {
          "type": "p",
          "text": "Im Aipictors-Generator öffnet die Schaltfläche Aus Schlagwörtern auswählen neben dem Prompt-Feld eine Auswahl mit 479 Danbooru-Tags, sortiert nach Kategorien. Suche, tippe zum Hinzufügen und nutze Empfohlene Sets oder deine Kürzlich verwendeten Tags. Der Negativ-Prompt verfügt über die gleiche Auswahl. Mit einem Konto kannst du täglich kostenlos generieren."
        },
        {
          "type": "links",
          "title": "Probiere diese Tags aus",
          "items": [
            {
              "label": "Beispiel-Prompt generieren",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Kostenloser KI-Bildgenerator",
              "to": "/generation"
            },
            {
              "label": "Wie man KI-Prompts für Anime schreibt",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Negativ-Prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Prompt-Sammlungen",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "KI-Bilder erstellen und auf Aipictors posten (Kostenlos)",
      "description": "Schritt für Schritt: Erstelle KI-Kunst mit dem kostenlosen Aipictors-Generator und teile sie inklusive Prompts und Generierungsinfo.",
      "summaryTitle": "KI-Bilder erstellen und auf Aipictors teilen",
      "summaryDescription": "Erstelle Bilder mit dem kostenlosen Generator und veröffentliche sie inklusive deiner Prompts.",
      "coverAlt": "KI-generierte Illustration eines gemütlichen Schreibtischs mit einem Laptop, der ein buntes Anime-Bild zeigt, einem Grafiktablett und Pflanzen im Morgenlicht.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors ist eine Plattform zum Teilen und Entdecken von KI-Kunst mit einem integrierten Bildgenerator. Dieser Leitfaden führt dich durch den gesamten Prozess, von der Erstellung eines Bildes bis zur Veröffentlichung als Werk."
        },
        {
          "type": "h2",
          "text": "1. Konto erstellen"
        },
        {
          "type": "p",
          "text": "Die Registrierung ist kostenlos. Du kannst dich mit einer E-Mail-Adresse oder einem Social-Media-Konto anmelden. Sobald du eingeloggt bist, kannst du Bilder generieren sowie Werke anderer Ersteller liken, kommentieren und ihnen folgen."
        },
        {
          "type": "h2",
          "text": "2. Ein Bild im Generator erstellen"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Öffne den Generator (www.aipictors.com/generation)",
            "Wähle das Modell aus, das du verwenden möchtest",
            "Gib einen Prompt und einen Negativ-Prompt ein",
            "Passe die Bildgröße und weitere Einstellungen an und klicke auf Generieren",
            "Jedes Bild wird in deinem Generierungsverlauf gespeichert, wähle also die aus, die dir gefallen"
          ]
        },
        {
          "type": "tip",
          "text": "Werke, die ihre Generierungsinfo teilen, zeigen ihren Prompt auf der Werkseite, sodass du von ihnen lernen kannst. Auf den Prompt-Sammlungsseiten öffnet Mit diesem Prompt generieren den Generator mit dem bereits ausgefüllten Prompt."
        },
        {
          "type": "h2",
          "text": "3. Als Werk posten"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Öffne die Seite zum Posten von Bildern und verwende Aus generierten Bildern wählen, um dein Bild auszuwählen (du kannst auch ein Bild von deinem Gerät hochladen)",
            "Schreibe einen Titel und eine Beschreibung",
            "Wähle die Altersfreigabe (all ages, R15, R18 usw.)",
            "Füge Tags hinzu (bis zu 10; automatische Tag-Vorschläge sind verfügbar)",
            "Entscheide, ob du die Generierungsinfo (Prompt und Einstellungen) teilen möchtest",
            "Veröffentliche es sofort oder lege einen Geplanter Beitrag fest"
          ]
        },
        {
          "type": "p",
          "text": "Wenn du die Generierungsinfo teilst, werden der Prompt und das Modell auf der Werkseite angezeigt und helfen anderen Nutzern. Geteilte Prompts können auch in den Prompt-Sammlungen gezählt werden."
        },
        {
          "type": "h2",
          "text": "4. Hilf anderen, dein Werk zu finden"
        },
        {
          "type": "list",
          "items": [
            "Tagge den Charakternamen, die Serie und was du gezeichnet hast (cat ears, scenery usw.)",
            "Nimm an den Heutiges Tagesthema und Events teil",
            "Probiere die KI-Bewertung aus, um einen Kommentar und eine Punktzahl für dein Werk zu erhalten"
          ]
        },
        {
          "type": "links",
          "title": "Weiterlesen",
          "items": [
            {
              "label": "Wie man KI-Prompts für Anime schreibt",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Über den Bildgenerator",
              "to": "/generation/about"
            },
            {
              "label": "Hilfe",
              "to": "/help"
            },
            {
              "label": "Heutiges Tagesthema",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "KI-Bilder: Logos und unerwünschte Markierungen vermeiden",
      "description": "Tipps für KI-Bilder: So vermeidest du Logos, Wasserzeichen und unerwünschte Symbole durch gezielte Prompts und Negative Prompts.",
      "summaryTitle": "Tipps für hochwertige KI-Bilder",
      "summaryDescription": "So verhinderst du, dass KI unerwünschte Logos oder Markierungen in deine Bilder einfügt.",
      "coverAlt": "KI-generierte Illustration einer gemütlichen Kunstgalerie mit gerahmten, farbenfrohen Bildern an den Wänden und warmer Beleuchtung",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "KI-Modelle fügen manchmal Elemente hinzu, die nicht beabsichtigt waren. Meistens ist das kein Problem, aber ein paar Dinge sind wichtig zu wissen. Ein kurzer Check vor dem Posten sorgt für ein angenehmes Erlebnis für Betrachter und Ersteller."
        },
        {
          "type": "h2",
          "text": "Dinge, die sich leicht einschleichen"
        },
        {
          "type": "list",
          "items": [
            "Das Rote-Kreuz-Symbol (ein rotes Kreuz auf weißem Grund): Die Verwendung ist gesetzlich geschützt. Es erscheint oft bei Erste-Hilfe-Sets oder Krankenschwester-Outfits; ein grünes Kreuz oder ein Herz sind die sicherere Wahl.",
            "Logos echter Unternehmen und Marken: Logo-ähnliche Markierungen können auf Kleidung, Schildern oder Dosen auftauchen.",
            "Fast lesbarer Text, Signaturen und Wasserzeichen: Diese stören das Bild und können wie die Signatur einer anderen Person wirken.",
            "Gesichter, die echten Personen zu ähnlich sehen: Bilder, die Prominenten ähneln, können die betroffenen Personen verärgern."
          ]
        },
        {
          "type": "h2",
          "text": "So verhinderst du es beim Generieren"
        },
        {
          "type": "list",
          "items": [
            "Füge diese Begriffe zum Negative Prompt hinzu: logo, text, watermark, signature und red cross verringern die Wahrscheinlichkeit ihres Auftretens.",
            "Für Erste-Hilfe- oder Krankenhaus-Szenen frage im Prompt nach anderen Formen, wie etwa green cross oder heart symbol.",
            "Falls dennoch etwas auftaucht, wähle ein anderes Bild oder generiere es erneut mit einem anderen seed."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Beispiel für einen Negative Prompt"
        },
        {
          "type": "h2",
          "text": "Bevor du postest"
        },
        {
          "type": "list",
          "items": [
            "Zoome in das Bild hinein und prüfe die Ränder sowie den Hintergrund auf unerwünschte Details.",
            "Wähle die passende Altersfreigabe (all ages, R15, R18 usw.)."
          ]
        },
        {
          "type": "tip",
          "text": "Wenn du unsicher bist, lies die Richtlinien. Falls du ein problematisches Werk findest, nutze Problem melden im …-Menü auf der Werkseite, um das Team zu informieren."
        },
        {
          "type": "links",
          "title": "Weiterlesen",
          "items": [
            {
              "label": "Negative Prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Richtlinien",
              "to": "/guideline"
            },
            {
              "label": "Vom Generieren bis zum Posten",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
