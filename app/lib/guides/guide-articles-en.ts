import { danbooruTagsBlocksEn } from "~/lib/guides/danbooru-tags"
import type { GuideSlug } from "~/lib/guides/guide-summaries"
import type { GuideArticleText, GuideLocaleText } from "~/lib/guides/guide-types"

/**
 * 解説記事の英語版（/en/guides/:slug）。直訳ではなく、英語で検索する人の言い方に合わせた見出しにする。
 * 画面の名前・機能は日本語版と食い違わないようにし、英語の画面の表示（app/locales/en）に合わせる。
 * 決まりは guide-articles.ts の冒頭と同じ（数値は書かずにリンク、ほかのサービスと比べない）。
 * 例外: 3Dスタジオのポーズ・素材の数は海外向けの紹介で強みになるので、時点（as of …）を付けて書く（オーナー 12/10）
 */
const GUIDE_ARTICLES_EN: Record<GuideSlug, GuideArticleText> = {
  features: {
    title: "Aipictors Features and Pricing: Free AI Art Generator",
    description:
      "What you can do on Aipictors: 10 free AI images a day, a 3D pose studio with 8,000+ poses and AI Composition, LoRA training and sharing, AI video with sound, and a community of AI art. Features and plan prices in one place.",
    summaryTitle: "What You Can Do on Aipictors (Features and Pricing)",
    summaryDescription:
      "Free image generation, 3D studio, LoRA training, AI video, community, and the price of each plan",
    coverAlt:
      "AI-generated illustration of a woman working at a desk with a monitor showing artwork, a wooden drawing mannequin and a pen tablet",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "Aipictors is a site where you can make images and videos with AI and post them as works. It runs in your browser, so there is nothing to install and you do not need a powerful PC. This guide walks through the features you can use today, with screenshots, and ends with the price of each plan.",
      },
      {
        type: "image",
        image: "ft-4koma-a-en",
        alt:
          "A four-panel comic by Pictor-chan, the Aipictors mascot: up to 10 free images a day, many models and LoRAs, the 3D studio with AI Composition, and 8,014 poses to choose from",
        caption:
          "Pictor-chan's 4-panel comic, special 1: Create on Aipictors (pose count as of December 2026)",
      },
      {
        type: "image",
        image: "ft-4koma-b-en",
        alt:
          "A four-panel comic by Pictor-chan: training and sharing LoRAs, AI video with sound, over 700,000 works, and 16 languages with automatic comment translation",
        caption:
          "Pictor-chan's 4-panel comic, special 2: Grow with Aipictors",
      },
      { type: "h2", text: "AI image generator: 10 free images a day" },
      {
        type: "feature",
        image: "ft-generation-en",
        alt: "The Aipictors generator: a single text box where you describe a picture and press Generate",
        title: "10 free images every day, on your phone too",
        badge: "Free",
        text: "Sign in and you can generate up to 10 images a day for free. You can start by simply describing the picture in a sentence, and it works the same in your phone's browser.",
        to: "/generation",
        linkLabel: "Open the generator",
      },
      {
        type: "feature",
        image: "ft-models-en",
        alt: "Model selection in the generator: illustration, semi-real, real and background models with style samples",
        title: "Many models, plus LoRA and ControlNet",
        badge: "Free",
        text: "Choose from many models, from anime styles to photorealistic ones, including SDXL, Illustrious, Pony, SD1.5 and the newer Z-Image Turbo. Add a LoRA for a style or character, or use ControlNet to generate from a pose or line art. The LoRA list only shows LoRAs that work with the model you picked, so you do not add one that has no effect.",
        to: "/models",
        linkLabel: "Browse models",
      },
      { type: "h2", text: "Set up the composition and make your own models" },
      {
        type: "feature",
        image: "ft-studio-en",
        alt: "The 3D studio: a drawing mannequin placed in a classroom scene with move and rotate controls",
        title: "Generate from a 3D composition",
        text: "Place a drawing mannequin, set its pose and the camera angle, and turn that composition into an image. You can also add scenes and props, so you can set positions and angles that are hard to describe in words.",
        to: "/generation/studio",
        linkLabel: "Open the 3D studio",
      },
      {
        type: "list",
        items: [
          "AI Composition (new in December 2026): describe a scene in a sentence, and AI places the figures, their poses, furniture, props, the background and the camera for you. Everything stays editable afterwards. Each use costs 3 coins, with a daily limit that grows with your plan.",
          "A pose library of 8,014 poses in 12 categories, plus 900 motion clips you can scrub frame by frame to pick a pose (as of December 2026).",
          "724 props and set pieces to place in your scene, from classroom desks, office chairs and beds to umbrellas, cherry trees, vending machines, bicycles and animals (as of December 2026).",
          "Hip IK, 52 hand shapes, copying and mirroring poses, and a reference image board for tracing a pose from a picture.",
        ],
      },
      {
        type: "feature",
        image: "ft-studio-en",
        alt: "The 3D studio with a posed drawing mannequin, used to browse the pose reference library",
        title: "Free pose reference library",
        badge: "Free",
        text: "Browse all 8,014 poses by category or search them by keyword, no sign-in needed. Open any pose in the 3D studio to use it for generation, or use it as a drawing reference.",
        to: "/generation/poses",
        linkLabel: "Browse poses",
      },
      {
        type: "feature",
        image: "ft-train-en",
        alt: "The Train a LoRA page: a diagram showing a character LoRA made from a few images",
        title: "Train your own LoRA",
        badge: "Lite and up",
        text: "Create a LoRA from images of your own art or original character, and use it for generation right away. Plans include 1 to 2 free trainings a month; after that, each training is 450 coins.",
        to: "/models/train",
        linkLabel: "About LoRA training",
      },
      {
        type: "feature",
        image: "ft-upload-en",
        alt: "The Upload a model page: the upload rules and an Add from URL button",
        title: "Upload and share LoRAs and checkpoints",
        text: "Upload models you made, or models that allow redistribution, and everyone can use them in the Aipictors generator. Models on Civitai can be imported just by pasting the page URL. The base model (SDXL, Illustrious, Pony, SD1.5, Z-Image and more) is detected from the file, so Z-Image LoRAs are ready to use with Z-Image Turbo.",
        to: "/models/upload",
        linkLabel: "Upload a model",
      },
      { type: "h2", text: "Handy tools in the generator" },
      {
        type: "feature",
        image: "ft-keywords-en",
        alt: "The Select from keywords dialog with ready-made sets and categories such as hairstyle and expression",
        title: "Pick keywords, generate from an image, remove backgrounds",
        text: "No need to write a prompt from scratch: build one by tapping keywords (Danbooru tags) such as hairstyles and expressions. You can also remove the background of a generated image to use it as a cutout.",
        to: "/generation",
        linkLabel: "Open the generator",
      },
      {
        type: "list",
        items: [
          "Image to image (img2img) and redrawing just the part you want to fix: Lite and up",
          "Real-time generation that updates the picture as you draw",
          "Scheduled generation for batches at a set time, and fast mode for shorter waits: Standard and up",
        ],
      },
      { type: "h2", text: "AI video generator" },
      {
        type: "feature",
        image: "ft-video-en",
        alt: "The AI video generation page listing image to video, text to video, 5, 10 and 15 seconds and more",
        title: "Videos with sound from an image or text",
        text: "Animate an image you generated or a work you posted, or make a video from text alone. Videos are 5, 10 or 15 seconds long, in 720p or 1080p, and include sound. Plans come with a monthly free allowance.",
        to: "/video-generation",
        linkLabel: "Open video generation",
      },
      { type: "h2", text: "Post your work and enjoy it together" },
      {
        type: "feature",
        image: "ft-rankings-en",
        alt: "The Rankings page with the top three daily works shown with crowns",
        title: "Over 700,000 works and a community",
        badge: "Free",
        text: "Over 700,000 works have been posted. Use the prompt and settings of any work you like to generate your own, and get your work seen through daily themes, rankings and events.",
        to: "/rankings",
        linkLabel: "See the rankings",
      },
      {
        type: "list",
        items: [
          "Paid requests: commission works from creators you like",
          "Support coins: cheer on your favorite creators with coins",
          "Automatic comment translation: talk with people around the world in your own language",
          "iOS and Android apps for browsing and posting works",
        ],
      },
      { type: "h2", text: "Pricing" },
      {
        type: "p",
        text: "Most of the features above are free. A paid plan (Aipictors+) gives you more images per generation and per day, and adds image to image, LoRA training, no ads and more. You can cancel at any time.",
      },
      { type: "plans" },
      {
        type: "links",
        title: "Read next",
        items: [
          { label: "Compare plans in detail", to: "/plus" },
          {
            label: "From generating to posting on Aipictors",
            to: "/guides/generate-and-post",
          },
          {
            label: "How to write anime AI art prompts",
            to: "/guides/prompt-basics",
          },
        ],
      },
    ],
  },
  "prompt-basics": {
    title: "How to Write Anime AI Art Prompts: Basics and Examples",
    description:
      "Learn how to write prompts for anime AI art in Stable Diffusion: tag order, weights like (tag:1.2), quality tags, negative prompts and ready-to-use examples.",
    summaryTitle: "How to Write Anime AI Art Prompts",
    summaryDescription: "Tag order, weights, quality tags and examples for Stable Diffusion anime models",
    coverAlt: "AI-generated anime illustration of a woman with long brown hair under cherry blossoms on a spring day",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "A prompt is the text that tells an image model what to draw. With the same model, a different prompt can give a completely different picture. This guide covers the basics of writing prompts for Stable Diffusion anime models (SD1.5, SDXL, Illustrious and similar) so you can get the image you have in mind faster.",
      },
      { type: "h2", text: "The basic formula: subject, details, scene, style" },
      {
        type: "p",
        text: "Anime models work best with short English tags separated by commas. Think in this order: who or what you are drawing (a person, an animal or a landscape), how it looks (hairstyle, clothes, expression and pose), the scene (place, time and weather) and the overall look (lighting, colors and camera angle).",
      },
      {
        type: "code",
        caption: "Example: a girl under cherry blossoms",
        text: "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body",
      },
      {
        type: "list",
        items: [
          "Subject: 1girl, cat, scenery",
          "Appearance: long hair, blue eyes, white dress",
          "Expression and pose: smile, looking at viewer, sitting",
          "Scene: cherry blossoms, night sky, cafe",
          "Look: soft lighting, depth of field, watercolor",
        ],
      },
      {
        type: "compare",
        title: "Same model, same seed, different prompts",
        items: [
          {
            image: "pb-short",
            label: "Short prompt only (1girl, smile)",
            alt: "AI-generated anime illustration from a short prompt: a woman with long black hair in a dark dress",
          },
          {
            image: "pb-full",
            label: "Prompt written with the formula",
            alt: "AI-generated anime illustration of a smiling woman with long brown hair in a cardigan under cherry blossoms",
          },
        ],
        caption:
          "With a short prompt, the model decides the place, outfit and lighting for you. Writing them out in order gets much closer to the picture you had in mind.",
      },
      {
        type: "p",
        text: "Many anime models were trained on images labeled with illustration-site tags (Danbooru tags), so short tags usually work better than long sentences. Some models, such as FLUX and Gemini, prefer natural sentences instead, so check the model description too.",
      },
      {
        type: "links",
        items: [
          {
            label: "Danbooru tag list by category",
            to: "/guides/danbooru-tags",
          },
        ],
      },
      { type: "h2", text: "Tag order and weights" },
      {
        type: "p",
        text: "Tags near the start of the prompt tend to have a stronger effect, so put the most important thing first. In Stable Diffusion you can also strengthen a tag with parentheses and a number, like (tag:1.2). 1.0 is normal and 1.1 to 1.3 is a good range; going much higher often breaks the image.",
      },
      {
        type: "code",
        text: "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)",
      },
      {
        type: "tip",
        text: "The weight syntax can differ between tools. If a weight does not seem to work, try removing the parentheses and moving the tag to the front instead.",
      },
      { type: "h2", text: "Quality tags and style" },
      {
        type: "p",
        text: "Quality tags such as masterpiece, best quality and highly detailed are often placed at the start. Each model family has its own recommended set. For example, Animagine XL suggests masterpiece, best quality, very aesthetic, absurdres. The model's download page, or the prompts of popular images made with that model, are the quickest place to find what works.",
      },
      {
        type: "compare",
        title: "With and without quality tags (Animagine XL 4.0)",
        items: [
          {
            image: "pb-noquality",
            label: "No quality tags",
            alt: "AI-generated illustration of a woman under cherry blossoms made without quality tags",
          },
          {
            image: "pb-full",
            label: "masterpiece, high score… added at the start",
            alt: "AI-generated illustration of a woman under cherry blossoms made with quality tags",
          },
        ],
        caption:
          "Same seed; only the quality tags (at the start of the prompt and in the negative prompt) change. The tags a model recommends usually give cleaner lines and colors.",
      },
      { type: "h2", text: "Always pair it with a negative prompt" },
      {
        type: "p",
        text: "The negative prompt lists what you do not want, such as broken hands, text or low quality. Common tags include worst quality, low quality, bad hands, text and watermark. See the negative prompt guide for full lists.",
      },
      {
        type: "links",
        items: [
          {
            label: "Negative prompts for anime and SDXL",
            to: "/guides/negative-prompt",
          },
        ],
      },
      { type: "h2", text: "Learn from prompts of popular images" },
      {
        type: "p",
        text: "On Aipictors you can see the prompt of any image whose creator has made the generation information public. The prompt collections pages summarize which tags appear most often in popular images, by character, tag and model. Copy a prompt you like and swap one tag at a time to see what each tag does.",
      },
      {
        type: "links",
        title: "Browse prompt collections",
        items: [
          { label: "All prompt collections", to: "/prompts" },
          { label: "Hatsune Miku prompts", to: "/prompts/tags/初音ミク" },
          { label: "Scenery prompts", to: "/prompts/tags/風景" },
          { label: "Cat ears prompts", to: "/prompts/tags/猫耳" },
        ],
      },
      { type: "h2", text: "Troubleshooting checklist" },
      {
        type: "list",
        items: [
          "Too many tags? Past roughly 30 to 40 tags, the ones at the end stop having much effect",
          "Contradicting tags? For example short hair and long hair together",
          "Right style for the model? Tags for anime models, sentences for FLUX or Gemini",
          "Did you compare several images? Each image also varies a lot by chance, so judge a prompt over a few generations",
        ],
      },
    ],
  },
  "negative-prompt": {
    title: "Negative Prompts for Anime AI Art (SDXL & Illustrious)",
    description:
      "What negative prompts do and the best negative prompt lists for anime, SDXL and Illustrious models: fix bad hands, low quality and text, without overdoing it.",
    summaryTitle: "Negative Prompts for Anime, SDXL and Illustrious",
    summaryDescription: "Ready-to-copy negative prompt lists and how to avoid overdoing them",
    coverAlt: "AI-generated anime illustration of a woman painting on a canvas in a bright art studio",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "A negative prompt tells the model what you do not want in the image. In Stable Diffusion models, the image is pushed away from whatever you write there. It is most often used to reduce broken hands, low quality and stray text or watermarks.",
      },
      {
        type: "compare",
        title: "With and without a negative prompt (same prompt, same seed)",
        items: [
          {
            image: "np-il-off",
            label: "No negative prompt",
            alt: "AI-generated illustration of a woman under cherry blossoms made without a negative prompt",
          },
          {
            image: "np-il-on",
            label: "With a negative prompt",
            alt: "AI-generated illustration of a woman under cherry blossoms made with a negative prompt",
          },
        ],
        caption:
          "An Illustrious-based model (flanimeIllustriousXL) with only the negative prompt added or removed.",
      },
      { type: "h2", text: "A basic negative prompt you can copy" },
      {
        type: "code",
        caption: "General-purpose negative prompt",
        text: "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry",
      },
      {
        type: "list",
        items: [
          "Image quality: worst quality, low quality, lowres, blurry, jpeg artifacts",
          "Anatomy: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
          "Unwanted elements: text, signature, watermark, logo, username",
          "Style control: 3d, realistic (when you want anime) or anime (when you want a photo look)",
        ],
      },
      { type: "h2", text: "Negative prompts for Illustrious and Pony models" },
      {
        type: "p",
        text: "Some model families have their own quality tags. Illustrious-based models are often used with worst aesthetic and displeasing in the negative prompt, and Pony-based models with score_6, score_5, score_4. Check the model page for the recommended set.",
      },
      {
        type: "code",
        caption: "Illustrious-style example",
        text: "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark",
      },
      { type: "h2", text: "Do not overdo it" },
      {
        type: "p",
        text: "A longer negative prompt is not always better. Too many tags can weaken the things you actually want and make the picture look flat. Start with the basic list above and add one tag at a time only when a specific problem shows up.",
      },
      {
        type: "tip",
        text: "Many model creators publish a recommended negative prompt. Look at the model description or the settings of popular images made with that model.",
      },
      { type: "h2", text: "Models where negative prompts do not apply" },
      {
        type: "p",
        text: 'Models you instruct with sentences, such as Gemini, may not have a negative prompt field or may treat it differently. In that case, write the instruction in the main prompt instead, for example "no text" or "plain background".',
      },
      { type: "h2", text: "Pick negative tags in the generator" },
      {
        type: "p",
        text: "In the Aipictors generator, the negative prompt also has a Select from keywords picker with tags grouped by low quality, anatomy, text and logos, and more, plus recommended sets.",
      },
      {
        type: "links",
        title: "Read next",
        items: [
          {
            label: "How to write anime AI prompts",
            to: "/guides/prompt-basics",
          },
          { label: "Danbooru tag list", to: "/guides/danbooru-tags" },
          { label: "How to choose a model", to: "/guides/choose-model" },
          { label: "Free AI image generator", to: "/generation" },
        ],
      },
    ],
  },
  "choose-model": {
    title: "Best Anime Models for Stable Diffusion: How to Choose",
    description:
      "How to choose an AI art model: the differences between SD1.5, SDXL, Illustrious, FLUX and Gemini, and which to use for anime, semi-realistic or scenery images.",
    summaryTitle: "Best Anime Models for Stable Diffusion: How to Choose",
    summaryDescription: "SD1.5, SDXL, Illustrious, FLUX and Gemini compared by what you want to draw",
    coverAlt: "AI-generated fantasy scenery of a city on floating islands with waterfalls at sunset",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "The same prompt can look completely different on another model, so choosing a model is really choosing the style of your picture. This guide uses the model types available in the Aipictors image generator as examples.",
      },
      { type: "h2", text: "Model families" },
      {
        type: "list",
        items: [
          "SD1.5: a lighter generation with a huge variety of models, from anime to semi-realistic, many with a strong personal style",
          "SDXL: larger images with finer detail. Popular anime models such as Animagine XL and Illustrious-based models belong here, and Danbooru-style tags work very well",
          "FLUX: good at following sentences and at drawing readable text inside the image",
          "Gemini (Nano Banana): you can give instructions in plain sentences, and it is good at editing with a reference image",
        ],
      },
      {
        type: "p",
        text: "The prompt style changes with the family. SD1.5 and SDXL prefer comma-separated English tags, while FLUX and Gemini prefer natural sentences. When you switch models, adjust the prompt too.",
      },
      {
        type: "compare",
        title: "The same prompt on three models",
        items: [
          {
            image: "cm-animagine",
            label: "animagine XL 4.0 (anime)",
            alt: "AI-generated anime illustration of a woman holding a coffee cup in a cafe, made with an anime model",
          },
          {
            image: "cm-beret",
            label: "beret mix Real (semi-realistic)",
            alt: "AI-generated semi-realistic image of a woman holding a coffee cup in a cafe",
          },
          {
            image: "cm-cyber",
            label: "CyberRealistic XL (realistic)",
            alt: "AI-generated realistic image of a woman holding a coffee cup in a cafe",
          },
        ],
        caption:
          "A woman holding a coffee cup in a cafe, generated with the same seed. Quality tags follow each model's recommendation, and the realistic models also get 1woman, 30 years old.",
      },
      { type: "h2", text: "Choose by what you want to draw" },
      {
        type: "list",
        items: [
          "Anime girls and characters: SDXL anime models (Animagine, Illustrious-based) or SD1.5 illustration models",
          "Realistic, photo-like people: semi-realistic or realistic models. Light and camera tags (natural light, 35mm photo) work well",
          "Backgrounds and scenery: background-focused models or models with many scenery examples",
          "Detailed sentence instructions or reference images: FLUX or Gemini",
        ],
      },
      { type: "h2", text: "Look at example images first" },
      {
        type: "p",
        text: "A model description alone rarely shows what you will actually get. Aipictors records the model used for each image, so you can compare images and frequently used prompts by model. Trying the model and prompt of an image you like is the fastest way to start.",
      },
      {
        type: "links",
        title: "Prompt collections by model",
        items: [
          { label: "All models", to: "/prompts#models" },
          {
            label: "animagine-xl-3.0 prompts",
            to: "/prompts/models/animagine-xl-3.0",
          },
          {
            label: "blue_pencil-v10 prompts",
            to: "/prompts/models/blue_pencil-v10",
          },
          {
            label: "GeminiNanoBanana prompts",
            to: "/prompts/models/GeminiNanoBanana",
          },
        ],
      },
      { type: "h2", text: "Cost and daily limits" },
      {
        type: "p",
        text: "The Aipictors generator can be used every day with a free account. How much each image uses depends on the model and image size, and a subscription raises the daily limit and unlocks more features. See the plans page for the current details.",
      },
      {
        type: "links",
        items: [
          { label: "Free AI image generator", to: "/generation" },
          { label: "Plans and benefits", to: "/plus" },
        ],
      },
    ],
  },
  "character-prompts": {
    title: "Consistent Character Prompts: Keep the Same AI Character",
    description:
      "How to write consistent character prompts for AI art: describe hair, eyes and outfit, fix a character prompt, and keep the same character across images.",
    summaryTitle: "Consistent Character Prompts for AI Art",
    summaryDescription: "Keep the same face, hair and outfit across images with a fixed character prompt",
    coverAlt: "AI-generated anime illustration of a woman with a silver bob cut and a beige coat sitting by a rainy cafe window",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "Whether you are drawing a favorite character or your own original character (OC), a common problem is that the character looks different every time. A few changes to how you write the prompt can reduce that a lot.",
      },
      { type: "h2", text: "Do not rely on the name alone" },
      {
        type: "p",
        text: "Some models can draw a well-known character from the name alone (usually written in English). But how well a model knows a character varies, so also describe the visual traits: hairstyle, hair color, eye color, outfit and accessories.",
      },
      {
        type: "code",
        caption: "Example: adding visual traits",
        text: "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile",
      },
      {
        type: "links",
        items: [
          {
            label: "Hair, eye and outfit tags by category",
            to: "/guides/danbooru-tags",
          },
        ],
      },
      { type: "h2", text: "Original characters: fix a character prompt" },
      {
        type: "list",
        items: [
          "Decide hairstyle, colors, eye color, build and outfit, and write them with the same tags in the same order every time",
          "Put the scene (place, pose, expression) at the end and change only that part",
          "Keep the same model, because a different model changes the face even with the same prompt",
          "When you get an image you like, save its prompt and settings",
        ],
      },
      {
        type: "compare",
        title: "Fixed character tags, only the scene changes",
        items: [
          {
            image: "cp-library",
            label: "Reading in a library",
            alt: "AI-generated anime illustration of a woman with a silver bob cut and black turtleneck reading a book in a library",
          },
          {
            image: "cp-rain",
            label: "A rainy night in the city",
            alt: "AI-generated anime illustration of a woman with a silver bob cut and beige coat holding a clear umbrella on a rainy night",
          },
          {
            image: "cp-sea",
            label: "By the sea at sunset",
            alt: "AI-generated anime illustration of a woman with a silver bob cut and beige coat standing by the sea at sunset",
          },
        ],
        caption:
          "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings stay the same in all three; only the scene tags at the end change. The model and seed are the same too.",
      },
      {
        type: "code",
        caption:
          "The first 8 tags describe the character and never change; only the last 2 (the scene) do",
        text: "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves",
      },
      {
        type: "tip",
        text: "In the Aipictors generator, the settings of each image are kept in your Recent generations. Load the settings from an image you like and change only the scene tags to make the next one.",
      },
      { type: "h2", text: "Fan art etiquette" },
      {
        type: "p",
        text: "When drawing existing characters, check the official guidelines and the rules of the site you post to. On Aipictors, adding the character name and series name as tags helps other fans find your work.",
      },
      {
        type: "links",
        title: "Character prompt collections",
        items: [
          { label: "Characters and series", to: "/prompts#characters" },
          { label: "Hatsune Miku", to: "/prompts/tags/初音ミク" },
          { label: "Genshin Impact", to: "/prompts/tags/原神" },
          { label: "hololive", to: "/prompts/tags/ホロライブ" },
          { label: "Original characters", to: "/prompts/tags/うちの子" },
        ],
      },
    ],
  },
  "danbooru-tags": {
    title: "Danbooru Tags for AI Art: Complete Prompt Tag List by Category",
    description:
      "A Danbooru tag list for anime AI art prompts, by category: quality, hair, eyes, expressions, poses, outfits, backgrounds, lighting, camera and negative tags.",
    summaryTitle: "Danbooru Tags for AI Art: Prompt Tag List by Category",
    summaryDescription: "Hair, eyes, outfits, poses, backgrounds, lighting and negative tags that work in anime models",
    coverAlt: "AI-generated anime illustration of a woman at a desk covered with notebooks and colorful sticky notes at night",
    updatedAt: "2026-12-10",
    blocks: danbooruTagsBlocksEn(),
  },
  "generate-and-post": {
    title: "How to Make and Post AI Art on Aipictors (Free)",
    description:
      "Step by step: make AI art with the free Aipictors image generator, then post it with its prompt and generation info so others can find and learn from it.",
    summaryTitle: "From Generating to Posting on Aipictors",
    summaryDescription:
      "Make an image with the free generator and post it with its prompt",
    coverAlt:
      "AI-generated illustration of a cozy desk with a laptop showing a colorful anime picture, a drawing tablet and plants in morning light",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "Aipictors is a site for posting and browsing AI art with a built-in image generator. This guide walks through the whole flow, from making an image to posting it as a work.",
      },
      { type: "h2", text: "1. Create an account" },
      {
        type: "p",
        text: "Signing up is free. You can register with an email address or a social account. Once you are signed in you can generate images, and also like, comment on and follow other creators.",
      },
      { type: "h2", text: "2. Make an image in the generator" },
      {
        type: "list",
        ordered: true,
        items: [
          "Open the generator (www.aipictors.com/generation)",
          "Pick the model you want to use",
          "Enter a prompt and a negative prompt",
          "Adjust the image size and other settings, then press Generate",
          "Every image is kept in your Recent generations, so pick the ones you like",
        ],
      },
      {
        type: "tip",
        text: "Works that share their generation info show their prompt on the work page, so you can learn from them. On the prompt collection pages, Generate with this opens the generator with that prompt already filled in.",
      },
      { type: "h2", text: "3. Post it as a work" },
      {
        type: "list",
        ordered: true,
        items: [
          "Open the post page for images and use Choose from generated images to pick your image (you can also upload an image from your device)",
          "Write a title and a description",
          "Choose the rating (all ages, R15, R18 and so on)",
          "Add tags (up to 10; automatic tag suggestions are available)",
          "Choose whether to share the Generation Info (prompt and settings)",
          "Publish now or set a scheduled post",
        ],
      },
      {
        type: "p",
        text: "When you share the generation info, the prompt and model appear on the work page and help other people. Shared prompts may also be counted in the prompt collections.",
      },
      { type: "h2", text: "4. Help people find your work" },
      {
        type: "list",
        items: [
          "Tag the character name, the series and what you drew (cat ears, scenery and so on)",
          "Join the Daily themes and events",
          "Try AI grading to get a comment and a score on your work",
        ],
      },
      {
        type: "links",
        title: "Read next",
        items: [
          {
            label: "How to write anime AI prompts",
            to: "/guides/prompt-basics",
          },
          { label: "About the image generator", to: "/generation/about" },
          { label: "Help", to: "/help" },
          { label: "Daily themes", to: "/themes" },
        ],
      },
    ],
  },
  "enjoy-together": {
    title: "AI Art Tips: Avoid Logos, Red Crosses and Other Unwanted Marks",
    description:
      "Good-to-know tips before you post AI art: marks and logos AI tends to slip in, how to prevent them with prompts and negative prompts, and what to check before posting.",
    summaryTitle: "AI Art Tips Everyone Can Enjoy",
    summaryDescription:
      "Unwanted marks AI tends to draw, and how to prevent them when generating",
    coverAlt:
      "AI-generated illustration of a small cozy art gallery with framed colorful pictures on the walls and warm lighting",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "AI sometimes draws things you never asked for. Most of the time it does not matter, but a few things are worth knowing about. A quick look before posting keeps things pleasant for both viewers and creators.",
      },
      { type: "h2", text: "Things that slip in easily" },
      {
        type: "list",
        items: [
          "The red cross emblem (a red cross on white): its use is restricted by law. It tends to appear on first-aid kits and nurse outfits, so a green cross or a heart is a safer choice",
          "Logos of real companies and brands: logo-like marks can show up on clothes, signs and cans",
          "Almost-readable text, signatures and watermarks: they get in the way and can look like someone else's signature",
          "Faces that look too much like a real person: images made to resemble celebrities can upset the person shown",
        ],
      },
      { type: "h2", text: "How to prevent them when generating" },
      {
        type: "list",
        items: [
          "Add them to the negative prompt: logo, text, watermark, signature and red cross make them less likely",
          "For first-aid or hospital scenes, ask for another shape in the prompt, such as green cross or heart symbol",
          "If something shows up anyway, pick another image or generate again with a different seed",
        ],
      },
      {
        type: "code",
        text: "logo, text, watermark, signature, red cross",
        caption: "Negative prompt example",
      },
      { type: "h2", text: "Before you post" },
      {
        type: "list",
        items: [
          "Zoom in and check the edges and background for anything unwanted",
          "Choose the rating that fits the content (all ages, R15, R18 and so on)",
        ],
      },
      {
        type: "tip",
        text: "If you are unsure, read the guidelines. If you find a work that is a problem, use Report an issue from the … menu on the work page to let the team know.",
      },
      {
        type: "links",
        title: "Read next",
        items: [
          { label: "Negative prompts", to: "/guides/negative-prompt" },
          { label: "Guidelines", to: "/guideline" },
          {
            label: "From generating to posting",
            to: "/guides/generate-and-post",
          },
        ],
      },
    ],
  },
}

/** 英語の一覧のページと記事 */
export const GUIDE_TEXT_EN: GuideLocaleText = {
  index: {
    title: "AI Art Guides: Anime Prompts, Danbooru Tags and Models",
    heading: "AI Art Guides",
    description:
      "Free illustrated guides to making anime AI art: how to write prompts, negative prompts, Danbooru tags by category, choosing a Stable Diffusion model, keeping characters consistent and posting your work.",
  },
  articles: GUIDE_ARTICLES_EN,
}
