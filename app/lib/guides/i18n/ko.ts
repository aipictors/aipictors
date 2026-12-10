import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の ko の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_KO: GuideLocaleText = {
  "index": {
    "title": "AI 그림 가이드: 프롬프트 작성법, Danbooru 태그 및 모델 추천",
    "heading": "AI 그림 가이드",
    "description": "Aipictors에서 제공하는 AI 그림 입문 가이드. AI 그림 프롬프트 작성법, 네거티브 프롬프트 설정, Danbooru 태그 활용법, Stable Diffusion 모델 추천 등 고퀄리티 AI 이미지를 생성하기 위한 필수 팁을 확인하세요."
  },
  "articles": {
    "features": {
      "title": "Aipictors 기능 및 요금제 안내: 무료 AI 그림 생성 사이트",
      "description": "Aipictors에서 매일 10장 무료 생성, 8,000개 이상의 포즈가 있는 3D 스튜디오, AI Composition, LoRA 학습, AI 영상 제작 및 커뮤니티 기능을 활용해 보세요. 각 요금제별 혜택과 가격을 한눈에 확인하세요.",
      "summaryTitle": "Aipictors 기능 및 요금제 총정리",
      "summaryDescription": "무료 이미지 생성, 3D 스튜디오, LoRA 학습, AI 영상 제작, 커뮤니티 기능 및 요금제별 혜택 안내",
      "coverAlt": "모니터에 작품이 떠 있고 나무 관절 인형과 펜 타블렛이 놓인 책상에서 작업하는 여성의 AI 생성 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors는 AI로 이미지와 영상을 생성하고 작품으로 게시할 수 있는 사이트입니다. 브라우저에서 바로 실행되므로 별도의 설치가 필요 없으며 고성능 PC도 필요하지 않습니다. 이 가이드에서는 현재 사용할 수 있는 기능들을 스크린샷과 함께 살펴보고, 마지막으로 요금제별 가격을 안내합니다."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Aipictors의 마스코트 픽터짱의 4컷 만화: 하루 10장 무료, 다양한 모델과 LoRA, AI 구도가 있는 3D 스튜디오, 고를 수 있는 8,014종의 포즈",
          "caption": "픽터짱의 4컷 만화 특별편 1: Aipictors에서 만들기 (포즈 수는 2026년 12월 기준)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "픽터짱의 4컷 만화: LoRA 학습과 공유, 소리가 있는 AI 영상, 70만 점 이상의 작품, 댓글 자동 번역이 되는 16개 언어",
          "caption": "픽터짱의 4컷 만화 특별편 2: Aipictors에서 넓어지는 세계"
        },
        {
          "type": "h2",
          "text": "AI 이미지 생성기: 매일 10장 무료"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Aipictors 생성기: 그림을 설명하는 텍스트를 입력하고 생성하기 버튼을 누르는 단일 텍스트 박스",
          "title": "매일 10장 무료 생성, 모바일에서도 동일하게 이용",
          "badge": "Free",
          "text": "로그인하면 매일 최대 10장의 이미지를 무료로 생성할 수 있습니다. 문장으로 그림을 설명하는 것부터 시작할 수 있으며, 휴대폰 브라우저에서도 동일하게 작동합니다.",
          "to": "/generation",
          "linkLabel": "생성기 열기"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "생성기 내 모델 선택: 일러스트, 세미 리얼, 실사 및 배경 모델과 스타일 샘플",
          "title": "다양한 모델과 LoRA 및 ControlNet 지원",
          "badge": "Free",
          "text": "애니메이션 스타일부터 실사 스타일까지, SDXL, Illustrious, Pony, SD1.5 및 최신 Z-Image Turbo를 포함한 다양한 모델을 선택하세요. 스타일이나 캐릭터를 위해 LoRA를 추가하거나, ControlNet을 사용하여 포즈나 선화로부터 이미지를 생성할 수 있습니다. LoRA 목록에는 선택한 모델과 호환되는 LoRA만 표시되므로 효과가 없는 모델을 추가할 염려가 없습니다.",
          "to": "/models",
          "linkLabel": "모델 둘러보기"
        },
        {
          "type": "h2",
          "text": "구도 설정 및 나만의 모델 만들기"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "3D 스튜디오: 교실 장면에 배치된 관절 인형을 이동하고 회전시키는 컨트롤",
          "title": "3D 구도로 생성하기",
          "text": "관절 인형을 배치하고 포즈와 카메라 각도를 설정한 뒤, 해당 구도를 이미지로 변환하세요. 장면과 소품을 추가할 수 있어 말로 설명하기 어려운 위치와 각도를 설정할 수 있습니다.",
          "to": "/generation/studio",
          "linkLabel": "3D 스튜디오 열기"
        },
        {
          "type": "list",
          "items": [
            "AI Composition (2026년 12월 신규 기능): 장면을 문장으로 설명하면 AI가 인물의 배치, 포즈, 가구, 소품, 배경 및 카메라를 자동으로 설정합니다. 생성 후에도 모든 요소를 수정할 수 있습니다. 1회 사용 시 3코인이 소모되며, 요금제에 따라 일일 사용 제한이 늘어납니다.",
            "12개 카테고리의 8,014개 포즈 라이브러리와 프레임 단위로 확인 가능한 900개의 모션 클립(2026년 12월 기준).",
            "교실 책상, 사무용 의자, 침대부터 우산, 벚나무, 자판기, 자전거, 동물까지 장면에 배치할 수 있는 724개의 소품 및 세트 피스(2026년 12월 기준).",
            "Hip IK, 52가지 손 모양, 포즈 복사 및 대칭 기능, 사진에서 포즈를 트레이싱하기 위한 참조 이미지 보드."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "포즈 참조 라이브러리를 탐색하는 데 사용되는 관절 인형이 배치된 3D 스튜디오",
          "title": "무료 포즈 참조 라이브러리",
          "badge": "Free",
          "text": "로그인 없이 카테고리별로 8,014개의 모든 포즈를 찾아보거나 키워드로 검색하세요. 어떤 포즈든 3D 스튜디오에서 열어 생성에 활용하거나 그림 그리기 참조용으로 사용할 수 있습니다.",
          "to": "/generation/poses",
          "linkLabel": "포즈 둘러보기"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "LoRA 학습 페이지: 몇 장의 이미지로 만들어진 캐릭터 LoRA 다이어그램",
          "title": "나만의 LoRA 학습하기",
          "badge": "Lite 이상",
          "text": "자신의 그림이나 오리지널 캐릭터 이미지로 LoRA를 생성하고 즉시 생성에 활용하세요. 요금제에 따라 월 1~2회의 무료 학습이 포함되어 있으며, 이후에는 1회당 450코인이 소모됩니다.",
          "to": "/models/train",
          "linkLabel": "LoRA 학습 정보"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "모델 업로드 페이지: 업로드 규칙 및 URL로 추가 버튼",
          "title": "LoRA 및 체크포인트 업로드 및 공유",
          "text": "직접 만든 모델이나 재배포가 허용된 모델을 업로드하면 누구나 Aipictors 생성기에서 사용할 수 있습니다. Civitai의 모델은 페이지 URL을 붙여넣기만 하면 가져올 수 있습니다. 기본 모델(SDXL, Illustrious, Pony, SD1.5, Z-Image 등)은 파일에서 자동으로 감지되므로 Z-Image LoRA는 Z-Image Turbo에서 바로 사용할 수 있습니다.",
          "to": "/models/upload",
          "linkLabel": "모델 업로드"
        },
        {
          "type": "h2",
          "text": "생성기 내 유용한 도구들"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "헤어스타일, 표정 등 미리 준비된 세트와 카테고리가 있는 키워드에서 선택 대화창",
          "title": "키워드 선택, 이미지 기반 생성, 배경 제거",
          "text": "프롬프트를 처음부터 작성할 필요 없이 헤어스타일이나 표정 같은 키워드(Danbooru 태그)를 탭하여 구성하세요. 생성된 이미지의 배경을 제거하여 누끼 이미지로 활용할 수도 있습니다.",
          "to": "/generation",
          "linkLabel": "생성기 열기"
        },
        {
          "type": "list",
          "items": [
            "이미지 투 이미지(img2img) 및 수정하고 싶은 부분만 다시 그리기: Lite 이상",
            "그리는 대로 실시간으로 업데이트되는 실시간 생성",
            "정해진 시간에 일괄 생성하는 예약 생성 및 대기 시간을 줄여주는 빠른 모드: Standard 이상"
          ]
        },
        {
          "type": "h2",
          "text": "AI 영상 생성기"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "이미지 투 비디오, 텍스트 투 비디오, 5초/10초/15초 등 옵션이 나열된 AI 영상 생성 페이지",
          "title": "이미지나 텍스트로 소리가 포함된 영상 제작",
          "text": "생성한 이미지나 게시한 작품에 생동감을 불어넣거나 텍스트만으로 영상을 만드세요. 영상은 5초, 10초, 15초 길이로 720p 또는 1080p 해상도를 지원하며 소리가 포함됩니다. 요금제에 따라 월간 무료 이용량이 제공됩니다.",
          "to": "/video-generation",
          "linkLabel": "영상 생성 열기"
        },
        {
          "type": "h2",
          "text": "작품을 게시하고 함께 즐기기"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "일간 상위 3개 작품이 왕관과 함께 표시되는 랭킹 페이지",
          "title": "70만 개 이상의 작품과 커뮤니티",
          "badge": "Free",
          "text": "70만 개 이상의 작품이 게시되어 있습니다. 마음에 드는 작품의 프롬프트와 설정을 사용하여 나만의 이미지를 생성하고, 오늘의 주제, 랭킹, 이벤트를 통해 내 작품을 알려보세요.",
          "to": "/rankings",
          "linkLabel": "랭킹 보기"
        },
        {
          "type": "list",
          "items": [
            "유료 리퀘스트: 좋아하는 크리에이터에게 커미션 의뢰",
            "서포트 코인: 코인으로 좋아하는 크리에이터 응원하기",
            "자동 댓글 번역: 전 세계 사람들과 모국어로 대화하기",
            "작품 감상 및 게시를 위한 iOS 및 Android 앱"
          ]
        },
        {
          "type": "h2",
          "text": "요금제"
        },
        {
          "type": "p",
          "text": "위 기능 대부분은 무료로 이용 가능합니다. 유료 요금제(Aipictors+)를 이용하면 생성당 이미지 수와 일일 생성 제한이 늘어나며, 이미지 투 이미지, LoRA 학습, 광고 제거 등의 혜택이 추가됩니다. 언제든지 해지할 수 있습니다."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "다음 읽을거리",
          "items": [
            {
              "label": "요금제 상세 비교",
              "to": "/plus"
            },
            {
              "label": "Aipictors에서 생성부터 게시까지",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "AI 그림 프롬프트 작성법",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "AI 그림 프롬프트 작성법: 기초부터 예시까지",
      "description": "Stable Diffusion에서 고퀄리티 애니메이션 AI 그림을 생성하는 프롬프트 작성법을 알아보세요. 태그 순서, (tag:1.2) 가중치 설정, 필수 품질 태그, 네거티브 프롬프트 활용법을 정리했습니다.",
      "summaryTitle": "AI 그림 프롬프트 작성 가이드",
      "summaryDescription": "Stable Diffusion 애니메이션 모델을 위한 태그 순서, 가중치, 품질 태그 및 프롬프트 작성 예시",
      "coverAlt": "봄날 벚꽃 아래 긴 갈색 머리 여성을 그린 AI 생성 애니메이션 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "프롬프트는 AI에게 무엇을 그릴지 지시하는 텍스트입니다. 같은 모델이라도 프롬프트에 따라 결과물이 완전히 달라집니다. 이 가이드에서는 SD1.5, SDXL, Illustrious 등 Stable Diffusion 애니메이션 모델에서 원하는 이미지를 더 빠르고 정확하게 얻기 위한 프롬프트 작성 기초를 다룹니다."
        },
        {
          "type": "h2",
          "text": "기본 공식: 피사체, 세부 묘사, 배경, 스타일"
        },
        {
          "type": "p",
          "text": "애니메이션 모델은 쉼표로 구분된 짧은 영어 태그를 사용할 때 가장 잘 작동합니다. 다음 순서로 생각해보세요: 무엇을 그릴 것인가(인물, 동물, 풍경), 어떤 모습인가(헤어스타일, 의상, 표정, 포즈), 배경은 어디인가(장소, 시간, 날씨), 전체적인 느낌은 어떤가(조명, 색감, 카메라 앵글)."
        },
        {
          "type": "code",
          "caption": "예시: 벚꽃 아래의 소녀",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "피사체: 1girl, cat, scenery",
            "외형: long hair, blue eyes, white dress",
            "표정과 포즈: smile, looking at viewer, sitting",
            "배경: cherry blossoms, night sky, cafe",
            "전체적인 느낌: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "같은 모델, 같은 seed, 다른 프롬프트",
          "items": [
            {
              "image": "pb-short",
              "label": "짧은 프롬프트만 사용 (1girl, smile)",
              "alt": "짧은 프롬프트로 생성된 AI 애니메이션 일러스트: 어두운 드레스를 입은 긴 흑발 여성"
            },
            {
              "image": "pb-full",
              "label": "공식에 맞춰 작성된 프롬프트",
              "alt": "공식에 맞춰 생성된 AI 애니메이션 일러스트: 벚꽃 아래 가디건을 입고 웃고 있는 긴 갈색 머리 여성"
            }
          ],
          "caption": "프롬프트를 짧게 쓰면 장소, 의상, 조명 등을 AI가 임의로 결정합니다. 위 공식대로 구체적으로 작성할수록 머릿속에 그렸던 이미지에 가까워집니다."
        },
        {
          "type": "p",
          "text": "많은 애니메이션 모델은 Danbooru 태그 기반의 이미지로 학습되었기 때문에 긴 문장보다 짧은 태그가 더 효과적입니다. 단, FLUX나 Gemini 같은 모델은 자연스러운 문장을 선호하므로 모델 설명을 확인하는 것이 좋습니다."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "카테고리별 Danbooru 태그 목록",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "태그 순서와 가중치"
        },
        {
          "type": "p",
          "text": "프롬프트 앞쪽에 배치된 태그일수록 영향력이 강합니다. 가장 중요한 요소를 맨 앞에 배치하세요. Stable Diffusion에서는 (tag:1.2)와 같이 괄호와 숫자를 사용하여 특정 태그의 가중치를 높일 수 있습니다. 1.0이 기본이며 1.1에서 1.3 사이가 적당합니다. 너무 높은 수치는 이미지를 왜곡시킬 수 있습니다."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "가중치 문법은 도구마다 다를 수 있습니다. 가중치가 제대로 적용되지 않는다면 괄호를 제거하고 해당 태그를 앞쪽으로 옮겨보세요."
        },
        {
          "type": "h2",
          "text": "품질 태그와 스타일"
        },
        {
          "type": "p",
          "text": "masterpiece, best quality, highly detailed 같은 품질 태그는 보통 프롬프트 맨 앞에 배치합니다. 모델마다 권장하는 태그 조합이 있습니다. 예를 들어 Animagine XL은 masterpiece, best quality, very aesthetic, absurdres를 권장합니다. 모델 다운로드 페이지나 해당 모델로 생성된 인기 이미지의 프롬프트를 참고하는 것이 가장 빠릅니다."
        },
        {
          "type": "compare",
          "title": "품질 태그 적용 여부에 따른 차이 (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "품질 태그 없음",
              "alt": "품질 태그 없이 생성된 벚꽃 아래 여성 일러스트"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score 등 추가",
              "alt": "품질 태그를 사용하여 생성된 벚꽃 아래 여성 일러스트"
            }
          ],
          "caption": "같은 seed를 사용하고 품질 태그(프롬프트 앞부분 및 네거티브 프롬프트)만 변경했습니다. 모델이 권장하는 태그를 사용하면 선과 색감이 훨씬 깔끔해집니다."
        },
        {
          "type": "h2",
          "text": "네거티브 프롬프트와 함께 사용하기"
        },
        {
          "type": "p",
          "text": "네거티브 프롬프트는 뭉개진 손, 텍스트, 낮은 품질 등 원하지 않는 요소를 지정합니다. worst quality, low quality, bad hands, text, watermark 등이 대표적입니다. 자세한 목록은 네거티브 프롬프트 가이드를 참고하세요."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "애니메이션 및 SDXL용 네거티브 프롬프트",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "인기 이미지의 프롬프트에서 배우기"
        },
        {
          "type": "p",
          "text": "Aipictors에서는 작성자가 생성 정보를 공개한 경우 프롬프트를 확인할 수 있습니다. 프롬프트 모음 페이지에서는 캐릭터, 태그, 모델별로 인기 있는 태그를 요약해 보여줍니다. 마음에 드는 프롬프트를 복사해 태그를 하나씩 바꿔가며 어떤 변화가 있는지 확인해보세요."
        },
        {
          "type": "links",
          "title": "프롬프트 모음 둘러보기",
          "items": [
            {
              "label": "모든 프롬프트 모음",
              "to": "/prompts"
            },
            {
              "label": "Hatsune Miku 프롬프트",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "풍경 프롬프트",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "고양이 귀 프롬프트",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "문제 해결 체크리스트"
        },
        {
          "type": "list",
          "items": [
            "태그가 너무 많지 않나요? 대략 30~40개 이상의 태그는 뒤로 갈수록 영향력이 거의 없습니다.",
            "상충되는 태그가 있나요? 예를 들어 short hair와 long hair를 동시에 사용하는 경우입니다.",
            "모델에 맞는 스타일인가요? 애니메이션 모델은 태그 위주로, FLUX나 Gemini는 문장 위주로 작성하세요.",
            "여러 장을 비교해보셨나요? 생성 시마다 우연에 의한 차이가 발생하므로 몇 번 생성해보고 프롬프트를 판단하세요."
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "애니메이션 AI 그림 네거티브 프롬프트 작성법 (SDXL & Illustrious)",
      "description": "AI 그림에서 네거티브 프롬프트의 역할과 SDXL, Illustrious 모델에 최적화된 사용법을 알아보세요. 손 뭉개짐, 저품질, 텍스트 제거 등 효과적인 프롬프트 구성 팁을 정리했습니다.",
      "summaryTitle": "애니메이션 AI 그림 네거티브 프롬프트 가이드",
      "summaryDescription": "복사해서 바로 쓰는 네거티브 프롬프트 리스트와 과도한 사용을 피하는 법을 확인하세요.",
      "coverAlt": "밝은 화실에서 캔버스에 그림을 그리는 여성을 그린 AI 애니메이션 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "네거티브 프롬프트는 모델에게 이미지에서 제외하고 싶은 요소를 알려주는 기능입니다. Stable Diffusion 모델에서 네거티브 프롬프트에 작성한 내용은 결과물에서 배제되는 방향으로 작용합니다. 주로 손 뭉개짐, 저품질, 불필요한 텍스트나 워터마크를 줄이는 데 사용됩니다."
        },
        {
          "type": "compare",
          "title": "네거티브 프롬프트 적용 전후 비교 (동일 프롬프트, 동일 seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "네거티브 프롬프트 없음",
              "alt": "네거티브 프롬프트를 사용하지 않고 생성한 벚꽃 아래 여성 AI 일러스트"
            },
            {
              "image": "np-il-on",
              "label": "네거티브 프롬프트 적용",
              "alt": "네거티브 프롬프트를 사용하여 생성한 벚꽃 아래 여성 AI 일러스트"
            }
          ],
          "caption": "Illustrious 기반 모델(flanimeIllustriousXL)에서 네거티브 프롬프트 유무에 따른 차이입니다."
        },
        {
          "type": "h2",
          "text": "복사해서 사용할 수 있는 기본 네거티브 프롬프트"
        },
        {
          "type": "code",
          "caption": "범용 네거티브 프롬프트",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "이미지 품질: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "신체 구조: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "불필요한 요소: text, signature, watermark, logo, username",
            "스타일 제어: 3d, realistic (애니메이션 스타일을 원할 때) 또는 anime (실사 스타일을 원할 때)"
          ]
        },
        {
          "type": "h2",
          "text": "Illustrious 및 Pony 모델용 네거티브 프롬프트"
        },
        {
          "type": "p",
          "text": "일부 모델 계열은 고유한 품질 태그를 사용합니다. Illustrious 기반 모델은 주로 worst aesthetic과 displeasing을, Pony 기반 모델은 score_6, score_5, score_4를 네거티브 프롬프트에 포함합니다. 모델 페이지에서 추천 세트를 확인하세요."
        },
        {
          "type": "code",
          "caption": "Illustrious 스타일 예시",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "과도한 사용은 금물"
        },
        {
          "type": "p",
          "text": "네거티브 프롬프트가 길다고 항상 좋은 것은 아닙니다. 태그를 너무 많이 넣으면 원하는 요소까지 약해져 그림이 평면적으로 보일 수 있습니다. 위 기본 리스트로 시작하여 특정 문제가 발생할 때만 태그를 하나씩 추가하세요."
        },
        {
          "type": "tip",
          "text": "많은 모델 제작자가 추천 네거티브 프롬프트를 공개하고 있습니다. 모델 설명란이나 해당 모델로 생성된 인기 이미지의 설정을 참고하세요."
        },
        {
          "type": "h2",
          "text": "네거티브 프롬프트가 적용되지 않는 모델"
        },
        {
          "type": "p",
          "text": "Gemini와 같이 문장으로 지시하는 모델은 네거티브 프롬프트 입력창이 없거나 다르게 작동할 수 있습니다. 이 경우 메인 프롬프트에 \"no text\" 또는 \"plain background\"와 같이 직접 지시사항을 작성하세요."
        },
        {
          "type": "h2",
          "text": "생성기에서 네거티브 태그 선택하기"
        },
        {
          "type": "p",
          "text": "Aipictors 생성기에서는 네거티브 프롬프트 입력 시 키워드에서 선택 기능을 통해 저품질, 신체 구조, 텍스트 및 로고 등으로 분류된 태그와 추천 세트를 간편하게 선택할 수 있습니다."
        },
        {
          "type": "links",
          "title": "다음 읽을거리",
          "items": [
            {
              "label": "애니메이션 AI 프롬프트 작성법",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "단부루 태그 리스트",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "모델 선택하는 방법",
              "to": "/guides/choose-model"
            },
            {
              "label": "무료 AI 이미지 생성기",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "스테이블 디퓨전 모델 추천 및 AI 그림 모델 선택 가이드",
      "description": "AI 그림 모델 선택법을 알아보세요. SD1.5, SDXL, Illustrious, FLUX, Gemini의 차이점과 애니메이션, 실사, 풍경 등 목적에 맞는 모델 선택 가이드를 제공합니다.",
      "summaryTitle": "스테이블 디퓨전 모델 추천 및 선택 가이드",
      "summaryDescription": "SD1.5, SDXL, Illustrious, FLUX, Gemini 모델별 특징과 용도별 추천 가이드",
      "coverAlt": "노을이 지는 떠 있는 섬 위의 도시와 폭포가 그려진 AI 생성 판타지 풍경화",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "같은 프롬프트를 사용해도 모델에 따라 결과물이 완전히 달라지므로, 모델 선택은 곧 그림의 화풍을 결정하는 것과 같습니다. 이 가이드에서는 Aipictors 이미지 생성기에서 사용할 수 있는 모델 유형을 예로 들어 설명합니다."
        },
        {
          "type": "h2",
          "text": "모델 계열"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: 가볍게 생성할 수 있으며 애니메이션부터 실사까지 다양한 모델이 존재합니다. 개성 강한 스타일의 모델이 많습니다.",
            "SDXL: 더 크고 정교한 디테일의 이미지를 생성합니다. Animagine XL이나 Illustrious 기반 모델 등 인기 있는 애니메이션 모델이 여기에 속하며, Danbooru 스타일 태그가 매우 잘 작동합니다.",
            "FLUX: 문장 형태의 프롬프트를 잘 이해하며, 이미지 내 텍스트를 정확하게 묘사하는 데 뛰어납니다.",
            "Gemini (Nano Banana): 자연스러운 문장으로 지시할 수 있으며, 참조 이미지를 활용한 편집 작업에 강점이 있습니다."
          ]
        },
        {
          "type": "p",
          "text": "모델 계열에 따라 프롬프트 작성 방식이 다릅니다. SD1.5와 SDXL은 쉼표로 구분된 영어 태그를 선호하는 반면, FLUX와 Gemini는 자연스러운 문장을 선호합니다. 모델을 변경할 때는 프롬프트도 그에 맞춰 수정하세요."
        },
        {
          "type": "compare",
          "title": "3가지 모델에서 같은 프롬프트 사용 시",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (애니메이션)",
              "alt": "애니메이션 모델로 생성한 카페에서 커피잔을 들고 있는 여성의 AI 일러스트"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (반실사)",
              "alt": "반실사 모델로 생성한 카페에서 커피잔을 들고 있는 여성의 AI 이미지"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (실사)",
              "alt": "실사 모델로 생성한 카페에서 커피잔을 들고 있는 여성의 AI 이미지"
            }
          ],
          "caption": "카페에서 커피잔을 들고 있는 여성, 동일한 seed 값 사용. 각 모델의 권장 사항에 따라 품질 태그를 적용했으며, 실사 모델에는 1woman, 30 years old 태그를 추가했습니다."
        },
        {
          "type": "h2",
          "text": "그림 목적에 따른 모델 선택"
        },
        {
          "type": "list",
          "items": [
            "애니메이션 캐릭터: SDXL 애니메이션 모델(Animagine, Illustrious 기반) 또는 SD1.5 일러스트 모델",
            "실사 인물: 반실사 또는 실사 모델. 조명 및 카메라 관련 태그(natural light, 35mm photo)가 효과적입니다.",
            "배경 및 풍경: 배경 특화 모델 또는 풍경 예시가 많은 모델",
            "상세한 문장 지시나 참조 이미지 활용: FLUX 또는 Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "먼저 예시 이미지를 확인하세요"
        },
        {
          "type": "p",
          "text": "모델 설명만으로는 실제 결과물을 예측하기 어렵습니다. Aipictors는 이미지마다 사용된 모델을 기록하므로, 모델별 이미지와 자주 사용되는 프롬프트를 비교할 수 있습니다. 마음에 드는 이미지의 모델과 프롬프트를 직접 사용해보는 것이 가장 빠른 시작 방법입니다."
        },
        {
          "type": "links",
          "title": "모델별 프롬프트 모음",
          "items": [
            {
              "label": "모든 모델",
              "to": "/prompts#models"
            },
            {
              "label": "animagine-xl-3.0 프롬프트",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "blue_pencil-v10 프롬프트",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "GeminiNanoBanana 프롬프트",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "비용 및 일일 제한"
        },
        {
          "type": "p",
          "text": "Aipictors 생성기는 무료 계정으로 매일 사용할 수 있습니다. 이미지당 소모량은 모델과 이미지 크기에 따라 다르며, 구독을 통해 일일 제한을 늘리고 더 많은 기능을 잠금 해제할 수 있습니다. 자세한 내용은 요금제 페이지를 확인하세요."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "무료 AI 이미지 생성기",
              "to": "/generation"
            },
            {
              "label": "요금제 및 혜택",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "AI 그림 캐릭터 고정하는 프롬프트 작성법",
      "description": "AI 그림에서 캐릭터의 외형을 유지하는 프롬프트 작성법을 소개합니다. 머리카락, 눈, 의상 태그를 고정하고 일관된 캐릭터를 생성하는 노하우를 확인하세요.",
      "summaryTitle": "AI 그림 캐릭터 고정 프롬프트 작성법",
      "summaryDescription": "캐릭터 프롬프트를 고정하여 여러 이미지에서 동일한 얼굴과 머리카락, 의상을 유지하는 방법을 알아봅니다.",
      "coverAlt": "비 오는 날 카페 창가에 앉아 있는 은발 단발머리에 베이지색 코트를 입은 여성의 AI 애니메이션 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "좋아하는 캐릭터나 나만의 오리지널 캐릭터(OC)를 그릴 때마다 외형이 달라져 고민인 경우가 많습니다. 프롬프트 작성 방식을 조금만 바꾸면 캐릭터 일관성을 크게 높일 수 있습니다."
        },
        {
          "type": "h2",
          "text": "캐릭터 이름에만 의존하지 마세요"
        },
        {
          "type": "p",
          "text": "일부 모델은 캐릭터 이름(주로 영어)만으로도 특징을 잘 잡아내지만, 모델마다 이해도가 다를 수 있습니다. 헤어스타일, 머리색, 눈 색깔, 의상, 액세서리 등 시각적 특징을 함께 기술하는 것이 좋습니다."
        },
        {
          "type": "code",
          "caption": "예시: 시각적 특징 추가하기",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "카테고리별 헤어, 눈, 의상 태그",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "오리지널 캐릭터: 캐릭터 프롬프트 고정하기"
        },
        {
          "type": "list",
          "items": [
            "헤어스타일, 색상, 눈 색깔, 체형, 의상을 결정하고 항상 같은 순서로 동일한 태그를 사용하세요.",
            "장면(장소, 포즈, 표정)은 프롬프트의 뒷부분에 배치하고, 이 부분만 변경하세요.",
            "모델이 바뀌면 같은 프롬프트라도 얼굴이 달라지므로, 동일한 모델을 계속 사용하는 것이 중요합니다.",
            "마음에 드는 이미지가 나오면 해당 프롬프트와 설정을 저장해 두세요."
          ]
        },
        {
          "type": "compare",
          "title": "고정된 캐릭터 태그, 변경되는 장면 태그",
          "items": [
            {
              "image": "cp-library",
              "label": "도서관에서 독서 중",
              "alt": "도서관에서 책을 읽고 있는 은발 단발머리에 검은색 터틀넥을 입은 여성의 AI 애니메이션 일러스트"
            },
            {
              "image": "cp-rain",
              "label": "비 오는 도시의 밤",
              "alt": "비 오는 밤 투명 우산을 들고 있는 은발 단발머리에 베이지색 코트를 입은 여성의 AI 애니메이션 일러스트"
            },
            {
              "image": "cp-sea",
              "label": "해 질 녘 바닷가",
              "alt": "해 질 녘 바닷가에 서 있는 은발 단발머리에 베이지색 코트를 입은 여성의 AI 애니메이션 일러스트"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings 태그는 세 이미지 모두 동일하게 유지하고, 마지막의 장면 태그만 변경합니다. 모델과 seed 값도 동일하게 설정합니다."
        },
        {
          "type": "code",
          "caption": "앞의 8개 태그는 캐릭터를 설명하며 고정하고, 마지막 2개 태그(장면)만 변경합니다.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Aipictors 생성기에서는 생성 내역에 각 이미지의 설정이 저장됩니다. 마음에 드는 이미지의 설정을 불러온 뒤, 장면 태그만 수정하여 다음 이미지를 생성해 보세요."
        },
        {
          "type": "h2",
          "text": "팬아트 에티켓"
        },
        {
          "type": "p",
          "text": "기존 캐릭터를 그릴 때는 공식 가이드라인과 게시하는 사이트의 규칙을 확인하세요. Aipictors에서는 캐릭터 이름과 시리즈 이름을 태그로 추가하면 다른 팬들이 작품을 찾기 쉬워집니다."
        },
        {
          "type": "links",
          "title": "캐릭터 프롬프트 모음",
          "items": [
            {
              "label": "캐릭터 및 시리즈",
              "to": "/prompts#characters"
            },
            {
              "label": "하츠네 미쿠",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "원신",
              "to": "/prompts/tags/原神"
            },
            {
              "label": "홀로라이브",
              "to": "/prompts/tags/ホロライブ"
            },
            {
              "label": "오리지널 캐릭터",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "AI 그림 프롬프트 작성법: 카테고리별 Danbooru 태그 완벽 가이드",
      "description": "AI 애니메이션 그림을 위한 Danbooru 태그 가이드입니다. 품질, 헤어, 눈, 표정, 포즈, 의상, 배경, 조명, 카메라 및 네거티브 프롬프트 태그를 카테고리별로 정리했습니다.",
      "summaryTitle": "AI 그림 프롬프트: 카테고리별 Danbooru 태그 정리",
      "summaryDescription": "애니메이션 모델에서 잘 작동하는 헤어, 눈, 의상, 포즈, 배경, 조명 및 네거티브 태그를 확인하세요.",
      "coverAlt": "밤에 노트북과 알록달록한 메모지로 가득 찬 책상 앞에 앉아 있는 여성을 그린 AI 생성 애니메이션 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru 태그는 애니메이션 일러스트를 설명하는 짧은 영어 태그입니다. 대부분의 애니메이션 이미지 모델(SD1.5 애니메이션 체크포인트, SDXL, Illustrious, NoobAI 및 Pony 기반 모델)은 이러한 태그로 학습되었기 때문에, Danbooru 태그를 사용하여 프롬프트를 작성하는 것이 원하는 결과를 얻는 가장 확실한 방법입니다. 이 목록은 카테고리별로 정리되어 있으며, Aipictors 이미지 생성기의 키워드에서 선택 기능과 동일한 태그를 사용합니다."
        },
        {
          "type": "h2",
          "text": "프롬프트에서 Danbooru 태그 활용법"
        },
        {
          "type": "list",
          "items": [
            "소문자 영어를 사용합니다. 공백과 밑줄은 동일하게 취급됩니다. 예를 들어 long hair와 long_hair는 같은 태그입니다.",
            "태그는 쉼표로 구분합니다.",
            "권장 순서: 캐릭터 수(1girl) → 외형 → 표정 및 포즈 → 장소 → 조명 및 카메라",
            "spring (season)이나 watercolor (medium)처럼 여러 의미를 가진 단어는 괄호로 구분합니다. 많은 도구에서 괄호가 가중치를 의미하므로, spring \\(season\\)과 같이 이스케이프 처리를 하기도 합니다.",
            "앞쪽에 배치된 태그일수록 영향력이 강하므로, 중요한 태그를 먼저 입력하세요."
          ]
        },
        {
          "type": "code",
          "caption": "예시: 벚꽃 아래의 소녀",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "품질 관련 태그"
        },
        {
          "type": "p",
          "text": "보통 프롬프트의 맨 앞에 배치합니다. Illustrious 기반 모델에는 amazing quality, very aesthetic, newest가 권장되며, Pony 기반 모델에는 score_9, score_8_up, source_anime이 주로 사용됩니다."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "인물 및 캐릭터 수"
        },
        {
          "type": "p",
          "text": "그림에 누가 나올지 먼저 결정하세요. 1girl과 solo를 조합하면 한 명의 캐릭터가 나올 확률이 높아지며, 배경만 원할 때는 no humans 태그를 사용합니다."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "헤어스타일 태그"
        },
        {
          "type": "p",
          "text": "길이(long hair), 묶은 방식(ponytail, twintails), 앞머리(blunt bangs)를 각각 별도의 태그로 설명하세요. 애니메이션 모델은 문장보다 이러한 짧은 태그에 훨씬 더 잘 반응합니다."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "헤어스타일 태그만 변경",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "포니테일을 한 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "검은색 단발머리 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "한 갈래로 땋은 머리를 한 여성의 AI 생성 애니메이션 일러스트"
            }
          ]
        },
        {
          "type": "h2",
          "text": "머리카락 색상 태그"
        },
        {
          "type": "p",
          "text": "색상 이름 + hair를 조합합니다. 두 가지 이상의 색상은 multicolored hair, two-tone hair, gradient hair를 사용하고, 안쪽 색상을 넣으려면 colored inner hair를 사용합니다."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "눈 관련 태그"
        },
        {
          "type": "p",
          "text": "색상 이름 + eyes를 조합합니다. tsurime(올라간 눈), tareme(처진 눈), jitome(반쯤 감긴 눈)처럼 일본어에서 유래한 태그도 있습니다."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "표정 및 시선 태그"
        },
        {
          "type": "p",
          "text": "표정(smile, blush, pout)과 시선(looking at viewer, looking back)을 조합하세요."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "포즈 및 동작 태그"
        },
        {
          "type": "p",
          "text": "신체 자세(standing, sitting), 손동작(v, hand on hip), 들고 있는 물건(holding umbrella, holding sword)은 모두 별도의 태그로 작성합니다."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "의상 및 복장 태그"
        },
        {
          "type": "p",
          "text": "의상 이름을 직접 입력하세요: school uniform, serafuku(세일러복), kimono, maid 등. 색상이 중요할 때는 white shirt처럼 앞에 색상을 붙입니다."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "의상 태그만 변경",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "후드티를 입은 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "기모노를 입은 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "비즈니스 정장을 입은 여성의 AI 생성 애니메이션 일러스트"
            }
          ]
        },
        {
          "type": "h2",
          "text": "액세서리 태그"
        },
        {
          "type": "p",
          "text": "머리 장식, 모자, 안경, 날개, 후광 등 캐릭터를 돋보이게 하는 작은 디테일을 추가하세요."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "배경 및 장소 태그"
        },
        {
          "type": "p",
          "text": "simple background나 white background는 캐릭터 시트용으로 적합하며, outdoors, scenery 및 특정 장소(classroom, cafe, shrine)는 그림의 배경을 설정해 줍니다."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "날씨, 시간대 및 계절 태그"
        },
        {
          "type": "p",
          "text": "시간대(sunset, night), 하늘(blue sky, starry sky), 계절 모티프(cherry blossoms, autumn leaves)는 그림의 분위기를 결정짓는 가장 중요한 요소입니다."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "조명 및 색감 태그"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field와 같은 조명 효과나 pastel colors, vibrant colors 같은 색감 태그로 전체적인 느낌을 조절하세요."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "조명 및 날씨 태그만 변경",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "노을을 배경으로 역광을 받는 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "네온사인이 켜진 밤의 도시 속 여성의 AI 생성 애니메이션 일러스트"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "흐린 날씨에 비를 맞는 여성의 AI 생성 애니메이션 일러스트"
            }
          ]
        },
        {
          "type": "h2",
          "text": "구도 및 카메라 태그"
        },
        {
          "type": "p",
          "text": "프레이밍(portrait, upper body, cowboy shot, full body)과 카메라 위치(from above, from below, from side, dutch angle)를 설정하세요."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "아트 스타일 태그"
        },
        {
          "type": "p",
          "text": "렌더링 및 매체: anime coloring, cel shading, watercolor(medium), pixel art, chibi, 1990s(style) 등을 사용합니다."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "네거티브 프롬프트 태그"
        },
        {
          "type": "p",
          "text": "원하지 않는 요소는 네거티브 프롬프트에 태그로 작성합니다. 모든 태그를 다 넣을 필요는 없습니다. 품질 관련 태그로 시작하여, 문제가 발생할 때만 신체나 텍스트 관련 태그를 추가하세요."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "직접 입력 대신 키워드에서 선택 사용하기"
        },
        {
          "type": "p",
          "text": "Aipictors 생성기에서 프롬프트 입력창 옆의 키워드에서 선택 버튼을 누르면 479개의 Danbooru 스타일 태그가 카테고리별로 분류된 창이 뜹니다. 검색하거나 탭하여 태그를 추가하고, 추천 세트나 최근 사용 태그를 활용해 보세요. 네거티브 프롬프트도 동일한 방식으로 선택할 수 있습니다. 계정을 생성하면 매일 무료로 이미지를 생성할 수 있습니다."
        },
        {
          "type": "links",
          "title": "이 태그들을 시도해 보세요",
          "items": [
            {
              "label": "예시 프롬프트로 생성하기",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "무료 AI 이미지 생성기",
              "to": "/generation"
            },
            {
              "label": "애니메이션 AI 프롬프트 작성법",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "네거티브 프롬프트",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "프롬프트 모음",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Aipictors AI 그림 생성 및 게시 방법 가이드",
      "description": "Aipictors 무료 AI 이미지 생성기로 그림을 만들고, 프롬프트와 생성 정보를 포함해 작품을 게시하여 공유하는 방법을 단계별로 상세히 안내합니다.",
      "summaryTitle": "Aipictors AI 그림 생성부터 게시까지",
      "summaryDescription": "무료 생성기로 이미지를 만들고 프롬프트를 포함해 작품을 게시하는 방법을 알아보세요.",
      "coverAlt": "노트북으로 화려한 애니메이션 스타일의 그림을 작업 중인 책상과 드로잉 태블릿, 식물이 놓인 아침 햇살이 비치는 AI 생성 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors는 AI 그림을 게시하고 감상할 수 있는 커뮤니티로, 자체 AI 이미지 생성기를 제공합니다. 이 가이드에서는 이미지 생성부터 작품 게시까지의 전체 과정을 설명합니다."
        },
        {
          "type": "h2",
          "text": "1. 계정 생성"
        },
        {
          "type": "p",
          "text": "회원가입은 무료입니다. 이메일 또는 소셜 계정으로 가입할 수 있습니다. 로그인하면 이미지를 생성할 수 있으며, 다른 창작자의 작품에 좋아요를 누르거나 댓글을 달고 팔로우할 수 있습니다."
        },
        {
          "type": "h2",
          "text": "2. 생성기에서 이미지 만들기"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "생성기 페이지(www.aipictors.com/generation)를 엽니다.",
            "사용할 모델을 선택합니다.",
            "프롬프트와 네거티브 프롬프트를 입력합니다.",
            "이미지 크기와 기타 설정을 조정한 후 생성하기를 누릅니다.",
            "모든 이미지는 생성 내역에 저장되므로 마음에 드는 이미지를 선택하세요."
          ]
        },
        {
          "type": "tip",
          "text": "생성 정보를 공유하는 작품은 페이지에 프롬프트가 표시되어 다른 사용자가 참고할 수 있습니다. 프롬프트 모음 페이지에서 이 프롬프트로 생성을 누르면 해당 프롬프트가 입력된 상태로 생성기가 열립니다."
        },
        {
          "type": "h2",
          "text": "3. 작품으로 게시하기"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "이미지 게시 페이지를 열고 생성 기록에서 선택을 사용하여 이미지를 고릅니다(기기에서 직접 이미지를 업로드할 수도 있습니다).",
            "제목과 설명을 작성합니다.",
            "연령 제한(전체 이용가, R15, R18 등)을 선택합니다.",
            "태그를 추가합니다(최대 10개, 자동 태그 추천 기능 사용 가능).",
            "생성 정보(프롬프트 및 설정) 공유 여부를 선택합니다.",
            "지금 게시하거나 예약 게시를 설정합니다."
          ]
        },
        {
          "type": "p",
          "text": "생성 정보를 공유하면 작품 페이지에 프롬프트와 모델이 표시되어 다른 사용자에게 도움이 됩니다. 공유된 프롬프트는 프롬프트 모음에 포함될 수 있습니다."
        },
        {
          "type": "h2",
          "text": "4. 작품 노출 늘리기"
        },
        {
          "type": "list",
          "items": [
            "캐릭터 이름, 작품명, 그림의 특징(cat ears, scenery 등)을 태그로 입력하세요.",
            "오늘의 주제 및 이벤트에 참여하세요.",
            "AI 평가 기능을 사용하여 작품에 대한 점수와 코멘트를 받아보세요."
          ]
        },
        {
          "type": "links",
          "title": "다음 읽을거리",
          "items": [
            {
              "label": "AI 그림 프롬프트 작성법",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "이미지 생성기 소개",
              "to": "/generation/about"
            },
            {
              "label": "도움말",
              "to": "/help"
            },
            {
              "label": "오늘의 주제",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "AI 그림 생성 팁: 로고, 적십자 등 원치 않는 요소 제거하기",
      "description": "AI 그림을 게시하기 전 꼭 알아두어야 할 팁입니다. AI가 자주 생성하는 로고나 마크를 프롬프트와 네거티브 프롬프트로 방지하는 방법, 게시 전 체크리스트를 확인해 보세요.",
      "summaryTitle": "누구나 즐길 수 있는 AI 그림 생성 팁",
      "summaryDescription": "AI가 자주 생성하는 원치 않는 마크를 방지하고 깔끔하게 생성하는 방법을 소개합니다.",
      "coverAlt": "벽에 다채로운 그림이 걸려 있고 따뜻한 조명이 비치는 아늑한 아트 갤러리를 묘사한 AI 생성 일러스트",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI는 때때로 의도하지 않은 요소를 그려내기도 합니다. 대부분은 큰 문제가 되지 않지만, 게시 전 몇 가지 사항을 확인하면 창작자와 감상자 모두에게 더 쾌적한 환경이 됩니다."
        },
        {
          "type": "h2",
          "text": "자주 발생하는 원치 않는 요소"
        },
        {
          "type": "list",
          "items": [
            "적십자 마크(흰색 바탕의 빨간 십자가): 법적으로 사용이 제한되어 있습니다. 구급상자나 간호사 복장에 자주 나타나므로, 대신 green cross나 heart symbol을 사용하는 것이 안전합니다.",
            "실제 기업 및 브랜드 로고: 의류, 간판, 캔 등에 로고와 유사한 마크가 나타날 수 있습니다.",
            "알아보기 힘든 텍스트, 서명, 워터마크: 그림의 완성도를 떨어뜨리며 타인의 서명으로 오해받을 수 있습니다.",
            "실존 인물과 너무 닮은 얼굴: 특정 유명인을 닮게 생성된 이미지는 당사자에게 불쾌감을 줄 수 있습니다."
          ]
        },
        {
          "type": "h2",
          "text": "생성 시 방지하는 방법"
        },
        {
          "type": "list",
          "items": [
            "네거티브 프롬프트에 logo, text, watermark, signature, red cross를 추가하면 발생 확률을 낮출 수 있습니다.",
            "구급이나 병원 관련 장면에서는 프롬프트에 green cross나 heart symbol과 같은 다른 형태를 명시하세요.",
            "그럼에도 불구하고 원치 않는 요소가 나타난다면, 다른 이미지를 선택하거나 seed를 변경하여 다시 생성해 보세요."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "네거티브 프롬프트 예시"
        },
        {
          "type": "h2",
          "text": "게시 전 체크리스트"
        },
        {
          "type": "list",
          "items": [
            "이미지를 확대하여 가장자리나 배경에 원치 않는 요소가 없는지 꼼꼼히 확인하세요.",
            "콘텐츠에 적합한 연령 제한(전체 이용가, R15, R18 등)을 설정하세요."
          ]
        },
        {
          "type": "tip",
          "text": "확신이 서지 않는다면 가이드라인을 읽어보세요. 문제가 있는 게시물을 발견하면 작품 페이지의 … 메뉴에서 문제 신고하기를 통해 운영팀에 알려주세요."
        },
        {
          "type": "links",
          "title": "다음 읽을거리",
          "items": [
            {
              "label": "네거티브 프롬프트",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "가이드라인",
              "to": "/guideline"
            },
            {
              "label": "생성부터 게시까지",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
