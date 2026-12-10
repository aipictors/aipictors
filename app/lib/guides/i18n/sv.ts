import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の sv の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_SV: GuideLocaleText = {
  "index": {
    "title": "AI-bildguider: Anime-prompts, Danbooru-taggar och modeller",
    "heading": "AI-bildguider",
    "description": "Gratis guider för att skapa anime AI-bilder: hur du skriver prompts, använder negativ prompt, Danbooru-taggar, väljer Stable Diffusion-modeller och skapar konsekventa karaktärer på Aipictors."
  },
  "articles": {
    "features": {
      "title": "Aipictors: Funktioner och priser för AI-bildgenerator",
      "description": "Lär dig allt om Aipictors: 10 gratis AI-bilder per dag, 3D-studio med 8 000+ poser, LoRA-träning, AI-video och community. Se alla priser.",
      "summaryTitle": "Aipictors: Funktioner och priser",
      "summaryDescription": "Gratis bildgenerering, 3D-studio, LoRA-träning, AI-video, community och priser för varje plan.",
      "coverAlt": "AI-genererad illustration av en person som arbetar vid ett skrivbord med en bildskärm, en träfigur och en ritplatta.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors är en plattform där du kan skapa bilder och videor med AI och publicera dem som egna verk. Tjänsten körs direkt i webbläsaren, så du behöver inte installera något eller ha en kraftfull dator. Den här guiden går igenom funktionerna du kan använda idag, med skärmdumpar och en genomgång av priserna för varje plan."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "En serie i fyra rutor av Pictor-chan, Aipictors maskot: upp till 10 gratisbilder om dagen, många modeller och LoRA, 3D-studion med AI-komposition och 8 014 poser att välja bland",
          "caption": "Pictor-chans serie i 4 rutor, special 1: Skapa på Aipictors (antal poser per december 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "En serie i fyra rutor av Pictor-chan: träna och dela LoRA, AI-video med ljud, över 700 000 verk och 16 språk med automatisk översättning av kommentarer",
          "caption": "Pictor-chans serie i 4 rutor, special 2: Väx med Aipictors"
        },
        {
          "type": "h2",
          "text": "AI-bildgenerator: 10 gratis bilder per dag"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Aipictors generator: en enkel textruta där du beskriver en bild och trycker på Generera",
          "title": "10 gratis bilder varje dag, även i mobilen",
          "badge": "Free",
          "text": "Logga in för att generera upp till 10 bilder per dag gratis. Du kan börja med att enkelt beskriva bilden i en mening, och det fungerar likadant i mobilens webbläsare.",
          "to": "/generation",
          "linkLabel": "Öppna generatorn"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Modellval i generatorn: illustration, semi-real, real och bakgrundsmodeller med stilprover",
          "title": "Många modeller, plus LoRA och ControlNet",
          "badge": "Free",
          "text": "Välj bland många modeller, från animestilar till fotorealistiska, inklusive SDXL, Illustrious, Pony, SD1.5 och den nyare Z-Image Turbo. Lägg till en LoRA för en specifik stil eller karaktär, eller använd ControlNet för att generera utifrån en pose eller linjekonst. Listan med LoRA visar endast de som fungerar med den valda modellen, så att du inte lägger till något som saknar effekt.",
          "to": "/models",
          "linkLabel": "Bläddra bland modeller"
        },
        {
          "type": "h2",
          "text": "Ställ in kompositionen och skapa egna modeller"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D-studio: en ritdocka placerad i en klassrumsmiljö med kontroller för att flytta och rotera",
          "title": "Generera från en 3D-komposition",
          "text": "Placera ut en ritdocka, ställ in pose och kameravinkel, och förvandla kompositionen till en bild. Du kan även lägga till scener och rekvisita för att sätta positioner och vinklar som är svåra att beskriva med ord.",
          "to": "/generation/studio",
          "linkLabel": "Öppna 3D-studio"
        },
        {
          "type": "list",
          "items": [
            "AI Composition (nyhet i december 2026): beskriv en scen i en mening, så placerar AI ut figurer, poser, möbler, rekvisita, bakgrund och kamera åt dig. Allt kan redigeras i efterhand. Varje användning kostar 3 coins, med en daglig gräns som ökar beroende på din plan.",
            "Ett posebibliotek med 8 014 poser i 12 kategorier, plus 900 rörelseklipp som du kan skrubba bildruta för bildruta för att välja en pose (per december 2026).",
            "724 objekt och rekvisita att placera i din scen, från klassrumsbänkar, kontorsstolar och sängar till paraplyer, körsbärsträd, varuautomater, cyklar och djur (per december 2026).",
            "Hip IK, 52 handformer, kopiering och spegling av poser, samt en referensbildsbräda för att spåra en pose från en bild."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D-studio med en poserande ritdocka, som används för att bläddra i posebiblioteket",
          "title": "Gratis posebibliotek",
          "badge": "Free",
          "text": "Bläddra bland alla 8 014 poser per kategori eller sök med nyckelord, ingen inloggning krävs. Öppna valfri pose i 3D-studio för att använda den vid generering eller som ritreferens.",
          "to": "/generation/poses",
          "linkLabel": "Bläddra bland poser"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "Sidan för att träna en LoRA: ett diagram som visar en karaktärs-LoRA skapad från några få bilder",
          "title": "Träna din egen LoRA",
          "badge": "Lite och uppåt",
          "text": "Skapa en LoRA från bilder av din egen konst eller en originalkaraktär och använd den för generering direkt. Planer inkluderar 1 till 2 gratis träningar per månad; därefter kostar varje träning 450 coins.",
          "to": "/models/train",
          "linkLabel": "Om LoRA-träning"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "Sidan för att ladda upp en modell: uppladdningsregler och en knapp för att lägga till från URL",
          "title": "Ladda upp och dela LoRA och checkpoints",
          "text": "Ladda upp modeller du skapat, eller modeller som tillåter vidarepublicering, så att alla kan använda dem i Aipictors generator. Modeller på Civitai kan importeras genom att klistra in sidans URL. Basmodellen (SDXL, Illustrious, Pony, SD1.5, Z-Image med flera) detekteras från filen, så Z-Image LoRA är redo att användas med Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Ladda upp en modell"
        },
        {
          "type": "h2",
          "text": "Praktiska verktyg i generatorn"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "Dialogrutan Välj från nyckelord med färdiga set och kategorier som frisyr och uttryck",
          "title": "Välj nyckelord, generera från en bild, ta bort bakgrunder",
          "text": "Du behöver inte skriva en prompt från grunden: bygg en genom att trycka på nyckelord (Danbooru-taggar) som frisyrer och uttryck. Du kan även ta bort bakgrunden på en genererad bild för att använda den som en cutout.",
          "to": "/generation",
          "linkLabel": "Öppna generatorn"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) och omritning av endast den del du vill fixa: Lite och uppåt",
            "Realtidsgenerering som uppdaterar bilden medan du ritar",
            "Schemalagd generering för batchar vid en viss tidpunkt, och snabbläge för kortare väntetider: Standard och uppåt"
          ]
        },
        {
          "type": "h2",
          "text": "AI-videogenerator"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "Sidan för AI-videogenerering med alternativ för bild-till-video, text-till-video, 5, 10 och 15 sekunder med mera",
          "title": "Videor med ljud från en bild eller text",
          "text": "Animera en bild du genererat eller ett verk du publicerat, eller skapa en video från enbart text. Videor är 5, 10 eller 15 sekunder långa, i 720p eller 1080p, och inkluderar ljud. Planer kommer med en månatlig gratis pott.",
          "to": "/video-generation",
          "linkLabel": "Öppna videogenerering"
        },
        {
          "type": "h2",
          "text": "Publicera ditt verk och njut tillsammans"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "Rankingsidan med de tre bästa verken för dagen markerade med kronor",
          "title": "Över 700 000 verk och en community",
          "badge": "Free",
          "text": "Över 700 000 verk har publicerats. Använd prompten och inställningarna från vilket verk du vill för att generera ditt eget, och få ditt verk sett genom dagliga teman, rankingar och event.",
          "to": "/rankings",
          "linkLabel": "Se rankinglistan"
        },
        {
          "type": "list",
          "items": [
            "Betalda förfrågningar: beställ verk från kreatörer du gillar",
            "Support coins: heja på dina favoritkreatörer med coins",
            "Automatisk kommentaröversättning: prata med människor världen över på ditt eget språk",
            "iOS- och Android-appar för att bläddra och publicera verk"
          ]
        },
        {
          "type": "h2",
          "text": "Priser"
        },
        {
          "type": "p",
          "text": "De flesta funktionerna ovan är gratis. En betald plan (Aipictors+) ger dig fler bilder per generering och per dag, samt lägger till image to image, LoRA-träning, inga annonser och mer. Du kan säga upp när som helst."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Läs nästa",
          "items": [
            {
              "label": "Jämför planer i detalj",
              "to": "/plus"
            },
            {
              "label": "Från generering till publicering på Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Hur man skriver prompts för anime AI-konst",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Skriva prompts för anime AI-bilder: Grunderna",
      "description": "Lär dig skriva prompts för anime AI-bilder i Stable Diffusion: taggordning, vikter som (tag:1.2), kvalitetstagg, negativ prompt och exempel.",
      "summaryTitle": "Skriva prompts för anime AI-bilder",
      "summaryDescription": "Taggordning, vikter, kvalitetstagg och exempel för Stable Diffusion anime-modeller",
      "coverAlt": "AI-genererad animeillustration av en kvinna med långt brunt hår under körsbärsblommor på en vårdag",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "En prompt är texten som talar om för bildmodellen vad den ska rita. Med samma modell kan en annorlunda prompt ge en helt annan bild. Den här guiden täcker grunderna i att skriva prompts för Stable Diffusion anime-modeller (SD1.5, SDXL, Illustrious och liknande) så att du snabbare kan få fram bilden du har i åtanke."
        },
        {
          "type": "h2",
          "text": "Grundformeln: motiv, detaljer, scen, stil"
        },
        {
          "type": "p",
          "text": "Anime-modeller fungerar bäst med korta engelska taggar separerade med kommatecken. Tänk i denna ordning: vem eller vad du ritar (en person, ett djur eller ett landskap), hur det ser ut (frisyr, kläder, uttryck och pose), scenen (plats, tid och väder) och det övergripande utseendet (ljus, färger och kameravinkel)."
        },
        {
          "type": "code",
          "caption": "Exempel: en flicka under körsbärsblommor",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Motiv: 1girl, cat, scenery",
            "Utseende: long hair, blue eyes, white dress",
            "Uttryck och pose: smile, looking at viewer, sitting",
            "Scen: cherry blossoms, night sky, cafe",
            "Utseende: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Samma modell, samma seed, olika prompts",
          "items": [
            {
              "image": "pb-short",
              "label": "Endast kort prompt (1girl, smile)",
              "alt": "AI-genererad animeillustration från en kort prompt: en kvinna med långt svart hår i en mörk klänning"
            },
            {
              "image": "pb-full",
              "label": "Prompt skriven med formeln",
              "alt": "AI-genererad animeillustration av en leende kvinna med långt brunt hår i en kofta under körsbärsblommor"
            }
          ],
          "caption": "Med en kort prompt bestämmer modellen plats, kläder och ljus åt dig. Att skriva ut dem i ordning gör att du kommer mycket närmare bilden du hade i åtanke."
        },
        {
          "type": "p",
          "text": "Många anime-modeller tränades på bilder märkta med taggar från illustrationssajter (Danbooru-taggar), så korta taggar fungerar oftast bättre än långa meningar. Vissa modeller, som FLUX och Gemini, föredrar naturliga meningar, så kontrollera även modellbeskrivningen."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Danbooru-tagglista efter kategori",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Taggordning och vikter"
        },
        {
          "type": "p",
          "text": "Taggar nära början av prompten tenderar att ha en starkare effekt, så placera det viktigaste först. I Stable Diffusion kan du även förstärka en tagg med parenteser och ett nummer, som (tag:1.2). 1.0 är normalt och 1.1 till 1.3 är ett bra intervall; att gå mycket högre förstör ofta bilden."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "Vikt-syntaxen kan skilja sig mellan verktyg. Om en vikt inte verkar fungera, prova att ta bort parenteserna och flytta taggen till början istället."
        },
        {
          "type": "h2",
          "text": "Kvalitetstagg och stil"
        },
        {
          "type": "p",
          "text": "Kvalitetstagg som masterpiece, best quality och highly detailed placeras ofta i början. Varje modellfamilj har sin egen rekommenderade uppsättning. Till exempel föreslår Animagine XL masterpiece, best quality, very aesthetic, absurdres. Modellens nedladdningssida, eller prompterna från populära bilder skapade med den modellen, är det snabbaste sättet att hitta vad som fungerar."
        },
        {
          "type": "compare",
          "title": "Med och utan kvalitetstagg (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Inga kvalitetstagg",
              "alt": "AI-genererad illustration av en kvinna under körsbärsblommor skapad utan kvalitetstagg"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… tillagt i början",
              "alt": "AI-genererad illustration av en kvinna under körsbärsblommor skapad med kvalitetstagg"
            }
          ],
          "caption": "Samma seed; endast kvalitetstaggarna (i början av prompten och i den negativa prompten) ändras. Taggarna en modell rekommenderar ger oftast renare linjer och färger."
        },
        {
          "type": "h2",
          "text": "Para alltid ihop den med en negativ prompt"
        },
        {
          "type": "p",
          "text": "Den negativa prompten listar vad du inte vill ha, såsom trasiga händer, text eller låg kvalitet. Vanliga taggar inkluderar worst quality, low quality, bad hands, text och watermark. Se guiden för negativa prompts för fullständiga listor."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Negativa prompts för anime och SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Lär dig från prompter till populära bilder"
        },
        {
          "type": "p",
          "text": "På Aipictors kan du se prompten för alla bilder där skaparen har gjort genereringsinformationen offentlig. Sidorna med promptsamlingar sammanfattar vilka taggar som förekommer oftast i populära bilder, efter karaktär, tagg och modell. Kopiera en prompt du gillar och byt ut en tagg i taget för att se vad varje tagg gör."
        },
        {
          "type": "links",
          "title": "Bläddra bland promptsamlingar",
          "items": [
            {
              "label": "Alla promptsamlingar",
              "to": "/prompts"
            },
            {
              "label": "Hatsune Miku-prompter",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Scenery-prompter",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Cat ears-prompter",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Checklista för felsökning"
        },
        {
          "type": "list",
          "items": [
            "För många taggar? Efter ungefär 30 till 40 taggar slutar de i slutet att ha stor effekt",
            "Motsägelsefulla taggar? Till exempel short hair och long hair tillsammans",
            "Rätt stil för modellen? Taggar för anime-modeller, meningar för FLUX eller Gemini",
            "Har du jämfört flera bilder? Varje bild varierar också mycket av en slump, så bedöm en prompt över några genereringar"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Negativa prompts för anime-AI (SDXL & Illustrious)",
      "description": "Lär dig använda negativa prompts för anime, SDXL och Illustrious. Fixa dåliga händer, låg kvalitet och text utan att överdriva.",
      "summaryTitle": "Negativa prompts för anime, SDXL och Illustrious",
      "summaryDescription": "Färdiga listor för negativa prompts och hur du undviker att använda för många taggar.",
      "coverAlt": "AI-genererad animeillustration av en kvinna som målar på en duk i en ljus ateljé",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "En negativ prompt talar om för modellen vad du inte vill se i bilden. I Stable Diffusion-modeller styrs bilden bort från det du skriver där. Det används oftast för att minska problem med trasiga händer, låg kvalitet, oönskad text eller vattenstämplar."
        },
        {
          "type": "compare",
          "title": "Med och utan negativ prompt (samma prompt, samma seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Ingen negativ prompt",
              "alt": "AI-genererad illustration av en kvinna under körsbärsblommor skapad utan negativ prompt"
            },
            {
              "image": "np-il-on",
              "label": "Med negativ prompt",
              "alt": "AI-genererad illustration av en kvinna under körsbärsblommor skapad med negativ prompt"
            }
          ],
          "caption": "En Illustrious-baserad modell (flanimeIllustriousXL) där endast den negativa prompten lagts till eller tagits bort."
        },
        {
          "type": "h2",
          "text": "En grundläggande negativ prompt du kan kopiera"
        },
        {
          "type": "code",
          "caption": "Negativ prompt för allmänt bruk",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Bildkvalitet: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomi: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Oönskade element: text, signature, watermark, logo, username",
            "Stilkontroll: 3d, realistic (när du vill ha anime) eller anime (när du vill ha ett foto)"
          ]
        },
        {
          "type": "h2",
          "text": "Negativa prompts för Illustrious- och Pony-modeller"
        },
        {
          "type": "p",
          "text": "Vissa modellfamiljer har egna kvalitetstaggar. Illustrious-baserade modeller används ofta med worst aesthetic och displeasing i den negativa prompten, och Pony-baserade modeller med score_6, score_5, score_4. Kontrollera modellsidan för Rekommenderade set."
        },
        {
          "type": "code",
          "caption": "Exempel i Illustrious-stil",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Överdriv inte"
        },
        {
          "type": "p",
          "text": "En längre negativ prompt är inte alltid bättre. För många taggar kan försvaga det du faktiskt vill ha och göra bilden platt. Börja med grundlistan ovan och lägg till en tagg i taget endast när ett specifikt problem uppstår."
        },
        {
          "type": "tip",
          "text": "Många modellskapare publicerar en rekommenderad negativ prompt. Titta i modellbeskrivningen eller inställningarna för populära bilder skapade med den modellen."
        },
        {
          "type": "h2",
          "text": "Modeller där negativa prompts inte tillämpas"
        },
        {
          "type": "p",
          "text": "Modeller som du instruerar med meningar, som Gemini, kanske inte har ett fält för negativ prompt eller hanterar det annorlunda. I så fall, skriv instruktionen i huvudprompten istället, till exempel \"no text\" eller \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Välj negativa taggar i generatorn"
        },
        {
          "type": "p",
          "text": "I Aipictors generator har den negativa prompten även funktionen Välj från nyckelord med taggar grupperade efter låg kvalitet, anatomi, text och logotyper med mera, plus Rekommenderade set."
        },
        {
          "type": "links",
          "title": "Läs nästa",
          "items": [
            {
              "label": "Hur man skriver anime-AI-prompts",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Danbooru-tagglista",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Hur man väljer modell",
              "to": "/guides/choose-model"
            },
            {
              "label": "Gratis AI-bildgenerator",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Bästa AI-modeller för Stable Diffusion: Så väljer du",
      "description": "Lär dig välja rätt AI-modell: skillnader mellan SD1.5, SDXL, Illustrious, FLUX och Gemini för anime, realism och landskap.",
      "summaryTitle": "Bästa AI-modeller för Stable Diffusion",
      "summaryDescription": "Jämförelse av SD1.5, SDXL, Illustrious, FLUX och Gemini baserat på vad du vill skapa.",
      "coverAlt": "AI-genererat fantasy-landskap av en stad på svävande öar med vattenfall vid solnedgången",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Samma prompt kan se helt annorlunda ut beroende på modell, så att välja modell är i praktiken att välja bildstil. Denna guide använder modelltyperna som finns tillgängliga i Aipictors bildgenerator som exempel."
        },
        {
          "type": "h2",
          "text": "Modellfamiljer"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: en lättare generation med ett enormt utbud av modeller, från anime till semi-realism, många med en stark personlig stil",
            "SDXL: större bilder med finare detaljer. Populära anime-modeller som Animagine XL och Illustrious-baserade modeller hör hit, och Danbooru-taggar fungerar mycket bra",
            "FLUX: bra på att följa instruktioner i meningar och på att rita läsbar text inuti bilden",
            "Gemini (Nano Banana): du kan ge instruktioner i vanliga meningar, och den är bra på att redigera med en referensbild"
          ]
        },
        {
          "type": "p",
          "text": "Prompt-stilen ändras med familjen. SD1.5 och SDXL föredrar kommaseparerade engelska taggar, medan FLUX och Gemini föredrar naturliga meningar. När du byter modell, justera även din prompt."
        },
        {
          "type": "compare",
          "title": "Samma prompt på tre modeller",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "AI-genererad anime-illustration av en kvinna som håller en kaffekopp på ett café, skapad med en anime-modell"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-realistisk)",
              "alt": "AI-genererad semi-realistisk bild av en kvinna som håller en kaffekopp på ett café"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realistisk)",
              "alt": "AI-genererad realistisk bild av en kvinna som håller en kaffekopp på ett café"
            }
          ],
          "caption": "En kvinna som håller en kaffekopp på ett café, genererad med samma seed. Kvalitetstaggar följer varje modells rekommendation, och de realistiska modellerna får även 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Välj utifrån vad du vill skapa"
        },
        {
          "type": "list",
          "items": [
            "Anime-tjejer och karaktärer: SDXL anime-modeller (Animagine, Illustrious-baserade) eller SD1.5 illustrationsmodeller",
            "Realistiska, fotolika personer: semi-realistiska eller realistiska modeller. Ljus- och kamerataggar (natural light, 35mm photo) fungerar bra",
            "Bakgrunder och landskap: bakgrundsfokuserade modeller eller modeller med många exempel på landskap",
            "Detaljerade instruktioner i meningar eller referensbilder: FLUX eller Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Titta på exempelbilder först"
        },
        {
          "type": "p",
          "text": "En modellbeskrivning visar sällan vad du faktiskt får. Aipictors sparar modellen som använts för varje bild, så att du kan jämföra bilder och ofta använda prompts per modell. Att testa modellen och prompten från en bild du gillar är det snabbaste sättet att komma igång."
        },
        {
          "type": "links",
          "title": "Prompt-samlingar per modell",
          "items": [
            {
              "label": "Alla modeller",
              "to": "/prompts#models"
            },
            {
              "label": "animagine-xl-3.0 prompts",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "blue_pencil-v10 prompts",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "GeminiNanoBanana prompts",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Kostnad och dagliga gränser"
        },
        {
          "type": "p",
          "text": "Aipictors generator kan användas varje dag med ett gratis konto. Hur mycket varje bild förbrukar beror på modell och bildstorlek, och en prenumeration höjer den dagliga gränsen och låser upp fler funktioner. Se sidan för abonnemang för aktuella detaljer."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Gratis AI-bildgenerator",
              "to": "/generation"
            },
            {
              "label": "Abonnemang och förmåner",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Skapa konsekventa AI-karaktärer: Så skriver du prompts",
      "description": "Lär dig skriva prompts för konsekventa AI-karaktärer. Beskriv hår, ögon och kläder för att behålla samma utseende i alla dina AI-bilder.",
      "summaryTitle": "Konsekventa karaktärer i AI-bilder",
      "summaryDescription": "Behåll samma ansikte, hår och kläder i dina AI-bilder genom att använda fasta karaktärsprompts.",
      "coverAlt": "AI-genererad animeillustration av en kvinna med silverfärgad pagefrisyr och beige kappa som sitter vid ett regnigt kaféfönster",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Oavsett om du skapar en känd karaktär eller din egen originalkaraktär (OC), är ett vanligt problem att karaktären ser annorlunda ut varje gång. Genom att ändra hur du skriver din prompt kan du minska detta avsevärt."
        },
        {
          "type": "h2",
          "text": "Lita inte enbart på namnet"
        },
        {
          "type": "p",
          "text": "Vissa modeller kan rita en känd karaktär enbart utifrån namnet (oftast skrivet på engelska). Men hur väl en modell känner till en karaktär varierar, så beskriv även de visuella dragen: frisyr, hårfärg, ögonfärg, kläder och accessoarer."
        },
        {
          "type": "code",
          "caption": "Exempel: lägg till visuella drag",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Taggar för hår, ögon och kläder per kategori",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Originalkaraktärer: lås din karaktärsprompt"
        },
        {
          "type": "list",
          "items": [
            "Bestäm frisyr, färger, ögonfärg, kroppsbyggnad och kläder, och skriv dem med samma taggar i samma ordning varje gång",
            "Placera scenen (plats, pose, uttryck) i slutet och ändra endast den delen",
            "Behåll samma modell, eftersom en annan modell ändrar ansiktet även med samma prompt",
            "När du får en bild du gillar, spara dess prompt och inställningar"
          ]
        },
        {
          "type": "compare",
          "title": "Fasta karaktärstaggar, endast scenen ändras",
          "items": [
            {
              "image": "cp-library",
              "label": "Läser i ett bibliotek",
              "alt": "AI-genererad animeillustration av en kvinna med silverfärgad pagefrisyr och svart polotröja som läser en bok i ett bibliotek"
            },
            {
              "image": "cp-rain",
              "label": "En regnig natt i staden",
              "alt": "AI-genererad animeillustration av en kvinna med silverfärgad pagefrisyr och beige kappa som håller ett genomskinligt paraply en regnig natt"
            },
            {
              "image": "cp-sea",
              "label": "Vid havet i solnedgången",
              "alt": "AI-genererad animeillustration av en kvinna med silverfärgad pagefrisyr och beige kappa som står vid havet i solnedgången"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings förblir desamma i alla tre; endast scen-taggarna i slutet ändras. Modellen och seed är också desamma."
        },
        {
          "type": "code",
          "caption": "De första 8 taggarna beskriver karaktären och ändras aldrig; endast de sista 2 (scenen) gör det",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "I Aipictors generator sparas inställningarna för varje bild i din Senaste genereringar. Ladda inställningarna från en bild du gillar och ändra bara scen-taggarna för att skapa nästa."
        },
        {
          "type": "h2",
          "text": "Etikett för fan art"
        },
        {
          "type": "p",
          "text": "När du ritar befintliga karaktärer, kontrollera officiella riktlinjer och reglerna för webbplatsen där du postar. På Aipictors hjälper det andra fans att hitta ditt verk om du lägger till karaktärens namn och seriens namn som taggar."
        },
        {
          "type": "links",
          "title": "Samlingar av karaktärsprompts",
          "items": [
            {
              "label": "Karaktärer och serier",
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
              "label": "Originalkaraktärer",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Danbooru-taggar för AI-bilder: Komplett guide till prompts",
      "description": "En komplett lista med Danbooru-taggar för anime-AI. Lär dig kategorisera kvalitet, hår, ögon, poser och negativ prompt för bästa resultat.",
      "summaryTitle": "Danbooru-taggar för AI-bilder: Komplett guide",
      "summaryDescription": "Hår, ögon, kläder, poser, bakgrunder och negativa taggar som fungerar i anime-modeller.",
      "coverAlt": "AI-genererad anime-illustration av en kvinna vid ett skrivbord täckt av anteckningsblock och färgglada post-it-lappar på natten",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru-taggar är korta engelska etiketter som används för att beskriva anime-illustrationer. De flesta anime-modeller (SD1.5-checkpoints, SDXL, Illustrious, NoobAI och Pony-baserade modeller) är tränade på bilder med dessa taggar, så att skriva din prompt med Danbooru-taggar är det mest pålitliga sättet att få det du vill ha. Denna lista är organiserad efter kategori och använder samma taggar som funktionen Välj från nyckelord i Aipictors bildgenerator."
        },
        {
          "type": "h2",
          "text": "Hur Danbooru-taggar fungerar i en prompt"
        },
        {
          "type": "list",
          "items": [
            "Små bokstäver på engelska. Mellanslag och understreck betyder samma sak: long hair och long_hair är samma tagg.",
            "Separera taggar med kommatecken.",
            "En bra ordning: antal karaktärer (1girl) → utseende → uttryck och pose → plats → ljussättning och kamera.",
            "Taggar som spring (season) eller watercolor (medium) använder parenteser för att skilja på ord med flera betydelser. Eftersom parenteser även används för viktning i många verktyg, skriver vissa dem som spring \\(season\\).",
            "Tidiga taggar tenderar att ha en starkare effekt, så placera de viktigaste först."
          ]
        },
        {
          "type": "code",
          "caption": "Exempel: en flicka under körsbärsblommor",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Kvalitetstaggar"
        },
        {
          "type": "p",
          "text": "Placeras vanligtvis i början av prompten. amazing quality, very aesthetic och newest rekommenderas ofta för Illustrious-baserade modeller; score_9, score_8_up och source_anime hör till Pony-baserade modeller."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Personer och antal karaktärer"
        },
        {
          "type": "p",
          "text": "Bestäm först vem som ska vara med i bilden. Genom att kombinera 1girl med solo blir det mycket troligare med en enskild karaktär; no humans är taggen för ren natur eller miljö."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Hårstilstaggar"
        },
        {
          "type": "p",
          "text": "Beskriv längd (long hair), hur det är uppsatt (ponytail, twintails) och lugg (blunt bangs) som separata taggar. Anime-modeller svarar mycket bättre på dessa korta taggar än på en hel mening."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Endast hårstilstaggarna ändras",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "AI-genererad anime-illustration av en kvinna med hästsvans"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "AI-genererad anime-illustration av en kvinna med svart pagefrisyr"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "AI-genererad anime-illustration av en kvinna med en fläta"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Hårfärgstaggar"
        },
        {
          "type": "p",
          "text": "Färgnamn + hair. För mer än en färg, använd multicolored hair, two-tone hair eller gradient hair; colored inner hair lägger till en underfärg."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Ögontaggar"
        },
        {
          "type": "p",
          "text": "Färgnamn + eyes. Vissa taggar kommer från japanskan, såsom tsurime (uppåtriktade ögon), tareme (hängande ögon) och jitome (halvslutna ögon)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Uttryck och blick"
        },
        {
          "type": "p",
          "text": "Kombinera ett ansiktsuttryck (smile, blush, pout) med vart karaktären tittar (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Pose och action-taggar"
        },
        {
          "type": "p",
          "text": "Kroppshållning (standing, sitting), handgester (v, hand on hip) och föremål (holding umbrella, holding sword) är alla separata taggar."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Kläder och outfit-taggar"
        },
        {
          "type": "p",
          "text": "Namnge plagget direkt: school uniform, serafuku (sailor uniform), kimono, maid. Sätt färgen före när det är relevant, som i white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Endast outfit-taggen ändras",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "AI-genererad anime-illustration av en kvinna i en hoodie"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "AI-genererad anime-illustration av en kvinna i kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "AI-genererad anime-illustration av en kvinna i kostym"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Accessoar-taggar"
        },
        {
          "type": "p",
          "text": "Hårprydnader, hattar, glasögon, vingar och glorior: små detaljer som gör en karaktär igenkännbar."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Bakgrunds- och platstaggar"
        },
        {
          "type": "p",
          "text": "simple background och white background passar för karaktärsblad; outdoors, scenery och specifika platser (classroom, cafe, shrine) ger bilden en miljö."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Väder, tid på dygnet och säsong"
        },
        {
          "type": "p",
          "text": "Tid på dygnet (sunset, night), himmel (blue sky, starry sky) och säsongsbetonade motiv (cherry blossoms, autumn leaves) ändrar stämningen mer än nästan något annat."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Ljussättning och färg"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field och färgtaggar som pastel colors eller vibrant colors kontrollerar helhetsintrycket."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Endast ljus- och vädertaggarna ändras",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "AI-genererad anime-illustration av en kvinna i motljus från solnedgången"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "AI-genererad anime-illustration av en kvinna i en stad på natten med neonljus"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "AI-genererad anime-illustration av en kvinna i regn under en mulen himmel"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Komposition och kamerataggar"
        },
        {
          "type": "p",
          "text": "Beskärning (portrait, upper body, cowboy shot, full body) och kameraposition (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Konststilstaggar"
        },
        {
          "type": "p",
          "text": "Rendering och medium: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Negativa prompt-taggar"
        },
        {
          "type": "p",
          "text": "Saker du inte vill ha skrivs också som taggar, i den negativa prompten. Du behöver inte alla: börja med kvalitetstaggarna och lägg till kropps- eller texttaggar endast när det problemet uppstår."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Välj taggar i generatorn istället för att skriva dem"
        },
        {
          "type": "p",
          "text": "I Aipictors generator öppnar knappen Välj från nyckelord vid prompt-rutan en väljare med 479 Danbooru-taggar sorterade i kategorier. Sök, klicka för att lägga till en tagg, och använd Rekommenderade set eller dina Senast använda taggar. Den negativa prompten har samma väljare. Du kan generera gratis varje dag med ett konto."
        },
        {
          "type": "links",
          "title": "Prova dessa taggar",
          "items": [
            {
              "label": "Generera exempel-prompten",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Gratis AI-bildgenerator",
              "to": "/generation"
            },
            {
              "label": "Hur man skriver anime-prompts",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Negativa prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Prompt-samlingar",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Skapa och posta AI-bilder på Aipictors (Gratis)",
      "description": "Steg för steg: Skapa AI-bilder med Aipictors gratis generator och posta dem med prompt och genereringsinformation så att andra kan lära sig.",
      "summaryTitle": "Från generering till publicering på Aipictors",
      "summaryDescription": "Skapa en bild med den kostnadsfria generatorn och posta den tillsammans med din prompt.",
      "coverAlt": "AI-genererad illustration av ett mysigt skrivbord med en laptop som visar en färgglad animebild, en ritplatta och växter i morgonljus.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors är en plattform för att posta och utforska AI-konst med en inbyggd bildgenerator. Den här guiden går igenom hela processen, från att skapa en bild till att publicera den som ett verk."
        },
        {
          "type": "h2",
          "text": "1. Skapa ett konto"
        },
        {
          "type": "p",
          "text": "Det är gratis att registrera sig. Du kan registrera dig med en e-postadress eller ett socialt konto. När du är inloggad kan du generera bilder, samt gilla, kommentera och följa andra kreatörer."
        },
        {
          "type": "h2",
          "text": "2. Skapa en bild i generatorn"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Öppna generatorn (www.aipictors.com/generation)",
            "Välj den modell du vill använda",
            "Ange en prompt och en negativ prompt",
            "Justera bildstorlek och andra inställningar, tryck sedan på Generera",
            "Varje bild sparas i dina Senaste genereringar, så välj ut de du gillar"
          ]
        },
        {
          "type": "tip",
          "text": "Verk som delar sin Genereringsinformation visar sin prompt på verksidan, så att du kan lära dig av dem. På sidor med promptsamlingar öppnar Generera med denna prompt generatorn med den prompten redan ifylld."
        },
        {
          "type": "h2",
          "text": "3. Posta som ett verk"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Öppna sidan för att posta bilder och använd Välj från genereringshistorik för att välja din bild (du kan även ladda upp en bild från din enhet)",
            "Skriv en titel och en beskrivning",
            "Välj Åldersgräns (all ages, R15, R18 och så vidare)",
            "Lägg till taggar (upp till 10; automatiska taggförslag finns tillgängliga)",
            "Välj om du vill dela Genereringsinformation (prompt och inställningar)",
            "Publicera nu eller använd Schemalagt inlägg"
          ]
        },
        {
          "type": "p",
          "text": "När du delar genereringsinformationen visas prompten och modellen på verksidan och hjälper andra. Delade prompts kan även räknas med i promptsamlingar."
        },
        {
          "type": "h2",
          "text": "4. Hjälp folk att hitta ditt verk"
        },
        {
          "type": "list",
          "items": [
            "Tagga karaktärsnamn, serie och vad du ritat (cat ears, scenery och så vidare)",
            "Delta i Dagens tema och evenemang",
            "Prova AI-bedömning för att få en kommentar och ett betyg på ditt verk"
          ]
        },
        {
          "type": "links",
          "title": "Läs härnäst",
          "items": [
            {
              "label": "Hur man skriver anime AI-prompts",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Om bildgeneratorn",
              "to": "/generation/about"
            },
            {
              "label": "Hjälp",
              "to": "/help"
            },
            {
              "label": "Dagens tema",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Tips för AI-bilder: Undvik logotyper och oönskade märken",
      "description": "Lär dig undvika logotyper, vattenstämplar och andra oönskade märken i dina AI-bilder med rätt prompts och negativ prompt.",
      "summaryTitle": "Tips för bättre AI-bilder",
      "summaryDescription": "Så undviker du oönskade märken och logotyper när du genererar AI-bilder",
      "coverAlt": "AI-genererad illustration av ett mysigt konstgalleri med inramade färgglada bilder på väggarna och varm belysning",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI genererar ibland saker du inte bett om. Oftast spelar det ingen roll, men vissa saker är bra att känna till. En snabb kontroll innan du publicerar gör upplevelsen bättre för både tittare och kreatörer."
        },
        {
          "type": "h2",
          "text": "Saker som lätt smyger sig in"
        },
        {
          "type": "list",
          "items": [
            "Röda korset-symbolen (ett rött kors på vit bakgrund): Användningen är begränsad enligt lag. Den dyker ofta upp på första hjälpen-väskor och sjuksköterskekläder, så ett grönt kors eller ett hjärta är ett säkrare val.",
            "Logotyper för verkliga företag och varumärken: Logotyp-liknande märken kan dyka upp på kläder, skyltar och burkar.",
            "Text som nästan går att läsa, signaturer och vattenstämplar: De stör helhetsintrycket och kan se ut som någon annans signatur.",
            "Ansikten som liknar verkliga personer: Bilder som skapats för att likna kändisar kan uppfattas som kränkande för personen i fråga."
          ]
        },
        {
          "type": "h2",
          "text": "Så förhindrar du dem vid generering"
        },
        {
          "type": "list",
          "items": [
            "Lägg till dem i din negativa prompt: logo, text, watermark, signature och red cross gör att de dyker upp mer sällan.",
            "För scener med första hjälpen eller sjukhus, be om en annan form i din prompt, till exempel green cross eller heart symbol.",
            "Om något ändå dyker upp, välj en annan bild eller generera på nytt med ett annat seed."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Exempel på negativ prompt"
        },
        {
          "type": "h2",
          "text": "Innan du publicerar"
        },
        {
          "type": "list",
          "items": [
            "Zooma in och kontrollera kanter och bakgrund efter oönskade detaljer.",
            "Välj den Åldersgräns som passar innehållet (all ages, R15, R18 och så vidare)."
          ]
        },
        {
          "type": "tip",
          "text": "Om du är osäker, läs riktlinjerna. Om du hittar ett verk som är problematiskt, använd Rapportera ett problem från …-menyn på verkets sida för att meddela teamet."
        },
        {
          "type": "links",
          "title": "Läs vidare",
          "items": [
            {
              "label": "Negativa prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Riktlinjer",
              "to": "/guideline"
            },
            {
              "label": "Från generering till publicering",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
