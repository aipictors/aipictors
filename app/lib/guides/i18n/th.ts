import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の th の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_TH: GuideLocaleText = {
  "index": {
    "title": "คู่มือ AI Art: พรอมต์อนิเมะ, แท็ก Danbooru และโมเดล",
    "heading": "คู่มือการใช้งาน AI Art",
    "description": "คู่มือสอนสร้าง AI วาดรูปอนิเมะฟรี! ตั้งแต่วิธีเขียนพรอมต์, การใช้ Negative Prompt, แท็ก Danbooru, การเลือกโมเดล Stable Diffusion ไปจนถึงเทคนิคคุมตัวละครบน Aipictors"
  },
  "articles": {
    "features": {
      "title": "วิธีใช้งาน Aipictors: เว็บ AI วาดรูปอนิเมะและฟีเจอร์ต่างๆ",
      "description": "เจาะลึกการใช้งาน Aipictors เว็บ AI วาดรูปฟรีที่มาพร้อมสตูดิโอ 3D, ฝึก LoRA, สร้างวิดีโอ AI และชุมชนนักวาด พร้อมสรุปราคาแพ็กเกจ",
      "summaryTitle": "วิธีใช้งาน Aipictors และสรุปแพ็กเกจ",
      "summaryDescription": "สร้างรูป AI ฟรี, สตูดิโอ 3D, ฝึก LoRA, ทำวิดีโอ AI และข้อมูลแพ็กเกจสมาชิก",
      "coverAlt": "ภาพประกอบ AI ของผู้หญิงทำงานที่โต๊ะพร้อมหน้าจอแสดงงานศิลปะ หุ่นไม้สำหรับวาดรูป และแท็บเล็ตวาดเขียน",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors คือแพลตฟอร์มสำหรับสร้างรูปภาพและวิดีโอด้วย AI พร้อมพื้นที่สำหรับโพสต์ผลงาน ใช้งานผ่านเบราว์เซอร์ได้ทันทีโดยไม่ต้องติดตั้งโปรแกรมหรือใช้คอมพิวเตอร์สเปกสูง คู่มือนี้จะแนะนำฟีเจอร์ต่างๆ ที่คุณสามารถเริ่มใช้งานได้วันนี้ พร้อมภาพประกอบและรายละเอียดราคาของแต่ละแพ็กเกจ"
        },
        {
          "type": "h2",
          "text": "AI วาดรูป: สร้างฟรีวันละ 10 รูป"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "เครื่องมือสร้างรูปของ Aipictors: เพียงพิมพ์รายละเอียดในช่องข้อความแล้วกด สร้าง",
          "title": "สร้างฟรีวันละ 10 รูป ใช้งานได้ทั้งบนคอมพิวเตอร์และมือถือ",
          "badge": "Free",
          "text": "เมื่อเข้าสู่ระบบ คุณสามารถสร้างรูปได้ฟรีสูงสุด 10 รูปต่อวัน เริ่มต้นง่ายๆ เพียงพิมพ์คำบรรยายภาพ และสามารถใช้งานผ่านเบราว์เซอร์บนมือถือได้เหมือนกัน",
          "to": "/generation",
          "linkLabel": "เปิดหน้าสร้างรูป"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "การเลือกโมเดล: มีทั้งแนวอนิเมะ, กึ่งสมจริง, สมจริง และฉากหลัง พร้อมตัวอย่างสไตล์",
          "title": "โมเดลหลากหลาย พร้อมรองรับ LoRA และ ControlNet",
          "badge": "Free",
          "text": "เลือกใช้โมเดลได้มากมายตั้งแต่สไตล์อนิเมะไปจนถึงภาพถ่ายสมจริง เช่น SDXL, Illustrious, Pony และ SD1.5 หรือจะเพิ่ม LoRA เพื่อกำหนดสไตล์หรือตัวละคร และใช้ ControlNet เพื่อคุมท่าทางหรือลายเส้นก็ได้",
          "to": "/models",
          "linkLabel": "เลือกดูโมเดล"
        },
        {
          "type": "h2",
          "text": "จัดองค์ประกอบภาพและสร้างโมเดลของคุณเอง"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "สตูดิโอ 3D: หุ่นจำลองในฉากห้องเรียนที่สามารถปรับท่าทางและหมุนมุมกล้องได้",
          "title": "สร้างรูปจากองค์ประกอบ 3D",
          "text": "วางหุ่นจำลอง ปรับท่าทางและมุมกล้อง แล้วเปลี่ยนองค์ประกอบนั้นให้เป็นภาพจริง คุณยังสามารถเพิ่มฉากและอุปกรณ์ประกอบฉาก เพื่อกำหนดตำแหน่งและมุมที่บรรยายด้วยข้อความได้ยาก",
          "to": "/generation/studio",
          "linkLabel": "เปิดสตูดิโอ 3D"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "หน้าฝึก LoRA: แผนภาพแสดงการสร้าง LoRA ตัวละครจากภาพต้นฉบับ",
          "title": "ฝึก LoRA ของคุณเอง",
          "badge": "Lite and up",
          "text": "สร้าง LoRA จากภาพวาดหรือตัวละครออริจินัลของคุณเองเพื่อนำไปใช้สร้างรูปได้ทันที แต่ละแพ็กเกจมีสิทธิ์ฝึกฟรี 1-2 ครั้งต่อเดือน หลังจากนั้นจะมีค่าใช้จ่าย 450 coins ต่อการฝึก",
          "to": "/models/train",
          "linkLabel": "เกี่ยวกับการฝึก LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "หน้าอัปโหลดโมเดล: กฎการอัปโหลดและปุ่มสำหรับเพิ่มจาก URL",
          "title": "อัปโหลดและแชร์ LoRA และ Checkpoint",
          "text": "อัปโหลดโมเดลที่คุณสร้างขึ้นเองหรือโมเดลที่อนุญาตให้เผยแพร่ต่อ เพื่อให้ผู้อื่นใช้งานใน Aipictors ได้ โมเดลจาก Civitai สามารถนำเข้าได้ง่ายๆ เพียงวาง URL ของหน้าเว็บนั้น",
          "to": "/models/upload",
          "linkLabel": "อัปโหลดโมเดล"
        },
        {
          "type": "h2",
          "text": "เครื่องมือช่วยสร้างรูป"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "หน้าต่าง เลือกจากคีย์เวิร์ด พร้อมชุดคำสั่งสำเร็จรูปและหมวดหมู่ เช่น ทรงผมและอารมณ์",
          "title": "เลือกคีย์เวิร์ด, สร้างจากรูปภาพ, ลบพื้นหลัง",
          "text": "ไม่ต้องเขียนพรอมต์เองทั้งหมด: สร้างพรอมต์ด้วยการเลือกคีย์เวิร์ด (Danbooru tags) เช่น ทรงผมและอารมณ์ต่างๆ นอกจากนี้ยังสามารถลบพื้นหลังของรูปที่สร้างเสร็จแล้วเพื่อนำไปใช้เป็นภาพตัดแปะได้",
          "to": "/generation",
          "linkLabel": "เปิดหน้าสร้างรูป"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) และการวาดซ้ำเฉพาะจุดที่ต้องการแก้ไข: Lite and up",
            "การสร้างรูปแบบเรียลไทม์ที่อัปเดตภาพตามลายเส้นที่คุณวาด",
            "การตั้งเวลาสร้างรูปเป็นชุด และโหมดความเร็วสูงเพื่อลดเวลารอ: Standard and up"
          ]
        },
        {
          "type": "h2",
          "text": "AI สร้างวิดีโอ"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "หน้าสร้างวิดีโอ AI ที่รองรับทั้ง Image to video, Text to video, ความยาว 5, 10 และ 15 วินาที",
          "title": "วิดีโอพร้อมเสียงจากรูปภาพหรือข้อความ",
          "text": "สร้างภาพเคลื่อนไหวจากรูปที่คุณสร้างหรือผลงานที่โพสต์ไว้ หรือสร้างวิดีโอจากข้อความเพียงอย่างเดียว วิดีโอมีความยาว 5, 10 หรือ 15 วินาที ความละเอียด 720p หรือ 1080p พร้อมเสียงประกอบ แต่ละแพ็กเกจมีโควตาฟรีให้ทุกเดือน",
          "to": "/video-generation",
          "linkLabel": "เปิดหน้าสร้างวิดีโอ"
        },
        {
          "type": "h2",
          "text": "โพสต์ผลงานและสนุกไปกับชุมชน"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "หน้าจัดอันดับที่แสดงผลงานยอดนิยมประจำวันพร้อมสัญลักษณ์มงกุฎ",
          "title": "ผลงานกว่า 700,000 ชิ้นและชุมชนที่แข็งแกร่ง",
          "badge": "Free",
          "text": "มีผลงานถูกโพสต์ไว้กว่า 700,000 ชิ้น คุณสามารถดูพรอมต์และการตั้งค่าของผลงานที่คุณชอบเพื่อนำมาสร้างรูปของตัวเอง และทำให้ผลงานของคุณเป็นที่รู้จักผ่าน หัวข้อประจำวัน, การจัดอันดับ และกิจกรรมต่างๆ",
          "to": "/rankings",
          "linkLabel": "ดูการจัดอันดับ"
        },
        {
          "type": "list",
          "items": [
            "Paid requests: จ้างงานนักวาดที่คุณชื่นชอบ",
            "Support coins: สนับสนุนนักวาดที่คุณชื่นชอบด้วย coins",
            "ระบบแปลความคิดเห็นอัตโนมัติ: พูดคุยกับผู้คนทั่วโลกในภาษาของคุณเอง",
            "แอป iOS และ Android สำหรับเข้าชมและโพสต์ผลงาน"
          ]
        },
        {
          "type": "h2",
          "text": "ราคา"
        },
        {
          "type": "p",
          "text": "ฟีเจอร์ส่วนใหญ่ใช้งานได้ฟรี แพ็กเกจสมาชิก (Aipictors+) จะช่วยเพิ่มจำนวนรูปต่อการสร้างและต่อวัน, เพิ่มฟีเจอร์ Image to image, การฝึก LoRA, ไม่มีโฆษณา และอื่นๆ คุณสามารถยกเลิกได้ตลอดเวลา"
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "อ่านต่อ",
          "items": [
            {
              "label": "เปรียบเทียบแพ็กเกจโดยละเอียด",
              "to": "/plus"
            },
            {
              "label": "ตั้งแต่การสร้างรูปไปจนถึงการโพสต์บน Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "วิธีเขียนพรอมต์ AI วาดรูปอนิเมะ",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "วิธีเขียนพรอมต์ AI วาดรูปอนิเมะ: พื้นฐานและตัวอย่าง",
      "description": "เรียนรู้วิธีเขียนพรอมต์ AI วาดรูปอนิเมะสำหรับ Stable Diffusion ทั้งการเรียงลำดับแท็ก การใช้ (tag:1.2) แท็กคุณภาพ และ Negative Prompt",
      "summaryTitle": "วิธีเขียนพรอมต์ AI วาดรูปอนิเมะ",
      "summaryDescription": "เทคนิคการเรียงลำดับแท็ก การใช้ค่าน้ำหนัก แท็กคุณภาพ และตัวอย่างสำหรับโมเดลอนิเมะใน Stable Diffusion",
      "coverAlt": "ภาพวาดอนิเมะ AI ของหญิงสาวผมยาวสีน้ำตาลใต้ต้นซากุระในวันฤดูใบไม้ผลิ",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "พรอมต์คือข้อความที่ใช้สั่งให้โมเดลวาดรูป หากใช้โมเดลเดียวกันแต่เปลี่ยนพรอมต์ ผลลัพธ์ที่ได้ก็จะแตกต่างกันอย่างสิ้นเชิง คู่มือนี้จะแนะนำพื้นฐานการเขียนพรอมต์สำหรับโมเดลอนิเมะใน Stable Diffusion (เช่น SD1.5, SDXL, Illustrious) เพื่อให้คุณสร้างภาพที่ต้องการได้รวดเร็วยิ่งขึ้น"
        },
        {
          "type": "h2",
          "text": "สูตรพื้นฐาน: ตัวละคร, รายละเอียด, ฉาก, สไตล์"
        },
        {
          "type": "p",
          "text": "โมเดลอนิเมะทำงานได้ดีที่สุดกับแท็กภาษาอังกฤษสั้นๆ คั่นด้วยเครื่องหมายจุลภาค โดยเรียงลำดับดังนี้: สิ่งที่ต้องการวาด (คน, สัตว์ หรือทิวทัศน์), ลักษณะเด่น (ทรงผม, เสื้อผ้า, สีหน้า และท่าทาง), ฉาก (สถานที่, เวลา และสภาพอากาศ) และภาพรวม (แสง, สี และมุมกล้อง)"
        },
        {
          "type": "code",
          "caption": "ตัวอย่าง: หญิงสาวใต้ต้นซากุระ",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Subject: 1girl, cat, scenery",
            "Appearance: long hair, blue eyes, white dress",
            "Expression and pose: smile, looking at viewer, sitting",
            "Scene: cherry blossoms, night sky, cafe",
            "Look: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "โมเดลเดิม, seed เดิม, แต่พรอมต์ต่างกัน",
          "items": [
            {
              "image": "pb-short",
              "label": "พรอมต์สั้น (1girl, smile)",
              "alt": "ภาพวาดอนิเมะ AI จากพรอมต์สั้น: หญิงสาวผมยาวสีดำในชุดสีเข้ม"
            },
            {
              "image": "pb-full",
              "label": "พรอมต์ที่เขียนตามสูตร",
              "alt": "ภาพวาดอนิเมะ AI ของหญิงสาวผมยาวสีน้ำตาลยิ้มแย้มในชุดคาร์ดิแกนใต้ต้นซากุระ"
            }
          ],
          "caption": "หากใช้พรอมต์สั้นเกินไป โมเดลจะสุ่มสถานที่ ชุด และแสงให้คุณเอง แต่การเขียนรายละเอียดตามลำดับจะช่วยให้ได้ภาพที่ใกล้เคียงกับจินตนาการของคุณมากขึ้น"
        },
        {
          "type": "p",
          "text": "โมเดลอนิเมะส่วนใหญ่ถูกฝึกมาด้วยแท็กจากเว็บไซต์วาดรูป (Danbooru tags) ดังนั้นการใช้แท็กสั้นๆ จึงมักได้ผลดีกว่าประโยคยาวๆ อย่างไรก็ตาม โมเดลบางตัวอย่าง FLUX หรือ Gemini จะชอบประโยคที่เป็นธรรมชาติมากกว่า ควรตรวจสอบรายละเอียดของโมเดลนั้นๆ ด้วย"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "รายการแท็ก Danbooru ตามหมวดหมู่",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "การเรียงลำดับแท็กและค่าน้ำหนัก"
        },
        {
          "type": "p",
          "text": "แท็กที่อยู่ต้นพรอมต์จะมีผลต่อภาพมากที่สุด ดังนั้นควรใส่สิ่งสำคัญที่สุดไว้ก่อน ใน Stable Diffusion คุณสามารถเพิ่มน้ำหนักให้แท็กได้ด้วยการใส่เครื่องหมายวงเล็บและตัวเลข เช่น (tag:1.2) โดยค่า 1.0 คือค่าปกติ และช่วง 1.1 ถึง 1.3 เป็นค่าที่เหมาะสม หากใส่สูงเกินไปอาจทำให้ภาพผิดเพี้ยนได้"
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "รูปแบบการกำหนดน้ำหนักอาจแตกต่างกันไปตามเครื่องมือ หากใส่ค่าน้ำหนักแล้วไม่เห็นผล ให้ลองลบวงเล็บออกแล้วย้ายแท็กนั้นไปไว้ด้านหน้าสุดแทน"
        },
        {
          "type": "h2",
          "text": "แท็กคุณภาพและสไตล์"
        },
        {
          "type": "p",
          "text": "แท็กคุณภาพ เช่น masterpiece, best quality และ highly detailed มักถูกวางไว้ที่ต้นพรอมต์ โมเดลแต่ละตระกูลจะมีชุดแท็กแนะนำที่ต่างกัน เช่น Animagine XL แนะนำให้ใช้ masterpiece, best quality, very aesthetic, absurdres คุณสามารถดูแท็กที่ได้ผลดีจากหน้าดาวน์โหลดโมเดลหรือดูพรอมต์ของภาพยอดนิยมที่สร้างด้วยโมเดลนั้นๆ"
        },
        {
          "type": "compare",
          "title": "เปรียบเทียบการใช้และไม่ใช้แท็กคุณภาพ (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "ไม่ได้ใส่แท็กคุณภาพ",
              "alt": "ภาพวาด AI ของหญิงสาวใต้ต้นซากุระที่ไม่ได้ใส่แท็กคุณภาพ"
            },
            {
              "image": "pb-full",
              "label": "ใส่ masterpiece, high score… ไว้ที่ต้นพรอมต์",
              "alt": "ภาพวาด AI ของหญิงสาวใต้ต้นซากุระที่ใส่แท็กคุณภาพ"
            }
          ],
          "caption": "ใช้ seed เดียวกัน; เปลี่ยนแค่แท็กคุณภาพ (ทั้งที่ต้นพรอมต์และใน Negative Prompt) แท็กที่โมเดลแนะนำมักช่วยให้เส้นและสีดูสะอาดตาขึ้น"
        },
        {
          "type": "h2",
          "text": "อย่าลืมใส่ Negative Prompt เสมอ"
        },
        {
          "type": "p",
          "text": "Negative Prompt คือรายการสิ่งที่คุณไม่ต้องการให้ปรากฏในภาพ เช่น มือผิดรูป, ตัวอักษร หรือคุณภาพต่ำ แท็กที่นิยมใช้ได้แก่ worst quality, low quality, bad hands, text และ watermark ดูรายละเอียดเพิ่มเติมได้ที่คู่มือ Negative Prompt"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Negative Prompt สำหรับอนิเมะและ SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "เรียนรู้จากพรอมต์ของภาพยอดนิยม"
        },
        {
          "type": "p",
          "text": "ใน Aipictors คุณสามารถดูพรอมต์ของภาพใดก็ได้หากผู้สร้างเปิดเผยข้อมูลการสร้างไว้ หน้าคอลเลกชันพรอมต์จะสรุปแท็กที่ใช้บ่อยในภาพยอดนิยม โดยแบ่งตามตัวละคร แท็ก และโมเดล ลองคัดลอกพรอมต์ที่คุณชอบแล้วสลับเปลี่ยนทีละแท็กเพื่อดูว่าแต่ละแท็กส่งผลอย่างไร"
        },
        {
          "type": "links",
          "title": "ดูคอลเลกชันพรอมต์",
          "items": [
            {
              "label": "คอลเลกชันพรอมต์ทั้งหมด",
              "to": "/prompts"
            },
            {
              "label": "พรอมต์ Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "พรอมต์ทิวทัศน์",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "พรอมต์หูแมว",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "รายการตรวจสอบเมื่อเจอปัญหา"
        },
        {
          "type": "list",
          "items": [
            "ใส่แท็กเยอะเกินไป? หากเกิน 30-40 แท็ก แท็กที่อยู่ท้ายๆ จะเริ่มไม่มีผล",
            "แท็กขัดแย้งกันเอง? เช่น ใส่ short hair และ long hair พร้อมกัน",
            "ใช้สไตล์ไม่ตรงกับโมเดล? แท็กสำหรับโมเดลอนิเมะ หรือประโยคสำหรับ FLUX หรือ Gemini",
            "ลองเปรียบเทียบหลายๆ ภาพหรือยัง? แต่ละภาพมีการสุ่มที่แตกต่างกัน ควรตัดสินผลลัพธ์ของพรอมต์จากการสร้างหลายๆ ครั้ง"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "วิธีเขียน Negative Prompt สำหรับ AI วาดรูปอนิเมะ (SDXL & Illustrious)",
      "description": "เรียนรู้วิธีใช้ Negative Prompt เพื่อแก้ปัญหาภาพเบลอ มือผิดรูป หรือลายน้ำ พร้อมรายการพรอมต์แนะนำสำหรับโมเดล SDXL และ Illustrious ที่ใช้งานง่าย",
      "summaryTitle": "Negative Prompt สำหรับ AI อนิเมะ (SDXL & Illustrious)",
      "summaryDescription": "รวมรายการ Negative Prompt ที่คัดลอกไปใช้ได้ทันที พร้อมเทคนิคการเขียนไม่ให้ภาพดูแบน",
      "coverAlt": "ภาพวาดอนิเมะที่สร้างโดย AI เป็นรูปผู้หญิงกำลังวาดภาพบนผืนผ้าใบในสตูดิโอศิลปะที่สว่างสดใส",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Negative Prompt คือการบอก AI ว่าเราไม่ต้องการให้มีอะไรปรากฏในภาพ ในโมเดล Stable Diffusion ระบบจะพยายามสร้างภาพให้ออกห่างจากสิ่งที่คุณเขียนไว้ในช่องนี้ มักใช้เพื่อลดปัญหาเรื่องมือผิดรูป คุณภาพต่ำ หรือข้อความและลายน้ำที่ไม่ต้องการ"
        },
        {
          "type": "compare",
          "title": "เปรียบเทียบภาพก่อนและหลังใช้ Negative Prompt (ใช้พรอมต์และ seed เดียวกัน)",
          "items": [
            {
              "image": "np-il-off",
              "label": "ไม่ได้ใส่ Negative Prompt",
              "alt": "ภาพวาดผู้หญิงใต้ต้นซากุระที่สร้างโดย AI โดยไม่ได้ใส่ Negative Prompt"
            },
            {
              "image": "np-il-on",
              "label": "ใส่ Negative Prompt",
              "alt": "ภาพวาดผู้หญิงใต้ต้นซากุระที่สร้างโดย AI โดยใส่ Negative Prompt"
            }
          ],
          "caption": "โมเดลตระกูล Illustrious (flanimeIllustriousXL) ที่เปรียบเทียบระหว่างการใส่และไม่ใส่ Negative Prompt"
        },
        {
          "type": "h2",
          "text": "Negative Prompt พื้นฐานที่คุณสามารถคัดลอกไปใช้ได้"
        },
        {
          "type": "code",
          "caption": "Negative Prompt สำหรับใช้งานทั่วไป",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "คุณภาพของภาพ: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "สรีระ: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "สิ่งที่ไม่ต้องการ: text, signature, watermark, logo, username",
            "การควบคุมสไตล์: 3d, realistic (เมื่อต้องการภาพอนิเมะ) หรือ anime (เมื่อต้องการภาพถ่าย)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative Prompt สำหรับโมเดล Illustrious และ Pony"
        },
        {
          "type": "p",
          "text": "โมเดลบางตระกูลจะมีแท็กคุณภาพเฉพาะตัว โมเดลตระกูล Illustrious มักใช้ worst aesthetic และ displeasing ในช่อง Negative Prompt ส่วนโมเดลตระกูล Pony มักใช้ score_6, score_5, score_4 โปรดตรวจสอบหน้าโมเดลเพื่อดูชุดแนะนำ"
        },
        {
          "type": "code",
          "caption": "ตัวอย่างสไตล์ Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "อย่าใส่เยอะเกินไป"
        },
        {
          "type": "p",
          "text": "การใส่ Negative Prompt ยาวเกินไปไม่ได้ดีเสมอไป การใส่แท็กมากเกินไปอาจทำให้องค์ประกอบที่คุณต้องการลดทอนลงและทำให้ภาพดูแบน เริ่มต้นจากรายการพื้นฐานด้านบนแล้วค่อยๆ เพิ่มทีละแท็กเมื่อพบปัญหาเฉพาะจุดเท่านั้น"
        },
        {
          "type": "tip",
          "text": "ผู้สร้างโมเดลหลายคนจะระบุ Negative Prompt ที่แนะนำไว้ ให้ลองดูที่คำอธิบายโมเดลหรือการตั้งค่าของภาพยอดนิยมที่สร้างด้วยโมเดลนั้นๆ"
        },
        {
          "type": "h2",
          "text": "โมเดลที่ไม่รองรับ Negative Prompt"
        },
        {
          "type": "p",
          "text": "โมเดลที่รับคำสั่งเป็นประโยค เช่น Gemini อาจไม่มีช่องสำหรับใส่ Negative Prompt หรือมีการประมวลผลที่ต่างออกไป ในกรณีนี้ให้เขียนคำสั่งลงในช่องพรอมต์หลักแทน เช่น \"no text\" หรือ \"plain background\""
        },
        {
          "type": "h2",
          "text": "เลือกแท็ก Negative ในเครื่องมือสร้างภาพ"
        },
        {
          "type": "p",
          "text": "ในเครื่องมือสร้างภาพของ Aipictors ช่อง Negative Prompt จะมีฟีเจอร์ เลือกจากคีย์เวิร์ด ซึ่งจัดกลุ่มแท็กไว้ตามหมวดหมู่ เช่น คุณภาพต่ำ สรีระ ข้อความและโลโก้ รวมถึงยังมี ชุดแนะนำ ให้เลือกใช้ด้วย"
        },
        {
          "type": "links",
          "title": "อ่านเพิ่มเติม",
          "items": [
            {
              "label": "วิธีเขียนพรอมต์ AI วาดรูปอนิเมะ",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "รายการแท็ก Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "วิธีเลือกโมเดล",
              "to": "/guides/choose-model"
            },
            {
              "label": "เครื่องมือสร้างรูป AI ฟรี",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "วิธีเลือกโมเดล Stable Diffusion สำหรับวาดรูปอนิเมะ",
      "description": "แนะนำวิธีเลือกโมเดล AI วาดรูป เปรียบเทียบ SD1.5, SDXL, Illustrious, FLUX และ Gemini เพื่อให้ได้ภาพอนิเมะหรือภาพสมจริงตามต้องการ",
      "summaryTitle": "วิธีเลือกโมเดล Stable Diffusion สำหรับวาดรูปอนิเมะ",
      "summaryDescription": "เปรียบเทียบโมเดล SD1.5, SDXL, Illustrious, FLUX และ Gemini เลือกใช้ให้เหมาะกับงาน",
      "coverAlt": "ภาพวิวแฟนตาซีของเมืองบนเกาะลอยฟ้าที่มีน้ำตกในช่วงพระอาทิตย์ตกดินที่สร้างโดย AI",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "พรอมต์เดียวกันอาจให้ผลลัพธ์ที่ต่างกันอย่างสิ้นเชิงเมื่อใช้โมเดลต่างกัน ดังนั้นการเลือกโมเดลจึงเปรียบเสมือนการเลือกสไตล์ของภาพ คู่มือนี้จะใช้ประเภทโมเดลที่มีให้ใช้งานในเครื่องมือสร้างภาพของ Aipictors เป็นตัวอย่าง"
        },
        {
          "type": "h2",
          "text": "ตระกูลของโมเดล"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: โมเดลขนาดเบาที่มีให้เลือกหลากหลาย ตั้งแต่แนวอนิเมะไปจนถึงกึ่งสมจริง หลายตัวมีสไตล์ที่เป็นเอกลักษณ์เฉพาะตัวสูง",
            "SDXL: ให้ภาพขนาดใหญ่ขึ้นและรายละเอียดที่คมชัดขึ้น โมเดลอนิเมะยอดนิยมอย่าง Animagine XL และโมเดลที่อิงจาก Illustrious จะอยู่ในกลุ่มนี้ ซึ่งรองรับการใช้แท็ก Danbooru ได้เป็นอย่างดี",
            "FLUX: โดดเด่นในการทำความเข้าใจประโยคคำสั่งและสามารถวาดข้อความที่อ่านออกได้ภายในภาพ",
            "Gemini (Nano Banana): สามารถสั่งงานด้วยประโยคภาษาธรรมชาติได้ และเก่งในการแก้ไขภาพโดยใช้ภาพอ้างอิง"
          ]
        },
        {
          "type": "p",
          "text": "สไตล์ของพรอมต์จะเปลี่ยนไปตามตระกูลโมเดล SD1.5 และ SDXL จะชอบการใช้แท็กภาษาอังกฤษคั่นด้วยคอมม่า ในขณะที่ FLUX และ Gemini จะชอบประโยคภาษาธรรมชาติ เมื่อเปลี่ยนโมเดล อย่าลืมปรับพรอมต์ให้เหมาะสมด้วย"
        },
        {
          "type": "compare",
          "title": "เปรียบเทียบพรอมต์เดียวกันบน 3 โมเดล",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (อนิเมะ)",
              "alt": "ภาพวาดอนิเมะผู้หญิงถือแก้วกาแฟในคาเฟ่ที่สร้างด้วยโมเดลแนวอนิเมะ"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (กึ่งสมจริง)",
              "alt": "ภาพกึ่งสมจริงของผู้หญิงถือแก้วกาแฟในคาเฟ่ที่สร้างโดย AI"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (สมจริง)",
              "alt": "ภาพถ่ายสมจริงของผู้หญิงถือแก้วกาแฟในคาเฟ่ที่สร้างโดย AI"
            }
          ],
          "caption": "ภาพผู้หญิงถือแก้วกาแฟในคาเฟ่ที่สร้างด้วย seed เดียวกัน โดยใส่แท็กคุณภาพตามคำแนะนำของแต่ละโมเดล และสำหรับโมเดลแนวสมจริงจะเพิ่ม 1woman, 30 years old เข้าไปด้วย"
        },
        {
          "type": "h2",
          "text": "เลือกโมเดลตามสิ่งที่คุณต้องการวาด"
        },
        {
          "type": "list",
          "items": [
            "สาวอนิเมะและตัวละคร: ใช้โมเดลอนิเมะตระกูล SDXL (Animagine, อิงจาก Illustrious) หรือโมเดลแนวภาพวาดของ SD1.5",
            "คนสมจริงเหมือนภาพถ่าย: ใช้โมเดลกึ่งสมจริงหรือโมเดลแนวสมจริง โดยการใช้แท็กเกี่ยวกับแสงและกล้อง (natural light, 35mm photo) จะช่วยได้มาก",
            "พื้นหลังและทิวทัศน์: ใช้โมเดลที่เน้นเรื่องฉากหลังหรือโมเดลที่มีตัวอย่างภาพทิวทัศน์จำนวนมาก",
            "คำสั่งแบบประโยคละเอียดหรือใช้ภาพอ้างอิง: ใช้ FLUX หรือ Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "ลองดูตัวอย่างภาพก่อน"
        },
        {
          "type": "p",
          "text": "คำอธิบายโมเดลเพียงอย่างเดียวมักไม่เพียงพอที่จะบอกผลลัพธ์ที่ได้จริง Aipictors มีการบันทึกข้อมูลโมเดลที่ใช้สำหรับภาพแต่ละภาพไว้ คุณจึงสามารถเปรียบเทียบภาพและพรอมต์ที่ใช้บ่อยในแต่ละโมเดลได้ การลองใช้โมเดลและพรอมต์จากภาพที่คุณชอบเป็นวิธีเริ่มต้นที่ดีที่สุด"
        },
        {
          "type": "links",
          "title": "คลังพรอมต์แยกตามโมเดล",
          "items": [
            {
              "label": "โมเดลทั้งหมด",
              "to": "/prompts#models"
            },
            {
              "label": "พรอมต์สำหรับ animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "พรอมต์สำหรับ blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "พรอมต์สำหรับ GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "ค่าใช้จ่ายและขีดจำกัดรายวัน"
        },
        {
          "type": "p",
          "text": "เครื่องมือสร้างภาพของ Aipictors สามารถใช้งานได้ทุกวันด้วยบัญชีฟรี ปริมาณการใช้งานต่อภาพจะขึ้นอยู่กับโมเดลและขนาดของภาพ หากสมัครสมาชิกจะช่วยเพิ่มขีดจำกัดรายวันและปลดล็อกฟีเจอร์เพิ่มเติม ดูรายละเอียดปัจจุบันได้ที่หน้าแพ็กเกจ"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "เครื่องมือสร้างภาพ AI ฟรี",
              "to": "/generation"
            },
            {
              "label": "แพ็กเกจและสิทธิประโยชน์",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "วิธีคุมคาแรคเตอร์ AI ให้หน้าเหมือนเดิมด้วยพรอมต์",
      "description": "เทคนิคการเขียนพรอมต์ AI วาดรูปอนิเมะให้คาแรคเตอร์หน้าตาคงที่ ทั้งทรงผม สีตา และชุด พร้อมวิธีจัดการพรอมต์ให้ได้ตัวละครเดิมทุกรูป",
      "summaryTitle": "วิธีคุมคาแรคเตอร์ AI ให้หน้าเหมือนเดิม",
      "summaryDescription": "เทคนิคเขียนพรอมต์คุมคาแรคเตอร์ให้หน้าตา ทรงผม และชุดเหมือนเดิมทุกรูป",
      "coverAlt": "ภาพวาดอนิเมะจาก AI ของหญิงสาวผมบ๊อบสีเงินสวมเสื้อโค้ทสีเบจ นั่งอยู่ริมหน้าต่างร้านกาแฟในวันฝนตก",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "ไม่ว่าคุณจะวาดตัวละครที่ชื่นชอบหรือตัวละครออริจินัล (OC) ของตัวเอง ปัญหาที่พบบ่อยคือหน้าตาตัวละครมักจะเปลี่ยนไปในแต่ละครั้ง แต่การปรับวิธีเขียนพรอมต์เพียงเล็กน้อยก็ช่วยลดปัญหานี้ได้มาก"
        },
        {
          "type": "h2",
          "text": "อย่าพึ่งพาแค่ชื่อตัวละครเพียงอย่างเดียว"
        },
        {
          "type": "p",
          "text": "โมเดลบางตัวสามารถวาดตัวละครที่มีชื่อเสียงได้จากการใส่ชื่อเพียงอย่างเดียว (มักเขียนเป็นภาษาอังกฤษ) แต่ความแม่นยำของแต่ละโมเดลนั้นต่างกัน ดังนั้นควรระบุลักษณะทางกายภาพเพิ่มเติมด้วย เช่น ทรงผม สีผม สีตา ชุด และเครื่องประดับ"
        },
        {
          "type": "code",
          "caption": "ตัวอย่าง: การเพิ่มลักษณะทางกายภาพ",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "แท็กสำหรับผม ตา และชุด แบ่งตามหมวดหมู่",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "ตัวละครออริจินัล: การกำหนดพรอมต์ตัวละครให้คงที่"
        },
        {
          "type": "list",
          "items": [
            "กำหนดทรงผม สีผม สีตา รูปร่าง และชุด แล้วเขียนด้วยแท็กเดิมในลำดับเดิมทุกครั้ง",
            "วางรายละเอียดฉาก (สถานที่, ท่าทาง, สีหน้า) ไว้ท้ายสุด และเปลี่ยนเฉพาะส่วนนั้น",
            "ใช้โมเดลเดิมเสมอ เพราะการเปลี่ยนโมเดลจะทำให้หน้าตาเปลี่ยนไปแม้ใช้พรอมต์เดิมก็ตาม",
            "เมื่อได้ภาพที่ถูกใจ ให้บันทึกพรอมต์และการตั้งค่าเอาไว้"
          ]
        },
        {
          "type": "compare",
          "title": "แท็กตัวละครคงที่ เปลี่ยนเฉพาะฉาก",
          "items": [
            {
              "image": "cp-library",
              "label": "อ่านหนังสือในห้องสมุด",
              "alt": "ภาพวาดอนิเมะจาก AI ของหญิงสาวผมบ๊อบสีเงินสวมเสื้อคอเต่าสีดำกำลังอ่านหนังสือในห้องสมุด"
            },
            {
              "image": "cp-rain",
              "label": "คืนฝนตกในเมือง",
              "alt": "ภาพวาดอนิเมะจาก AI ของหญิงสาวผมบ๊อบสีเงินสวมเสื้อโค้ทสีเบจถือร่มใสในคืนฝนตก"
            },
            {
              "image": "cp-sea",
              "label": "ริมทะเลตอนพระอาทิตย์ตก",
              "alt": "ภาพวาดอนิเมะจาก AI ของหญิงสาวผมบ๊อบสีเงินสวมเสื้อโค้ทสีเบจยืนอยู่ริมทะเลตอนพระอาทิตย์ตก"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings จะคงเดิมในทั้ง 3 ภาพ เปลี่ยนเฉพาะแท็กฉากที่อยู่ท้ายสุด โดยใช้โมเดลและ seed เดียวกัน"
        },
        {
          "type": "code",
          "caption": "แท็ก 8 ตัวแรกอธิบายตัวละครและไม่เปลี่ยนแปลงเลย เปลี่ยนเฉพาะ 2 แท็กสุดท้าย (ฉาก) เท่านั้น",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "ในเครื่องมือสร้างภาพของ Aipictors การตั้งค่าของแต่ละภาพจะถูกเก็บไว้ใน ประวัติการสร้าง คุณสามารถโหลดการตั้งค่าจากภาพที่ชอบแล้วเปลี่ยนเฉพาะแท็กฉากเพื่อสร้างภาพถัดไปได้เลย"
        },
        {
          "type": "h2",
          "text": "มารยาทในการวาดแฟนอาร์ต"
        },
        {
          "type": "p",
          "text": "เมื่อวาดตัวละครที่มีอยู่แล้ว ควรตรวจสอบแนวทางปฏิบัติอย่างเป็นทางการและกฎของเว็บไซต์ที่คุณโพสต์ สำหรับบน Aipictors การเพิ่มชื่อตัวละครและชื่อซีรีส์เป็นแท็กจะช่วยให้แฟนคลับคนอื่นค้นหาผลงานของคุณได้ง่ายขึ้น"
        },
        {
          "type": "links",
          "title": "คอลเลกชันพรอมต์ตัวละคร",
          "items": [
            {
              "label": "ตัวละครและซีรีส์",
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
              "label": "ตัวละครออริจินัล",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "รวมแท็ก Danbooru สำหรับ AI วาดรูปอนิเมะ แบ่งตามหมวดหมู่",
      "description": "คู่มือรวมแท็ก Danbooru สำหรับเขียนพรอมต์ AI วาดรูปอนิเมะ แบ่งหมวดหมู่ทั้งคุณภาพ ทรงผม ดวงตา ท่าทาง ชุด พื้นหลัง แสง และ Negative Prompt",
      "summaryTitle": "รวมแท็ก Danbooru สำหรับ AI วาดรูปอนิเมะ",
      "summaryDescription": "รวมแท็กสำหรับเขียนพรอมต์อนิเมะ ทั้งทรงผม ดวงตา ชุด ท่าทาง พื้นหลัง แสง และ Negative Prompt ที่ใช้ได้จริง",
      "coverAlt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวที่โต๊ะทำงานในตอนกลางคืน เต็มไปด้วยสมุดบันทึกและกระดาษโน้ตสีสันสดใส",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "แท็ก Danbooru คือแท็กภาษาอังกฤษสั้นๆ ที่ใช้ระบุรายละเอียดในภาพอนิเมะ เนื่องจากโมเดลวาดรูปอนิเมะส่วนใหญ่ (เช่น SD1.5, SDXL, Illustrious, NoobAI และโมเดลสาย Pony) ถูกเทรนด้วยภาพที่ติดแท็กเหล่านี้ การเขียนพรอมต์ด้วยแท็ก Danbooru จึงเป็นวิธีที่แม่นยำที่สุดในการได้ภาพตามต้องการ รายการนี้จัดหมวดหมู่ตามแท็กที่ใช้ในเมนู เลือกจากคีย์เวิร์ด ของ Aipictors"
        },
        {
          "type": "h2",
          "text": "วิธีใช้แท็ก Danbooru ในพรอมต์"
        },
        {
          "type": "list",
          "items": [
            "ใช้ตัวอักษรภาษาอังกฤษตัวพิมพ์เล็ก เว้นวรรคและขีดล่างมีความหมายเหมือนกัน เช่น long hair และ long_hair คือแท็กเดียวกัน",
            "คั่นแท็กแต่ละตัวด้วยเครื่องหมายจุลภาค (comma)",
            "ลำดับที่แนะนำ: จำนวนตัวละคร (1girl) → ลักษณะภายนอก → อารมณ์และท่าทาง → สถานที่ → แสงและมุมกล้อง",
            "แท็กบางอย่าง เช่น spring (season) หรือ watercolor (medium) จะใช้เครื่องหมายวงเล็บเพื่อแยกความหมาย และเนื่องจากวงเล็บยังใช้สำหรับกำหนดน้ำหนักในหลายเครื่องมือ บางคนจึงอาจเขียนเลี่ยงเป็น spring \\(season\\)",
            "แท็กที่อยู่ด้านหน้าจะมีผลกับภาพมากกว่า ดังนั้นควรใส่แท็กที่สำคัญที่สุดไว้ลำดับแรกๆ"
          ]
        },
        {
          "type": "code",
          "caption": "ตัวอย่าง: เด็กสาวใต้ต้นซากุระ",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "แท็กคุณภาพ (Quality tags)"
        },
        {
          "type": "p",
          "text": "มักวางไว้ที่ต้นพรอมต์เสมอ สำหรับโมเดลสาย Illustrious แนะนำให้ใช้ amazing quality, very aesthetic และ newest ส่วนโมเดลสาย Pony จะใช้ score_9, score_8_up และ source_anime"
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "แท็กจำนวนคนและตัวละคร"
        },
        {
          "type": "p",
          "text": "กำหนดจำนวนคนในภาพก่อน การใช้ 1girl คู่กับ solo จะช่วยให้ได้ภาพตัวละครเดียวที่ชัดเจนขึ้น ส่วน no_humans ใช้สำหรับภาพทิวทัศน์ที่ไม่มีคน"
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "แท็กทรงผม"
        },
        {
          "type": "p",
          "text": "อธิบายความยาว (long hair), วิธีรวบผม (ponytail, twintails) และหน้าม้า (blunt bangs) แยกเป็นแท็ก โมเดลอนิเมะจะเข้าใจแท็กสั้นๆ เหล่านี้ได้ดีกว่าการเขียนเป็นประโยค"
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "เปลี่ยนเฉพาะแท็กทรงผม",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวผมหางม้า"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวผมบ๊อบสีดำ"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวถักเปียเดี่ยว"
            }
          ]
        },
        {
          "type": "h2",
          "text": "แท็กสีผม"
        },
        {
          "type": "p",
          "text": "ชื่อสี + hair หากต้องการมากกว่าหนึ่งสีให้ใช้ multicolored hair, two-tone hair หรือ gradient hair ส่วน colored inner hair คือการทำสีผมด้านใน"
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "แท็กดวงตา"
        },
        {
          "type": "p",
          "text": "ชื่อสี + eyes แท็กบางอย่างมาจากภาษาญี่ปุ่น เช่น tsurime (ตาเฉี่ยว), tareme (ตาตก) และ jitome (ตาปรือ)"
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "แท็กอารมณ์และสายตา"
        },
        {
          "type": "p",
          "text": "ผสมผสานการแสดงออกทางสีหน้า (smile, blush, pout) กับทิศทางการมอง (looking at viewer, looking back)"
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "แท็กท่าทางและการกระทำ"
        },
        {
          "type": "p",
          "text": "ท่าทางร่างกาย (standing, sitting), ท่าทางมือ (v, hand on hip) และสิ่งที่ถืออยู่ (holding umbrella, holding sword) ควรแยกเป็นแท็กต่างหาก"
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "แท็กเสื้อผ้าและชุด"
        },
        {
          "type": "p",
          "text": "ระบุชื่อชุดโดยตรง เช่น school uniform, serafuku (ชุดนักเรียนญี่ปุ่น), kimono, maid ใส่สีไว้ข้างหน้าหากต้องการระบุสี เช่น white shirt"
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "เปลี่ยนเฉพาะแท็กชุด",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวสวมเสื้อฮู้ด"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวสวมชุดกิโมโน"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวสวมชุดสูททำงาน"
            }
          ]
        },
        {
          "type": "h2",
          "text": "แท็กเครื่องประดับ"
        },
        {
          "type": "p",
          "text": "ที่คาดผม, หมวก, แว่นตา, ปีก และวงแหวน: รายละเอียดเล็กๆ ที่ช่วยให้ตัวละครดูโดดเด่น"
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "แท็กพื้นหลังและสถานที่"
        },
        {
          "type": "p",
          "text": "simple background และ white background เหมาะสำหรับภาพตัวละคร ส่วน outdoors, scenery และสถานที่เฉพาะ (classroom, cafe, shrine) จะช่วยสร้างบรรยากาศให้ภาพ"
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "แท็กสภาพอากาศ ช่วงเวลา และฤดูกาล"
        },
        {
          "type": "p",
          "text": "ช่วงเวลา (sunset, night), ท้องฟ้า (blue sky, starry sky) และธีมฤดูกาล (cherry blossoms, autumn leaves) ช่วยเปลี่ยนอารมณ์ของภาพได้มากที่สุด"
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "แท็กแสงและสี"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field และแท็กสี เช่น pastel colors หรือ vibrant colors ช่วยคุมโทนโดยรวมของภาพ"
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "เปลี่ยนเฉพาะแท็กแสงและสภาพอากาศ",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวที่มีแสงอาทิตย์ยามเย็นส่องจากด้านหลัง"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวในเมืองตอนกลางคืนที่มีแสงไฟนีออน"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "ภาพวาดอนิเมะที่สร้างโดย AI ของหญิงสาวท่ามกลางสายฝนภายใต้ท้องฟ้ามืดครึ้ม"
            }
          ]
        },
        {
          "type": "h2",
          "text": "แท็กองค์ประกอบภาพและมุมกล้อง"
        },
        {
          "type": "p",
          "text": "การจัดเฟรม (portrait, upper body, cowboy shot, full body) และตำแหน่งกล้อง (from above, from below, from side, dutch angle)"
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "แท็กสไตล์ศิลปะ"
        },
        {
          "type": "p",
          "text": "การเรนเดอร์และสื่อ: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)"
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "แท็ก Negative Prompt"
        },
        {
          "type": "p",
          "text": "สิ่งที่ไม่ต้องการให้ปรากฏในภาพให้ใส่ไว้ในช่อง Negative Prompt ไม่จำเป็นต้องใส่ทั้งหมด ให้เริ่มจากแท็กคุณภาพ แล้วค่อยเพิ่มแท็กเกี่ยวกับร่างกายหรือข้อความเฉพาะเมื่อพบปัญหาในภาพเท่านั้น"
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "เลือกแท็กในเครื่องมือสร้างภาพแทนการพิมพ์เอง"
        },
        {
          "type": "p",
          "text": "ในเครื่องมือสร้างภาพของ Aipictors ปุ่ม เลือกจากคีย์เวิร์ด ข้างช่องพรอมต์จะเปิดรายการแท็กสไตล์ Danbooru กว่า 479 รายการที่แบ่งตามหมวดหมู่ คุณสามารถค้นหา กดเพื่อเพิ่มแท็ก และใช้ ชุดแนะนำ หรือ ใช้ล่าสุด ได้ นอกจากนี้ยังมีเมนูเดียวกันในช่อง Negative Prompt คุณสามารถสร้างภาพได้ฟรีทุกวันเมื่อเข้าสู่ระบบ"
        },
        {
          "type": "links",
          "title": "ลองใช้แท็กเหล่านี้",
          "items": [
            {
              "label": "สร้างด้วยพรอมต์นี้",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "เครื่องมือสร้างภาพ AI ฟรี",
              "to": "/generation"
            },
            {
              "label": "วิธีเขียนพรอมต์ AI อนิเมะ",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "คอลเลกชันพรอมต์",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "วิธีสร้างและโพสต์รูป AI บน Aipictors (ใช้งานฟรี)",
      "description": "สอนวิธีสร้างรูป AI ด้วยเครื่องมือฟรีบน Aipictors พร้อมวิธีโพสต์ผลงานและแชร์พรอมต์เพื่อให้คนอื่นได้เรียนรู้และนำไปต่อยอด",
      "summaryTitle": "จากขั้นตอนการสร้างสู่การโพสต์บน Aipictors",
      "summaryDescription": "สร้างรูปภาพด้วยเครื่องมือฟรีและโพสต์ผลงานพร้อมแชร์พรอมต์ของคุณ",
      "coverAlt": "ภาพประกอบ AI รูปโต๊ะทำงานบรรยากาศอบอุ่นที่มีแล็ปท็อปแสดงภาพอนิเมะสีสันสดใส แท็บเล็ตวาดรูป และต้นไม้ในแสงยามเช้า",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors เป็นเว็บไซต์สำหรับโพสต์และรับชมผลงานศิลปะ AI พร้อมเครื่องมือสร้างรูปภาพในตัว คู่มือนี้จะแนะนำขั้นตอนทั้งหมดตั้งแต่การสร้างรูปไปจนถึงการโพสต์ผลงาน"
        },
        {
          "type": "h2",
          "text": "1. สร้างบัญชีผู้ใช้"
        },
        {
          "type": "p",
          "text": "การสมัครสมาชิกไม่มีค่าใช้จ่าย คุณสามารถลงทะเบียนด้วยอีเมลหรือบัญชีโซเชียลมีเดีย เมื่อเข้าสู่ระบบแล้ว คุณจะสามารถสร้างรูปภาพ กดไลก์ แสดงความคิดเห็น และติดตามครีเอเตอร์คนอื่นๆ ได้"
        },
        {
          "type": "h2",
          "text": "2. สร้างรูปภาพด้วยเครื่องมือสร้างรูป"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "เปิดหน้าเครื่องมือสร้างรูป (www.aipictors.com/generation)",
            "เลือกโมเดลที่คุณต้องการใช้งาน",
            "ใส่พรอมต์และ Negative Prompt ที่ต้องการ",
            "ปรับขนาดรูปภาพและการตั้งค่าอื่นๆ จากนั้นกด สร้าง",
            "รูปภาพทุกรูปจะถูกเก็บไว้ใน ประวัติการสร้าง ให้คุณเลือกรูปที่ถูกใจได้เลย"
          ]
        },
        {
          "type": "tip",
          "text": "ผลงานที่แชร์ ข้อมูลการสร้าง จะแสดงพรอมต์บนหน้าผลงานเพื่อให้คนอื่นได้เรียนรู้จากคุณ ในหน้าคอลเลกชันพรอมต์ ปุ่ม สร้างด้วยพรอมต์นี้ จะเปิดหน้าเครื่องมือสร้างรูปพร้อมใส่พรอมต์นั้นให้โดยอัตโนมัติ"
        },
        {
          "type": "h2",
          "text": "3. โพสต์ผลงานของคุณ"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "เปิดหน้าโพสต์รูปภาพและใช้ เลือกจากประวัติการสร้าง เพื่อเลือกรูปของคุณ (คุณสามารถอัปโหลดรูปจากอุปกรณ์ของคุณได้เช่นกัน)",
            "ตั้งชื่อผลงานและเขียนคำอธิบาย",
            "เลือก เรตติ้ง (สำหรับทุกวัย, R15, R18 และอื่นๆ)",
            "เพิ่มแท็ก (สูงสุด 10 แท็ก มีระบบแนะนำแท็กอัตโนมัติให้)",
            "เลือกว่าจะแชร์ ข้อมูลการสร้าง (พรอมต์และการตั้งค่าต่างๆ) หรือไม่",
            "กดเผยแพร่ทันทีหรือเลือก ตั้งเวลาโพสต์"
          ]
        },
        {
          "type": "p",
          "text": "เมื่อคุณแชร์ข้อมูลการสร้าง พรอมต์และโมเดลจะปรากฏบนหน้าผลงานเพื่อช่วยเหลือผู้อื่น พรอมต์ที่แชร์อาจถูกนำไปนับรวมในคอลเลกชันพรอมต์ด้วย"
        },
        {
          "type": "h2",
          "text": "4. ช่วยให้คนอื่นค้นพบผลงานของคุณ"
        },
        {
          "type": "list",
          "items": [
            "ใส่แท็กชื่อตัวละคร ชื่อซีรีส์ และสิ่งที่วาด (เช่น cat ears, scenery เป็นต้น)",
            "เข้าร่วม หัวข้อประจำวัน และกิจกรรมต่างๆ",
            "ลองใช้ คะแนน AI เพื่อรับคำแนะนำและคะแนนสำหรับผลงานของคุณ"
          ]
        },
        {
          "type": "links",
          "title": "อ่านเพิ่มเติม",
          "items": [
            {
              "label": "วิธีเขียนพรอมต์ AI วาดรูปอนิเมะ",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "เกี่ยวกับเครื่องมือสร้างรูปภาพ",
              "to": "/generation/about"
            },
            {
              "label": "ช่วยเหลือ",
              "to": "/help"
            },
            {
              "label": "หัวข้อประจำวัน",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "เทคนิค AI วาดรูป: วิธีแก้ปัญหาโลโก้และสัญลักษณ์ไม่พึงประสงค์",
      "description": "รวมเทคนิคการเขียนพรอมต์และ Negative Prompt เพื่อป้องกันไม่ให้ AI วาดโลโก้ สัญลักษณ์ หรือลายน้ำติดมาในรูปภาพ พร้อมวิธีตรวจสอบก่อนโพสต์ผลงาน",
      "summaryTitle": "เทคนิค AI วาดรูปที่ควรรู้",
      "summaryDescription": "วิธีป้องกันไม่ให้ AI วาดสัญลักษณ์หรือโลโก้ที่ไม่ต้องการติดมาในภาพ",
      "coverAlt": "ภาพวาด AI ของแกลเลอรีศิลปะขนาดเล็กที่อบอุ่น มีรูปภาพสีสันสดใสใส่กรอบแขวนอยู่บนผนังและแสงไฟที่ดูสบายตา",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "บางครั้ง AI อาจวาดสิ่งที่ไม่ได้ระบุไว้ในพรอมต์ออกมา แม้ส่วนใหญ่จะไม่ใช่ปัญหาใหญ่ แต่การตรวจสอบให้ดีก่อนโพสต์จะช่วยให้ผลงานของคุณดูเป็นมืออาชีพและน่าประทับใจสำหรับผู้ชม"
        },
        {
          "type": "h2",
          "text": "สิ่งที่มักจะติดมากับภาพ"
        },
        {
          "type": "list",
          "items": [
            "สัญลักษณ์กากบาทสีแดง (red cross): การใช้สัญลักษณ์นี้มีข้อจำกัดทางกฎหมาย ซึ่งมักจะปรากฏบนชุดพยาบาลหรือกล่องปฐมพยาบาล แนะนำให้ใช้ green cross หรือ heart symbol แทนจะปลอดภัยกว่า",
            "โลโก้ของแบรนด์หรือบริษัทจริง: สัญลักษณ์ที่ดูคล้ายโลโก้มักจะปรากฏบนเสื้อผ้า ป้าย หรือกระป๋อง",
            "ข้อความที่อ่านไม่ออก ลายเซ็น หรือลายน้ำ: สิ่งเหล่านี้อาจรบกวนสายตาและอาจดูเหมือนเป็นการนำลายเซ็นของผู้อื่นมาใช้",
            "ใบหน้าที่ดูเหมือนบุคคลจริงมากเกินไป: ภาพที่สร้างให้ดูคล้ายคนดังอาจทำให้เกิดปัญหาหรือความไม่พอใจต่อบุคคลนั้นได้"
          ]
        },
        {
          "type": "h2",
          "text": "วิธีป้องกันเมื่อสร้างภาพ"
        },
        {
          "type": "list",
          "items": [
            "เพิ่มลงใน Negative Prompt: การใส่ logo, text, watermark, signature และ red cross จะช่วยลดโอกาสการเกิดสิ่งเหล่านี้ได้",
            "สำหรับฉากพยาบาลหรือโรงพยาบาล ให้ระบุสัญลักษณ์อื่นในพรอมต์แทน เช่น green cross หรือ heart symbol",
            "หากยังมีสิ่งเหล่านี้ติดมา ให้เลือกภาพอื่นหรือลองสร้างใหม่ด้วย seed อื่น"
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "ตัวอย่าง Negative Prompt"
        },
        {
          "type": "h2",
          "text": "ก่อนที่คุณจะโพสต์"
        },
        {
          "type": "list",
          "items": [
            "ซูมดูรายละเอียดตามขอบภาพและพื้นหลังเพื่อตรวจสอบหาสิ่งที่ไม่ต้องการ",
            "เลือก Rating ให้เหมาะสมกับเนื้อหา (เช่น all ages, R15, R18)"
          ]
        },
        {
          "type": "tip",
          "text": "หากไม่แน่ใจ โปรดอ่านกฎระเบียบ หากพบผลงานที่มีปัญหา สามารถใช้เมนู รายงานปัญหา จากจุดสามจุดบนหน้าผลงานเพื่อแจ้งทีมงานได้"
        },
        {
          "type": "links",
          "title": "อ่านเพิ่มเติม",
          "items": [
            {
              "label": "Negative Prompt",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "กฎระเบียบ",
              "to": "/guideline"
            },
            {
              "label": "ตั้งแต่การสร้างจนถึงการโพสต์",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
