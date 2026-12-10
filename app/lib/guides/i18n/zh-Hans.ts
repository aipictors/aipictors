import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の zh-Hans の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_ZH_HANS: GuideLocaleText = {
  "index": {
    "title": "AI绘画指南：动漫提示词、Danbooru标签与模型推荐",
    "heading": "AI绘画指南",
    "description": "Aipictors为您提供免费的AI绘画入门指南，涵盖如何编写AI绘画提示词、负面提示词、Danbooru标签大全、Stable Diffusion模型推荐，以及如何保持角色一致性并发布您的作品。"
  },
  "articles": {
    "features": {
      "title": "Aipictors功能与价格指南：免费AI绘画生成器",
      "description": "了解Aipictors的功能：每日10张免费AI绘画、包含8000+姿势的3D姿势工作室与AI构图、LoRA训练与分享、带音效的AI视频生成以及活跃的AI艺术社区。本文汇总了所有功能与各会员计划价格。",
      "summaryTitle": "Aipictors功能与价格详解",
      "summaryDescription": "免费AI绘画、3D工作室、LoRA训练、AI视频、社区互动及各会员计划价格说明",
      "coverAlt": "AI生成的插画，展示了一名女性在书桌前工作，显示器上显示着艺术作品，旁边有木制绘画人偶和数位板",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors是一个可以使用AI制作图像和视频并将其发布为作品的平台。它直接在浏览器中运行，无需安装任何软件，也不需要高性能电脑。本指南将通过截图介绍您今天即可使用的功能，并在最后说明各会员计划的价格。"
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Aipictors吉祥物皮克塔酱的四格漫画：每天最多10张免费图片、丰富的模型和LoRA、带AI构图的3D工作室，以及可选的8,014种姿势",
          "caption": "皮克塔酱的四格漫画 特别篇1：在Aipictors创作（姿势数量截至2026年12月）"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "皮克塔酱的四格漫画：训练并分享LoRA、带声音的AI视频、超过70万件作品，以及支持评论自动翻译的16种语言",
          "caption": "皮克塔酱的四格漫画 特别篇2：在Aipictors不断拓展"
        },
        {
          "type": "h2",
          "text": "AI绘画生成器：每日10张免费额度"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Aipictors生成器：只需在一个文本框中描述画面并点击生成即可",
          "title": "每日10张免费图像，手机端同样适用",
          "badge": "Free",
          "text": "登录后，您每天可以免费生成最多10张图像。您可以从简单的句子描述开始，手机浏览器上的操作体验完全一致。",
          "to": "/generation",
          "linkLabel": "打开生成器"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "生成器中的模型选择：包含插画、半写实、写实和背景模型，并附带风格示例",
          "title": "丰富的模型选择，支持LoRA和ControlNet",
          "badge": "Free",
          "text": "您可以从众多模型中进行选择，涵盖从动漫风格到写实风格，包括SDXL、Illustrious、Pony、SD1.5以及较新的Z-Image Turbo。您可以添加LoRA来指定风格或角色，或使用ControlNet通过姿势或线稿进行生成。LoRA列表仅显示与您所选模型兼容的LoRA，因此不会添加无效的选项。",
          "to": "/models",
          "linkLabel": "浏览模型"
        },
        {
          "type": "h2",
          "text": "设置构图并制作您自己的模型"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D工作室：在教室场景中放置绘画人偶，并使用移动和旋转控件进行调整",
          "title": "基于3D构图进行生成",
          "text": "放置绘画人偶，设置姿势和摄像机角度，并将该构图转化为图像。您还可以添加场景和道具，从而设置出难以用语言描述的复杂位置和角度。",
          "to": "/generation/studio",
          "linkLabel": "打开3D工作室"
        },
        {
          "type": "list",
          "items": [
            "AI构图（2026年12月新增功能）：用一句话描述场景，AI会自动为您放置人物、姿势、家具、道具、背景和摄像机。所有内容生成后均可编辑。每次使用消耗3个硬币，每日使用上限随会员计划而定。",
            "包含12个类别共8,014个姿势的姿势库，以及900个可逐帧预览并选择姿势的动作片段（截至2026年12月）。",
            "724个可放置在场景中的道具和布景，从教室课桌、办公椅、床到雨伞、樱花树、自动贩卖机、自行车和动物（截至2026年12月）。",
            "支持Hip IK、52种手部形状、姿势复制与镜像，以及用于临摹姿势的参考图板功能。"
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "带有姿势绘画人偶的3D工作室，用于浏览姿势参考库",
          "title": "免费姿势参考库",
          "badge": "Free",
          "text": "按类别浏览全部8,014个姿势或通过关键词搜索，无需登录即可使用。在3D工作室中打开任意姿势以用于生成，或将其作为绘画参考。",
          "to": "/generation/poses",
          "linkLabel": "浏览姿势"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "LoRA训练页面：展示由少量图像制作角色LoRA的示意图",
          "title": "训练您自己的LoRA",
          "badge": "Lite及以上",
          "text": "使用您自己的艺术作品或原创角色的图像创建LoRA，并立即将其用于生成。会员计划每月包含1至2次免费训练；超出后，每次训练费用为450个硬币。",
          "to": "/models/train",
          "linkLabel": "关于LoRA训练"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "模型上传页面：包含上传规则和“通过URL添加”按钮",
          "title": "上传并分享LoRA和检查点模型",
          "text": "上传您制作的模型或允许重新分发的模型，所有人都能在Aipictors生成器中使用它们。Civitai上的模型只需粘贴页面URL即可导入。系统会自动检测基础模型（SDXL、Illustrious、Pony、SD1.5、Z-Image等），因此Z-Image LoRA可以立即与Z-Image Turbo配合使用。",
          "to": "/models/upload",
          "linkLabel": "上传模型"
        },
        {
          "type": "h2",
          "text": "生成器中的实用工具"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "“从关键词选择”对话框，包含预设组合和发型、表情等分类",
          "title": "选择关键词、基于图像生成、移除背景",
          "text": "无需从零开始编写提示词：通过点击关键词（Danbooru标签）如发型和表情来构建提示词。您还可以移除生成图像的背景，将其作为抠图使用。",
          "to": "/generation",
          "linkLabel": "打开生成器"
        },
        {
          "type": "list",
          "items": [
            "以图生图（img2img）及局部重绘功能：Lite及以上",
            "随绘画实时更新的实时生成功能",
            "定时批量生成，以及缩短等待时间的快速模式：Standard及以上"
          ]
        },
        {
          "type": "h2",
          "text": "AI视频生成器"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "AI视频生成页面，列出图生视频、文生视频、5秒、10秒、15秒等选项",
          "title": "通过图像或文本生成带音效的视频",
          "text": "为您生成的图像或发布的作品制作动画，或者仅通过文本制作视频。视频时长可选5、10或15秒，支持720p或1080p分辨率，并包含音效。会员计划每月提供免费额度。",
          "to": "/video-generation",
          "linkLabel": "打开视频生成"
        },
        {
          "type": "h2",
          "text": "发布您的作品并与他人分享"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "排行榜页面，展示每日排名前三的作品并配有皇冠图标",
          "title": "超过70万件作品的社区",
          "badge": "Free",
          "text": "已有超过70万件作品发布。使用您喜欢的作品的提示词和设置来生成自己的作品，并通过今日主题、排行榜和活动让您的作品获得更多关注。",
          "to": "/rankings",
          "linkLabel": "查看排行榜"
        },
        {
          "type": "list",
          "items": [
            "付费请求：向您喜欢的创作者委托作品",
            "支持硬币：用硬币为您喜爱的创作者加油",
            "自动评论翻译：使用您自己的语言与世界各地的人交流",
            "用于浏览和发布作品的iOS和Android应用程序"
          ]
        },
        {
          "type": "h2",
          "text": "价格"
        },
        {
          "type": "p",
          "text": "上述大部分功能均为免费。付费计划（Aipictors+）为您提供每次生成更多的图像数量和每日生成额度，并增加以图生图、LoRA训练、无广告等特权。您可以随时取消订阅。"
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "阅读下一篇",
          "items": [
            {
              "label": "详细对比会员计划",
              "to": "/plus"
            },
            {
              "label": "从生成到在Aipictors发布作品",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "如何编写动漫AI绘画提示词",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "AI绘画提示词编写指南：基础语法与实用案例",
      "description": "学习如何为Stable Diffusion编写AI绘画提示词：掌握标签顺序、权重(tag:1.2)用法、画质词、负面提示词及常用案例，助你精准生成理想画面。",
      "summaryTitle": "AI绘画提示词编写指南",
      "summaryDescription": "掌握Stable Diffusion动漫模型的标签顺序、权重设置、画质词及实用提示词案例。",
      "coverAlt": "由AI生成的动漫风格插画，一位留着棕色长发的女性在春日樱花树下",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "提示词（Prompt）是告诉AI模型绘制内容的文本。使用相同的模型，不同的提示词会生成截然不同的画面。本指南涵盖了Stable Diffusion动漫模型（如SD1.5、SDXL、Illustrious等）的提示词编写基础，帮助你更快生成心中所想的图像。"
        },
        {
          "type": "h2",
          "text": "基本公式：主体、细节、场景、风格"
        },
        {
          "type": "p",
          "text": "动漫模型最适合使用以逗号分隔的简短英文标签。建议遵循以下顺序：绘制对象（人物、动物或风景）、外观特征（发型、服装、表情和姿势）、场景（地点、时间、天气）以及整体视觉效果（光影、色彩和镜头角度）。"
        },
        {
          "type": "code",
          "caption": "示例：樱花树下的少女",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "主体：1girl, cat, scenery",
            "外观：long hair, blue eyes, white dress",
            "表情与姿势：smile, looking at viewer, sitting",
            "场景：cherry blossoms, night sky, cafe",
            "视觉效果：soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "相同模型、相同种子值，不同的提示词",
          "items": [
            {
              "image": "pb-short",
              "label": "仅使用简短提示词 (1girl, smile)",
              "alt": "由简短提示词生成的AI动漫插画：一位穿着深色连衣裙的长发黑发女性"
            },
            {
              "image": "pb-full",
              "label": "使用公式编写的提示词",
              "alt": "由公式编写的提示词生成的AI动漫插画：一位在樱花树下穿着开衫、面带微笑的棕发女性"
            }
          ],
          "caption": "如果提示词过短，模型会自行决定地点、服装和光影。按照上述顺序编写提示词，能让你生成的图像更接近预期。"
        },
        {
          "type": "p",
          "text": "许多动漫模型是基于Danbooru标签进行训练的，因此简短的标签通常比长句子效果更好。但像FLUX或Gemini等模型更倾向于自然语言，请务必查看模型说明。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "按分类整理的Danbooru标签列表",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "标签顺序与权重"
        },
        {
          "type": "p",
          "text": "提示词开头的标签权重通常更高，因此请将最重要的内容放在前面。在Stable Diffusion中，你可以通过括号和数字来增强标签权重，例如 (tag:1.2)。1.0为默认值，1.1到1.3是常用范围；数值过高可能会导致画面崩坏。"
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "权重语法可能因工具而异。如果权重设置无效，请尝试去掉括号，直接将该标签移至提示词最前方。"
        },
        {
          "type": "h2",
          "text": "画质词与风格"
        },
        {
          "type": "p",
          "text": "masterpiece、best quality、highly detailed等画质词通常放在开头。每个模型系列都有推荐的组合。例如，Animagine XL建议使用 masterpiece, best quality, very aesthetic, absurdres。查看模型下载页面或参考该模型的热门作品提示词，是寻找最佳组合的最快方法。"
        },
        {
          "type": "compare",
          "title": "使用与不使用画质词的对比 (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "未使用画质词",
              "alt": "未添加画质词生成的樱花树下女性AI插画"
            },
            {
              "image": "pb-full",
              "label": "在开头添加 masterpiece, high score 等词汇",
              "alt": "使用画质词生成的樱花树下女性AI插画"
            }
          ],
          "caption": "相同种子值；仅改变画质词（提示词开头及负面提示词）。模型推荐的画质词通常能带来更清晰的线条和色彩。"
        },
        {
          "type": "h2",
          "text": "务必搭配负面提示词"
        },
        {
          "type": "p",
          "text": "负面提示词（Negative Prompt）用于列出你不希望出现的内容，如手部畸形、文字或低画质。常见标签包括 worst quality, low quality, bad hands, text, watermark 等。查看负面提示词指南以获取完整列表。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "动漫与SDXL的负面提示词",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "参考热门作品的提示词"
        },
        {
          "type": "p",
          "text": "在Aipictors上，你可以查看创作者公开了生成信息的作品提示词。提示词合集页面总结了热门作品中出现频率最高的标签，按角色、标签和模型分类。你可以复制喜欢的提示词，通过逐一替换标签来观察每个标签的具体作用。"
        },
        {
          "type": "links",
          "title": "浏览提示词合集",
          "items": [
            {
              "label": "所有提示词合集",
              "to": "/prompts"
            },
            {
              "label": "初音未来提示词",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "风景提示词",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "猫耳提示词",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "故障排查清单"
        },
        {
          "type": "list",
          "items": [
            "标签过多？超过30到40个标签后，末尾的标签效果会显著减弱",
            "标签冲突？例如同时出现 short hair 和 long hair",
            "模型风格不匹配？动漫模型使用标签，FLUX或Gemini使用自然语言句子",
            "是否对比了多张图像？由于AI生成具有随机性，请通过多次生成来评估提示词的效果"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "动漫AI绘画负面提示词指南 (SDXL & Illustrious)",
      "description": "详解AI绘画负面提示词的作用，提供适用于动漫、SDXL及Illustrious模型的最佳负面提示词列表，助你轻松修复手部崩坏、画质低劣及文字水印等问题。",
      "summaryTitle": "动漫、SDXL及Illustrious负面提示词大全",
      "summaryDescription": "直接复制即可使用的负面提示词列表，以及如何避免过度使用负面提示词的技巧。",
      "coverAlt": "AI生成的动漫风格插画，一位女性在明亮的画室中作画",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "负面提示词（Negative Prompt）用于告诉AI模型你不希望在画面中出现的内容。在Stable Diffusion模型中，AI会尽量避开你所填写的这些内容。它最常用于减少手部崩坏、画质低劣以及画面中多余的文字或水印。"
        },
        {
          "type": "compare",
          "title": "使用与不使用负面提示词的对比（相同提示词，相同seed）",
          "items": [
            {
              "image": "np-il-off",
              "label": "不使用负面提示词",
              "alt": "AI生成的樱花下女性插画，未使用负面提示词"
            },
            {
              "image": "np-il-on",
              "label": "使用负面提示词",
              "alt": "AI生成的樱花下女性插画，使用了负面提示词"
            }
          ],
          "caption": "使用基于Illustrious的模型（flanimeIllustriousXL），仅通过添加或移除负面提示词进行对比。"
        },
        {
          "type": "h2",
          "text": "可直接复制的基础负面提示词"
        },
        {
          "type": "code",
          "caption": "通用负面提示词",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "画质相关: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "人体结构: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "不想要的内容: text, signature, watermark, logo, username",
            "风格控制: 3d, realistic (当你想要动漫风格时) 或 anime (当你想要写实风格时)"
          ]
        },
        {
          "type": "h2",
          "text": "适用于Illustrious和Pony模型的负面提示词"
        },
        {
          "type": "p",
          "text": "某些模型系列有其专属的质量标签。基于Illustrious的模型通常在负面提示词中加入 worst aesthetic 和 displeasing，而基于Pony的模型则使用 score_6, score_5, score_4。请查看模型页面获取推荐组合。"
        },
        {
          "type": "code",
          "caption": "Illustrious风格示例",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "切勿过度使用"
        },
        {
          "type": "p",
          "text": "负面提示词并非越长越好。过多的标签可能会削弱你想要表现的元素，导致画面显得平淡。建议从上述基础列表开始，仅在出现特定问题时逐个添加对应的标签。"
        },
        {
          "type": "tip",
          "text": "许多模型作者会发布推荐的负面提示词。请查看模型说明或参考该模型生成的热门图片设置。"
        },
        {
          "type": "h2",
          "text": "负面提示词不适用的模型"
        },
        {
          "type": "p",
          "text": "如Gemini等通过自然语言指令控制的模型，可能没有负面提示词输入框，或者处理方式不同。在这种情况下，请将指令写在主提示词中，例如 \"no text\" 或 \"plain background\"。"
        },
        {
          "type": "h2",
          "text": "在生成器中选择负面标签"
        },
        {
          "type": "p",
          "text": "在Aipictors生成器中，负面提示词功能也提供了“从关键词选择”功能，标签按画质、人体结构、文字与Logo等进行了分类，并提供了“推荐组合”。"
        },
        {
          "type": "links",
          "title": "延伸阅读",
          "items": [
            {
              "label": "如何编写动漫AI绘画提示词",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Danbooru标签大全",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "如何选择AI绘画模型",
              "to": "/guides/choose-model"
            },
            {
              "label": "免费AI绘画生成器",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Stable Diffusion 动漫模型推荐：如何选择适合的 AI 绘画模型",
      "description": "如何选择 AI 绘画模型？本文对比了 SD1.5、SDXL、Illustrious、FLUX 和 Gemini 的区别，教你根据动漫、写实或风景需求选择最合适的模型。",
      "summaryTitle": "Stable Diffusion 动漫模型选择指南",
      "summaryDescription": "对比 SD1.5、SDXL、Illustrious、FLUX 和 Gemini，根据你的绘画需求选择最佳模型。",
      "coverAlt": "AI 生成的奇幻风景，夕阳下漂浮在空中的岛屿与瀑布",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "同样的提示词在不同模型上呈现的效果截然不同，因此选择模型实际上就是在选择画风。本指南以 Aipictors 图像生成器中可用的模型类型为例进行介绍。"
        },
        {
          "type": "h2",
          "text": "模型系列"
        },
        {
          "type": "list",
          "items": [
            "SD1.5：生成速度较快，模型种类极其丰富，涵盖从动漫到半写实风格，许多模型具有强烈的个人艺术特色。",
            "SDXL：生成图像尺寸更大，细节更丰富。Animagine XL 和基于 Illustrious 的热门动漫模型均属于此类，且对 Danbooru 风格的标签支持非常好。",
            "FLUX：擅长理解长句指令，并能在图像中绘制清晰的文字。",
            "Gemini (Nano Banana)：支持使用自然语言进行指令描述，且非常擅长根据参考图进行编辑。"
          ]
        },
        {
          "type": "p",
          "text": "提示词风格会随模型系列而改变。SD1.5 和 SDXL 更倾向于使用逗号分隔的英文标签，而 FLUX 和 Gemini 则更适合自然语言描述。切换模型时，请记得相应调整提示词。"
        },
        {
          "type": "compare",
          "title": "同一提示词在三种模型下的表现",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (动漫)",
              "alt": "使用动漫模型生成的咖啡馆女性咖啡杯插画"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (半写实)",
              "alt": "使用半写实模型生成的咖啡馆女性咖啡杯图像"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (写实)",
              "alt": "使用写实模型生成的咖啡馆女性咖啡杯图像"
            }
          ],
          "caption": "在咖啡馆里拿着咖啡杯的女性，使用相同的 seed 生成。质量标签遵循各模型的推荐，写实模型额外添加了 1woman, 30 years old 等标签。"
        },
        {
          "type": "h2",
          "text": "根据创作目标选择"
        },
        {
          "type": "list",
          "items": [
            "动漫角色与人物：SDXL 动漫模型（如 Animagine、基于 Illustrious 的模型）或 SD1.5 插画模型。",
            "写实、照片级人物：半写实或写实模型。光影和相机标签（如 natural light, 35mm photo）效果显著。",
            "背景与风景：专注于背景的模型或包含大量风景案例的模型。",
            "详细的句子指令或参考图：FLUX 或 Gemini。"
          ]
        },
        {
          "type": "h2",
          "text": "先查看示例图像"
        },
        {
          "type": "p",
          "text": "仅凭模型描述很难预知实际效果。Aipictors 会记录每张图像所使用的模型，你可以通过模型对比图像和常用提示词。尝试你喜欢的图像所使用的模型和提示词，是入门最快的方法。"
        },
        {
          "type": "links",
          "title": "各模型提示词合集",
          "items": [
            {
              "label": "所有模型",
              "to": "/prompts#models"
            },
            {
              "label": "animagine-xl-3.0 提示词",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "blue_pencil-v10 提示词",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "GeminiNanoBanana 提示词",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "费用与每日限制"
        },
        {
          "type": "p",
          "text": "Aipictors 生成器支持免费账户每日使用。每张图像的消耗取决于模型和图像尺寸，订阅会员可提高每日限额并解锁更多功能。详情请参阅方案页面。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "免费 AI 图像生成器",
              "to": "/generation"
            },
            {
              "label": "方案与权益",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "AI绘画角色一致性教程：如何保持角色形象不变",
      "description": "想让AI绘画中的角色保持一致？本教程教你如何通过固定角色提示词、描述发型、眼睛和服装，在不同场景下稳定生成同一个角色。",
      "summaryTitle": "AI绘画角色一致性技巧",
      "summaryDescription": "通过固定角色提示词，让AI在不同画面中保持相同的面部、发型和服装特征。",
      "coverAlt": "AI生成的动漫风格插画，一位留着银色波波头的女性穿着米色外套坐在雨天的咖啡馆窗边",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "无论是绘制知名角色还是原创角色（OC），最常见的问题就是每次生成的角色长相都不一样。通过调整提示词的写法，可以显著改善这一问题。"
        },
        {
          "type": "h2",
          "text": "不要仅依赖角色名称"
        },
        {
          "type": "p",
          "text": "有些模型仅凭角色名称（通常为英文）就能画出角色，但模型对角色的认知程度各不相同。因此，请务必描述其视觉特征：发型、发色、瞳色、服装和配饰。"
        },
        {
          "type": "code",
          "caption": "示例：添加视觉特征",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "按类别整理的发型、瞳色和服装标签",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "原创角色：固定角色提示词"
        },
        {
          "type": "list",
          "items": [
            "确定发型、发色、瞳色、体型和服装，并确保每次都使用相同的标签且保持顺序一致。",
            "将场景（地点、姿势、表情）放在提示词末尾，每次仅更改这部分内容。",
            "保持使用相同的模型，因为即使提示词完全相同，更换模型也会导致面部特征发生变化。",
            "当你生成满意的图片时，请保存其提示词和生成参数。"
          ]
        },
        {
          "type": "compare",
          "title": "固定角色标签，仅更改场景描述",
          "items": [
            {
              "image": "cp-library",
              "label": "在图书馆看书",
              "alt": "AI生成的动漫风格插画，一位留着银色波波头、穿着黑色高领毛衣的女性在图书馆看书"
            },
            {
              "image": "cp-rain",
              "label": "雨夜城市",
              "alt": "AI生成的动漫风格插画，一位留着银色波波头、穿着米色外套的女性在雨夜撑着透明雨伞"
            },
            {
              "image": "cp-sea",
              "label": "日落海边",
              "alt": "AI生成的动漫风格插画，一位留着银色波波头、穿着米色外套的女性站在日落的海边"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings 在这三张图中保持不变；仅末尾的场景标签发生了变化。模型和seed也保持一致。"
        },
        {
          "type": "code",
          "caption": "前8个标签描述角色且保持不变；仅最后2个（场景）发生了变化",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "在Aipictors生成器中，每张图片的设置都会保存在你的生成历史中。加载你喜欢的图片的设置，仅修改场景标签即可生成下一张图。"
        },
        {
          "type": "h2",
          "text": "同人创作礼仪"
        },
        {
          "type": "p",
          "text": "在绘制现有角色时，请查阅官方指南及发布平台的规则。在Aipictors上，添加角色名和作品名作为标签，有助于其他粉丝找到你的作品。"
        },
        {
          "type": "links",
          "title": "角色提示词合集",
          "items": [
            {
              "label": "角色与作品系列",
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
              "label": "原创角色",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "AI绘画提示词大全：Danbooru标签分类详解与咒语指南",
      "description": "这份AI绘画提示词指南按类别整理了Danbooru标签，涵盖画质、发型、眼睛、表情、姿势、服装、背景、光影、构图及负面提示词，助你精准生成高质量动漫图像。",
      "summaryTitle": "AI绘画提示词大全：Danbooru标签分类指南",
      "summaryDescription": "涵盖发型、眼睛、服装、姿势、背景、光影及负面提示词，适用于各类动漫AI模型。",
      "coverAlt": "AI生成的动漫插画，描绘了一名女子在夜晚的桌前，桌上铺满了笔记本和彩色便签。",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru标签是用于标注动漫插画的简短英文词汇。大多数动漫图像模型（如SD1.5动漫模型、SDXL、Illustrious、NoobAI以及基于Pony的模型）都是基于这些标签进行训练的，因此使用Danbooru标签编写提示词是获得预期效果最可靠的方法。本指南按类别整理了这些标签，并与Aipictors图像生成器中“从关键词选择”功能的标签保持一致。"
        },
        {
          "type": "h2",
          "text": "Danbooru标签在提示词中的工作原理"
        },
        {
          "type": "list",
          "items": [
            "使用小写英文。空格和下划线效果相同：long hair和long_hair是同一个标签。",
            "标签之间用逗号分隔。",
            "推荐的标签顺序：角色数量（1girl）→ 外貌 → 表情与姿势 → 场景 → 光影与构图。",
            "像spring (season) 或 watercolor (medium) 这样带有括号的标签，用于区分多义词。由于括号在许多工具中也代表权重，有些人会使用转义符，如 spring \\(season\\)。",
            "靠前的标签权重通常更高，因此请将最重要的标签放在前面。"
          ]
        },
        {
          "type": "code",
          "caption": "示例：樱花下的少女",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "画质标签"
        },
        {
          "type": "p",
          "text": "通常放在提示词的最开头。对于基于Illustrious的模型，通常推荐使用 amazing quality, very aesthetic 和 newest；而 score_9, score_8_up 和 source_anime 则属于基于Pony的模型。"
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "人物与角色数量标签"
        },
        {
          "type": "p",
          "text": "首先确定画面中有谁。将 1girl 与 solo 组合使用，能大幅提高生成单人图像的概率；no humans 则是纯风景标签。"
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "发型标签"
        },
        {
          "type": "p",
          "text": "将长度（long hair）、扎发方式（ponytail, twintails）和刘海（blunt bangs）作为独立的标签分别描述。动漫模型对这些简短标签的响应远好于长句子。"
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "仅改变发型标签",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "AI生成的动漫插画，描绘了一名扎着马尾辫的女子"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "AI生成的动漫插画，描绘了一名留着黑色波波头的女子"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "AI生成的动漫插画，描绘了一名留着单侧麻花辫的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "发色标签"
        },
        {
          "type": "p",
          "text": "颜色名称 + hair。若要表达多种颜色，可使用 multicolored hair, two-tone hair 或 gradient hair；colored inner hair 可添加内层挑染颜色。"
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "眼睛标签"
        },
        {
          "type": "p",
          "text": "颜色名称 + eyes。有些标签源自日语，例如 tsurime（吊眼）、tareme（垂眼）和 jitome（半睁眼/死鱼眼）。"
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "表情与视线标签"
        },
        {
          "type": "p",
          "text": "将面部表情（smile, blush, pout）与角色视线（looking at viewer, looking back）组合使用。"
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "姿势与动作标签"
        },
        {
          "type": "p",
          "text": "身体姿态（standing, sitting）、手势（v, hand on hip）和手持物品（holding umbrella, holding sword）均为独立标签。"
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "服装与穿搭标签"
        },
        {
          "type": "p",
          "text": "直接使用服装名称：school uniform, serafuku（水手服）, kimono, maid。必要时在前面加上颜色，例如 white shirt。"
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "仅改变服装标签",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "AI生成的动漫插画，描绘了一名穿着连帽衫的女子"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "AI生成的动漫插画，描绘了一名穿着和服的女子"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "AI生成的动漫插画，描绘了一名穿着商务西装的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "配饰标签"
        },
        {
          "type": "p",
          "text": "发饰、帽子、眼镜、翅膀和光环：这些小细节能让角色更具辨识度。"
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "背景与地点标签"
        },
        {
          "type": "p",
          "text": "simple background 和 white background 适合角色设定图；outdoors, scenery 以及特定地点（classroom, cafe, shrine）能为画面赋予环境感。"
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "天气、时间与季节标签"
        },
        {
          "type": "p",
          "text": "时间（sunset, night）、天空（blue sky, starry sky）和季节元素（cherry blossoms, autumn leaves）对画面氛围的影响最为显著。"
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "光影与色彩标签"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field 以及色彩标签（如 pastel colors 或 vibrant colors）可控制整体视觉效果。"
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "仅改变光影与天气标签",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "AI生成的动漫插画，描绘了一名在夕阳逆光下的女子"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "AI生成的动漫插画，描绘了一名在霓虹闪烁的城市夜晚中的女子"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "AI生成的动漫插画，描绘了一名在阴天雨中的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "构图与镜头标签"
        },
        {
          "type": "p",
          "text": "取景（portrait, upper body, cowboy shot, full body）和镜头角度（from above, from below, from side, dutch angle）。"
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "艺术风格标签"
        },
        {
          "type": "p",
          "text": "渲染与媒介：anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)。"
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "负面提示词"
        },
        {
          "type": "p",
          "text": "不想要的元素也应以标签形式写入负面提示词中。无需全部使用：先从画质标签开始，仅在出现问题时再添加身体或文字相关的负面标签。"
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "在生成器中直接选择标签，无需手动输入"
        },
        {
          "type": "p",
          "text": "在Aipictors生成器中，提示词框旁的“从关键词选择”按钮会打开一个包含479个Danbooru风格标签的面板，并按类别分类。你可以搜索、点击添加标签，并使用“推荐组合”或“最近使用”的标签。负面提示词也使用相同的面板。拥有账号即可每天免费生成图像。"
        },
        {
          "type": "links",
          "title": "尝试这些标签",
          "items": [
            {
              "label": "生成示例提示词",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "免费AI绘画生成器",
              "to": "/generation"
            },
            {
              "label": "如何编写动漫AI提示词",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "负面提示词",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "提示词合集",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Aipictors AI绘画教程：从免费生成到作品发布全流程",
      "description": "本指南详细介绍如何在Aipictors使用免费AI绘画生成器创作图片，并分享提示词与生成信息，让更多人发现并学习你的作品。",
      "summaryTitle": "Aipictors AI绘画：生成与发布指南",
      "summaryDescription": "学习如何使用Aipictors免费生成器创作图片，并发布带有提示词的作品。",
      "coverAlt": "AI生成的温馨书桌场景，笔记本电脑屏幕显示彩色动漫图片，配有绘图板和绿植，晨光洒入",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors是一个集AI绘画生成与作品分享于一体的平台。本指南将带你了解从创作图片到发布作品的完整流程。"
        },
        {
          "type": "h2",
          "text": "1. 创建账号"
        },
        {
          "type": "p",
          "text": "注册完全免费。你可以使用电子邮箱或社交账号进行注册。登录后即可开始生成图片，并进行点赞、评论以及关注其他创作者。"
        },
        {
          "type": "h2",
          "text": "2. 使用生成器创作图片"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "打开生成器页面 (www.aipictors.com/generation)",
            "选择你想要使用的模型",
            "输入提示词和负面提示词",
            "调整图片尺寸及其他设置，然后点击生成",
            "所有生成的图片都会保存在生成历史中，从中挑选你满意的作品"
          ]
        },
        {
          "type": "tip",
          "text": "分享生成信息的作品会在详情页显示提示词，方便他人学习。在提示词合集页面，点击用这个生成，即可将该提示词自动填入生成器。"
        },
        {
          "type": "h2",
          "text": "3. 发布作品"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "打开图片发布页面，使用从生成记录中选择功能来选取你的图片（也可以直接从设备上传图片）",
            "填写作品标题和描述",
            "选择年龄限制（全年龄、R15、R18等）",
            "添加标签（最多10个；系统提供自动标签建议）",
            "选择是否公开生成信息（提示词和设置参数）",
            "立即发布或设置预约发布"
          ]
        },
        {
          "type": "p",
          "text": "当你分享生成信息时，提示词和模型名称会显示在作品页面，帮助其他用户。分享的提示词也可能会被收录进提示词合集。"
        },
        {
          "type": "h2",
          "text": "4. 提升作品曝光度"
        },
        {
          "type": "list",
          "items": [
            "添加角色名、作品系列以及画面内容（如cat ears、scenery等）作为标签",
            "参与今日主题和各类活动",
            "尝试使用AI评分功能，获取对你作品的评价和分数"
          ]
        },
        {
          "type": "links",
          "title": "阅读下一篇",
          "items": [
            {
              "label": "如何编写动漫AI绘画提示词",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "关于图像生成器",
              "to": "/generation/about"
            },
            {
              "label": "报告问题",
              "to": "/help"
            },
            {
              "label": "今日主题",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "AI绘画避坑指南：如何去除画面中的Logo、红十字及多余标记",
      "description": "在Aipictors发布AI绘画作品前，请务必检查画面中是否包含Logo、红十字或乱码等不当元素。本文将教你如何通过提示词和负面提示词规避这些问题，确保作品合规且美观。",
      "summaryTitle": "AI绘画避坑指南",
      "summaryDescription": "教你如何规避AI绘画中常见的Logo、红十字及多余标记，让你的作品更专业。",
      "coverAlt": "AI生成的温馨画廊插画，墙上挂着色彩斑斓的画作，灯光温暖舒适",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI绘画有时会生成一些意料之外的内容。虽然大部分情况无关紧要，但了解一些注意事项能让你的作品更受欢迎，也能为观众提供更好的浏览体验。"
        },
        {
          "type": "h2",
          "text": "容易出现的违规或多余元素"
        },
        {
          "type": "list",
          "items": [
            "红十字标志（白底红十字）：其使用受法律限制。常出现在急救箱或护士服上，建议改用绿十字或爱心符号更安全。",
            "真实企业或品牌的Logo：衣服、招牌或罐装饮料上容易出现类似Logo的标记。",
            "乱码文字、签名和水印：这些元素会干扰画面，有时甚至会被误认为是盗用他人作品。",
            "过于写实的人脸：生成酷似真人的图像可能会引起当事人的不适。"
          ]
        },
        {
          "type": "h2",
          "text": "如何在生成时规避这些问题"
        },
        {
          "type": "list",
          "items": [
            "将 logo, text, watermark, signature, red cross 加入负面提示词，可以有效降低它们出现的概率。",
            "若需要急救或医院场景，请在提示词中明确指定使用 green cross 或 heart symbol。",
            "如果画面中仍出现了多余元素，建议重新生成或更换 seed。"
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "负面提示词示例"
        },
        {
          "type": "h2",
          "text": "发布作品前的检查清单"
        },
        {
          "type": "list",
          "items": [
            "放大图片，仔细检查边缘和背景，确认是否有不想要的杂物。",
            "根据内容选择合适的年龄限制（all ages, R15, R18 等）。"
          ]
        },
        {
          "type": "tip",
          "text": "如果不确定是否合规，请阅读平台指南。如果发现违规作品，请通过作品页面菜单中的 报告问题 功能通知运营团队。"
        },
        {
          "type": "links",
          "title": "延伸阅读",
          "items": [
            {
              "label": "负面提示词",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "指南",
              "to": "/guideline"
            },
            {
              "label": "从生成到发布",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
