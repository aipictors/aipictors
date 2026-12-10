import type { GuideArticleEn } from "~/lib/guides/guide-articles"
import { danbooruTagsBlocksEn } from "~/lib/guides/danbooru-tags"
import type { GuideSlug } from "~/lib/guides/guide-summaries"

/**
 * 解説記事の英語版（/en/guides/:slug）。直訳ではなく、英語で検索する人の言い方に合わせた見出しにする。
 * 画面の名前・機能は日本語版と食い違わないようにし、英語の画面の表示（app/locales/en）に合わせる。
 * 決まりは guide-articles.ts の冒頭と同じ（数値は書かずにリンク、ほかのサービスと比べない）
 */
export const GUIDE_ARTICLES_EN: Partial<Record<GuideSlug, GuideArticleEn>> = {
  "prompt-basics": {
    title: "How to Write Anime AI Art Prompts: Basics and Examples",
    description:
      "Learn how to write prompts for anime AI art in Stable Diffusion: tag order, weights like (tag:1.2), quality tags, negative prompts and ready-to-use examples.",
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "A prompt is the text that tells an image model what to draw. With the same model, a different prompt can give a completely different picture. This guide covers the basics of writing prompts for Stable Diffusion anime models (SD1.5, SDXL, Illustrious and similar) so you can get the image you have in mind faster.",
      },
      { type: "h2", text: "The basic formula: subject, details, scene, style" },
      {
        type: "p",
        text: "Anime models work best with short English tags separated by commas. Think in this order: the subject (a girl, a cat, scenery), how it looks (hair, outfit, expression, pose), the scene (place, time, weather) and the overall look (lighting, colors, camera).",
      },
      {
        type: "code",
        caption: "Example: a girl under cherry blossoms",
        text: "1girl, long hair, brown hair, school uniform, smile, cherry blossoms, spring, outdoors, soft lighting, upper body",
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
    updatedAt: "2026-12-10",
    blocks: [
      {
        type: "p",
        text: "A negative prompt tells the model what you do not want in the image. In Stable Diffusion models, the image is pushed away from whatever you write there. It is most often used to reduce broken hands, low quality and stray text or watermarks.",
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
        type: "code",
        caption:
          "The first 7 tags describe the character and never change; only the last 4 (the scene) do",
        text: "1girl, short hair, silver hair, red eyes, hair ornament, black jacket, white shirt, sitting, cafe, holding cup, smile",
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
    updatedAt: "2026-12-10",
    blocks: danbooruTagsBlocksEn(),
  },
}
