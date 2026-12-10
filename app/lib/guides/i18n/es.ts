import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の es の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_ES: GuideLocaleText = {
  "index": {
    "title": "Guías de Arte IA: Prompts Anime, Tags Danbooru y Modelos",
    "heading": "Guías de Arte IA",
    "description": "Guías ilustradas para crear arte anime con IA: cómo escribir prompts, usar prompts negativos, etiquetas de Danbooru, elegir modelos de Stable Diffusion y más."
  },
  "articles": {
    "features": {
      "title": "Aipictors: Guía de funciones y precios del generador de IA",
      "description": "Descubre Aipictors: 10 imágenes diarias gratis, estudio 3D con 8,000 poses, entrenamiento de LoRA, video con IA y una gran comunidad artística.",
      "summaryTitle": "Funciones y precios de Aipictors",
      "summaryDescription": "Generación de imágenes gratis, estudio 3D, entrenamiento de LoRA, video con IA, comunidad y detalles de cada plan.",
      "coverAlt": "Ilustración generada por IA de una persona trabajando en un escritorio con un monitor, un maniquí de dibujo de madera y una tableta digitalizadora.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors es una plataforma donde puedes crear imágenes y videos con IA y publicarlos como obras. Funciona directamente en tu navegador, por lo que no necesitas instalar nada ni tener un PC potente. Esta guía detalla las funciones disponibles hoy, con capturas de pantalla, y finaliza con los precios de cada plan."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Un cómic de cuatro viñetas de Pictor-chan, la mascota de Aipictors: hasta 10 imágenes gratis al día, muchos modelos y LoRA, el estudio 3D con Composición con IA y 8.014 poses para elegir",
          "caption": "El cómic de 4 viñetas de Pictor-chan, especial 1: Crea en Aipictors (número de poses a diciembre de 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Un cómic de cuatro viñetas de Pictor-chan: entrenar y compartir LoRA, vídeo con IA con sonido, más de 700.000 obras y 16 idiomas con traducción automática de comentarios",
          "caption": "El cómic de 4 viñetas de Pictor-chan, especial 2: Crece con Aipictors"
        },
        {
          "type": "h2",
          "text": "Generador de imágenes por IA: 10 imágenes gratis al día"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "El generador de Aipictors: un cuadro de texto único donde describes la imagen y presionas Generar",
          "title": "10 imágenes gratis cada día, también desde tu móvil",
          "badge": "Free",
          "text": "Inicia sesión y podrás generar hasta 10 imágenes al día de forma gratuita. Puedes empezar simplemente describiendo la imagen en una frase, y funciona igual desde el navegador de tu móvil.",
          "to": "/generation",
          "linkLabel": "Abrir el generador"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Selección de modelos en el generador: modelos de ilustración, semi-realistas, realistas y de fondos con muestras de estilo",
          "title": "Muchos modelos, además de LoRA y ControlNet",
          "badge": "Free",
          "text": "Elige entre muchos modelos, desde estilos anime hasta fotorrealistas, incluyendo SDXL, Illustrious, Pony, SD1.5 y el nuevo Z-Image Turbo. Añade un LoRA para un estilo o personaje, o usa ControlNet para generar a partir de una pose o arte lineal. La lista de LoRA solo muestra los que funcionan con el modelo seleccionado, para que no añadas uno que no tenga efecto.",
          "to": "/models",
          "linkLabel": "Explorar modelos"
        },
        {
          "type": "h2",
          "text": "Configura la composición y crea tus propios modelos"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "El estudio 3D: un maniquí de dibujo colocado en una escena de aula con controles de movimiento y rotación",
          "title": "Generar a partir de una composición 3D",
          "text": "Coloca un maniquí de dibujo, ajusta su pose y el ángulo de cámara, y convierte esa composición en una imagen. También puedes añadir escenas y accesorios, lo que te permite establecer posiciones y ángulos difíciles de describir con palabras.",
          "to": "/generation/studio",
          "linkLabel": "Abrir el estudio 3D"
        },
        {
          "type": "list",
          "items": [
            "Composición con IA (novedad de diciembre de 2026): describe una escena en una frase y la IA colocará los personajes, sus poses, muebles, accesorios, el fondo y la cámara por ti. Todo sigue siendo editable después. Cada uso cuesta 3 monedas, con un límite diario que aumenta según tu plan.",
            "Una biblioteca de poses con 8,014 opciones en 12 categorías, además de 900 clips de movimiento que puedes revisar fotograma a fotograma para elegir una pose (a fecha de diciembre de 2026).",
            "724 accesorios y elementos de escenario para colocar en tu escena, desde pupitres de aula, sillas de oficina y camas hasta paraguas, cerezos, máquinas expendedoras, bicicletas y animales (a fecha de diciembre de 2026).",
            "Cinemática inversa (IK) de cadera, 52 formas de mano, copia y espejo de poses, y un tablero de imágenes de referencia para calcar una pose a partir de una foto."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "El estudio 3D con un maniquí de dibujo posado, utilizado para navegar por la biblioteca de referencia de poses",
          "title": "Biblioteca de poses gratuita",
          "badge": "Free",
          "text": "Explora las 8,014 poses por categoría o búscalas por palabras clave, sin necesidad de iniciar sesión. Abre cualquier pose en el estudio 3D para usarla en la generación o como referencia de dibujo.",
          "to": "/generation/poses",
          "linkLabel": "Explorar poses"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "La página de entrenamiento de LoRA: un diagrama que muestra un LoRA de personaje creado a partir de unas pocas imágenes",
          "title": "Entrena tu propio LoRA",
          "badge": "Lite y superior",
          "text": "Crea un LoRA a partir de imágenes de tu propio arte o personaje original y úsalo para generar al instante. Los planes incluyen de 1 a 2 entrenamientos gratuitos al mes; después, cada entrenamiento cuesta 450 monedas.",
          "to": "/models/train",
          "linkLabel": "Sobre el entrenamiento de LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "La página de subida de modelos: las reglas de carga y un botón para añadir desde URL",
          "title": "Sube y comparte LoRAs y checkpoints",
          "text": "Sube modelos que hayas creado, o modelos que permitan la redistribución, y todos podrán usarlos en el generador de Aipictors. Los modelos de Civitai pueden importarse simplemente pegando la URL de la página. El modelo base (SDXL, Illustrious, Pony, SD1.5, Z-Image y más) se detecta desde el archivo, por lo que los LoRAs de Z-Image están listos para usarse con Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Subir un modelo"
        },
        {
          "type": "h2",
          "text": "Herramientas útiles en el generador"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "El diálogo Seleccionar por palabras clave con conjuntos predefinidos y categorías como peinado y expresión",
          "title": "Elige palabras clave, genera a partir de una imagen, elimina fondos",
          "text": "No hace falta escribir un prompt desde cero: construye uno tocando palabras clave (etiquetas de Danbooru) como peinados y expresiones. También puedes eliminar el fondo de una imagen generada para usarla como recorte.",
          "to": "/generation",
          "linkLabel": "Abrir el generador"
        },
        {
          "type": "list",
          "items": [
            "Imagen a imagen (img2img) y redibujado solo de la parte que quieres corregir: Lite y superior",
            "Generación en tiempo real que actualiza la imagen mientras dibujas",
            "Generación programada para lotes en un momento determinado, y modo rápido para esperas más cortas: Standard y superior"
          ]
        },
        {
          "type": "h2",
          "text": "Generador de video por IA"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "La página de generación de video por IA que enumera imagen a video, texto a video, 5, 10 y 15 segundos y más",
          "title": "Videos con sonido a partir de una imagen o texto",
          "text": "Anima una imagen que hayas generado o una obra que hayas publicado, o crea un video solo a partir de texto. Los videos son de 5, 10 o 15 segundos, en 720p o 1080p, e incluyen sonido. Los planes incluyen una cuota mensual gratuita.",
          "to": "/video-generation",
          "linkLabel": "Abrir generación de video"
        },
        {
          "type": "h2",
          "text": "Publica tu trabajo y disfrútalo con otros"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "La página de Rankings con las tres mejores obras diarias mostradas con coronas",
          "title": "Más de 700,000 obras y una comunidad",
          "badge": "Free",
          "text": "Se han publicado más de 700,000 obras. Usa el prompt y los ajustes de cualquier obra que te guste para generar la tuya propia, y haz que tu trabajo sea visto a través de los Tema del día, rankings y eventos.",
          "to": "/rankings",
          "linkLabel": "Ver los rankings"
        },
        {
          "type": "list",
          "items": [
            "Pedidos pagados: encarga obras a creadores que te gusten",
            "Monedas de apoyo: anima a tus creadores favoritos con monedas",
            "Traducción automática de comentarios: habla con personas de todo el mundo en tu propio idioma",
            "Aplicaciones para iOS y Android para navegar y publicar obras"
          ]
        },
        {
          "type": "h2",
          "text": "Precios"
        },
        {
          "type": "p",
          "text": "La mayoría de las funciones anteriores son gratuitas. Un plan de pago (Aipictors+) te ofrece más imágenes por generación y al día, y añade imagen a imagen, entrenamiento de LoRA, sin anuncios y más. Puedes cancelar en cualquier momento."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Leer a continuación",
          "items": [
            {
              "label": "Comparar planes en detalle",
              "to": "/plus"
            },
            {
              "label": "Desde la generación hasta la publicación en Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Cómo escribir prompts para IA anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Cómo escribir prompts para IA anime: Guía y ejemplos",
      "description": "Aprende a escribir prompts para IA anime en Stable Diffusion: orden de etiquetas, pesos como (tag:1.2), etiquetas de calidad y prompts negativos.",
      "summaryTitle": "Cómo escribir prompts para IA anime",
      "summaryDescription": "Orden de etiquetas, pesos, etiquetas de calidad y ejemplos para modelos de Stable Diffusion.",
      "coverAlt": "Ilustración anime generada por IA de una mujer con cabello largo castaño bajo cerezos en un día de primavera",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Un prompt es el texto que le indica a un modelo de imagen qué debe dibujar. Con el mismo modelo, un prompt diferente puede dar un resultado totalmente distinto. Esta guía cubre los fundamentos para escribir prompts en modelos de anime de Stable Diffusion (SD1.5, SDXL, Illustrious y similares) para que obtengas la imagen que tienes en mente más rápido."
        },
        {
          "type": "h2",
          "text": "La fórmula básica: sujeto, detalles, escena, estilo"
        },
        {
          "type": "p",
          "text": "Los modelos de anime funcionan mejor con etiquetas cortas en inglés separadas por comas. Piensa en este orden: quién o qué estás dibujando (una persona, un animal o un paisaje), cómo se ve (peinado, ropa, expresión y pose), la escena (lugar, tiempo y clima) y el aspecto general (iluminación, colores y ángulo de cámara)."
        },
        {
          "type": "code",
          "caption": "Ejemplo: una chica bajo cerezos",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Sujeto: 1girl, cat, scenery",
            "Apariencia: long hair, blue eyes, white dress",
            "Expresión y pose: smile, looking at viewer, sitting",
            "Escena: cherry blossoms, night sky, cafe",
            "Aspecto: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Mismo modelo, mismo seed, diferentes prompts",
          "items": [
            {
              "image": "pb-short",
              "label": "Solo prompt corto (1girl, smile)",
              "alt": "Ilustración anime generada por IA a partir de un prompt corto: una mujer con cabello largo negro y vestido oscuro"
            },
            {
              "image": "pb-full",
              "label": "Prompt escrito con la fórmula",
              "alt": "Ilustración anime generada por IA de una mujer sonriente con cabello largo castaño y cárdigan bajo cerezos"
            }
          ],
          "caption": "Con un prompt corto, el modelo decide el lugar, el atuendo y la iluminación por ti. Escribirlos en orden te acerca mucho más a la imagen que tenías en mente."
        },
        {
          "type": "p",
          "text": "Muchos modelos de anime fueron entrenados con imágenes etiquetadas con etiquetas de sitios de ilustración (etiquetas de Danbooru), por lo que las etiquetas cortas suelen funcionar mejor que las frases largas. Algunos modelos, como FLUX y Gemini, prefieren frases naturales, así que revisa también la descripción del modelo."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Lista de etiquetas de Danbooru por categoría",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Orden de etiquetas y pesos"
        },
        {
          "type": "p",
          "text": "Las etiquetas al principio del prompt tienden a tener un efecto más fuerte, así que coloca lo más importante primero. En Stable Diffusion también puedes fortalecer una etiqueta con paréntesis y un número, como (tag:1.2). 1.0 es lo normal y un rango de 1.1 a 1.3 es bueno; subir mucho más a menudo estropea la imagen."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "La sintaxis de peso puede variar entre herramientas. Si un peso no parece funcionar, intenta eliminar los paréntesis y mover la etiqueta al principio."
        },
        {
          "type": "h2",
          "text": "Etiquetas de calidad y estilo"
        },
        {
          "type": "p",
          "text": "Las etiquetas de calidad como masterpiece, best quality y highly detailed suelen colocarse al principio. Cada familia de modelos tiene su propio conjunto recomendado. Por ejemplo, Animagine XL sugiere masterpiece, best quality, very aesthetic, absurdres. La página de descarga del modelo o los prompts de imágenes populares creadas con ese modelo son la forma más rápida de encontrar lo que funciona."
        },
        {
          "type": "compare",
          "title": "Con y sin etiquetas de calidad (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Sin etiquetas de calidad",
              "alt": "Ilustración generada por IA de una mujer bajo cerezos hecha sin etiquetas de calidad"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… añadidas al principio",
              "alt": "Ilustración generada por IA de una mujer bajo cerezos hecha con etiquetas de calidad"
            }
          ],
          "caption": "Mismo seed; solo cambian las etiquetas de calidad (al inicio del prompt y en el prompt negativo). Las etiquetas que recomienda un modelo suelen dar líneas y colores más limpios."
        },
        {
          "type": "h2",
          "text": "Combínalo siempre con un prompt negativo"
        },
        {
          "type": "p",
          "text": "El prompt negativo enumera lo que no quieres, como manos deformes, texto o baja calidad. Las etiquetas comunes incluyen worst quality, low quality, bad hands, text y watermark. Consulta la guía de prompts negativos para ver listas completas."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Prompts negativos para anime y SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Aprende de los prompts de imágenes populares"
        },
        {
          "type": "p",
          "text": "En Aipictors puedes ver el prompt de cualquier imagen cuyo creador haya hecho pública la información de generación. Las páginas de colecciones de prompts resumen qué etiquetas aparecen con más frecuencia en imágenes populares, por personaje, etiqueta y modelo. Copia un prompt que te guste y cambia una etiqueta a la vez para ver qué hace cada una."
        },
        {
          "type": "links",
          "title": "Explorar colecciones de prompts",
          "items": [
            {
              "label": "Todas las colecciones de prompts",
              "to": "/prompts"
            },
            {
              "label": "Prompts de Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompts de paisajes",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompts de orejas de gato",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Lista de verificación para solucionar problemas"
        },
        {
          "type": "list",
          "items": [
            "¿Demasiadas etiquetas? Después de unas 30 a 40 etiquetas, las que están al final dejan de tener mucho efecto",
            "¿Etiquetas contradictorias? Por ejemplo, short hair y long hair juntos",
            "¿Estilo correcto para el modelo? Etiquetas para modelos de anime, frases para FLUX o Gemini",
            "¿Comparaste varias imágenes? Cada imagen también varía mucho por azar, así que juzga un prompt tras unas cuantas generaciones"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Negative prompts para IA anime (SDXL e Illustrious)",
      "description": "Aprende a usar negative prompts para mejorar tus imágenes anime. Listas para SDXL e Illustrious para evitar manos deformes, baja calidad y texto.",
      "summaryTitle": "Negative prompts para anime, SDXL e Illustrious",
      "summaryDescription": "Listas de negative prompts listas para copiar y consejos para no sobrecargar tus imágenes.",
      "coverAlt": "Ilustración anime generada por IA de una mujer pintando en un lienzo dentro de un estudio de arte luminoso",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Un negative prompt le indica al modelo lo que no quieres que aparezca en la imagen. En los modelos de Stable Diffusion, la IA aleja el resultado de lo que escribas ahí. Se utiliza principalmente para reducir errores en las manos, baja calidad, texto no deseado o marcas de agua."
        },
        {
          "type": "compare",
          "title": "Con y sin negative prompt (mismo prompt, mismo seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Sin negative prompt",
              "alt": "Ilustración generada por IA de una mujer bajo cerezos creada sin negative prompt"
            },
            {
              "image": "np-il-on",
              "label": "Con negative prompt",
              "alt": "Ilustración generada por IA de una mujer bajo cerezos creada con negative prompt"
            }
          ],
          "caption": "Un modelo basado en Illustrious (flanimeIllustriousXL) con el negative prompt añadido o eliminado."
        },
        {
          "type": "h2",
          "text": "Un negative prompt básico que puedes copiar"
        },
        {
          "type": "code",
          "caption": "Negative prompt de uso general",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Calidad de imagen: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomía: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Elementos no deseados: text, signature, watermark, logo, username",
            "Control de estilo: 3d, realistic (cuando buscas estilo anime) o anime (cuando buscas un aspecto fotográfico)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative prompts para modelos Illustrious y Pony"
        },
        {
          "type": "p",
          "text": "Algunas familias de modelos tienen sus propias etiquetas de calidad. Los modelos basados en Illustrious suelen usarse con worst aesthetic y displeasing en el negative prompt, mientras que los basados en Pony usan score_6, score_5, score_4. Revisa la página del modelo para ver los Conjuntos recomendados."
        },
        {
          "type": "code",
          "caption": "Ejemplo al estilo Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "No te excedas"
        },
        {
          "type": "p",
          "text": "Un negative prompt más largo no siempre es mejor. Demasiadas etiquetas pueden debilitar los elementos que realmente quieres y hacer que la imagen se vea plana. Empieza con la lista básica anterior y añade una etiqueta a la vez solo cuando aparezca un problema específico."
        },
        {
          "type": "tip",
          "text": "Muchos creadores de modelos publican un negative prompt recomendado. Consulta la descripción del modelo o los ajustes de imágenes populares creadas con ese modelo."
        },
        {
          "type": "h2",
          "text": "Modelos donde los negative prompts no se aplican"
        },
        {
          "type": "p",
          "text": "Los modelos que se controlan mediante frases, como Gemini, pueden no tener un campo de negative prompt o tratarlo de forma distinta. En ese caso, escribe la instrucción en el prompt principal, por ejemplo \"no text\" o \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Elige etiquetas negativas en el generador"
        },
        {
          "type": "p",
          "text": "En el generador de Aipictors, el negative prompt también cuenta con un Seleccionar por palabras clave con etiquetas agrupadas por baja calidad, anatomía, texto y logotipos, además de Conjuntos recomendados."
        },
        {
          "type": "links",
          "title": "Leer a continuación",
          "items": [
            {
              "label": "Cómo escribir prompts para IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Lista de etiquetas de Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Cómo elegir un modelo",
              "to": "/guides/choose-model"
            },
            {
              "label": "Generador de imágenes por IA gratuito",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Mejores modelos de IA para anime: Guía de Stable Diffusion",
      "description": "Aprende a elegir modelos de IA: diferencias entre SD1.5, SDXL, Illustrious, FLUX y Gemini para anime, realismo o paisajes.",
      "summaryTitle": "Mejores modelos de IA para anime: Guía de Stable Diffusion",
      "summaryDescription": "Comparamos SD1.5, SDXL, Illustrious, FLUX y Gemini según lo que quieras dibujar.",
      "coverAlt": "Paisaje de fantasía generado por IA con una ciudad en islas flotantes y cascadas al atardecer",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "El mismo prompt puede verse completamente diferente en otro modelo, por lo que elegir un modelo es, en realidad, elegir el estilo de tu imagen. Esta guía utiliza los tipos de modelos disponibles en el generador de imágenes de Aipictors como ejemplo."
        },
        {
          "type": "h2",
          "text": "Familias de modelos"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: una generación más ligera con una enorme variedad de modelos, desde anime hasta semirrealismo, muchos con un estilo personal marcado.",
            "SDXL: imágenes más grandes con detalles más finos. Aquí se incluyen modelos de anime populares como Animagine XL y modelos basados en Illustrious, donde las etiquetas al estilo Danbooru funcionan muy bien.",
            "FLUX: excelente para seguir instrucciones y dibujar texto legible dentro de la imagen.",
            "Gemini (Nano Banana): puedes dar instrucciones en frases naturales y es muy bueno editando con una imagen de referencia."
          ]
        },
        {
          "type": "p",
          "text": "El estilo del prompt cambia según la familia. SD1.5 y SDXL prefieren etiquetas en inglés separadas por comas, mientras que FLUX y Gemini prefieren frases naturales. Al cambiar de modelo, ajusta también tu prompt."
        },
        {
          "type": "compare",
          "title": "El mismo prompt en tres modelos",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Ilustración de anime generada por IA de una mujer sosteniendo una taza de café en una cafetería, hecha con un modelo de anime."
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semirrealista)",
              "alt": "Imagen semirrealista generada por IA de una mujer sosteniendo una taza de café en una cafetería."
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realista)",
              "alt": "Imagen realista generada por IA de una mujer sosteniendo una taza de café en una cafetería."
            }
          ],
          "caption": "Una mujer sosteniendo una taza de café en una cafetería, generada con el mismo seed. Las etiquetas de calidad siguen las recomendaciones de cada modelo, y los modelos realistas también incluyen 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Elige según lo que quieras dibujar"
        },
        {
          "type": "list",
          "items": [
            "Chicas de anime y personajes: modelos de anime SDXL (Animagine, basados en Illustrious) o modelos de ilustración SD1.5.",
            "Personas realistas tipo fotografía: modelos semirrealistas o realistas. Las etiquetas de luz y cámara (natural light, 35mm photo) funcionan muy bien.",
            "Fondos y paisajes: modelos enfocados en fondos o modelos con muchos ejemplos de paisajes.",
            "Instrucciones detalladas o imágenes de referencia: FLUX o Gemini."
          ]
        },
        {
          "type": "h2",
          "text": "Mira primero las imágenes de ejemplo"
        },
        {
          "type": "p",
          "text": "La descripción de un modelo rara vez muestra lo que obtendrás realmente. Aipictors registra el modelo utilizado para cada imagen, por lo que puedes comparar imágenes y prompts frecuentes por modelo. Probar el modelo y el prompt de una imagen que te guste es la forma más rápida de empezar."
        },
        {
          "type": "links",
          "title": "Colecciones de prompts por modelo",
          "items": [
            {
              "label": "Todos los modelos",
              "to": "/prompts#models"
            },
            {
              "label": "Prompts de animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "Prompts de blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "Prompts de GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Coste y límites diarios"
        },
        {
          "type": "p",
          "text": "El generador de Aipictors se puede usar todos los días con una cuenta gratuita. El consumo por imagen depende del modelo y del tamaño, y una suscripción aumenta el límite diario y desbloquea más funciones. Consulta la página de planes para ver los detalles actuales."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Generador de imágenes IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Planes y beneficios",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Prompts para personajes consistentes en IA",
      "description": "Aprende a escribir prompts para mantener la consistencia de tus personajes en IA: define cabello, ojos y ropa para que sean iguales.",
      "summaryTitle": "Prompts para personajes consistentes",
      "summaryDescription": "Mantén el mismo rostro, cabello y ropa en tus imágenes usando un prompt de personaje fijo.",
      "coverAlt": "Ilustración anime generada por IA de una mujer con corte bob plateado y abrigo beige sentada junto a una ventana de cafetería lluviosa",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Ya sea que estés dibujando un personaje famoso o tu propio personaje original (OC), un problema común es que el personaje se vea diferente cada vez. Algunos cambios en cómo escribes el prompt pueden reducir esto considerablemente."
        },
        {
          "type": "h2",
          "text": "No dependas solo del nombre"
        },
        {
          "type": "p",
          "text": "Algunos modelos pueden dibujar un personaje conocido solo por su nombre (generalmente escrito en inglés). Pero el nivel de conocimiento del modelo varía, así que describe también los rasgos visuales: peinado, color de cabello, color de ojos, vestimenta y accesorios."
        },
        {
          "type": "code",
          "caption": "Ejemplo: añadir rasgos visuales",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Etiquetas de cabello, ojos y vestimenta por categoría",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Personajes originales: fija el prompt del personaje"
        },
        {
          "type": "list",
          "items": [
            "Define el peinado, los colores, el color de ojos, la complexión y la vestimenta, y escríbelos con las mismas etiquetas y en el mismo orden siempre.",
            "Coloca la escena (lugar, pose, expresión) al final y cambia solo esa parte.",
            "Mantén el mismo modelo, ya que un modelo diferente cambiará el rostro incluso con el mismo prompt.",
            "Cuando obtengas una imagen que te guste, guarda su prompt y sus ajustes."
          ]
        },
        {
          "type": "compare",
          "title": "Etiquetas de personaje fijas, solo cambia la escena",
          "items": [
            {
              "image": "cp-library",
              "label": "Leyendo en una biblioteca",
              "alt": "Ilustración anime generada por IA de una mujer con corte bob plateado y cuello de tortuga negro leyendo un libro en una biblioteca"
            },
            {
              "image": "cp-rain",
              "label": "Una noche lluviosa en la ciudad",
              "alt": "Ilustración anime generada por IA de una mujer con corte bob plateado y abrigo beige sosteniendo un paraguas transparente en una noche lluviosa"
            },
            {
              "image": "cp-sea",
              "label": "Junto al mar al atardecer",
              "alt": "Ilustración anime generada por IA de una mujer con corte bob plateado y abrigo beige de pie junto al mar al atardecer"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings permanecen iguales en las tres; solo cambian las etiquetas de escena al final. El modelo y el seed también son los mismos."
        },
        {
          "type": "code",
          "caption": "Las primeras 8 etiquetas describen al personaje y nunca cambian; solo las últimas 2 (la escena) lo hacen.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "En el generador de Aipictors, los ajustes de cada imagen se guardan en tus Generaciones recientes. Carga los ajustes de una imagen que te guste y cambia solo las etiquetas de la escena para crear la siguiente."
        },
        {
          "type": "h2",
          "text": "Etiqueta para fan art"
        },
        {
          "type": "p",
          "text": "Al dibujar personajes existentes, revisa las directrices oficiales y las normas del sitio donde publiques. En Aipictors, añadir el nombre del personaje y de la serie como etiquetas ayuda a otros fans a encontrar tu trabajo."
        },
        {
          "type": "links",
          "title": "Colecciones de prompts de personajes",
          "items": [
            {
              "label": "Personajes y series",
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
              "label": "Personajes originales",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Tags de Danbooru para IA: Guía completa de prompts",
      "description": "Lista de tags de Danbooru para prompts de anime por categoría: calidad, pelo, ojos, expresiones, poses, ropa, fondos, iluminación y negativos.",
      "summaryTitle": "Tags de Danbooru para IA: Guía de prompts por categoría",
      "summaryDescription": "Tags de pelo, ojos, ropa, poses, fondos, iluminación y negativos que funcionan en modelos de anime.",
      "coverAlt": "Ilustración de anime generada por IA de una mujer en un escritorio lleno de cuadernos y notas adhesivas de colores por la noche",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Las tags de Danbooru son etiquetas cortas en inglés que se usan para clasificar ilustraciones de anime. La mayoría de los modelos de imágenes de anime (checkpoints de SD1.5, SDXL, Illustrious, NoobAI y modelos basados en Pony) fueron entrenados con imágenes etiquetadas así, por lo que escribir tu prompt con tags de Danbooru es la forma más fiable de obtener lo que buscas. Esta lista está organizada por categorías y utiliza las mismas etiquetas que la función Seleccionar por palabras clave en el generador de imágenes de Aipictors."
        },
        {
          "type": "h2",
          "text": "Cómo funcionan las tags de Danbooru en un prompt"
        },
        {
          "type": "list",
          "items": [
            "Inglés en minúsculas. Los espacios y los guiones bajos significan lo mismo: long hair y long_hair son la misma etiqueta.",
            "Separa las etiquetas con comas.",
            "Un buen orden: cantidad de personajes (1girl) → apariencia → expresión y pose → lugar → iluminación y cámara.",
            "Las etiquetas como spring (season) o watercolor (medium) usan paréntesis para distinguir palabras con varios significados. Como los paréntesis también significan peso en muchas herramientas, algunos los escapan como spring \\(season\\).",
            "Las primeras etiquetas suelen tener un efecto más fuerte, así que coloca las más importantes al principio."
          ]
        },
        {
          "type": "code",
          "caption": "Ejemplo: una chica bajo los cerezos",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tags de calidad"
        },
        {
          "type": "p",
          "text": "Suelen colocarse al principio del prompt. amazing quality, very aesthetic y newest se recomiendan habitualmente para modelos basados en Illustrious; score_9, score_8_up y source_anime pertenecen a modelos basados en Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Personas y cantidad de personajes"
        },
        {
          "type": "p",
          "text": "Decide primero quién aparece en la imagen. Combinar 1girl con solo hace que sea mucho más probable obtener una imagen de un solo personaje; no humans es la etiqueta para paisajes puros."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tags de peinado"
        },
        {
          "type": "p",
          "text": "Describe el largo (long hair), cómo está recogido (ponytail, twintails) y el flequillo (blunt bangs) como etiquetas separadas. Los modelos de anime responden mucho mejor a estas etiquetas cortas que a una frase."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Solo cambian las etiquetas de peinado",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Ilustración de anime generada por IA de una mujer con coleta"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Ilustración de anime generada por IA de una mujer con corte bob negro"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Ilustración de anime generada por IA de una mujer con una trenza"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de color de pelo"
        },
        {
          "type": "p",
          "text": "Nombre del color + hair. Para más de un color, usa multicolored hair, two-tone hair o gradient hair; colored inner hair añade un color interior."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tags de ojos"
        },
        {
          "type": "p",
          "text": "Nombre del color + eyes. Algunas etiquetas provienen del japonés, como tsurime (ojos rasgados hacia arriba), tareme (ojos caídos) y jitome (mirada de medio lado)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tags de expresión y mirada"
        },
        {
          "type": "p",
          "text": "Combina una expresión facial (smile, blush, pout) con hacia dónde mira el personaje (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tags de pose y acción"
        },
        {
          "type": "p",
          "text": "La postura corporal (standing, sitting), gestos con las manos (v, hand on hip) y objetos sostenidos (holding umbrella, holding sword) son etiquetas independientes."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tags de ropa y vestuario"
        },
        {
          "type": "p",
          "text": "Nombra la prenda directamente: school uniform, serafuku (sailor uniform), kimono, maid. Pon el color delante cuando sea relevante, como en white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Solo cambia la etiqueta de vestuario",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Ilustración de anime generada por IA de una mujer con sudadera con capucha"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Ilustración de anime generada por IA de una mujer con kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Ilustración de anime generada por IA de una mujer con traje de negocios"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de accesorios"
        },
        {
          "type": "p",
          "text": "Adornos para el pelo, sombreros, gafas, alas y halos: pequeños detalles que hacen que un personaje sea reconocible."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tags de fondo y ubicación"
        },
        {
          "type": "p",
          "text": "simple background y white background son ideales para fichas de personajes; outdoors, scenery y lugares específicos (classroom, cafe, shrine) dan contexto a la imagen."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tags de clima, hora del día y estación"
        },
        {
          "type": "p",
          "text": "La hora del día (sunset, night), el cielo (blue sky, starry sky) y motivos estacionales (cherry blossoms, autumn leaves) cambian el ambiente más que casi cualquier otra cosa."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tags de iluminación y color"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field y etiquetas de color como pastel colors o vibrant colors controlan el aspecto general."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Solo cambian las etiquetas de iluminación y clima",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Ilustración de anime generada por IA de una mujer a contraluz durante el atardecer"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Ilustración de anime generada por IA de una mujer en una ciudad de noche con luces de neón"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Ilustración de anime generada por IA de una mujer bajo la lluvia con cielo nublado"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de composición y cámara"
        },
        {
          "type": "p",
          "text": "Encuadre (portrait, upper body, cowboy shot, full body) y posición de la cámara (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Tags de estilo artístico"
        },
        {
          "type": "p",
          "text": "Renderizado y medio: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Tags de prompt negativo"
        },
        {
          "type": "p",
          "text": "Las cosas que no quieres también se escriben como etiquetas en el prompt negativo. No necesitas todas: empieza con las etiquetas de calidad y añade etiquetas de cuerpo o texto solo cuando aparezca ese problema."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Elige etiquetas en el generador en lugar de escribirlas"
        },
        {
          "type": "p",
          "text": "En el generador de Aipictors, el botón Seleccionar por palabras clave junto a la caja de prompt abre un selector con 479 etiquetas estilo Danbooru organizadas en pestañas por categorías. Busca, pulsa para añadir una etiqueta y usa los Conjuntos recomendados o tus etiquetas Recientes. El prompt negativo tiene el mismo selector. Puedes generar gratis todos los días con una cuenta."
        },
        {
          "type": "links",
          "title": "Prueba estas etiquetas",
          "items": [
            {
              "label": "Generar con el ejemplo",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Generador de imágenes IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Cómo escribir prompts de anime para IA",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Prompts negativos",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Colecciones de prompts",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Cómo crear y publicar arte con IA en Aipictors (gratis)",
      "description": "Guía paso a paso: crea arte con IA en Aipictors y publícalo junto con su prompt e información de generación para que otros aprendan.",
      "summaryTitle": "De la generación a la publicación en Aipictors",
      "summaryDescription": "Crea una imagen con el generador gratuito y publícala junto con su prompt.",
      "coverAlt": "Ilustración generada por IA de un escritorio acogedor con un portátil mostrando una imagen de anime, una tableta gráfica y plantas bajo la luz de la mañana.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors es una plataforma para publicar y explorar arte generado por IA que cuenta con su propio generador de imágenes. Esta guía detalla todo el proceso, desde la creación de la imagen hasta su publicación como obra."
        },
        {
          "type": "h2",
          "text": "1. Crea una cuenta"
        },
        {
          "type": "p",
          "text": "Registrarse es gratuito. Puedes hacerlo con tu correo electrónico o mediante una cuenta de red social. Una vez iniciada la sesión, podrás generar imágenes, además de dar 'me gusta', comentar y seguir a otros creadores."
        },
        {
          "type": "h2",
          "text": "2. Crea una imagen en el generador"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Abre el generador (www.aipictors.com/generation)",
            "Elige el modelo que deseas utilizar",
            "Introduce un prompt y un prompt negativo",
            "Ajusta el tamaño de la imagen y otros parámetros, luego pulsa Generar",
            "Cada imagen se guarda en tus Generaciones recientes, así que selecciona las que más te gusten"
          ]
        },
        {
          "type": "tip",
          "text": "Las obras que comparten su información de generación muestran su prompt en la página de la obra, lo que te permite aprender de ellas. En las páginas de colecciones de prompts, Generar con esto abre el generador con dicho prompt ya cargado."
        },
        {
          "type": "h2",
          "text": "3. Publícala como una obra"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Abre la página de publicación de imágenes y utiliza Elegir de las imágenes generadas para seleccionar tu imagen (también puedes subir una imagen desde tu dispositivo)",
            "Escribe un título y una descripción",
            "Elige la Restricción de edad (para todas las edades, R15, R18, etc.)",
            "Añade etiquetas (hasta 10; hay sugerencias automáticas disponibles)",
            "Elige si deseas compartir la Información de generación (prompt y ajustes)",
            "Publica ahora o configura una Publicación programada"
          ]
        },
        {
          "type": "p",
          "text": "Al compartir la información de generación, el prompt y el modelo aparecerán en la página de la obra, ayudando a otros usuarios. Los prompts compartidos también pueden ser contabilizados en las colecciones de prompts."
        },
        {
          "type": "h2",
          "text": "4. Ayuda a que otros encuentren tu obra"
        },
        {
          "type": "list",
          "items": [
            "Etiqueta el nombre del personaje, la serie y lo que dibujaste (cat ears, scenery, etc.)",
            "Participa en los Tema del día y eventos",
            "Prueba la Evaluación de IA para obtener un comentario y una puntuación sobre tu trabajo"
          ]
        },
        {
          "type": "links",
          "title": "Leer a continuación",
          "items": [
            {
              "label": "Cómo escribir prompts de anime para IA",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Sobre el generador de imágenes",
              "to": "/generation/about"
            },
            {
              "label": "Ayuda",
              "to": "/help"
            },
            {
              "label": "Tema del día",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Cómo evitar logos y marcas no deseadas en tus imágenes IA",
      "description": "Consejos clave antes de publicar arte IA: cómo evitar marcas, logos y elementos no deseados usando prompts y negative prompts correctamente.",
      "summaryTitle": "Consejos para mejorar tus imágenes IA",
      "summaryDescription": "Aprende a evitar marcas no deseadas que la IA suele generar y cómo prevenirlas durante la creación.",
      "coverAlt": "Ilustración generada por IA de una pequeña y acogedora galería de arte con cuadros coloridos en las paredes e iluminación cálida",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "A veces, la IA añade elementos que no pediste. Aunque no siempre es un problema, hay cosas que conviene conocer. Un breve repaso antes de publicar ayuda a que la experiencia sea mejor tanto para los espectadores como para los creadores."
        },
        {
          "type": "h2",
          "text": "Elementos que suelen aparecer por error"
        },
        {
          "type": "list",
          "items": [
            "El emblema de la cruz roja (una cruz roja sobre fondo blanco): su uso está restringido por ley. Suele aparecer en botiquines o uniformes de enfermería; una cruz verde o un corazón son opciones más seguras.",
            "Logos de marcas y empresas reales: pueden aparecer marcas similares a logos en ropa, carteles o latas.",
            "Texto casi legible, firmas y marcas de agua: pueden resultar molestos o parecer la firma de otra persona.",
            "Rostros demasiado parecidos a personas reales: las imágenes que se asemejan a celebridades pueden resultar ofensivas para la persona representada."
          ]
        },
        {
          "type": "h2",
          "text": "Cómo evitarlos al generar"
        },
        {
          "type": "list",
          "items": [
            "Añádelos al negative prompt: logo, text, watermark, signature y red cross reducen la probabilidad de que aparezcan.",
            "Para escenas de primeros auxilios u hospitales, solicita otra forma en el prompt, como green cross o heart symbol.",
            "Si algo aparece de todas formas, elige otra imagen o vuelve a generar con un seed diferente."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Ejemplo de negative prompt"
        },
        {
          "type": "h2",
          "text": "Antes de publicar"
        },
        {
          "type": "list",
          "items": [
            "Haz zoom y revisa los bordes y el fondo en busca de elementos no deseados.",
            "Elige la Restricción de edad adecuada para el contenido (all ages, R15, R18, etc.)."
          ]
        },
        {
          "type": "tip",
          "text": "Si tienes dudas, lee las normas. Si encuentras una obra problemática, usa Reportar un problema en el menú … de la página de la obra para avisar al equipo."
        },
        {
          "type": "links",
          "title": "Leer a continuación",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Normas",
              "to": "/guideline"
            },
            {
              "label": "Desde la generación hasta la publicación",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
