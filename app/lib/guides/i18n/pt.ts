import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の pt の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_PT: GuideLocaleText = {
  "index": {
    "title": "Guias de Arte IA: Prompts, Tags Danbooru e Modelos",
    "heading": "Guias de Arte IA",
    "description": "Guias ilustrados para criar arte IA de anime: como escrever prompts, prompt negativo, tags Danbooru, escolher modelos Stable Diffusion e mais."
  },
  "articles": {
    "features": {
      "title": "Recursos e Preços do Aipictors: Gerador de Arte IA Gratuito",
      "description": "Descubra o Aipictors: 10 imagens IA grátis por dia, estúdio 3D com 8.000+ poses, treino de LoRA, vídeos com som e comunidade.",
      "summaryTitle": "O que você pode fazer no Aipictors (Recursos e Preços)",
      "summaryDescription": "Geração de imagens gratuita, estúdio 3D, treino de LoRA, vídeos IA, comunidade e detalhes sobre os planos.",
      "coverAlt": "Ilustração gerada por IA de uma mulher trabalhando em uma mesa com um monitor exibindo arte, um manequim de desenho de madeira e uma mesa digitalizadora",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "O Aipictors é um site onde você pode criar imagens e vídeos com IA e publicá-los como obras. Ele funciona diretamente no seu navegador, sem necessidade de instalação ou de um PC potente. Este guia apresenta os recursos disponíveis hoje, com capturas de tela, e termina com os preços de cada plano."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Uma tirinha de quatro quadros da Pictor-chan, a mascote do Aipictors: até 10 imagens grátis por dia, muitos modelos e LoRAs, o estúdio 3D com Composição com IA e 8.014 poses para escolher",
          "caption": "A tirinha de 4 quadros da Pictor-chan, especial 1: Crie no Aipictors (número de poses em dezembro de 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Uma tirinha de quatro quadros da Pictor-chan: treinar e compartilhar LoRAs, vídeo com IA e som, mais de 700.000 obras e 16 idiomas com tradução automática de comentários",
          "caption": "A tirinha de 4 quadros da Pictor-chan, especial 2: Cresça com o Aipictors"
        },
        {
          "type": "h2",
          "text": "Gerador de imagens IA: 10 imagens grátis por dia"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "O gerador do Aipictors: uma caixa de texto simples onde você descreve uma imagem e pressiona Gerar",
          "title": "10 imagens grátis todos os dias, inclusive pelo celular",
          "badge": "Free",
          "text": "Faça login e você poderá gerar até 10 imagens por dia gratuitamente. Você pode começar descrevendo a imagem em uma frase, e funciona da mesma forma no navegador do seu celular.",
          "to": "/generation",
          "linkLabel": "Abrir o gerador"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Seleção de modelos no gerador: modelos de ilustração, semi-realista, realista e de fundo com exemplos de estilo",
          "title": "Muitos modelos, além de LoRA e ControlNet",
          "badge": "Free",
          "text": "Escolha entre muitos modelos, desde estilos de anime até fotorrealistas, incluindo SDXL, Illustrious, Pony, SD1.5 e o novo Z-Image Turbo. Adicione um LoRA para um estilo ou personagem, ou use o ControlNet para gerar a partir de uma pose ou line art. A lista de LoRA mostra apenas os que funcionam com o modelo escolhido, para que você não adicione um que não tenha efeito.",
          "to": "/models",
          "linkLabel": "Navegar pelos modelos"
        },
        {
          "type": "h2",
          "text": "Configure a composição e crie seus próprios modelos"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "O estúdio 3D: um manequim de desenho posicionado em uma cena de sala de aula com controles de movimento e rotação",
          "title": "Gerar a partir de uma composição 3D",
          "text": "Posicione um manequim de desenho, defina sua pose e o ângulo da câmera, e transforme essa composição em uma imagem. Você também pode adicionar cenas e objetos, permitindo definir posições e ângulos difíceis de descrever em palavras.",
          "to": "/generation/studio",
          "linkLabel": "Abrir o estúdio 3D"
        },
        {
          "type": "list",
          "items": [
            "Composição por IA (novo em dezembro de 2026): descreva uma cena em uma frase e a IA posiciona as figuras, poses, móveis, objetos, o fundo e a câmera para você. Tudo permanece editável depois. Cada uso custa 3 moedas, com um limite diário que aumenta conforme o seu plano.",
            "Uma biblioteca de poses com 8.014 opções em 12 categorias, além de 900 clipes de movimento que você pode percorrer quadro a quadro para escolher uma pose (dados de dezembro de 2026).",
            "724 objetos e peças de cenário para colocar na sua cena, desde carteiras de sala de aula, cadeiras de escritório e camas até guarda-chuvas, cerejeiras, máquinas de venda automática, bicicletas e animais (dados de dezembro de 2026).",
            "Hip IK, 52 formas de mão, cópia e espelhamento de poses, e um quadro de referência de imagem para copiar uma pose a partir de uma foto."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "O estúdio 3D com um manequim de desenho posicionado, usado para navegar na biblioteca de referência de poses",
          "title": "Biblioteca de referência de poses gratuita",
          "badge": "Free",
          "text": "Navegue por todas as 8.014 poses por categoria ou pesquise por palavras-chave, sem necessidade de login. Abra qualquer pose no estúdio 3D para usá-la na geração ou como referência de desenho.",
          "to": "/generation/poses",
          "linkLabel": "Navegar pelas poses"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "A página de Treinar um LoRA: um diagrama mostrando um LoRA de personagem feito a partir de algumas imagens",
          "title": "Treine seu próprio LoRA",
          "badge": "Lite and up",
          "text": "Crie um LoRA a partir de imagens da sua própria arte ou personagem original e use-o para gerar imagens imediatamente. Os planos incluem de 1 a 2 treinamentos gratuitos por mês; após isso, cada treinamento custa 450 moedas.",
          "to": "/models/train",
          "linkLabel": "Sobre o treinamento de LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "A página de Enviar um modelo: as regras de envio e um botão Adicionar via URL",
          "title": "Envie e compartilhe LoRAs e checkpoints",
          "text": "Envie modelos que você criou, ou modelos que permitem redistribuição, e todos poderão usá-los no gerador do Aipictors. Modelos no Civitai podem ser importados apenas colando a URL da página. O modelo base (SDXL, Illustrious, Pony, SD1.5, Z-Image e mais) é detectado a partir do arquivo, então os LoRAs de Z-Image já estão prontos para uso com o Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Enviar um modelo"
        },
        {
          "type": "h2",
          "text": "Ferramentas úteis no gerador"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "A caixa de diálogo Selecionar a partir de palavras-chave com conjuntos prontos e categorias como penteado e expressão",
          "title": "Escolher palavras-chave, gerar a partir de uma imagem, remover fundos",
          "text": "Não é preciso escrever um prompt do zero: monte um tocando em palavras-chave (tags do Danbooru) como penteados e expressões. Você também pode remover o fundo de uma imagem gerada para usá-la como um recorte.",
          "to": "/generation",
          "linkLabel": "Abrir o gerador"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) e redesenhar apenas a parte que você deseja corrigir: Lite and up",
            "Geração em tempo real que atualiza a imagem conforme você desenha",
            "Geração agendada para lotes em um horário definido, e modo rápido para esperas menores: Standard and up"
          ]
        },
        {
          "type": "h2",
          "text": "Gerador de vídeo IA"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "A página de geração de vídeo IA listando imagem para vídeo, texto para vídeo, 5, 10 e 15 segundos e mais",
          "title": "Vídeos com som a partir de uma imagem ou texto",
          "text": "Anime uma imagem que você gerou ou uma obra que você publicou, ou faça um vídeo apenas com texto. Os vídeos têm 5, 10 ou 15 segundos de duração, em 720p ou 1080p, e incluem som. Os planos vêm com uma franquia mensal gratuita.",
          "to": "/video-generation",
          "linkLabel": "Abrir geração de vídeo"
        },
        {
          "type": "h2",
          "text": "Publique sua obra e aproveite com a comunidade"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "A página de Rankings com as três melhores obras do dia exibidas com coroas",
          "title": "Mais de 700.000 obras e uma comunidade",
          "badge": "Free",
          "text": "Mais de 700.000 obras foram publicadas. Use o prompt e as configurações de qualquer obra que você goste para gerar a sua própria, e faça com que sua arte seja vista através de temas do dia, rankings e eventos.",
          "to": "/rankings",
          "linkLabel": "Ver os rankings"
        },
        {
          "type": "list",
          "items": [
            "Pedidos pagos: encomende obras de criadores que você gosta",
            "Moedas de apoio: incentive seus criadores favoritos com moedas",
            "Tradução automática de comentários: converse com pessoas ao redor do mundo no seu próprio idioma",
            "Aplicativos para iOS e Android para navegar e publicar obras"
          ]
        },
        {
          "type": "h2",
          "text": "Preços"
        },
        {
          "type": "p",
          "text": "A maioria dos recursos acima é gratuita. Um plano pago (Aipictors+) oferece mais imagens por geração e por dia, além de adicionar image to image, treinamento de LoRA, sem anúncios e muito mais. Você pode cancelar a qualquer momento."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Leia a seguir",
          "items": [
            {
              "label": "Compare os planos em detalhes",
              "to": "/plus"
            },
            {
              "label": "De gerar a publicar no Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Como escrever prompts de arte IA de anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Como escrever prompts para IA de anime: Guia e Exemplos",
      "description": "Aprenda a escrever prompts para IA de anime no Stable Diffusion: ordem das tags, pesos como (tag:1.2), qualidade, prompts negativos e exemplos.",
      "summaryTitle": "Como escrever prompts para IA de anime",
      "summaryDescription": "Ordem das tags, pesos, tags de qualidade e exemplos para modelos de anime no Stable Diffusion.",
      "coverAlt": "Ilustração de anime gerada por IA de uma mulher com cabelos castanhos longos sob flores de cerejeira em um dia de primavera",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Um prompt é o texto que diz ao modelo de imagem o que desenhar. Com o mesmo modelo, um prompt diferente pode gerar uma imagem completamente distinta. Este guia cobre o básico sobre como escrever prompts para modelos de anime do Stable Diffusion (SD1.5, SDXL, Illustrious e similares) para que você consiga a imagem que deseja mais rapidamente."
        },
        {
          "type": "h2",
          "text": "A fórmula básica: sujeito, detalhes, cenário, estilo"
        },
        {
          "type": "p",
          "text": "Modelos de anime funcionam melhor com tags curtas em inglês separadas por vírgulas. Pense nesta ordem: quem ou o que você está desenhando (uma pessoa, um animal ou uma paisagem), como é a aparência (penteado, roupas, expressão e pose), o cenário (local, hora e clima) e o visual geral (iluminação, cores e ângulo da câmera)."
        },
        {
          "type": "code",
          "caption": "Exemplo: uma garota sob flores de cerejeira",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Sujeito: 1girl, cat, scenery",
            "Aparência: long hair, blue eyes, white dress",
            "Expressão e pose: smile, looking at viewer, sitting",
            "Cenário: cherry blossoms, night sky, cafe",
            "Visual: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Mesmo modelo, mesma seed, prompts diferentes",
          "items": [
            {
              "image": "pb-short",
              "label": "Apenas prompt curto (1girl, smile)",
              "alt": "Ilustração de anime gerada por IA a partir de um prompt curto: uma mulher com cabelos pretos longos em um vestido escuro"
            },
            {
              "image": "pb-full",
              "label": "Prompt escrito com a fórmula",
              "alt": "Ilustração de anime gerada por IA de uma mulher sorridente com cabelos castanhos longos em um cardigã sob flores de cerejeira"
            }
          ],
          "caption": "Com um prompt curto, o modelo decide o local, a roupa e a iluminação por você. Escrevê-los na ordem correta aproxima muito mais o resultado da imagem que você imaginou."
        },
        {
          "type": "p",
          "text": "Muitos modelos de anime foram treinados com imagens rotuladas com tags de sites de ilustração (tags do Danbooru), então tags curtas geralmente funcionam melhor do que frases longas. Alguns modelos, como FLUX e Gemini, preferem frases naturais, então verifique também a descrição do modelo."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Lista de tags do Danbooru por categoria",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Ordem das tags e pesos"
        },
        {
          "type": "p",
          "text": "Tags próximas ao início do prompt tendem a ter um efeito mais forte, então coloque o que for mais importante primeiro. No Stable Diffusion, você também pode reforçar uma tag com parênteses e um número, como (tag:1.2). 1.0 é o normal e 1.1 a 1.3 é uma boa faixa; valores muito mais altos geralmente distorcem a imagem."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "A sintaxe de peso pode variar entre as ferramentas. Se um peso não parecer funcionar, tente remover os parênteses e mover a tag para o início."
        },
        {
          "type": "h2",
          "text": "Tags de qualidade e estilo"
        },
        {
          "type": "p",
          "text": "Tags de qualidade como masterpiece, best quality e highly detailed são frequentemente colocadas no início. Cada família de modelo tem seu próprio conjunto recomendado. Por exemplo, Animagine XL sugere masterpiece, best quality, very aesthetic, absurdres. A página de download do modelo ou os prompts de imagens populares feitas com ele são o lugar mais rápido para descobrir o que funciona."
        },
        {
          "type": "compare",
          "title": "Com e sem tags de qualidade (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Sem tags de qualidade",
              "alt": "Ilustração gerada por IA de uma mulher sob flores de cerejeira feita sem tags de qualidade"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… adicionadas no início",
              "alt": "Ilustração gerada por IA de uma mulher sob flores de cerejeira feita com tags de qualidade"
            }
          ],
          "caption": "Mesma seed; apenas as tags de qualidade (no início do prompt e no prompt negativo) mudam. As tags que um modelo recomenda geralmente resultam em linhas e cores mais limpas."
        },
        {
          "type": "h2",
          "text": "Sempre combine com um prompt negativo"
        },
        {
          "type": "p",
          "text": "O prompt negativo lista o que você não quer, como mãos quebradas, texto ou baixa qualidade. Tags comuns incluem worst quality, low quality, bad hands, text e watermark. Veja o guia de prompt negativo para listas completas."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Prompts negativos para anime e SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Aprenda com os prompts de imagens populares"
        },
        {
          "type": "p",
          "text": "No Aipictors, você pode ver o prompt de qualquer imagem cujo criador tenha tornado as Informações de geração públicas. As páginas de coleções de prompts resumem quais tags aparecem com mais frequência em imagens populares, por personagem, tag e modelo. Copie um prompt que você goste e troque uma tag por vez para ver o que cada uma faz."
        },
        {
          "type": "links",
          "title": "Navegar pelas coleções de prompts",
          "items": [
            {
              "label": "Todas as coleções de prompts",
              "to": "/prompts"
            },
            {
              "label": "Prompts de Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompts de cenários",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompts de orelhas de gato",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Lista de verificação para solução de problemas"
        },
        {
          "type": "list",
          "items": [
            "Muitas tags? Após cerca de 30 a 40 tags, as que estão no final param de ter muito efeito",
            "Tags contraditórias? Por exemplo, short hair e long hair juntos",
            "Estilo certo para o modelo? Tags para modelos de anime, frases para FLUX ou Gemini",
            "Você comparou várias imagens? Cada imagem também varia muito por acaso, então avalie um prompt após algumas gerações"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Como usar Negative Prompts em IA de Anime (SDXL/Illustrious)",
      "description": "Aprenda o que são negative prompts e veja listas para anime, SDXL e Illustrious: corrija mãos, baixa qualidade e textos.",
      "summaryTitle": "Negative Prompts para Anime, SDXL e Illustrious",
      "summaryDescription": "Listas de negative prompts prontas para copiar e como evitar exageros na geração.",
      "coverAlt": "Ilustração de anime gerada por IA de uma mulher pintando em uma tela em um estúdio de arte iluminado",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "O negative prompt diz ao modelo o que você não quer na imagem. Nos modelos Stable Diffusion, a imagem é afastada de tudo o que você escrever ali. É usado principalmente para reduzir mãos deformadas, baixa qualidade e textos ou marcas d'água indesejadas."
        },
        {
          "type": "compare",
          "title": "Com e sem negative prompt (mesmo prompt, mesmo seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Sem negative prompt",
              "alt": "Ilustração gerada por IA de uma mulher sob flores de cerejeira feita sem negative prompt"
            },
            {
              "image": "np-il-on",
              "label": "Com negative prompt",
              "alt": "Ilustração gerada por IA de uma mulher sob flores de cerejeira feita com negative prompt"
            }
          ],
          "caption": "Um modelo baseado em Illustrious (flanimeIllustriousXL) com o negative prompt adicionado ou removido."
        },
        {
          "type": "h2",
          "text": "Um negative prompt básico para você copiar"
        },
        {
          "type": "code",
          "caption": "Negative prompt de uso geral",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Qualidade da imagem: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomia: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Elementos indesejados: text, signature, watermark, logo, username",
            "Controle de estilo: 3d, realistic (quando você quer anime) ou anime (quando você quer um visual de foto)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative prompts para modelos Illustrious e Pony"
        },
        {
          "type": "p",
          "text": "Algumas famílias de modelos possuem suas próprias tags de qualidade. Modelos baseados em Illustrious são frequentemente usados com worst aesthetic e displeasing no negative prompt, e modelos baseados em Pony com score_6, score_5, score_4. Verifique a página do modelo para ver os Conjuntos recomendados."
        },
        {
          "type": "code",
          "caption": "Exemplo no estilo Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Não exagere"
        },
        {
          "type": "p",
          "text": "Um negative prompt mais longo nem sempre é melhor. Muitas tags podem enfraquecer o que você realmente deseja e deixar a imagem sem vida. Comece com a lista básica acima e adicione uma tag por vez apenas quando um problema específico surgir."
        },
        {
          "type": "tip",
          "text": "Muitos criadores de modelos publicam um negative prompt recomendado. Verifique a descrição do modelo ou as configurações de imagens populares criadas com ele."
        },
        {
          "type": "h2",
          "text": "Modelos onde negative prompts não se aplicam"
        },
        {
          "type": "p",
          "text": "Modelos que você instrui com frases, como Gemini, podem não ter um campo de negative prompt ou tratá-lo de forma diferente. Nesse caso, escreva a instrução no prompt principal, por exemplo \"no text\" ou \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Escolha tags negativas no gerador"
        },
        {
          "type": "p",
          "text": "No gerador do Aipictors, o negative prompt também possui um seletor Selecionar a partir de palavras-chave com tags agrupadas por baixa qualidade, anatomia, texto e logos, e mais, além de Conjuntos recomendados."
        },
        {
          "type": "links",
          "title": "Leia a seguir",
          "items": [
            {
              "label": "Como escrever prompts de anime para IA",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Lista de tags do Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Como escolher um modelo",
              "to": "/guides/choose-model"
            },
            {
              "label": "Gerador de imagens por IA gratuito",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Melhores modelos de anime para Stable Diffusion: Como escolher",
      "description": "Como escolher um modelo de IA: entenda as diferenças entre SD1.5, SDXL, Illustrious, FLUX e Gemini para criar artes de anime e realistas.",
      "summaryTitle": "Melhores modelos de anime para Stable Diffusion",
      "summaryDescription": "Compare SD1.5, SDXL, Illustrious, FLUX e Gemini de acordo com o seu objetivo artístico.",
      "coverAlt": "Cenário de fantasia gerado por IA com uma cidade em ilhas flutuantes e cachoeiras ao pôr do sol",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "O mesmo prompt pode gerar resultados completamente diferentes dependendo do modelo, portanto, escolher o modelo é, na verdade, escolher o estilo da sua imagem. Este guia utiliza os tipos de modelos disponíveis no gerador de imagens do Aipictors como exemplo."
        },
        {
          "type": "h2",
          "text": "Famílias de modelos"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: uma geração mais leve com uma enorme variedade de modelos, desde anime até semi-realistas, muitos com um estilo pessoal marcante.",
            "SDXL: imagens maiores com detalhes mais refinados. Modelos de anime populares como Animagine XL e modelos baseados em Illustrious pertencem a esta categoria, e tags no estilo Danbooru funcionam muito bem.",
            "FLUX: excelente em seguir instruções em frases e em desenhar textos legíveis dentro da imagem.",
            "Gemini (Nano Banana): você pode dar instruções em frases naturais, sendo muito bom para edições com uma imagem de referência."
          ]
        },
        {
          "type": "p",
          "text": "O estilo do prompt muda conforme a família. SD1.5 e SDXL preferem tags em inglês separadas por vírgula, enquanto FLUX e Gemini preferem frases naturais. Ao trocar de modelo, ajuste o seu prompt."
        },
        {
          "type": "compare",
          "title": "O mesmo prompt em três modelos",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Ilustração de anime gerada por IA de uma mulher segurando uma xícara de café em um café, feita com um modelo de anime."
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-realista)",
              "alt": "Imagem semi-realista gerada por IA de uma mulher segurando uma xícara de café em um café."
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realista)",
              "alt": "Imagem realista gerada por IA de uma mulher segurando uma xícara de café em um café."
            }
          ],
          "caption": "Uma mulher segurando uma xícara de café em um café, gerada com a mesma seed. Tags de qualidade seguem a recomendação de cada modelo, e os modelos realistas também recebem 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Escolha pelo que você deseja desenhar"
        },
        {
          "type": "list",
          "items": [
            "Garotas de anime e personagens: modelos de anime SDXL (Animagine, baseados em Illustrious) ou modelos de ilustração SD1.5.",
            "Pessoas realistas e fotográficas: modelos semi-realistas ou realistas. Tags de luz e câmera (natural light, 35mm photo) funcionam bem.",
            "Fundos e cenários: modelos focados em cenários ou modelos com muitos exemplos de paisagens.",
            "Instruções detalhadas ou imagens de referência: FLUX ou Gemini."
          ]
        },
        {
          "type": "h2",
          "text": "Veja imagens de exemplo primeiro"
        },
        {
          "type": "p",
          "text": "A descrição de um modelo raramente mostra o que você realmente obterá. O Aipictors registra o modelo usado em cada imagem, para que você possa comparar imagens e prompts usados frequentemente por modelo. Testar o modelo e o prompt de uma imagem que você gosta é a maneira mais rápida de começar."
        },
        {
          "type": "links",
          "title": "Coleções de prompts por modelo",
          "items": [
            {
              "label": "Todos os modelos",
              "to": "/prompts#models"
            },
            {
              "label": "prompts de animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "prompts de blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "prompts de GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Custo e limites diários"
        },
        {
          "type": "p",
          "text": "O gerador do Aipictors pode ser usado todos os dias com uma conta gratuita. O custo de cada imagem depende do modelo e do tamanho, e uma assinatura aumenta o limite diário e desbloqueia mais recursos. Veja a página de planos para detalhes atuais."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Gerador de imagens de IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Planos e benefícios",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Como manter personagens consistentes em prompts de IA",
      "description": "Aprenda a criar prompts consistentes para IA: descreva cabelo, olhos e roupas para manter o mesmo personagem em várias imagens.",
      "summaryTitle": "Prompts de personagens consistentes para IA",
      "summaryDescription": "Mantenha o mesmo rosto, cabelo e roupa em diferentes imagens usando um prompt de personagem fixo.",
      "coverAlt": "Ilustração de anime gerada por IA de uma mulher com corte bob prateado e casaco bege sentada perto de uma janela de café chuvosa",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Seja desenhando um personagem favorito ou seu próprio personagem original (OC), um problema comum é que o personagem parece diferente a cada vez. Algumas mudanças na forma como você escreve o prompt podem reduzir muito isso."
        },
        {
          "type": "h2",
          "text": "Não dependa apenas do nome"
        },
        {
          "type": "p",
          "text": "Alguns modelos conseguem desenhar um personagem conhecido apenas pelo nome (geralmente escrito em inglês). Mas o quanto um modelo conhece um personagem varia, então descreva também os traços visuais: penteado, cor do cabelo, cor dos olhos, roupa e acessórios."
        },
        {
          "type": "code",
          "caption": "Exemplo: adicionando traços visuais",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Tags de cabelo, olhos e roupas por categoria",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Personagens originais: fixando um prompt de personagem"
        },
        {
          "type": "list",
          "items": [
            "Defina o penteado, cores, cor dos olhos, físico e roupa, e escreva-os com as mesmas tags na mesma ordem todas as vezes",
            "Coloque a cena (local, pose, expressão) no final e altere apenas essa parte",
            "Mantenha o mesmo modelo, pois um modelo diferente altera o rosto mesmo com o mesmo prompt",
            "Quando obtiver uma imagem que goste, salve seu prompt e configurações"
          ]
        },
        {
          "type": "compare",
          "title": "Tags de personagem fixas, apenas a cena muda",
          "items": [
            {
              "image": "cp-library",
              "label": "Lendo em uma biblioteca",
              "alt": "Ilustração de anime gerada por IA de uma mulher com corte bob prateado e gola alta preta lendo um livro em uma biblioteca"
            },
            {
              "image": "cp-rain",
              "label": "Uma noite chuvosa na cidade",
              "alt": "Ilustração de anime gerada por IA de uma mulher com corte bob prateado e casaco bege segurando um guarda-chuva transparente em uma noite chuvosa"
            },
            {
              "image": "cp-sea",
              "label": "À beira-mar ao pôr do sol",
              "alt": "Ilustração de anime gerada por IA de uma mulher com corte bob prateado e casaco bege parada à beira-mar ao pôr do sol"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings permanecem iguais nas três; apenas as tags de cena no final mudam. O modelo e o seed também são os mesmos."
        },
        {
          "type": "code",
          "caption": "As primeiras 8 tags descrevem o personagem e nunca mudam; apenas as últimas 2 (a cena) mudam",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "No gerador do Aipictors, as configurações de cada imagem são mantidas em suas Gerações recentes. Carregue as configurações de uma imagem que você goste e altere apenas as tags de cena para criar a próxima."
        },
        {
          "type": "h2",
          "text": "Etiqueta de fan art"
        },
        {
          "type": "p",
          "text": "Ao desenhar personagens existentes, verifique as diretrizes oficiais e as regras do site onde você publica. No Aipictors, adicionar o nome do personagem e o nome da série como tags ajuda outros fãs a encontrarem seu trabalho."
        },
        {
          "type": "links",
          "title": "Coleções de prompts de personagens",
          "items": [
            {
              "label": "Personagens e séries",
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
              "label": "Personagens originais",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Tags Danbooru para IA: Guia Completo de Prompts por Categoria",
      "description": "Lista de tags Danbooru para prompts de IA de anime, por categoria: qualidade, cabelo, olhos, expressões, poses, roupas e mais.",
      "summaryTitle": "Tags Danbooru para IA: Guia de Prompts por Categoria",
      "summaryDescription": "Tags de cabelo, olhos, roupas, poses, cenários e prompts negativos que funcionam em modelos de anime.",
      "coverAlt": "Ilustração de anime gerada por IA de uma mulher em uma mesa coberta com cadernos e notas adesivas coloridas à noite",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "As tags Danbooru são as etiquetas curtas em inglês usadas para classificar ilustrações de anime. A maioria dos modelos de imagem de anime (checkpoints de anime SD1.5, SDXL, Illustrious, NoobAI e modelos baseados em Pony) foi treinada com imagens rotuladas dessa forma. Por isso, escrever seu prompt usando tags Danbooru é a maneira mais confiável de obter o que você deseja. Esta lista está organizada por categoria e utiliza as mesmas tags encontradas na opção Selecionar a partir de palavras-chave no gerador de imagens do Aipictors."
        },
        {
          "type": "h2",
          "text": "Como as tags Danbooru funcionam em um prompt"
        },
        {
          "type": "list",
          "items": [
            "Inglês em letras minúsculas. Espaços e sublinhados significam a mesma coisa: long hair e long_hair são a mesma tag.",
            "Separe as tags com vírgulas.",
            "Uma boa ordem: contagem de personagens (1girl) → aparência → expressão e pose → local → iluminação e câmera.",
            "Tags como spring (season) ou watercolor (medium) usam parênteses para diferenciar palavras com vários significados. Como parênteses também indicam peso em muitas ferramentas, algumas pessoas usam barras invertidas como escape: spring \\(season\\).",
            "Tags no início do prompt tendem a ter um efeito mais forte, portanto, coloque as mais importantes primeiro."
          ]
        },
        {
          "type": "code",
          "caption": "Exemplo: uma garota sob flores de cerejeira",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tags de qualidade"
        },
        {
          "type": "p",
          "text": "Geralmente colocadas bem no início do prompt. amazing quality, very aesthetic e newest são comumente recomendadas para modelos baseados em Illustrious; score_9, score_8_up e source_anime pertencem a modelos baseados em Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Pessoas e contagem de personagens"
        },
        {
          "type": "p",
          "text": "Decida quem está na imagem primeiro. Combinar 1girl com solo torna muito mais provável a criação de uma imagem com um único personagem; no humans é a tag para cenários puros."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tags de estilo de cabelo"
        },
        {
          "type": "p",
          "text": "Descreva o comprimento (long hair), como está preso (ponytail, twintails) e a franja (blunt bangs) como tags separadas. Modelos de anime respondem muito melhor a essas tags curtas do que a frases completas."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Apenas as tags de estilo de cabelo mudam",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Ilustração de anime gerada por IA de uma mulher com rabo de cavalo"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Ilustração de anime gerada por IA de uma mulher com corte bob preto"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Ilustração de anime gerada por IA de uma mulher com uma trança única"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de cor de cabelo"
        },
        {
          "type": "p",
          "text": "Nome da cor + hair. Para mais de uma cor, use multicolored hair, two-tone hair ou gradient hair; colored inner hair adiciona uma cor na parte interna."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tags de olhos"
        },
        {
          "type": "p",
          "text": "Nome da cor + eyes. Algumas tags vêm do japonês, como tsurime (olhos puxados para cima), tareme (olhos caídos) e jitome (olhar semicerrado)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tags de expressão e olhar"
        },
        {
          "type": "p",
          "text": "Combine uma expressão facial (smile, blush, pout) com a direção do olhar (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tags de pose e ação"
        },
        {
          "type": "p",
          "text": "Postura corporal (standing, sitting), gestos com as mãos (v, hand on hip) e objetos segurados (holding umbrella, holding sword) são todas tags separadas."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tags de roupas e vestuário"
        },
        {
          "type": "p",
          "text": "Nomeie a peça diretamente: school uniform, serafuku (sailor uniform), kimono, maid. Coloque a cor na frente quando for importante, como em white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Apenas a tag de roupa muda",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Ilustração de anime gerada por IA de uma mulher usando um moletom com capuz"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Ilustração de anime gerada por IA de uma mulher usando um quimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Ilustração de anime gerada por IA de uma mulher usando um terno executivo"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de acessórios"
        },
        {
          "type": "p",
          "text": "Enfeites de cabelo, chapéus, óculos, asas e auréolas: pequenos detalhes que tornam um personagem reconhecível."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tags de fundo e localização"
        },
        {
          "type": "p",
          "text": "simple background e white background são ideais para fichas de personagem; outdoors, scenery e locais específicos (classroom, cafe, shrine) dão um cenário à imagem."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tags de clima, hora do dia e estação"
        },
        {
          "type": "p",
          "text": "Hora do dia (sunset, night), céu (blue sky, starry sky) e motivos sazonais (cherry blossoms, autumn leaves) mudam o clima da imagem mais do que quase qualquer outra coisa."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tags de iluminação e cor"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field e tags de cor como pastel colors ou vibrant colors controlam o visual geral."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Apenas as tags de iluminação e clima mudam",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Ilustração de anime gerada por IA de uma mulher iluminada pelo pôr do sol"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Ilustração de anime gerada por IA de uma mulher em uma cidade à noite com luzes neon"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Ilustração de anime gerada por IA de uma mulher na chuva sob um céu nublado"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de composição e câmera"
        },
        {
          "type": "p",
          "text": "Enquadramento (portrait, upper body, cowboy shot, full body) e posição da câmera (from above, from below, from side, dutch angle)."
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
          "text": "Renderização e meio: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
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
          "text": "Coisas que você não quer também são escritas como tags, no prompt negativo. Você não precisa de todas: comece com as tags de qualidade e adicione tags de corpo ou texto apenas quando esse problema aparecer."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Escolha tags no gerador em vez de digitá-las"
        },
        {
          "type": "p",
          "text": "No gerador do Aipictors, o botão Selecionar a partir de palavras-chave ao lado da caixa de prompt abre um seletor com 479 tags estilo Danbooru organizadas em abas por categoria. Pesquise, toque para adicionar uma tag e use os Conjuntos recomendados ou suas tags Recentes. O prompt negativo possui o mesmo seletor. Você pode gerar imagens gratuitamente todos os dias com uma conta."
        },
        {
          "type": "links",
          "title": "Experimente estas tags",
          "items": [
            {
              "label": "Gerar com este prompt",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Gerador de imagens de IA gratuito",
              "to": "/generation"
            },
            {
              "label": "Como escrever prompts de IA de anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Prompts negativos",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Coleções de prompts",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Como criar e postar arte com IA no Aipictors (Grátis)",
      "description": "Aprenda a criar artes com o gerador gratuito do Aipictors e como publicar suas obras com prompts e configurações de geração.",
      "summaryTitle": "Do prompt à publicação no Aipictors",
      "summaryDescription": "Crie imagens com o gerador gratuito e publique-as com seus prompts.",
      "coverAlt": "Ilustração gerada por IA de uma mesa aconchegante com um laptop exibindo uma imagem de anime, uma mesa digitalizadora e plantas sob a luz da manhã.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "O Aipictors é uma plataforma para publicar e explorar artes geradas por IA, contando com um gerador de imagens integrado. Este guia explica todo o processo, desde a criação da imagem até a publicação como uma obra."
        },
        {
          "type": "h2",
          "text": "1. Crie uma conta"
        },
        {
          "type": "p",
          "text": "O cadastro é gratuito. Você pode se registrar usando um e-mail ou uma conta de rede social. Após fazer login, você poderá gerar imagens, além de curtir, comentar e seguir outros criadores."
        },
        {
          "type": "h2",
          "text": "2. Crie uma imagem no gerador"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Abra o gerador (www.aipictors.com/generation)",
            "Escolha o modelo que deseja utilizar",
            "Insira um prompt e um prompt negativo",
            "Ajuste o tamanho da imagem e outras configurações, depois pressione Gerar",
            "Todas as imagens ficam salvas em suas Gerações recentes, então escolha as que você mais gostar"
          ]
        },
        {
          "type": "tip",
          "text": "Obras que compartilham suas Informações de geração exibem o prompt na página da obra, permitindo que outros aprendam com você. Nas páginas de coleções de prompts, o botão Gerar com este abre o gerador já com o prompt preenchido."
        },
        {
          "type": "h2",
          "text": "3. Publique como uma obra"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Abra a página de publicação de imagens e use Escolher entre as imagens geradas para selecionar sua imagem (você também pode fazer o upload de uma imagem do seu dispositivo)",
            "Escreva um título e uma descrição",
            "Escolha a Faixa etária (all ages, R15, R18, etc.)",
            "Adicione tags (até 10; sugestões automáticas de tags estão disponíveis)",
            "Escolha se deseja compartilhar as Informações de geração (prompt e configurações)",
            "Publique agora ou faça uma Publicação agendada"
          ]
        },
        {
          "type": "p",
          "text": "Ao compartilhar as informações de geração, o prompt e o modelo aparecem na página da obra, ajudando outras pessoas. Prompts compartilhados também podem ser contabilizados nas coleções de prompts."
        },
        {
          "type": "h2",
          "text": "4. Ajude as pessoas a encontrarem sua obra"
        },
        {
          "type": "list",
          "items": [
            "Adicione tags com o nome do personagem, a série e o que você desenhou (cat ears, scenery, etc.)",
            "Participe dos Tema do dia e eventos",
            "Experimente a Avaliação por IA para receber um comentário e uma nota sobre sua obra"
          ]
        },
        {
          "type": "links",
          "title": "Leia a seguir",
          "items": [
            {
              "label": "Como escrever prompts de anime para IA",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Sobre o gerador de imagens",
              "to": "/generation/about"
            },
            {
              "label": "Ajuda",
              "to": "/help"
            },
            {
              "label": "Tema do dia",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Dicas de IA: Como evitar logos e marcas indesejadas",
      "description": "Aprenda a identificar e evitar logos, marcas d'água e elementos indesejados em suas artes de IA usando prompts e negative prompts.",
      "summaryTitle": "Dicas essenciais para suas artes de IA",
      "summaryDescription": "Saiba como evitar marcas indesejadas que a IA costuma gerar e como prevenir isso durante a criação.",
      "coverAlt": "Ilustração gerada por IA de uma pequena galeria de arte aconchegante com quadros coloridos nas paredes e iluminação quente",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Às vezes, a IA gera elementos que você não pediu. Na maioria das vezes não importa, mas vale a pena ficar atento a alguns detalhes. Uma rápida verificação antes de publicar torna a experiência melhor para todos."
        },
        {
          "type": "h2",
          "text": "Elementos que aparecem facilmente"
        },
        {
          "type": "list",
          "items": [
            "O símbolo da cruz vermelha (uma cruz vermelha em fundo branco): seu uso é restrito por lei. Tende a aparecer em kits de primeiros socorros e uniformes de enfermeira; usar uma cruz verde ou um coração é uma escolha mais segura.",
            "Logos de empresas e marcas reais: marcas semelhantes a logotipos podem aparecer em roupas, placas e latas.",
            "Textos quase legíveis, assinaturas e marcas d'água: eles atrapalham a imagem e podem parecer com a assinatura de outra pessoa.",
            "Rostos que se parecem demais com pessoas reais: imagens feitas para lembrar celebridades podem causar problemas."
          ]
        },
        {
          "type": "h2",
          "text": "Como prevenir durante a geração"
        },
        {
          "type": "list",
          "items": [
            "Adicione ao negative prompt: logo, text, watermark, signature e red cross para reduzir a probabilidade de aparição.",
            "Para cenas de hospitais ou primeiros socorros, peça outra forma no prompt, como green cross ou heart symbol.",
            "Se algo aparecer mesmo assim, escolha outra imagem ou gere novamente com um seed diferente."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Exemplo de negative prompt"
        },
        {
          "type": "h2",
          "text": "Antes de publicar"
        },
        {
          "type": "list",
          "items": [
            "Dê zoom e verifique as bordas e o fundo em busca de elementos indesejados.",
            "Escolha a Faixa etária adequada para o conteúdo (all ages, R15, R18, etc.)."
          ]
        },
        {
          "type": "tip",
          "text": "Se tiver dúvidas, leia as diretrizes. Se encontrar um trabalho problemático, use Denunciar um problema no menu … da página da obra para avisar a equipe."
        },
        {
          "type": "links",
          "title": "Leia a seguir",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Diretrizes",
              "to": "/guideline"
            },
            {
              "label": "Da geração à publicação",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
