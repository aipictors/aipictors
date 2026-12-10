import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の zh-Hant の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_ZH_HANT: GuideLocaleText = {
  "index": {
    "title": "AI 繪圖指南：動漫提示詞、Danbooru 標籤與模型推薦",
    "heading": "AI 繪圖指南",
    "description": "提供免費的 AI 繪圖教學指南，涵蓋如何撰寫提示詞與負面提示詞、分類整理 Danbooru 標籤、Stable Diffusion 模型推薦，以及如何保持角色一致性與在 Aipictors 發布作品的技巧。"
  },
  "articles": {
    "features": {
      "title": "Aipictors 功能與收費介紹：免費 AI 繪圖生成器",
      "description": "Aipictors 完整介紹：每日 10 張免費 AI 繪圖、擁有 8,000+ 姿勢的 3D 姿勢工作室、LoRA 訓練與分享、AI 影片生成及創作者社群。一次掌握所有功能與方案價格。",
      "summaryTitle": "Aipictors 功能與收費介紹",
      "summaryDescription": "免費 AI 繪圖、3D 姿勢工作室、LoRA 訓練、AI 影片生成、社群互動及各方案價格說明",
      "coverAlt": "AI 生成的插圖，顯示一名女性在書桌前工作，螢幕上展示著藝術作品，旁邊有木製人偶和繪圖板",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors 是一個可以透過 AI 製作圖片與影片並發布作品的平台。它直接在瀏覽器中運行，無需安裝任何軟體，也不需要強大的電腦。本指南將透過截圖介紹您現在就能使用的功能，並在最後說明各方案的價格。"
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Aipictors 吉祥物皮克塔醬的四格漫畫：每天最多 10 張免費圖片、豐富的模型和 LoRA、具備 AI 構圖的 3D 工作室，以及可選的 8,014 種姿勢",
          "caption": "皮克塔醬的四格漫畫 特別篇 1：在 Aipictors 創作（姿勢數量截至 2026 年 12 月）"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "皮克塔醬的四格漫畫：訓練並分享 LoRA、帶聲音的 AI 影片、超過 70 萬件作品，以及支援留言自動翻譯的 16 種語言",
          "caption": "皮克塔醬的四格漫畫 特別篇 2：在 Aipictors 不斷拓展"
        },
        {
          "type": "h2",
          "text": "AI 繪圖生成器：每日 10 張免費額度"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Aipictors 生成器：只需在單一文字框中描述畫面並按下 Generate 即可",
          "title": "每日 10 張免費生成，手機也能用",
          "badge": "Free",
          "text": "登入後，您每天最多可免費生成 10 張圖片。您可以從簡單的句子描述開始，在手機瀏覽器上的操作體驗也完全相同。",
          "to": "/generation",
          "linkLabel": "開啟生成器"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "生成器中的模型選擇：包含插畫、半寫實、寫實與背景模型，並附有風格範例",
          "title": "豐富的模型選擇，支援 LoRA 與 ControlNet",
          "badge": "Free",
          "text": "您可以從多種模型中進行選擇，從動漫風格到寫實風格應有盡有，包括 SDXL、Illustrious、Pony、SD1.5 以及較新的 Z-Image Turbo。您可以加入 LoRA 來指定風格或角色，或使用 ControlNet 根據姿勢或線稿進行生成。LoRA 清單只會顯示與您所選模型相容的項目，確保您不會選到無效的 LoRA。",
          "to": "/models",
          "linkLabel": "瀏覽模型"
        },
        {
          "type": "h2",
          "text": "設定構圖並製作您專屬的模型"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D 工作室：將繪圖人偶放置在教室場景中，並透過移動與旋轉控制項進行調整",
          "title": "從 3D 構圖進行生成",
          "text": "放置繪圖人偶，設定姿勢與攝影機角度，並將該構圖轉化為圖片。您還可以添加場景與道具，設定出難以用文字描述的精確位置與角度。",
          "to": "/generation/studio",
          "linkLabel": "開啟 3D 工作室"
        },
        {
          "type": "list",
          "items": [
            "AI Composition（2026 年 12 月新功能）：只需用一句話描述場景，AI 就會自動為您配置人物、姿勢、家具、道具、背景與攝影機角度。所有內容在生成後皆可編輯。每次使用消耗 3 枚硬幣，每日使用上限隨方案等級提升。",
            "擁有 12 個類別共 8,014 種姿勢的姿勢庫，以及 900 個可逐幀調整以選取姿勢的動作片段（截至 2026 年 12 月）。",
            "724 種可放置在場景中的道具與場景組件，從教室課桌、辦公椅、床鋪到雨傘、櫻花樹、自動販賣機、腳踏車與動物應有盡有（截至 2026 年 12 月）。",
            "支援 Hip IK、52 種手部形狀、姿勢複製與鏡像，以及用於描繪姿勢的參考圖片板。"
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D 工作室中擺好姿勢的繪圖人偶，用於瀏覽姿勢參考庫",
          "title": "免費姿勢參考庫",
          "badge": "Free",
          "text": "無需登入即可按類別瀏覽全部 8,014 種姿勢，或透過關鍵字搜尋。將任何姿勢開啟於 3D 工作室中以用於生成，或作為繪圖參考。",
          "to": "/generation/poses",
          "linkLabel": "瀏覽姿勢"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "LoRA 訓練頁面：展示如何從少量圖片製作角色 LoRA 的示意圖",
          "title": "訓練您自己的 LoRA",
          "badge": "Lite and up",
          "text": "使用您自己的藝術作品或原創角色圖片來建立 LoRA，並立即用於生成。各方案每月包含 1 至 2 次免費訓練；超過後每次訓練需消耗 450 枚硬幣。",
          "to": "/models/train",
          "linkLabel": "關於 LoRA 訓練"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "模型上傳頁面：包含上傳規則與 Add from URL 按鈕",
          "title": "上傳並分享 LoRA 與 Checkpoint 模型",
          "text": "上傳您製作的模型，或允許重新發布的模型，讓所有人都能在 Aipictors 生成器中使用。Civitai 上的模型只需貼上頁面網址即可匯入。系統會自動偵測檔案的基礎模型（如 SDXL、Illustrious、Pony、SD1.5、Z-Image 等），因此 Z-Image LoRA 可以直接用於 Z-Image Turbo。",
          "to": "/models/upload",
          "linkLabel": "上傳模型"
        },
        {
          "type": "h2",
          "text": "生成器中的實用工具"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "從關鍵字選擇對話框，提供現成的組合與類別，如髮型與表情",
          "title": "選擇關鍵字、從圖片生成、移除背景",
          "text": "無需從零開始撰寫提示詞：透過點選髮型與表情等關鍵字（Danbooru 標籤）來建立提示詞。您還可以移除生成圖片的背景，將其作為去背素材使用。",
          "to": "/generation",
          "linkLabel": "開啟生成器"
        },
        {
          "type": "list",
          "items": [
            "圖生圖 (img2img) 與局部重繪功能：Lite and up",
            "即時生成功能，隨著您的繪圖同步更新圖片",
            "預約批次生成與加速模式（縮短等待時間）：Standard and up"
          ]
        },
        {
          "type": "h2",
          "text": "AI 影片生成器"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "AI 影片生成頁面，列出圖生影片、文生影片、5/10/15 秒長度選項等",
          "title": "製作帶有聲音的影片（從圖片或文字生成）",
          "text": "將您生成的圖片或發布的作品製作成動畫，或僅透過文字製作影片。影片長度可選 5、10 或 15 秒，支援 720p 或 1080p 解析度，並包含聲音。各方案每月皆提供免費額度。",
          "to": "/video-generation",
          "linkLabel": "開啟影片生成"
        },
        {
          "type": "h2",
          "text": "發布您的作品並與大家交流"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "排行榜頁面，顯示每日排名前三名並附有皇冠標記",
          "title": "超過 70 萬件作品與活躍社群",
          "badge": "Free",
          "text": "已有超過 70 萬件作品發布。您可以參考任何喜歡作品的提示詞與設定來進行生成，並透過每日主題、排行榜與活動讓更多人看見您的作品。",
          "to": "/rankings",
          "linkLabel": "查看排行榜"
        },
        {
          "type": "list",
          "items": [
            "付費委託：向您喜愛的創作者委託作品",
            "支援硬幣：用硬幣為您喜愛的創作者加油",
            "自動評論翻譯：使用您自己的語言與世界各地的人交流",
            "iOS 與 Android 應用程式，方便瀏覽與發布作品"
          ]
        },
        {
          "type": "h2",
          "text": "價格方案"
        },
        {
          "type": "p",
          "text": "上述大部分功能皆可免費使用。付費方案 (Aipictors+) 提供您更高的生成次數與每日額度，並增加圖生圖、LoRA 訓練、無廣告等功能。您可以隨時取消訂閱。"
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "繼續閱讀",
          "items": [
            {
              "label": "詳細比較各方案",
              "to": "/plus"
            },
            {
              "label": "從生成到在 Aipictors 發布作品",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "如何撰寫動漫 AI 繪圖提示詞",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "AI 繪圖提示詞教學：Stable Diffusion 咒語撰寫基礎與範例",
      "description": "學習如何撰寫 AI 繪圖提示詞（Prompt）。本指南涵蓋標籤順序、權重設定 (tag:1.2)、畫質標籤、負面提示詞及實用範例，助你精準掌握 Stable Diffusion 創作。",
      "summaryTitle": "AI 繪圖提示詞撰寫指南",
      "summaryDescription": "掌握標籤順序、權重設定、畫質標籤與負面提示詞，提升 Stable Diffusion 創作效率。",
      "coverAlt": "由 AI 生成的動漫風格插畫，一位留著棕色長髮的女性在春日櫻花樹下",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "提示詞（Prompt）是告訴 AI 模型要繪製什麼內容的文字。即使使用同一個模型，不同的提示詞也會產生截然不同的結果。本指南將說明 Stable Diffusion 動漫模型（如 SD1.5、SDXL、Illustrious 等）的提示詞撰寫基礎，幫助你更快速地生成心目中的理想圖像。"
        },
        {
          "type": "h2",
          "text": "基本公式：主體、細節、場景、風格"
        },
        {
          "type": "p",
          "text": "動漫模型最適合使用以逗號分隔的英文短標籤。建議依照以下順序思考：繪製對象（人物、動物或風景）、外觀特徵（髮型、服裝、表情與姿勢）、場景（地點、時間與天氣）以及整體視覺風格（光影、色調與鏡頭角度）。"
        },
        {
          "type": "code",
          "caption": "範例：櫻花樹下的少女",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "主體：1girl, cat, scenery",
            "外觀：long hair, blue eyes, white dress",
            "表情與姿勢：smile, looking at viewer, sitting",
            "場景：cherry blossoms, night sky, cafe",
            "視覺風格：soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "相同模型、相同 seed，不同的提示詞",
          "items": [
            {
              "image": "pb-short",
              "label": "僅使用簡短提示詞 (1girl, smile)",
              "alt": "使用簡短提示詞生成的動漫風格插畫：一位留著黑色長髮、身穿深色連身裙的女性"
            },
            {
              "image": "pb-full",
              "label": "依照公式撰寫的提示詞",
              "alt": "依照公式生成的動漫風格插畫：一位留著棕色長髮、穿著針織衫並在櫻花下微笑的女性"
            }
          ],
          "caption": "若提示詞過於簡短，模型會自動決定地點、服裝與光影。依照順序完整撰寫提示詞，能讓結果更貼近你的想像。"
        },
        {
          "type": "p",
          "text": "許多動漫模型是透過標註了插畫網站標籤（Danbooru tags）的圖像進行訓練，因此短標籤通常比長句子效果更好。不過，像是 FLUX 或 Gemini 等模型則偏好自然語言，請務必參考模型說明。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Danbooru 標籤分類列表",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "標籤順序與權重"
        },
        {
          "type": "p",
          "text": "提示詞開頭的標籤影響力較強，因此請將最重要的內容放在最前面。在 Stable Diffusion 中，你可以使用括號與數字來加強標籤權重，例如 (tag:1.2)。1.0 為預設值，1.1 到 1.3 是合適的範圍；數值過高往往會導致圖像崩壞。"
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "權重語法可能因工具而異。如果調整權重後效果不明顯，請嘗試移除括號，改將該標籤移至提示詞的最前方。"
        },
        {
          "type": "h2",
          "text": "畫質標籤與風格"
        },
        {
          "type": "p",
          "text": "masterpiece、best quality、highly detailed 等畫質標籤通常放在提示詞開頭。每個模型系列都有推薦的標籤組合。例如 Animagine XL 建議使用 masterpiece, best quality, very aesthetic, absurdres。查看模型下載頁面或參考該模型熱門作品的提示詞，是找到合適標籤最快的方法。"
        },
        {
          "type": "compare",
          "title": "有無畫質標籤的差異（Animagine XL 4.0）",
          "items": [
            {
              "image": "pb-noquality",
              "label": "無畫質標籤",
              "alt": "未添加畫質標籤生成的櫻花樹下女性插畫"
            },
            {
              "image": "pb-full",
              "label": "添加 masterpiece, high score 等標籤於開頭",
              "alt": "添加畫質標籤後生成的櫻花樹下女性插畫"
            }
          ],
          "caption": "相同 seed；僅改變畫質標籤（提示詞開頭與負面提示詞）。模型推薦的標籤通常能讓線條與色彩更乾淨。"
        },
        {
          "type": "h2",
          "text": "務必搭配負面提示詞（Negative Prompt）"
        },
        {
          "type": "p",
          "text": "負面提示詞用於列出你不希望出現的內容，例如手部崩壞、文字或低畫質。常見標籤包括 worst quality, low quality, bad hands, text, watermark。詳細列表請參考負面提示詞指南。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "動漫與 SDXL 的負面提示詞",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "參考熱門作品的提示詞"
        },
        {
          "type": "p",
          "text": "在 Aipictors 上，若創作者公開了生成資訊，你可以直接查看該作品的提示詞。提示詞合集頁面整理了熱門作品中出現頻率最高的標籤，可依角色、標籤或模型分類。試著複製你喜歡的提示詞，並逐一替換標籤來觀察變化。"
        },
        {
          "type": "links",
          "title": "瀏覽提示詞合集",
          "items": [
            {
              "label": "所有提示詞合集",
              "to": "/prompts"
            },
            {
              "label": "初音未來提示詞",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "風景提示詞",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "貓耳提示詞",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "疑難排解清單"
        },
        {
          "type": "list",
          "items": [
            "標籤太多？超過 30 到 40 個標籤後，後面的標籤影響力會大幅下降。",
            "標籤衝突？例如同時出現 short hair 和 long hair。",
            "模型風格是否正確？動漫模型適用標籤，FLUX 或 Gemini 則適用自然句子。",
            "是否有比較多張圖片？由於 AI 生成具有隨機性，請多生成幾次以評估提示詞的效果。"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "動漫 AI 繪圖負面提示詞指南 (SDXL 與 Illustrious)",
      "description": "深入了解負面提示詞的作用，並獲取適用於動漫、SDXL 與 Illustrious 模型的最佳負面提示詞清單，輕鬆解決手指崩壞、畫質低落與文字浮水印問題。",
      "summaryTitle": "動漫、SDXL 與 Illustrious 負面提示詞指南",
      "summaryDescription": "提供可直接複製的負面提示詞清單，並教你如何避免過度使用，讓 AI 繪圖效果更精準。",
      "coverAlt": "由 AI 生成的動漫風格插畫，描繪一名女性在明亮的畫室中作畫",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "負面提示詞（Negative Prompt）是用來告訴 AI 模型你不希望出現在畫面中的元素。在 Stable Diffusion 模型中，系統會盡量避免生成你在負面提示詞中輸入的內容。它最常用於減少手指崩壞、畫質低落以及畫面中出現多餘文字或浮水印的情況。"
        },
        {
          "type": "compare",
          "title": "使用與不使用負面提示詞的差異（相同提示詞與相同 seed）",
          "items": [
            {
              "image": "np-il-off",
              "label": "無負面提示詞",
              "alt": "由 AI 生成的櫻花下女性插畫，未使用負面提示詞"
            },
            {
              "image": "np-il-on",
              "label": "使用負面提示詞",
              "alt": "由 AI 生成的櫻花下女性插畫，使用了負面提示詞"
            }
          ],
          "caption": "使用 Illustrious 模型 (flanimeIllustriousXL)，僅調整負面提示詞的有無。"
        },
        {
          "type": "h2",
          "text": "你可以直接複製的基礎負面提示詞"
        },
        {
          "type": "code",
          "caption": "通用型負面提示詞",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "畫質相關: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "人體結構: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "不想要的元素: text, signature, watermark, logo, username",
            "風格控制: 3d, realistic (當你想要動漫風格時) 或 anime (當你想要寫實風格時)"
          ]
        },
        {
          "type": "h2",
          "text": "適用於 Illustrious 與 Pony 模型的負面提示詞"
        },
        {
          "type": "p",
          "text": "某些模型系列有其專屬的品質標籤。基於 Illustrious 的模型通常在負面提示詞中加入 worst aesthetic 與 displeasing，而基於 Pony 的模型則使用 score_6, score_5, score_4。請務必查看模型頁面的推薦組合。"
        },
        {
          "type": "code",
          "caption": "Illustrious 風格範例",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "切勿過度使用"
        },
        {
          "type": "p",
          "text": "負面提示詞並非越長越好。過多的標籤可能會削弱你真正想要的元素，導致畫面顯得扁平。建議從上述基礎清單開始，僅在出現特定問題時再逐一添加標籤。"
        },
        {
          "type": "tip",
          "text": "許多模型創作者會發布推薦的負面提示詞。請查看模型說明，或參考該模型熱門作品的生成設定。"
        },
        {
          "type": "h2",
          "text": "不適用負面提示詞的模型"
        },
        {
          "type": "p",
          "text": "如 Gemini 等使用自然語言指令的模型，可能沒有負面提示詞欄位，或處理方式不同。在這種情況下，請將要求寫在主要提示詞中，例如 \"no text\" 或 \"plain background\"。"
        },
        {
          "type": "h2",
          "text": "在生成器中選擇負面標籤"
        },
        {
          "type": "p",
          "text": "在 Aipictors 的生成器中，負面提示詞欄位也提供了「從關鍵字選擇」功能，將標籤分為低畫質、人體結構、文字與標誌等類別，並提供「推薦組合」。"
        },
        {
          "type": "links",
          "title": "延伸閱讀",
          "items": [
            {
              "label": "如何撰寫動漫 AI 繪圖提示詞",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Danbooru 標籤列表",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "如何挑選適合的模型",
              "to": "/guides/choose-model"
            },
            {
              "label": "免費 AI 繪圖生成器",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Stable Diffusion 模型推薦：如何挑選適合的 AI 繪圖模型？",
      "description": "想製作高品質 AI 繪圖卻不知如何挑選模型？本篇介紹 SD1.5、SDXL、Illustrious、FLUX 與 Gemini 的差異，教你根據動漫、寫實或風景需求選擇最佳模型。",
      "summaryTitle": "Stable Diffusion 模型推薦與選擇指南",
      "summaryDescription": "比較 SD1.5、SDXL、Illustrious、FLUX 與 Gemini，根據你想繪製的風格選擇最合適的 AI 模型。",
      "coverAlt": "由 AI 生成的奇幻風景，描繪了日落時分瀑布環繞的浮空島城市",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "同樣的提示詞在不同模型下呈現的效果截然不同，因此選擇模型其實就是在選擇畫風。本指南以 Aipictors 生成器中提供的模型類型作為範例。"
        },
        {
          "type": "h2",
          "text": "模型系列"
        },
        {
          "type": "list",
          "items": [
            "SD1.5：運算負擔較輕，擁有極其豐富的模型選擇，從動漫到半寫實風格應有盡有，許多模型具有強烈的個人特色。",
            "SDXL：生成解析度更高，細節更精緻。熱門的動漫模型如 Animagine XL 和基於 Illustrious 的模型皆屬於此類，且對 Danbooru 風格的標籤支援度極佳。",
            "FLUX：擅長理解長句指令，並且能精準地在畫面中繪製出可讀的文字。",
            "Gemini (Nano Banana)：可以使用自然語言下指令，且非常擅長根據參考圖片進行編輯。"
          ]
        },
        {
          "type": "p",
          "text": "提示詞風格會隨模型系列而異。SD1.5 和 SDXL 偏好以逗號分隔的英文標籤，而 FLUX 和 Gemini 則偏好自然語句。切換模型時，請記得調整你的提示詞。"
        },
        {
          "type": "compare",
          "title": "同一提示詞在三種模型下的表現",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (動漫)",
              "alt": "由 AI 生成的動漫風格插畫，描繪一位在咖啡廳手持咖啡杯的女性，使用動漫模型製作"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (半寫實)",
              "alt": "由 AI 生成的半寫實風格圖像，描繪一位在咖啡廳手持咖啡杯的女性"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (寫實)",
              "alt": "由 AI 生成的寫實風格圖像，描繪一位在咖啡廳手持咖啡杯的女性"
            }
          ],
          "caption": "在咖啡廳手持咖啡杯的女性，使用相同的 seed 生成。品質標籤會根據各模型的建議進行調整，寫實模型則會額外加入 1woman, 30 years old 等標籤。"
        },
        {
          "type": "h2",
          "text": "根據繪圖需求進行選擇"
        },
        {
          "type": "list",
          "items": [
            "動漫少女與角色：建議使用 SDXL 動漫模型（如 Animagine、基於 Illustrious 的模型）或 SD1.5 插畫模型。",
            "寫實、照片級人物：建議使用半寫實或寫實模型。加入光影與相機標籤（如 natural light, 35mm photo）效果更佳。",
            "背景與風景：建議使用專注於背景的模型，或擁有大量風景範例的模型。",
            "詳細的語句指令或參考圖片：建議使用 FLUX 或 Gemini。"
          ]
        },
        {
          "type": "h2",
          "text": "先參考範例圖片"
        },
        {
          "type": "p",
          "text": "單看模型描述很難想像實際效果。Aipictors 會記錄每張圖片使用的模型，你可以藉此比較不同模型生成的圖片與常用的提示詞。嘗試你喜歡的圖片所使用的模型與提示詞，是入門最快的方法。"
        },
        {
          "type": "links",
          "title": "各模型提示詞集",
          "items": [
            {
              "label": "所有模型",
              "to": "/prompts#models"
            },
            {
              "label": "animagine-xl-3.0 提示詞",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "blue_pencil-v10 提示詞",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "GeminiNanoBanana 提示詞",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "費用與每日限制"
        },
        {
          "type": "p",
          "text": "Aipictors 生成器提供免費帳號，每天皆可使用。每張圖片的消耗量取決於模型與圖片尺寸，訂閱方案可提升每日額度並解鎖更多功能。詳情請參閱方案頁面。"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "免費 AI 繪圖生成器",
              "to": "/generation"
            },
            {
              "label": "方案與權益",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "AI 繪圖角色一致性教學：如何讓 AI 角色保持外貌不變",
      "description": "想在 AI 繪圖中保持角色一致性嗎？本篇教學教你如何撰寫穩定的提示詞，透過固定髮型、眼睛與服裝標籤，讓你的原創角色在不同場景下維持相同外貌。",
      "summaryTitle": "AI 繪圖角色一致性技巧",
      "summaryDescription": "透過固定提示詞與標籤順序，讓 AI 繪圖中的角色在不同場景下保持外貌一致。",
      "coverAlt": "由 AI 生成的動漫風格插圖，一位留著銀色鮑伯頭、穿著米色大衣的女性坐在雨中的咖啡廳窗邊",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "無論是繪製喜愛的角色還是原創角色（OC），最常見的問題就是每次生成的角色長相都不一樣。只要稍微調整提示詞的寫法，就能大幅改善這個問題。"
        },
        {
          "type": "h2",
          "text": "不要只依賴角色名稱"
        },
        {
          "type": "p",
          "text": "有些模型僅靠角色名稱（通常為英文）就能畫出該角色，但模型對角色的認知程度不一，因此建議同時描述視覺特徵：髮型、髮色、瞳色、服裝與配件。"
        },
        {
          "type": "code",
          "caption": "範例：加入視覺特徵",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "按類別分類的髮型、瞳色與服裝標籤",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "原創角色：固定角色提示詞"
        },
        {
          "type": "list",
          "items": [
            "決定好髮型、髮色、瞳色、體型與服裝，並在每次生成時使用相同的標籤與順序",
            "將場景（地點、姿勢、表情）放在提示詞末尾，每次僅更換這部分",
            "保持使用相同的模型，因為即使提示詞相同，更換模型也會導致臉部特徵改變",
            "當你生成出滿意的圖片時，請務必儲存該圖片的提示詞與設定"
          ]
        },
        {
          "type": "compare",
          "title": "固定角色標籤，僅變更場景",
          "items": [
            {
              "image": "cp-library",
              "label": "在圖書館閱讀",
              "alt": "由 AI 生成的動漫風格插圖，一位留著銀色鮑伯頭、穿著黑色高領毛衣的女性在圖書館閱讀書籍"
            },
            {
              "image": "cp-rain",
              "label": "城市雨夜",
              "alt": "由 AI 生成的動漫風格插圖，一位留著銀色鮑伯頭、穿著米色大衣的女性在雨夜中撐著透明雨傘"
            },
            {
              "image": "cp-sea",
              "label": "日落海邊",
              "alt": "由 AI 生成的動漫風格插圖，一位留著銀色鮑伯頭、穿著米色大衣的女性站在日落的海邊"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings 在這三張圖中保持不變；僅有末尾的場景標籤會更換。模型與 seed 也保持一致。"
        },
        {
          "type": "code",
          "caption": "前 8 個標籤描述角色且保持不變；僅最後 2 個（場景）會變更",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "在 Aipictors 生成器中，每張圖片的設定都會保留在你的生成紀錄中。你可以從喜歡的圖片中載入設定，僅修改場景標籤來製作下一張圖。"
        },
        {
          "type": "h2",
          "text": "二創禮儀"
        },
        {
          "type": "p",
          "text": "繪製既有角色時，請務必確認官方規範與發布平台的規則。在 Aipictors 上，將角色名稱與作品名稱加入標籤，有助於其他粉絲找到你的作品。"
        },
        {
          "type": "links",
          "title": "角色提示詞合集",
          "items": [
            {
              "label": "角色與作品系列",
              "to": "/prompts#characters"
            },
            {
              "label": "初音未來",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "原神",
              "to": "/prompts/tags/原神"
            },
            {
              "label": "hololive",
              "to": "/prompts/tags/ホロライブ"
            },
            {
              "label": "原創角色",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "AI 繪圖 Danbooru 標籤指南：各類別提示詞完整清單",
      "description": "這份 Danbooru 標籤清單涵蓋動漫 AI 繪圖提示詞，包含畫質、髮型、眼睛、表情、姿勢、服裝、背景、光影、鏡頭與負面提示詞，助你精準生成理想作品。",
      "summaryTitle": "AI 繪圖 Danbooru 標籤指南：提示詞分類清單",
      "summaryDescription": "適用於動漫模型的髮型、眼睛、服裝、姿勢、背景、光影及負面提示詞分類指南。",
      "coverAlt": "由 AI 生成的動漫插圖，描繪一名女子在夜晚的書桌前，桌上堆滿筆記本與彩色便利貼",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru 標籤是標記動漫插圖時使用的短英文標籤。大多數動漫圖像模型（如 SD1.5 動漫模型、SDXL、Illustrious、NoobAI 以及基於 Pony 的模型）皆以此類標籤進行訓練，因此使用 Danbooru 標籤撰寫提示詞是獲取理想結果最可靠的方式。本清單按類別整理，並與 Aipictors 圖像生成器中「從關鍵字選擇」功能的標籤一致。"
        },
        {
          "type": "h2",
          "text": "Danbooru 標籤在提示詞中的運作方式"
        },
        {
          "type": "list",
          "items": [
            "使用小寫英文。空格與底線意義相同：long hair 與 long_hair 為相同標籤",
            "標籤之間請用逗號分隔",
            "建議順序：角色數量 (1girl) → 外觀 → 表情與姿勢 → 場景 → 光影與鏡頭",
            "像 spring (season) 或 watercolor (medium) 這類標籤，會使用括號來區分多重含義。由於括號在許多工具中代表權重，有些人會使用跳脫字元寫成 spring \\(season\\)",
            "越靠前的標籤影響力通常越強，因此請將最重要的標籤放在最前面"
          ]
        },
        {
          "type": "code",
          "caption": "範例：櫻花下的少女",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "畫質標籤"
        },
        {
          "type": "p",
          "text": "通常放在提示詞的最開頭。amazing quality、very aesthetic 與 newest 是 Illustrious 模型常用的推薦標籤；score_9、score_8_up 與 source_anime 則屬於 Pony 模型。"
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "人物與角色數量"
        },
        {
          "type": "p",
          "text": "首先決定畫面中的人數。將 1girl 與 solo 組合使用能大幅提高單人圖像的生成機率；no humans 則是純風景的標籤。"
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "髮型標籤"
        },
        {
          "type": "p",
          "text": "將長度 (long hair)、綁法 (ponytail, twintails) 與瀏海 (blunt bangs) 分開描述。動漫模型對這些短標籤的反應遠優於長句。"
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "僅變更髮型標籤",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "由 AI 生成的動漫插圖，描繪一名綁著馬尾的女子"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "由 AI 生成的動漫插圖，描繪一名留著黑色鮑伯頭的女子"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "由 AI 生成的動漫插圖，描繪一名留著單條辮子的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "髮色標籤"
        },
        {
          "type": "p",
          "text": "顏色名稱 + hair。若要使用多種顏色，可使用 multicolored hair、two-tone hair 或 gradient hair；colored inner hair 可增加內層挑染效果。"
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "眼睛標籤"
        },
        {
          "type": "p",
          "text": "顏色名稱 + eyes。部分標籤源自日文，例如 tsurime (吊眼)、tareme (垂眼) 與 jitome (半睜眼/死魚眼)。"
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "表情與視線標籤"
        },
        {
          "type": "p",
          "text": "將表情 (smile, blush, pout) 與角色視線 (looking at viewer, looking back) 結合使用。"
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "姿勢與動作標籤"
        },
        {
          "type": "p",
          "text": "身體姿勢 (standing, sitting)、手部動作 (v, hand on hip) 與手持物品 (holding umbrella, holding sword) 均為獨立標籤。"
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "服裝與穿搭標籤"
        },
        {
          "type": "p",
          "text": "直接寫出服裝名稱：school uniform、serafuku (水手服)、kimono、maid。若有顏色需求，請將顏色放在前面，例如 white shirt。"
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "僅變更服裝標籤",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "由 AI 生成的動漫插圖，描繪一名穿著連帽衫的女子"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "由 AI 生成的動漫插圖，描繪一名穿著和服的女子"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "由 AI 生成的動漫插圖，描繪一名穿著商務西裝的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "配件標籤"
        },
        {
          "type": "p",
          "text": "髮飾、帽子、眼鏡、翅膀與光環：這些細節能讓角色更具辨識度。"
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "背景與地點標籤"
        },
        {
          "type": "p",
          "text": "simple background 與 white background 適合角色設定圖；outdoors、scenery 以及特定地點 (classroom, cafe, shrine) 能為畫面設定場景。"
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "天氣、時間與季節標籤"
        },
        {
          "type": "p",
          "text": "時間 (sunset, night)、天空 (blue sky, starry sky) 與季節元素 (cherry blossoms, autumn leaves) 對氛圍的影響力極大。"
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "光影與色彩標籤"
        },
        {
          "type": "p",
          "text": "backlighting、rim lighting、depth of field 以及色彩標籤（如 pastel colors 或 vibrant colors）能控制整體視覺效果。"
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "僅變更光影與天氣標籤",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "由 AI 生成的動漫插圖，描繪一名在夕陽逆光下的女子"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "由 AI 生成的動漫插圖，描繪一名在夜晚霓虹燈城市中的女子"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "由 AI 生成的動漫插圖，描繪一名在陰天雨中的女子"
            }
          ]
        },
        {
          "type": "h2",
          "text": "構圖與鏡頭標籤"
        },
        {
          "type": "p",
          "text": "取景 (portrait, upper body, cowboy shot, full body) 與鏡頭角度 (from above, from below, from side, dutch angle)。"
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "藝術風格標籤"
        },
        {
          "type": "p",
          "text": "渲染與媒材：anime coloring、cel shading、watercolor (medium)、pixel art、chibi、1990s (style)。"
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "負面提示詞標籤"
        },
        {
          "type": "p",
          "text": "不想出現的元素也應寫在負面提示詞中。不需要全部都寫：先從畫質標籤開始，只有在出現特定問題（如身體結構錯誤或文字亂碼）時再加入相關標籤即可。"
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "直接在生成器中選擇標籤"
        },
        {
          "type": "p",
          "text": "在 Aipictors 生成器中，提示詞框旁的「從關鍵字選擇」按鈕會開啟一個包含 479 個 Danbooru 風格標籤的選單，並已按類別分頁。你可以搜尋、點擊加入標籤，並使用「推薦組合」或「最近使用」。負面提示詞也使用相同的選單。註冊帳號後，每天皆可免費生成圖片。"
        },
        {
          "type": "links",
          "title": "嘗試這些標籤",
          "items": [
            {
              "label": "生成範例提示詞",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "免費 AI 繪圖生成器",
              "to": "/generation"
            },
            {
              "label": "如何撰寫動漫 AI 提示詞",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "負面提示詞",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "提示詞組合",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Aipictors AI 繪圖教學：從免費生成到作品發布完整指南",
      "description": "想嘗試 AI 繪圖嗎？本指南教你如何使用 Aipictors 免費生成器創作，並將你的作品與提示詞、生成資訊分享給其他創作者，輕鬆上手 AI 藝術創作。",
      "summaryTitle": "Aipictors AI 繪圖與發布教學",
      "summaryDescription": "使用 Aipictors 免費生成器創作，並學會如何發布作品與分享提示詞。",
      "coverAlt": "一張由 AI 生成的插圖，畫面為溫馨的書桌，筆電螢幕顯示著色彩鮮豔的動漫圖片，桌上擺放著繪圖板與植物，沐浴在晨光中",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors 是一個結合 AI 繪圖生成器與作品分享的社群平台。本指南將帶你了解從生成圖片到發布作品的完整流程。"
        },
        {
          "type": "h2",
          "text": "1. 註冊帳號"
        },
        {
          "type": "p",
          "text": "註冊完全免費。你可以使用電子郵件或社群帳號登入。登入後即可開始生成圖片，並能對其他創作者的作品進行按讚、留言與追蹤。"
        },
        {
          "type": "h2",
          "text": "2. 使用生成器創作圖片"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "開啟生成器頁面 (www.aipictors.com/generation)",
            "選擇你想要使用的模型",
            "輸入 prompt 與負面提示詞",
            "調整圖片尺寸與其他設定，然後按下 Generate",
            "所有生成的圖片都會保存在生成紀錄中，請從中挑選你喜歡的作品"
          ]
        },
        {
          "type": "tip",
          "text": "分享生成資訊的作品會在頁面上顯示 prompt，方便他人學習。在提示詞合集頁面中，點擊 用這組提示詞生成 即可將該 prompt 自動帶入生成器中。"
        },
        {
          "type": "h2",
          "text": "3. 發布作品"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "開啟圖片發布頁面，使用 從生成紀錄中選擇 來挑選你的作品（你也可以直接從裝置上傳圖片）",
            "填寫作品標題與說明",
            "選擇 年齡限制（全年齡、R15、R18 等）",
            "添加標籤（最多 10 個；系統提供自動標籤建議）",
            "選擇是否公開 生成資訊（包含 prompt 與設定參數）",
            "選擇立即發布或設定 預約發布"
          ]
        },
        {
          "type": "p",
          "text": "當你分享生成資訊時，prompt 與模型資訊將顯示在作品頁面上，幫助其他創作者。分享的提示詞也可能被收錄進提示詞合集中。"
        },
        {
          "type": "h2",
          "text": "4. 提升作品曝光度"
        },
        {
          "type": "list",
          "items": [
            "標記角色名稱、作品系列以及畫面內容（如 cat ears, scenery 等）",
            "參與 每日主題 與各類活動",
            "嘗試使用 AI 評價 來獲得作品的評分與建議"
          ]
        },
        {
          "type": "links",
          "title": "延伸閱讀",
          "items": [
            {
              "label": "如何撰寫動漫 AI 提示詞",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "關於圖片生成器",
              "to": "/generation/about"
            },
            {
              "label": "協助",
              "to": "/help"
            },
            {
              "label": "每日主題",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "AI繪圖技巧：如何避免圖片出現商標、紅十字與多餘雜訊",
      "description": "在Aipictors發布AI繪圖前，請務必檢查這些細節！本文介紹AI繪圖常見的商標、紅十字與浮水印問題，並提供有效的提示詞與負面提示詞解決方案，讓你的作品更完美。",
      "summaryTitle": "AI繪圖避雷指南",
      "summaryDescription": "AI繪圖時容易出現的錯誤標記與商標，教你如何透過提示詞與負面提示詞輕鬆排除。",
      "coverAlt": "AI生成的溫馨畫廊插圖，牆上掛著色彩繽紛的畫作，燈光溫暖柔和",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI繪圖有時會生成意料之外的內容。雖然大多數情況無傷大雅，但有些細節值得注意。在發布前快速檢查，能讓創作者與觀眾都有更好的體驗。"
        },
        {
          "type": "h2",
          "text": "容易出現的異常內容"
        },
        {
          "type": "list",
          "items": [
            "紅十字標誌（白底紅十字）：受法律限制使用。常出現在急救箱或護理師服裝上，建議改用綠十字或愛心圖案更安全。",
            "真實企業或品牌的商標：衣服、招牌或罐裝飲料上容易出現類似商標的圖案。",
            "難以辨識的文字、簽名與浮水印：這些雜訊會干擾畫面，有時看起來很像他人的簽名。",
            "過於神似真人的臉孔：若生成的圖像與特定名人過於相似，可能會引起爭議。"
          ]
        },
        {
          "type": "h2",
          "text": "如何透過提示詞進行預防"
        },
        {
          "type": "list",
          "items": [
            "將 logo, text, watermark, signature, red cross 加入負面提示詞，可降低出現機率。",
            "若繪製急救或醫院場景，請在提示詞中指定其他形狀，例如 green cross 或 heart symbol。",
            "若還是出現了不想要的內容，建議挑選其他生成結果，或更換 seed 重新生成。"
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "負面提示詞範例"
        },
        {
          "type": "h2",
          "text": "發布前的檢查清單"
        },
        {
          "type": "list",
          "items": [
            "放大圖片檢查邊緣與背景，確認是否有不想要的雜訊。",
            "根據內容選擇合適的年齡限制（全齡、R15、R18 等）。"
          ]
        },
        {
          "type": "tip",
          "text": "如果不確定規範，請閱讀使用指南。若發現有問題的作品，請點擊作品頁面上的「…」選單，使用「檢舉問題」通知管理團隊。"
        },
        {
          "type": "links",
          "title": "延伸閱讀",
          "items": [
            {
              "label": "負面提示詞",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "使用指南",
              "to": "/guideline"
            },
            {
              "label": "從生成到發布",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
