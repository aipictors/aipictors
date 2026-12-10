import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の vi の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_VI: GuideLocaleText = {
  "index": {
    "title": "Hướng dẫn vẽ tranh AI: Prompt Anime, Danbooru & Model",
    "heading": "Hướng dẫn vẽ tranh AI",
    "description": "Tổng hợp hướng dẫn miễn phí về cách viết prompt vẽ tranh AI anime, sử dụng negative prompt, tag Danbooru, chọn model Stable Diffusion tốt nhất và cách đăng tác phẩm lên Aipictors."
  },
  "articles": {
    "features": {
      "title": "Tính năng và bảng giá Aipictors: Công cụ vẽ tranh AI miễn phí",
      "description": "Khám phá Aipictors: 10 ảnh AI miễn phí mỗi ngày, studio 3D với 8.000+ tư thế, AI Composition, huấn luyện LoRA, video AI và cộng đồng nghệ thuật.",
      "summaryTitle": "Tính năng và bảng giá Aipictors",
      "summaryDescription": "Tạo ảnh miễn phí, studio 3D, huấn luyện LoRA, video AI, cộng đồng và chi tiết các gói dịch vụ.",
      "coverAlt": "Minh họa AI về một người phụ nữ làm việc tại bàn với màn hình hiển thị tác phẩm nghệ thuật, ma-nơ-canh vẽ gỗ và bảng vẽ điện tử",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors là nền tảng cho phép bạn tạo ảnh và video bằng AI rồi đăng tải thành tác phẩm. Vì chạy trực tiếp trên trình duyệt, bạn không cần cài đặt phần mềm hay sở hữu máy tính cấu hình mạnh. Hướng dẫn này sẽ giới thiệu các tính năng hiện có kèm ảnh chụp màn hình và bảng giá các gói dịch vụ."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Truyện tranh bốn khung của Pictor-chan, linh vật của Aipictors: tối đa 10 ảnh miễn phí mỗi ngày, nhiều mô hình và LoRA, studio 3D với Bố cục bằng AI và 8.014 tư thế để chọn",
          "caption": "Truyện tranh 4 khung của Pictor-chan, đặc biệt 1: Sáng tạo trên Aipictors (số tư thế tính đến tháng 12/2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Truyện tranh bốn khung của Pictor-chan: huấn luyện và chia sẻ LoRA, video AI có âm thanh, hơn 700.000 tác phẩm và 16 ngôn ngữ với bình luận tự động dịch",
          "caption": "Truyện tranh 4 khung của Pictor-chan, đặc biệt 2: Cùng phát triển với Aipictors"
        },
        {
          "type": "h2",
          "text": "Công cụ tạo ảnh AI: 10 ảnh miễn phí mỗi ngày"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Trình tạo ảnh Aipictors: một ô nhập văn bản duy nhất để bạn mô tả bức tranh và nhấn Tạo",
          "title": "10 ảnh miễn phí mỗi ngày, dùng được cả trên điện thoại",
          "badge": "Free",
          "text": "Đăng nhập để tạo tối đa 10 ảnh miễn phí mỗi ngày. Bạn có thể bắt đầu bằng cách mô tả bức tranh bằng một câu đơn giản, tính năng này hoạt động tương tự trên trình duyệt điện thoại.",
          "to": "/generation",
          "linkLabel": "Mở trình tạo ảnh"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Chọn model trong trình tạo: các model minh họa, bán thực, thực và phong cảnh với các mẫu phong cách",
          "title": "Nhiều model, cùng với LoRA và ControlNet",
          "badge": "Free",
          "text": "Lựa chọn từ nhiều model, từ phong cách anime đến ảnh thực tế, bao gồm SDXL, Illustrious, Pony, SD1.5 và Z-Image Turbo mới. Thêm LoRA để tạo phong cách hoặc nhân vật, hoặc dùng ControlNet để tạo ảnh từ tư thế hoặc nét vẽ. Danh sách LoRA chỉ hiển thị những cái tương thích với model bạn đã chọn, giúp tránh việc thêm LoRA không có tác dụng.",
          "to": "/models",
          "linkLabel": "Duyệt model"
        },
        {
          "type": "h2",
          "text": "Thiết lập bố cục và tạo model của riêng bạn"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Studio 3D: ma-nơ-canh vẽ được đặt trong cảnh lớp học với các nút điều khiển di chuyển và xoay",
          "title": "Tạo ảnh từ bố cục 3D",
          "text": "Đặt ma-nơ-canh, chỉnh tư thế và góc máy, sau đó chuyển bố cục đó thành ảnh. Bạn cũng có thể thêm cảnh và đạo cụ để thiết lập vị trí và góc độ khó mô tả bằng lời.",
          "to": "/generation/studio",
          "linkLabel": "Mở studio 3D"
        },
        {
          "type": "list",
          "items": [
            "AI Composition (mới từ tháng 12/2026): mô tả cảnh bằng một câu, AI sẽ tự đặt nhân vật, tư thế, nội thất, đạo cụ, hậu cảnh và góc máy cho bạn. Mọi thứ đều có thể chỉnh sửa sau đó. Mỗi lần sử dụng tốn 3 coins, với giới hạn hàng ngày tăng theo gói dịch vụ của bạn.",
            "Thư viện 8.014 tư thế chia làm 12 danh mục, cùng 900 clip chuyển động cho phép bạn tua từng khung hình để chọn tư thế (tính đến tháng 12/2026).",
            "724 đạo cụ và vật phẩm để đặt vào cảnh, từ bàn học, ghế văn phòng, giường đến ô, hoa anh đào, máy bán hàng tự động, xe đạp và động vật (tính đến tháng 12/2026).",
            "Hip IK, 52 hình dạng bàn tay, sao chép và phản chiếu tư thế, cùng bảng tham chiếu ảnh để vẽ theo tư thế từ ảnh mẫu."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Studio 3D với ma-nơ-canh đã được tạo tư thế, dùng để duyệt thư viện tham chiếu tư thế",
          "title": "Thư viện tư thế miễn phí",
          "badge": "Free",
          "text": "Duyệt toàn bộ 8.014 tư thế theo danh mục hoặc tìm kiếm bằng từ khóa, không cần đăng nhập. Mở bất kỳ tư thế nào trong studio 3D để dùng cho việc tạo ảnh hoặc làm tài liệu tham khảo vẽ.",
          "to": "/generation/poses",
          "linkLabel": "Duyệt tư thế"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "Trang Huấn luyện LoRA: sơ đồ hiển thị LoRA nhân vật được tạo từ vài tấm ảnh",
          "title": "Huấn luyện LoRA của riêng bạn",
          "badge": "Lite and up",
          "text": "Tạo LoRA từ ảnh tác phẩm hoặc nhân vật gốc của bạn và sử dụng ngay để tạo ảnh. Các gói dịch vụ bao gồm 1 đến 2 lần huấn luyện miễn phí mỗi tháng; sau đó, mỗi lần huấn luyện tốn 450 coins.",
          "to": "/models/train",
          "linkLabel": "Về huấn luyện LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "Trang Tải lên model: quy tắc tải lên và nút Thêm từ URL",
          "title": "Tải lên và chia sẻ LoRA và checkpoint",
          "text": "Tải lên các model bạn tạo hoặc các model cho phép phân phối lại để mọi người cùng sử dụng trong trình tạo Aipictors. Các model trên Civitai có thể được nhập chỉ bằng cách dán URL trang. Model nền (SDXL, Illustrious, Pony, SD1.5, Z-Image và nhiều hơn nữa) được tự động nhận diện từ file, vì vậy LoRA của Z-Image có thể dùng ngay với Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Tải lên model"
        },
        {
          "type": "h2",
          "text": "Các công cụ tiện ích trong trình tạo"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "Hộp thoại Chọn từ từ khóa với các bộ từ khóa có sẵn và danh mục như kiểu tóc và biểu cảm",
          "title": "Chọn từ khóa, tạo ảnh từ ảnh, xóa nền",
          "text": "Không cần viết prompt từ đầu: xây dựng prompt bằng cách chọn các từ khóa (tag Danbooru) như kiểu tóc và biểu cảm. Bạn cũng có thể xóa nền của ảnh đã tạo để sử dụng như một hình cắt.",
          "to": "/generation",
          "linkLabel": "Mở trình tạo ảnh"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) và vẽ lại phần bạn muốn sửa: Lite and up",
            "Tạo ảnh thời gian thực cập nhật hình ảnh khi bạn vẽ",
            "Tạo ảnh theo lịch trình cho các lô ảnh vào thời gian cố định, và chế độ nhanh để chờ đợi ngắn hơn: Standard and up"
          ]
        },
        {
          "type": "h2",
          "text": "Trình tạo video AI"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "Trang tạo video AI liệt kê image to video, text to video, 5, 10 và 15 giây và nhiều hơn nữa",
          "title": "Video có âm thanh từ ảnh hoặc văn bản",
          "text": "Tạo chuyển động cho ảnh bạn đã tạo hoặc tác phẩm bạn đã đăng, hoặc làm video chỉ từ văn bản. Video có độ dài 5, 10 hoặc 15 giây, độ phân giải 720p hoặc 1080p và bao gồm âm thanh. Các gói dịch vụ đi kèm hạn mức miễn phí hàng tháng.",
          "to": "/video-generation",
          "linkLabel": "Mở trình tạo video"
        },
        {
          "type": "h2",
          "text": "Đăng tác phẩm và cùng nhau thưởng thức"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "Trang Xếp hạng hiển thị ba tác phẩm hàng đầu mỗi ngày với biểu tượng vương miện",
          "title": "Hơn 700.000 tác phẩm và một cộng đồng",
          "badge": "Free",
          "text": "Hơn 700.000 tác phẩm đã được đăng tải. Sử dụng prompt và cài đặt của bất kỳ tác phẩm nào bạn thích để tạo tác phẩm của riêng mình, và giúp tác phẩm của bạn được chú ý thông qua các chủ đề hôm nay, bảng xếp hạng và sự kiện.",
          "to": "/rankings",
          "linkLabel": "Xem bảng xếp hạng"
        },
        {
          "type": "list",
          "items": [
            "Yêu cầu trả phí: đặt hàng tác phẩm từ các creator bạn yêu thích",
            "Support coins: ủng hộ các creator yêu thích bằng coins",
            "Dịch bình luận tự động: trò chuyện với mọi người trên thế giới bằng ngôn ngữ của riêng bạn",
            "Ứng dụng iOS và Android để duyệt và đăng tác phẩm"
          ]
        },
        {
          "type": "h2",
          "text": "Bảng giá"
        },
        {
          "type": "p",
          "text": "Hầu hết các tính năng trên đều miễn phí. Gói trả phí (Aipictors+) cung cấp nhiều ảnh hơn cho mỗi lần tạo và mỗi ngày, đồng thời bổ sung image to image, huấn luyện LoRA, không quảng cáo và hơn thế nữa. Bạn có thể hủy bất cứ lúc nào."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Đọc tiếp",
          "items": [
            {
              "label": "So sánh chi tiết các gói dịch vụ",
              "to": "/plus"
            },
            {
              "label": "Từ tạo ảnh đến đăng bài trên Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Cách viết prompt vẽ tranh AI anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Cách viết prompt vẽ tranh AI anime: Hướng dẫn cơ bản",
      "description": "Tìm hiểu cách viết prompt vẽ tranh AI anime cho Stable Diffusion: thứ tự tag, trọng số (tag:1.2), tag chất lượng, negative prompt và ví dụ thực tế.",
      "summaryTitle": "Hướng dẫn viết prompt vẽ tranh AI anime",
      "summaryDescription": "Cách sắp xếp tag, sử dụng trọng số, tag chất lượng và ví dụ cho các model anime trên Stable Diffusion",
      "coverAlt": "Tranh minh họa anime do AI tạo ra hình một cô gái tóc nâu dài dưới tán hoa anh đào vào ngày xuân",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Prompt là đoạn văn bản hướng dẫn model AI vẽ tranh. Với cùng một model, chỉ cần thay đổi prompt là bạn có thể nhận được kết quả hoàn toàn khác biệt. Hướng dẫn này sẽ giúp bạn nắm vững cách viết prompt cho các model anime trên Stable Diffusion (như SD1.5, SDXL, Illustrious, v.v.) để tạo ra bức ảnh đúng ý muốn nhanh hơn."
        },
        {
          "type": "h2",
          "text": "Công thức cơ bản: chủ thể, chi tiết, bối cảnh, phong cách"
        },
        {
          "type": "p",
          "text": "Các model anime hoạt động hiệu quả nhất với các tag tiếng Anh ngắn gọn, ngăn cách bằng dấu phẩy. Hãy tư duy theo thứ tự: đối tượng bạn muốn vẽ (người, động vật hoặc phong cảnh), đặc điểm ngoại hình (kiểu tóc, trang phục, biểu cảm và tư thế), bối cảnh (địa điểm, thời gian và thời tiết) và phong cách tổng thể (ánh sáng, màu sắc và góc máy)."
        },
        {
          "type": "code",
          "caption": "Ví dụ: cô gái dưới tán hoa anh đào",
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
          "title": "Cùng model, cùng seed, prompt khác nhau",
          "items": [
            {
              "image": "pb-short",
              "label": "Chỉ dùng prompt ngắn (1girl, smile)",
              "alt": "Tranh minh họa anime tạo từ prompt ngắn: một cô gái tóc đen dài mặc váy tối màu"
            },
            {
              "image": "pb-full",
              "label": "Prompt viết theo công thức",
              "alt": "Tranh minh họa anime một cô gái tóc nâu dài mỉm cười, mặc áo cardigan dưới tán hoa anh đào"
            }
          ],
          "caption": "Với prompt ngắn, model sẽ tự quyết định bối cảnh, trang phục và ánh sáng thay cho bạn. Viết prompt theo thứ tự sẽ giúp kết quả sát với hình dung của bạn hơn nhiều."
        },
        {
          "type": "p",
          "text": "Nhiều model anime được huấn luyện dựa trên các hình ảnh gắn tag từ các trang minh họa (Danbooru tags), vì vậy các tag ngắn thường hiệu quả hơn câu dài. Một số model như FLUX và Gemini lại ưu tiên câu văn tự nhiên, vì vậy hãy kiểm tra mô tả của từng model."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Danh sách tag Danbooru theo danh mục",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Thứ tự tag và trọng số"
        },
        {
          "type": "p",
          "text": "Các tag ở đầu prompt thường có ảnh hưởng mạnh hơn, vì vậy hãy đặt nội dung quan trọng nhất lên trước. Trong Stable Diffusion, bạn có thể tăng trọng số cho một tag bằng cách dùng dấu ngoặc đơn và con số, ví dụ (tag:1.2). 1.0 là mức bình thường, từ 1.1 đến 1.3 là khoảng hợp lý; nếu để cao hơn thường sẽ làm hỏng ảnh."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "Cú pháp trọng số có thể khác nhau tùy công cụ. Nếu trọng số không có tác dụng, hãy thử bỏ dấu ngoặc và chuyển tag đó lên phía trước."
        },
        {
          "type": "h2",
          "text": "Tag chất lượng và phong cách"
        },
        {
          "type": "p",
          "text": "Các tag chất lượng như masterpiece, best quality và highly detailed thường được đặt ở đầu prompt. Mỗi dòng model sẽ có bộ tag gợi ý riêng. Ví dụ, Animagine XL gợi ý dùng masterpiece, best quality, very aesthetic, absurdres. Trang tải model hoặc xem prompt của các ảnh phổ biến là cách nhanh nhất để biết tag nào hiệu quả."
        },
        {
          "type": "compare",
          "title": "Có và không có tag chất lượng (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Không có tag chất lượng",
              "alt": "Tranh minh họa một cô gái dưới tán hoa anh đào được tạo mà không có tag chất lượng"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… thêm vào ở đầu",
              "alt": "Tranh minh họa một cô gái dưới tán hoa anh đào được tạo với tag chất lượng"
            }
          ],
          "caption": "Cùng một seed; chỉ thay đổi các tag chất lượng (ở đầu prompt và trong negative prompt). Các tag mà model đề xuất thường giúp nét vẽ và màu sắc sạch hơn."
        },
        {
          "type": "h2",
          "text": "Luôn kết hợp với negative prompt"
        },
        {
          "type": "p",
          "text": "Negative prompt liệt kê những thứ bạn không muốn xuất hiện, ví dụ như bàn tay bị lỗi, chữ hoặc chất lượng thấp. Các tag phổ biến bao gồm worst quality, low quality, bad hands, text và watermark. Hãy xem hướng dẫn về negative prompt để biết danh sách đầy đủ."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Negative prompt cho anime và SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Học hỏi từ prompt của các hình ảnh phổ biến"
        },
        {
          "type": "p",
          "text": "Trên Aipictors, bạn có thể xem prompt của bất kỳ hình ảnh nào nếu tác giả công khai thông tin tạo. Các trang bộ sưu tập prompt tổng hợp những tag xuất hiện nhiều nhất trong các ảnh phổ biến theo nhân vật, tag và model. Hãy thử copy một prompt bạn thích và thay đổi từng tag một để xem tác dụng của chúng."
        },
        {
          "type": "links",
          "title": "Duyệt bộ sưu tập prompt",
          "items": [
            {
              "label": "Tất cả bộ sưu tập prompt",
              "to": "/prompts"
            },
            {
              "label": "Prompt Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompt phong cảnh",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompt tai mèo",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Danh sách kiểm tra lỗi"
        },
        {
          "type": "list",
          "items": [
            "Quá nhiều tag? Sau khoảng 30 đến 40 tag, các tag ở cuối sẽ không còn nhiều tác dụng",
            "Tag mâu thuẫn? Ví dụ như short hair và long hair cùng xuất hiện",
            "Sai phong cách cho model? Dùng tag cho model anime, dùng câu văn cho FLUX hoặc Gemini",
            "Bạn đã so sánh nhiều ảnh chưa? Mỗi lần tạo ảnh đều có yếu tố ngẫu nhiên, vì vậy hãy đánh giá một prompt sau vài lần tạo"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Cách viết Negative Prompt cho tranh AI Anime (SDXL, Illustrious)",
      "description": "Hướng dẫn cách dùng negative prompt để sửa lỗi tay, chất lượng ảnh cho các model anime như SDXL và Illustrious một cách hiệu quả.",
      "summaryTitle": "Negative Prompt cho Anime, SDXL và Illustrious",
      "summaryDescription": "Danh sách negative prompt dễ dùng và cách tránh lạm dụng để ảnh đẹp hơn.",
      "coverAlt": "Tranh minh họa anime do AI tạo ra hình một người phụ nữ đang vẽ tranh trong studio nghệ thuật sáng sủa",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Negative prompt cho biết những gì bạn không muốn xuất hiện trong ảnh. Với các model Stable Diffusion, ảnh sẽ được điều chỉnh để loại bỏ những yếu tố bạn đã liệt kê. Nó thường được dùng để giảm lỗi tay, chất lượng thấp, chữ thừa hoặc watermark."
        },
        {
          "type": "compare",
          "title": "So sánh khi có và không có negative prompt (cùng prompt, cùng seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Không có negative prompt",
              "alt": "Ảnh minh họa anime một cô gái dưới tán hoa anh đào không dùng negative prompt"
            },
            {
              "image": "np-il-on",
              "label": "Có negative prompt",
              "alt": "Ảnh minh họa anime một cô gái dưới tán hoa anh đào có dùng negative prompt"
            }
          ],
          "caption": "Một model dựa trên Illustrious (flanimeIllustriousXL) khi thêm hoặc bỏ negative prompt."
        },
        {
          "type": "h2",
          "text": "Negative prompt cơ bản bạn có thể sao chép"
        },
        {
          "type": "code",
          "caption": "Negative prompt đa năng",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Chất lượng ảnh: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Giải phẫu: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Yếu tố không mong muốn: text, signature, watermark, logo, username",
            "Kiểm soát phong cách: 3d, realistic (khi bạn muốn vẽ anime) hoặc anime (khi bạn muốn ảnh trông như thật)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative prompt cho các model Illustrious và Pony"
        },
        {
          "type": "p",
          "text": "Một số dòng model có các tag chất lượng riêng. Các model dựa trên Illustrious thường dùng worst aesthetic và displeasing trong negative prompt, còn các model dựa trên Pony dùng score_6, score_5, score_4. Hãy kiểm tra trang của model để xem Bộ từ khóa gợi ý."
        },
        {
          "type": "code",
          "caption": "Ví dụ phong cách Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Đừng lạm dụng"
        },
        {
          "type": "p",
          "text": "Negative prompt càng dài không có nghĩa là càng tốt. Quá nhiều tag có thể làm yếu đi các chi tiết bạn muốn và khiến ảnh trông phẳng. Hãy bắt đầu với danh sách cơ bản và chỉ thêm từng tag khi gặp vấn đề cụ thể."
        },
        {
          "type": "tip",
          "text": "Nhiều tác giả model có công bố negative prompt khuyến nghị. Hãy xem mô tả model hoặc cài đặt của các hình ảnh phổ biến được tạo bằng model đó."
        },
        {
          "type": "h2",
          "text": "Các model không áp dụng negative prompt"
        },
        {
          "type": "p",
          "text": "Các model dùng câu lệnh như Gemini có thể không có ô negative prompt hoặc xử lý theo cách khác. Trong trường hợp đó, hãy viết yêu cầu vào prompt chính, ví dụ \"no text\" hoặc \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Chọn tag negative trong trình tạo"
        },
        {
          "type": "p",
          "text": "Trong trình tạo của Aipictors, negative prompt cũng có tính năng Chọn từ từ khóa với các tag được nhóm theo chất lượng thấp, giải phẫu, chữ và logo, cùng nhiều mục khác, cộng với Bộ từ khóa gợi ý."
        },
        {
          "type": "links",
          "title": "Đọc tiếp",
          "items": [
            {
              "label": "Cách viết prompt vẽ tranh AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Danh sách tag Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Cách chọn model tốt nhất",
              "to": "/guides/choose-model"
            },
            {
              "label": "Trình tạo ảnh AI miễn phí",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Cách chọn model Stable Diffusion vẽ anime tốt nhất",
      "description": "Hướng dẫn chọn model AI: sự khác biệt giữa SD1.5, SDXL, Illustrious, FLUX và Gemini để vẽ anime, bán thực tế hay phong cảnh.",
      "summaryTitle": "Cách chọn model Stable Diffusion vẽ anime tốt nhất",
      "summaryDescription": "So sánh SD1.5, SDXL, Illustrious, FLUX và Gemini dựa trên mục đích vẽ của bạn",
      "coverAlt": "Tranh phong cảnh giả tưởng do AI tạo ra với thành phố trên các hòn đảo bay và thác nước lúc hoàng hôn",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Cùng một prompt có thể tạo ra kết quả hoàn toàn khác biệt trên các model khác nhau, vì vậy chọn model chính là chọn phong cách cho bức tranh của bạn. Hướng dẫn này sử dụng các loại model có sẵn trong trình tạo ảnh của Aipictors làm ví dụ."
        },
        {
          "type": "h2",
          "text": "Các dòng model"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: nhẹ hơn với sự đa dạng lớn về model, từ anime đến bán thực tế, nhiều model có phong cách cá nhân rất mạnh",
            "SDXL: tạo ảnh kích thước lớn hơn với chi tiết sắc nét. Các model anime phổ biến như Animagine XL và các model dựa trên Illustrious thuộc nhóm này, và các tag kiểu Danbooru hoạt động rất hiệu quả",
            "FLUX: giỏi trong việc tuân theo các câu lệnh và vẽ văn bản dễ đọc bên trong hình ảnh",
            "Gemini (Nano Banana): bạn có thể đưa ra chỉ dẫn bằng câu văn tự nhiên, và model này rất tốt trong việc chỉnh sửa dựa trên ảnh tham chiếu"
          ]
        },
        {
          "type": "p",
          "text": "Phong cách prompt thay đổi tùy theo dòng model. SD1.5 và SDXL ưu tiên các tag tiếng Anh cách nhau bằng dấu phẩy, trong khi FLUX và Gemini ưu tiên câu văn tự nhiên. Khi bạn đổi model, hãy điều chỉnh prompt cho phù hợp."
        },
        {
          "type": "compare",
          "title": "Cùng một prompt trên ba model",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ cầm tách cà phê trong quán, thực hiện với model anime"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (bán thực tế)",
              "alt": "Ảnh bán thực tế do AI tạo ra về một người phụ nữ cầm tách cà phê trong quán"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (thực tế)",
              "alt": "Ảnh thực tế do AI tạo ra về một người phụ nữ cầm tách cà phê trong quán"
            }
          ],
          "caption": "Một người phụ nữ cầm tách cà phê trong quán, được tạo với cùng một seed. Các tag chất lượng tuân theo khuyến nghị của từng model, và các model thực tế cũng được thêm 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Chọn theo mục đích vẽ"
        },
        {
          "type": "list",
          "items": [
            "Nhân vật và anime girl: các model anime SDXL (Animagine, dựa trên Illustrious) hoặc các model minh họa SD1.5",
            "Người thực tế, giống ảnh chụp: các model bán thực tế hoặc thực tế. Các tag về ánh sáng và máy ảnh (natural light, 35mm photo) hoạt động rất hiệu quả",
            "Phông nền và phong cảnh: các model tập trung vào background hoặc các model có nhiều ví dụ về phong cảnh",
            "Chỉ dẫn chi tiết bằng câu văn hoặc ảnh tham chiếu: FLUX hoặc Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Xem trước các hình ảnh mẫu"
        },
        {
          "type": "p",
          "text": "Mô tả model hiếm khi cho thấy kết quả thực tế bạn sẽ nhận được. Aipictors ghi lại model được sử dụng cho mỗi hình ảnh, vì vậy bạn có thể so sánh ảnh và các prompt thường dùng theo model. Thử nghiệm model và prompt của bức ảnh bạn thích là cách nhanh nhất để bắt đầu."
        },
        {
          "type": "links",
          "title": "Bộ sưu tập prompt theo model",
          "items": [
            {
              "label": "Tất cả model",
              "to": "/prompts#models"
            },
            {
              "label": "Prompt cho animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "Prompt cho blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "Prompt cho GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Chi phí và giới hạn hàng ngày"
        },
        {
          "type": "p",
          "text": "Trình tạo ảnh của Aipictors có thể sử dụng hàng ngày với tài khoản miễn phí. Lượng tiêu thụ cho mỗi ảnh phụ thuộc vào model và kích thước ảnh, và gói đăng ký sẽ tăng giới hạn hàng ngày cũng như mở khóa nhiều tính năng hơn. Xem trang gói dịch vụ để biết chi tiết hiện tại."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Trình tạo ảnh AI miễn phí",
              "to": "/generation"
            },
            {
              "label": "Các gói và quyền lợi",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Cách giữ nhân vật nhất quán khi viết prompt vẽ tranh AI",
      "description": "Hướng dẫn cách viết prompt để giữ nhân vật nhất quán: mô tả chi tiết tóc, mắt, trang phục và cố định prompt để tạo ảnh đồng nhất.",
      "summaryTitle": "Cách giữ nhân vật nhất quán khi vẽ tranh AI",
      "summaryDescription": "Giữ nguyên khuôn mặt, kiểu tóc và trang phục qua nhiều ảnh bằng cách cố định prompt nhân vật.",
      "coverAlt": "Tranh minh họa anime AI vẽ một cô gái tóc bob bạc mặc áo khoác màu be ngồi cạnh cửa sổ quán cà phê ngày mưa",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Dù bạn đang vẽ nhân vật yêu thích hay nhân vật gốc (OC) của riêng mình, một vấn đề phổ biến là nhân vật trông khác biệt mỗi khi tạo ảnh. Chỉ cần thay đổi cách viết prompt, bạn có thể cải thiện đáng kể điều này."
        },
        {
          "type": "h2",
          "text": "Đừng chỉ dựa vào tên nhân vật"
        },
        {
          "type": "p",
          "text": "Một số model có thể vẽ nhân vật nổi tiếng chỉ bằng tên (thường viết bằng tiếng Anh). Tuy nhiên, khả năng nhận diện của mỗi model khác nhau, vì vậy hãy mô tả thêm các đặc điểm ngoại hình: kiểu tóc, màu tóc, màu mắt, trang phục và phụ kiện."
        },
        {
          "type": "code",
          "caption": "Ví dụ: thêm các đặc điểm ngoại hình",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Các tag về tóc, mắt và trang phục theo danh mục",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Nhân vật gốc: cố định prompt nhân vật"
        },
        {
          "type": "list",
          "items": [
            "Hãy quyết định kiểu tóc, màu sắc, màu mắt, vóc dáng và trang phục, sau đó viết chúng bằng các tag giống nhau theo cùng một thứ tự mỗi lần tạo.",
            "Đặt bối cảnh (địa điểm, tư thế, biểu cảm) ở cuối và chỉ thay đổi phần đó.",
            "Sử dụng cùng một model, vì mỗi model khác nhau sẽ thay đổi khuôn mặt ngay cả khi dùng chung prompt.",
            "Khi có được bức ảnh ưng ý, hãy lưu lại prompt và các thiết lập của nó."
          ]
        },
        {
          "type": "compare",
          "title": "Các tag nhân vật cố định, chỉ thay đổi bối cảnh",
          "items": [
            {
              "image": "cp-library",
              "label": "Đọc sách trong thư viện",
              "alt": "Tranh minh họa anime AI vẽ một cô gái tóc bob bạc mặc áo cổ lọ đen đang đọc sách trong thư viện"
            },
            {
              "image": "cp-rain",
              "label": "Đêm mưa trong thành phố",
              "alt": "Tranh minh họa anime AI vẽ một cô gái tóc bob bạc mặc áo khoác màu be cầm ô trong suốt vào một đêm mưa"
            },
            {
              "image": "cp-sea",
              "label": "Bên bờ biển lúc hoàng hôn",
              "alt": "Tranh minh họa anime AI vẽ một cô gái tóc bob bạc mặc áo khoác màu be đứng bên bờ biển lúc hoàng hôn"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings được giữ nguyên trong cả ba ảnh; chỉ có các tag bối cảnh ở cuối thay đổi. Model và seed cũng được giữ nguyên."
        },
        {
          "type": "code",
          "caption": "8 tag đầu tiên mô tả nhân vật và không bao giờ thay đổi; chỉ có 2 tag cuối (bối cảnh) là thay đổi.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Trong trình tạo ảnh của Aipictors, các thiết lập của mỗi ảnh được lưu trong Lịch sử tạo. Hãy tải thiết lập từ bức ảnh bạn thích và chỉ thay đổi các tag bối cảnh để tạo ảnh tiếp theo."
        },
        {
          "type": "h2",
          "text": "Quy tắc về fan art"
        },
        {
          "type": "p",
          "text": "Khi vẽ các nhân vật có sẵn, hãy kiểm tra hướng dẫn chính thức và quy định của trang web bạn đăng tải. Trên Aipictors, việc thêm tên nhân vật và tên series vào tag sẽ giúp người hâm mộ khác dễ dàng tìm thấy tác phẩm của bạn."
        },
        {
          "type": "links",
          "title": "Bộ sưu tập prompt nhân vật",
          "items": [
            {
              "label": "Nhân vật và series",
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
              "label": "Nhân vật gốc",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Tổng hợp Danbooru tag cho AI art: Hướng dẫn viết prompt",
      "description": "Danh sách Danbooru tag cho prompt vẽ tranh AI anime theo danh mục: chất lượng, tóc, mắt, biểu cảm, tư thế, trang phục, bối cảnh và negative prompt.",
      "summaryTitle": "Tổng hợp Danbooru tag cho AI art theo danh mục",
      "summaryDescription": "Các tag về tóc, mắt, trang phục, tư thế, bối cảnh, ánh sáng và negative prompt hiệu quả cho các model anime.",
      "coverAlt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ tại bàn làm việc đầy sổ tay và giấy ghi chú màu sắc vào ban đêm",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Danbooru tags là các tag tiếng Anh ngắn gọn dùng để gắn nhãn cho các minh họa anime. Hầu hết các model AI anime (như các checkpoint SD1.5, SDXL, Illustrious, NoobAI và các model dựa trên Pony) đều được huấn luyện trên những hình ảnh có gắn nhãn theo cách này, vì vậy viết prompt bằng Danbooru tags là cách đáng tin cậy nhất để có được kết quả như ý. Danh sách này được phân loại theo danh mục và sử dụng các tag giống như trong tính năng Chọn từ từ khóa tại trình tạo ảnh của Aipictors."
        },
        {
          "type": "h2",
          "text": "Cách Danbooru tags hoạt động trong prompt"
        },
        {
          "type": "list",
          "items": [
            "Sử dụng tiếng Anh viết thường. Khoảng trắng và dấu gạch dưới có ý nghĩa như nhau: long hair và long_hair là cùng một tag.",
            "Phân cách các tag bằng dấu phẩy.",
            "Thứ tự gợi ý: số lượng nhân vật (1girl) → ngoại hình → biểu cảm và tư thế → địa điểm → ánh sáng và góc máy.",
            "Các tag như spring (season) hoặc watercolor (medium) sử dụng dấu ngoặc đơn để phân biệt các từ có nhiều nghĩa. Vì dấu ngoặc đơn cũng có nghĩa là tăng trọng số trong nhiều công cụ, một số người dùng sẽ viết là spring \\(season\\).",
            "Các tag đứng trước thường có hiệu ứng mạnh hơn, vì vậy hãy đặt những tag quan trọng nhất lên đầu."
          ]
        },
        {
          "type": "code",
          "caption": "Ví dụ: một cô gái dưới tán hoa anh đào",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tag về chất lượng"
        },
        {
          "type": "p",
          "text": "Thường được đặt ở ngay đầu prompt. amazing quality, very aesthetic và newest thường được khuyên dùng cho các model dựa trên Illustrious; score_9, score_8_up và source_anime thuộc về các model dựa trên Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Tag về nhân vật và số lượng"
        },
        {
          "type": "p",
          "text": "Hãy quyết định ai sẽ xuất hiện trong ảnh trước. Kết hợp 1girl với solo giúp tăng khả năng tạo ra hình ảnh một nhân vật; no humans là tag dành cho phong cảnh thuần túy."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tag về kiểu tóc"
        },
        {
          "type": "p",
          "text": "Mô tả độ dài (long hair), cách buộc tóc (ponytail, twintails) và kiểu tóc mái (blunt bangs) thành các tag riêng biệt. Các model anime phản hồi tốt hơn nhiều với những tag ngắn này thay vì một câu dài."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Chỉ thay đổi tag kiểu tóc",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ buộc tóc đuôi ngựa"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ để tóc bob đen"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ tết tóc đơn"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag về màu tóc"
        },
        {
          "type": "p",
          "text": "Tên màu + hair. Với nhiều hơn một màu, hãy dùng multicolored hair, two-tone hair hoặc gradient hair; colored inner hair thêm màu sắc ở lớp tóc bên trong."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tag về mắt"
        },
        {
          "type": "p",
          "text": "Tên màu + eyes. Một số tag bắt nguồn từ tiếng Nhật như tsurime (mắt xếch), tareme (mắt cụp) và jitome (mắt lờ đờ/nhìn khinh khỉnh)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tag về biểu cảm và ánh nhìn"
        },
        {
          "type": "p",
          "text": "Kết hợp biểu cảm khuôn mặt (smile, blush, pout) với hướng nhìn của nhân vật (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tag về tư thế và hành động"
        },
        {
          "type": "p",
          "text": "Tư thế cơ thể (standing, sitting), cử chỉ tay (v, hand on hip) và vật cầm trên tay (holding umbrella, holding sword) đều là các tag riêng biệt."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tag về quần áo và trang phục"
        },
        {
          "type": "p",
          "text": "Gọi tên trang phục trực tiếp: school uniform, serafuku (sailor uniform), kimono, maid. Đặt màu sắc phía trước khi cần thiết, ví dụ như white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Chỉ thay đổi tag trang phục",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ mặc áo hoodie"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ mặc kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ mặc bộ suit công sở"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag về phụ kiện"
        },
        {
          "type": "p",
          "text": "Phụ kiện tóc, mũ, kính, cánh và hào quang: những chi tiết nhỏ giúp nhân vật trở nên dễ nhận diện hơn."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tag về bối cảnh và địa điểm"
        },
        {
          "type": "p",
          "text": "simple background và white background phù hợp cho các bảng nhân vật; outdoors, scenery và các địa điểm cụ thể (classroom, cafe, shrine) tạo nên bối cảnh cho bức tranh."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tag về thời tiết, thời gian và mùa"
        },
        {
          "type": "p",
          "text": "Thời gian trong ngày (sunset, night), bầu trời (blue sky, starry sky) và các họa tiết theo mùa (cherry blossoms, autumn leaves) thay đổi tâm trạng bức ảnh nhiều hơn bất cứ thứ gì khác."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tag về ánh sáng và màu sắc"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field và các tag màu sắc như pastel colors hoặc vibrant colors giúp kiểm soát diện mạo tổng thể."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Chỉ thay đổi tag ánh sáng và thời tiết",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ ngược sáng dưới ánh hoàng hôn"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ trong thành phố vào ban đêm với đèn neon"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Tranh minh họa anime do AI tạo ra về một người phụ nữ dưới mưa trong ngày trời âm u"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag về bố cục và góc máy"
        },
        {
          "type": "p",
          "text": "Khung hình (portrait, upper body, cowboy shot, full body) và vị trí đặt máy ảnh (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Tag về phong cách nghệ thuật"
        },
        {
          "type": "p",
          "text": "Cách kết xuất và chất liệu: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Tag cho negative prompt"
        },
        {
          "type": "p",
          "text": "Những thứ bạn không muốn xuất hiện cũng được viết dưới dạng tag trong negative prompt. Bạn không cần dùng tất cả: hãy bắt đầu với các tag chất lượng và chỉ thêm các tag về cơ thể hoặc văn bản khi gặp lỗi đó."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Chọn tag trong trình tạo thay vì tự gõ"
        },
        {
          "type": "p",
          "text": "Trong trình tạo của Aipictors, nút Chọn từ từ khóa cạnh ô prompt sẽ mở ra bảng chọn với 479 tag kiểu Danbooru được sắp xếp theo danh mục. Hãy tìm kiếm, nhấn để thêm tag và sử dụng Bộ từ khóa gợi ý hoặc các tag Sử dụng gần đây của bạn. Negative prompt cũng có bảng chọn tương tự. Bạn có thể tạo ảnh miễn phí mỗi ngày khi có tài khoản."
        },
        {
          "type": "links",
          "title": "Thử các tag này",
          "items": [
            {
              "label": "Tạo bằng prompt ví dụ",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Trình tạo ảnh AI miễn phí",
              "to": "/generation"
            },
            {
              "label": "Cách viết prompt vẽ tranh AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Bộ sưu tập prompt",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Hướng dẫn tạo và đăng ảnh AI trên Aipictors miễn phí",
      "description": "Hướng dẫn từng bước cách dùng trình tạo ảnh AI miễn phí trên Aipictors và cách đăng bài kèm prompt để chia sẻ với cộng đồng.",
      "summaryTitle": "Từ tạo ảnh đến đăng bài trên Aipictors",
      "summaryDescription": "Tạo ảnh bằng trình tạo miễn phí và đăng bài kèm prompt của bạn.",
      "coverAlt": "Hình minh họa AI vẽ một bàn làm việc ấm cúng với laptop hiển thị ảnh anime, bảng vẽ và cây cảnh trong ánh sáng buổi sáng",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors là nền tảng đăng và xem tranh AI tích hợp sẵn trình tạo ảnh. Hướng dẫn này sẽ chỉ bạn quy trình từ lúc tạo ảnh cho đến khi đăng tác phẩm."
        },
        {
          "type": "h2",
          "text": "1. Tạo tài khoản"
        },
        {
          "type": "p",
          "text": "Đăng ký hoàn toàn miễn phí. Bạn có thể dùng email hoặc tài khoản mạng xã hội. Sau khi đăng nhập, bạn có thể tạo ảnh, thả tim, bình luận và theo dõi các tác giả khác."
        },
        {
          "type": "h2",
          "text": "2. Tạo ảnh bằng trình tạo"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Mở trình tạo ảnh (www.aipictors.com/generation)",
            "Chọn model bạn muốn sử dụng",
            "Nhập prompt và negative prompt",
            "Điều chỉnh kích thước ảnh và các cài đặt khác, sau đó nhấn Tạo",
            "Mọi hình ảnh đều được lưu trong Lịch sử tạo, hãy chọn những tấm bạn ưng ý nhất"
          ]
        },
        {
          "type": "tip",
          "text": "Các tác phẩm chia sẻ Thông tin tạo sẽ hiển thị prompt trên trang bài đăng để người khác học hỏi. Tại các trang bộ sưu tập prompt, nút Tạo bằng prompt này sẽ mở trình tạo với các thông số đã được điền sẵn."
        },
        {
          "type": "h2",
          "text": "3. Đăng tác phẩm"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Mở trang đăng ảnh và sử dụng Chọn từ lịch sử tạo để chọn ảnh của bạn (bạn cũng có thể tải ảnh lên từ thiết bị)",
            "Viết tiêu đề và mô tả",
            "Chọn Giới hạn độ tuổi (all ages, R15, R18, v.v.)",
            "Thêm thẻ tag (tối đa 10 thẻ; có sẵn tính năng gợi ý tag tự động)",
            "Chọn có chia sẻ Thông tin tạo (prompt và cài đặt) hay không",
            "Đăng ngay hoặc Lên lịch bài đăng"
          ]
        },
        {
          "type": "p",
          "text": "Khi bạn chia sẻ thông tin tạo, prompt và model sẽ xuất hiện trên trang tác phẩm để hỗ trợ người khác. Các prompt được chia sẻ cũng có thể được tính vào bộ sưu tập prompt."
        },
        {
          "type": "h2",
          "text": "4. Giúp mọi người tìm thấy tác phẩm của bạn"
        },
        {
          "type": "list",
          "items": [
            "Gắn thẻ tên nhân vật, series và nội dung bạn vẽ (cat ears, scenery, v.v.)",
            "Tham gia Chủ đề hôm nay và các sự kiện",
            "Thử Đánh giá AI để nhận nhận xét và điểm số cho tác phẩm của bạn"
          ]
        },
        {
          "type": "links",
          "title": "Đọc tiếp",
          "items": [
            {
              "label": "Cách viết prompt vẽ tranh AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Về trình tạo ảnh",
              "to": "/generation/about"
            },
            {
              "label": "Trợ giúp",
              "to": "/help"
            },
            {
              "label": "Chủ đề hôm nay",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Mẹo vẽ tranh AI: Loại bỏ logo, dấu thập đỏ và lỗi không mong muốn",
      "description": "Hướng dẫn cách viết prompt và negative prompt để loại bỏ logo, watermark, dấu thập đỏ và các chi tiết không mong muốn khi tạo ảnh AI trên Aipictors.",
      "summaryTitle": "Mẹo tạo ảnh AI hữu ích cho mọi người",
      "summaryDescription": "Cách xử lý các chi tiết thừa AI hay vẽ nhầm và cách phòng tránh khi tạo ảnh.",
      "coverAlt": "Minh họa do AI tạo ra về một phòng trưng bày nghệ thuật ấm cúng với những bức tranh đầy màu sắc trên tường và ánh sáng dịu nhẹ",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI đôi khi tự ý vẽ thêm những chi tiết mà bạn không yêu cầu. Dù phần lớn không gây ảnh hưởng, nhưng có vài điều bạn nên lưu ý. Kiểm tra kỹ trước khi đăng bài sẽ giúp trải nghiệm của cả người xem và người sáng tạo trở nên tốt hơn."
        },
        {
          "type": "h2",
          "text": "Những chi tiết dễ xuất hiện ngoài ý muốn"
        },
        {
          "type": "list",
          "items": [
            "Biểu tượng chữ thập đỏ (dấu cộng đỏ trên nền trắng): Việc sử dụng biểu tượng này bị hạn chế bởi pháp luật. Nó thường xuất hiện trên túi sơ cứu hoặc trang phục y tá, vì vậy hãy chọn green cross hoặc heart symbol để an toàn hơn.",
            "Logo của các công ty và thương hiệu thực tế: Các ký hiệu giống logo có thể xuất hiện trên quần áo, biển hiệu và lon nước.",
            "Văn bản gần như đọc được, chữ ký và watermark: Chúng gây mất tập trung và có thể trông giống chữ ký của người khác.",
            "Khuôn mặt trông quá giống người thật: Những hình ảnh được tạo ra để giống người nổi tiếng có thể gây ảnh hưởng tiêu cực đến người đó."
          ]
        },
        {
          "type": "h2",
          "text": "Cách phòng tránh khi tạo ảnh"
        },
        {
          "type": "list",
          "items": [
            "Thêm các từ khóa vào negative prompt: logo, text, watermark, signature và red cross sẽ giúp giảm thiểu khả năng chúng xuất hiện.",
            "Đối với các cảnh sơ cứu hoặc bệnh viện, hãy yêu cầu một hình dạng khác trong prompt, ví dụ như green cross hoặc heart symbol.",
            "Nếu chi tiết đó vẫn xuất hiện, hãy chọn ảnh khác hoặc tạo lại với một seed khác."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Ví dụ về negative prompt"
        },
        {
          "type": "h2",
          "text": "Trước khi đăng bài"
        },
        {
          "type": "list",
          "items": [
            "Hãy phóng to và kiểm tra các cạnh cũng như hậu cảnh để tìm bất kỳ chi tiết không mong muốn nào.",
            "Chọn Rating phù hợp với nội dung (all ages, R15, R18, v.v.)."
          ]
        },
        {
          "type": "tip",
          "text": "Nếu bạn không chắc chắn, hãy đọc các hướng dẫn. Nếu bạn thấy một tác phẩm có vấn đề, hãy sử dụng Report an issue từ menu … trên trang tác phẩm để thông báo cho đội ngũ quản trị."
        },
        {
          "type": "links",
          "title": "Đọc tiếp",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Hướng dẫn",
              "to": "/guideline"
            },
            {
              "label": "Từ lúc tạo ảnh đến khi đăng bài",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
