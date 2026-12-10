import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の id の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_ID: GuideLocaleText = {
  "index": {
    "title": "Panduan AI Art: Prompt Anime, Tag Danbooru & Model Terbaik",
    "heading": "Panduan AI Art",
    "description": "Panduan lengkap membuat AI art anime: cara menulis prompt, penggunaan prompt negatif, daftar tag Danbooru, memilih model Stable Diffusion terbaik, hingga tips konsistensi karakter di Aipictors."
  },
  "articles": {
    "features": {
      "title": "Fitur dan Harga Aipictors: Generator AI Art Gratis",
      "description": "Pelajari fitur Aipictors: 10 gambar AI gratis per hari, studio pose 3D, pelatihan LoRA, video AI, dan komunitas seni AI. Cek detail dan harganya.",
      "summaryTitle": "Fitur dan Harga Aipictors",
      "summaryDescription": "Generator gambar gratis, studio 3D, pelatihan LoRA, video AI, komunitas, dan daftar harga paket.",
      "coverAlt": "Ilustrasi AI seorang wanita bekerja di meja dengan monitor menampilkan karya seni, manekin kayu, dan pen tablet.",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors adalah situs tempat Anda dapat membuat gambar dan video dengan AI serta mempostingnya sebagai karya. Berjalan di browser, jadi tidak perlu instalasi dan tidak butuh PC berspesifikasi tinggi. Panduan ini membahas fitur yang bisa Anda gunakan hari ini, lengkap dengan tangkapan layar dan daftar harga setiap paket."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Komik empat panel dari Pictor-chan, maskot Aipictors: sampai 10 gambar gratis per hari, banyak model dan LoRA, studio 3D dengan Komposisi AI, dan 8.014 pose untuk dipilih",
          "caption": "Komik 4 panel Pictor-chan, spesial 1: Berkarya di Aipictors (jumlah pose per Desember 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Komik empat panel dari Pictor-chan: melatih dan membagikan LoRA, video AI dengan suara, lebih dari 700.000 karya, dan 16 bahasa dengan terjemahan komentar otomatis",
          "caption": "Komik 4 panel Pictor-chan, spesial 2: Berkembang bersama Aipictors"
        },
        {
          "type": "h2",
          "text": "Generator gambar AI: 10 gambar gratis setiap hari"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Generator Aipictors: satu kotak teks tempat Anda mendeskripsikan gambar dan menekan Buat",
          "title": "10 gambar gratis setiap hari, bisa diakses lewat ponsel",
          "badge": "Free",
          "text": "Masuk ke akun Anda untuk membuat hingga 10 gambar gratis per hari. Anda bisa mulai dengan menulis deskripsi gambar dalam satu kalimat, dan cara kerjanya sama persis di browser ponsel Anda.",
          "to": "/generation",
          "linkLabel": "Buka generator"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Pemilihan model di generator: model ilustrasi, semi-real, real, dan latar belakang dengan contoh gaya",
          "title": "Banyak pilihan model, ditambah LoRA dan ControlNet",
          "badge": "Free",
          "text": "Pilih dari berbagai model, mulai dari gaya anime hingga fotorealistik, termasuk SDXL, Illustrious, Pony, SD1.5, dan Z-Image Turbo terbaru. Tambahkan LoRA untuk gaya atau karakter tertentu, atau gunakan ControlNet untuk membuat gambar dari pose atau sketsa garis. Daftar LoRA hanya menampilkan yang kompatibel dengan model pilihan Anda, sehingga tidak akan ada LoRA yang tidak berfungsi.",
          "to": "/models",
          "linkLabel": "Lihat daftar model"
        },
        {
          "type": "h2",
          "text": "Atur komposisi dan buat model Anda sendiri"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Studio 3D: manekin gambar yang ditempatkan di ruang kelas dengan kontrol untuk memindah dan memutar",
          "title": "Buat gambar dari komposisi 3D",
          "text": "Tempatkan manekin, atur pose dan sudut kamera, lalu ubah komposisi tersebut menjadi gambar. Anda juga bisa menambahkan latar dan properti, sehingga Anda bisa mengatur posisi dan sudut yang sulit dijelaskan dengan kata-kata.",
          "to": "/generation/studio",
          "linkLabel": "Buka studio 3D"
        },
        {
          "type": "list",
          "items": [
            "AI Composition (fitur baru Desember 2026): deskripsikan suasana dalam satu kalimat, dan AI akan menempatkan karakter, pose, furnitur, properti, latar belakang, dan kamera untuk Anda. Semuanya tetap bisa diedit setelahnya. Setiap penggunaan memakan 3 koin, dengan batas harian yang meningkat sesuai paket Anda.",
            "Pustaka pose berisi 8.014 pose dalam 12 kategori, ditambah 900 klip gerakan yang bisa Anda geser bingkai demi bingkai untuk memilih pose (per Desember 2026).",
            "724 properti dan set untuk ditempatkan di adegan Anda, mulai dari meja kelas, kursi kantor, tempat tidur, payung, pohon sakura, mesin penjual otomatis, sepeda, hingga hewan (per Desember 2026).",
            "Hip IK, 52 bentuk tangan, menyalin dan mencerminkan pose, serta papan referensi gambar untuk menjiplak pose dari foto."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Studio 3D dengan manekin yang diposekan, digunakan untuk menelusuri pustaka referensi pose",
          "title": "Pustaka referensi pose gratis",
          "badge": "Free",
          "text": "Telusuri semua 8.014 pose berdasarkan kategori atau cari dengan kata kunci, tanpa perlu masuk akun. Buka pose apa pun di studio 3D untuk digunakan dalam pembuatan gambar, atau gunakan sebagai referensi menggambar.",
          "to": "/generation/poses",
          "linkLabel": "Lihat daftar pose"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "Halaman Latih LoRA: diagram yang menunjukkan LoRA karakter yang dibuat dari beberapa gambar",
          "title": "Latih LoRA Anda sendiri",
          "badge": "Lite ke atas",
          "text": "Buat LoRA dari gambar karya seni atau karakter orisinal Anda sendiri, dan langsung gunakan untuk membuat gambar. Paket mencakup 1 hingga 2 pelatihan gratis per bulan; setelah itu, setiap pelatihan dikenakan 450 koin.",
          "to": "/models/train",
          "linkLabel": "Tentang pelatihan LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "Halaman Unggah model: aturan unggah dan tombol Tambah dari URL",
          "title": "Unggah dan bagikan LoRA serta checkpoint",
          "text": "Unggah model buatan Anda, atau model yang mengizinkan redistribusi, agar semua orang bisa menggunakannya di generator Aipictors. Model di Civitai bisa diimpor hanya dengan menempelkan URL halaman. Model dasar (SDXL, Illustrious, Pony, SD1.5, Z-Image, dan lainnya) akan terdeteksi dari file, jadi LoRA Z-Image siap digunakan dengan Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Unggah model"
        },
        {
          "type": "h2",
          "text": "Alat bantu praktis di generator"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "Dialog Pilih dari kata kunci dengan set siap pakai dan kategori seperti gaya rambut dan ekspresi",
          "title": "Pilih kata kunci, buat dari gambar, hapus latar belakang",
          "text": "Tidak perlu menulis prompt dari nol: buat prompt dengan memilih kata kunci (tag Danbooru) seperti gaya rambut dan ekspresi. Anda juga bisa menghapus latar belakang gambar yang dihasilkan untuk menjadikannya gambar transparan.",
          "to": "/generation",
          "linkLabel": "Buka generator"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) dan menggambar ulang bagian yang ingin diperbaiki: Lite ke atas",
            "Pembuatan gambar real-time yang memperbarui gambar saat Anda menggambar",
            "Pembuatan terjadwal untuk batch pada waktu tertentu, dan mode cepat untuk waktu tunggu lebih singkat: Standard ke atas"
          ]
        },
        {
          "type": "h2",
          "text": "Generator video AI"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "Halaman pembuatan video AI yang mencantumkan image to video, text to video, durasi 5, 10, 15 detik, dan lainnya",
          "title": "Video dengan suara dari gambar atau teks",
          "text": "Animasikan gambar yang Anda buat atau karya yang Anda posting, atau buat video hanya dari teks. Video berdurasi 5, 10, atau 15 detik, dalam resolusi 720p atau 1080p, dan sudah termasuk suara. Paket menyertakan kuota gratis bulanan.",
          "to": "/video-generation",
          "linkLabel": "Buka pembuatan video"
        },
        {
          "type": "h2",
          "text": "Posting karya Anda dan nikmati bersama"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "Halaman Peringkat dengan tiga karya harian teratas yang ditampilkan dengan mahkota",
          "title": "Lebih dari 700.000 karya dan komunitas",
          "badge": "Free",
          "text": "Lebih dari 700.000 karya telah diposting. Gunakan prompt dan pengaturan dari karya mana pun yang Anda sukai untuk membuat karya Anda sendiri, dan buat karya Anda dilihat melalui Tema hari ini, peringkat, dan acara.",
          "to": "/rankings",
          "linkLabel": "Lihat peringkat"
        },
        {
          "type": "list",
          "items": [
            "Permintaan berbayar: pesan karya (komisi) dari kreator favorit Anda",
            "Koin dukungan: dukung kreator favorit Anda dengan koin",
            "Terjemahan komentar otomatis: berkomunikasi dengan orang di seluruh dunia dalam bahasa Anda sendiri",
            "Aplikasi iOS dan Android untuk melihat dan memposting karya"
          ]
        },
        {
          "type": "h2",
          "text": "Harga"
        },
        {
          "type": "p",
          "text": "Sebagian besar fitur di atas gratis. Paket berbayar (Aipictors+) memberi Anda lebih banyak gambar per pembuatan dan per hari, serta menambahkan fitur image to image, pelatihan LoRA, tanpa iklan, dan banyak lagi. Anda bisa berhenti berlangganan kapan saja."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Baca selanjutnya",
          "items": [
            {
              "label": "Bandingkan paket secara detail",
              "to": "/plus"
            },
            {
              "label": "Dari membuat hingga memposting di Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Cara menulis prompt AI anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Cara Menulis Prompt AI Anime: Panduan Dasar dan Contoh",
      "description": "Pelajari cara menulis prompt AI anime untuk Stable Diffusion: urutan tag, bobot (tag:1.2), tag kualitas, prompt negatif, dan contoh siap pakai.",
      "summaryTitle": "Panduan Menulis Prompt AI Anime",
      "summaryDescription": "Pelajari urutan tag, bobot, tag kualitas, dan contoh prompt untuk model anime Stable Diffusion.",
      "coverAlt": "Ilustrasi anime buatan AI seorang wanita berambut cokelat panjang di bawah pohon sakura pada hari musim semi",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Prompt adalah teks yang memberi tahu model gambar apa yang harus dibuat. Dengan model yang sama, prompt yang berbeda bisa menghasilkan gambar yang sangat berbeda. Panduan ini membahas dasar-dasar penulisan prompt untuk model anime Stable Diffusion (SD1.5, SDXL, Illustrious, dan sejenisnya) agar Anda bisa mendapatkan gambar yang diinginkan dengan lebih cepat."
        },
        {
          "type": "h2",
          "text": "Rumus dasar: subjek, detail, latar, gaya"
        },
        {
          "type": "p",
          "text": "Model anime bekerja paling baik dengan tag bahasa Inggris singkat yang dipisahkan oleh koma. Gunakan urutan ini: siapa atau apa yang digambar (orang, hewan, atau pemandangan), penampilannya (gaya rambut, pakaian, ekspresi, dan pose), latar (tempat, waktu, dan cuaca), serta tampilan keseluruhan (pencahayaan, warna, dan sudut kamera)."
        },
        {
          "type": "code",
          "caption": "Contoh: seorang gadis di bawah pohon sakura",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Subjek: 1girl, cat, scenery",
            "Penampilan: long hair, blue eyes, white dress",
            "Ekspresi dan pose: smile, looking at viewer, sitting",
            "Latar: cherry blossoms, night sky, cafe",
            "Tampilan: soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Model sama, seed sama, prompt berbeda",
          "items": [
            {
              "image": "pb-short",
              "label": "Hanya prompt singkat (1girl, smile)",
              "alt": "Ilustrasi anime buatan AI dari prompt singkat: seorang wanita berambut hitam panjang dengan gaun gelap"
            },
            {
              "image": "pb-full",
              "label": "Prompt yang ditulis dengan rumus",
              "alt": "Ilustrasi anime buatan AI dari wanita tersenyum berambut cokelat panjang dengan kardigan di bawah pohon sakura"
            }
          ],
          "caption": "Dengan prompt singkat, model akan menentukan tempat, pakaian, dan pencahayaan untuk Anda. Menuliskan detail sesuai urutan akan membuat hasil gambar jauh lebih mendekati apa yang Anda bayangkan."
        },
        {
          "type": "p",
          "text": "Banyak model anime dilatih menggunakan gambar dengan tag dari situs ilustrasi (tag Danbooru), jadi tag singkat biasanya bekerja lebih baik daripada kalimat panjang. Beberapa model, seperti FLUX dan Gemini, lebih menyukai kalimat alami, jadi periksa juga deskripsi modelnya."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Daftar tag Danbooru berdasarkan kategori",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Urutan tag dan bobot"
        },
        {
          "type": "p",
          "text": "Tag di awal prompt cenderung memiliki efek lebih kuat, jadi letakkan hal yang paling penting di depan. Di Stable Diffusion, Anda juga bisa memperkuat tag dengan tanda kurung dan angka, seperti (tag:1.2). 1.0 adalah normal, dan 1.1 hingga 1.3 adalah rentang yang bagus; angka yang terlalu tinggi sering kali merusak gambar."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "Sintaks bobot bisa berbeda antar alat. Jika bobot tidak berfungsi, coba hapus tanda kurung dan pindahkan tag ke depan."
        },
        {
          "type": "h2",
          "text": "Tag kualitas dan gaya"
        },
        {
          "type": "p",
          "text": "Tag kualitas seperti masterpiece, best quality, dan highly detailed sering diletakkan di awal. Setiap keluarga model memiliki set yang direkomendasikan. Misalnya, Animagine XL menyarankan masterpiece, best quality, very aesthetic, absurdres. Halaman unduhan model atau prompt dari gambar populer yang dibuat dengan model tersebut adalah cara tercepat untuk mengetahui apa yang efektif."
        },
        {
          "type": "compare",
          "title": "Dengan dan tanpa tag kualitas (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Tanpa tag kualitas",
              "alt": "Ilustrasi wanita di bawah pohon sakura yang dibuat tanpa tag kualitas"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… ditambahkan di awal",
              "alt": "Ilustrasi wanita di bawah pohon sakura yang dibuat dengan tag kualitas"
            }
          ],
          "caption": "Seed yang sama; hanya tag kualitas (di awal prompt dan di prompt negatif) yang diubah. Tag yang direkomendasikan model biasanya menghasilkan garis dan warna yang lebih bersih."
        },
        {
          "type": "h2",
          "text": "Selalu pasangkan dengan prompt negatif"
        },
        {
          "type": "p",
          "text": "Prompt negatif mencantumkan apa yang tidak Anda inginkan, seperti tangan yang rusak, teks, atau kualitas rendah. Tag umum termasuk worst quality, low quality, bad hands, text, dan watermark. Lihat panduan prompt negatif untuk daftar lengkapnya."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Prompt negatif untuk anime dan SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Belajar dari prompt gambar populer"
        },
        {
          "type": "p",
          "text": "Di Aipictors, Anda bisa melihat prompt dari gambar mana pun jika pembuatnya mempublikasikan info pembuatannya. Halaman koleksi prompt merangkum tag mana yang paling sering muncul di gambar populer, berdasarkan karakter, tag, dan model. Salin prompt yang Anda sukai dan ganti satu tag dalam satu waktu untuk melihat fungsi setiap tag."
        },
        {
          "type": "links",
          "title": "Jelajahi koleksi prompt",
          "items": [
            {
              "label": "Semua koleksi prompt",
              "to": "/prompts"
            },
            {
              "label": "Prompt Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompt pemandangan",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompt telinga kucing",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Daftar periksa pemecahan masalah"
        },
        {
          "type": "list",
          "items": [
            "Terlalu banyak tag? Setelah sekitar 30 hingga 40 tag, tag di bagian akhir tidak akan memberikan banyak efek.",
            "Tag yang bertentangan? Misalnya short hair dan long hair secara bersamaan.",
            "Gaya yang tepat untuk model? Gunakan tag untuk model anime, kalimat untuk FLUX atau Gemini.",
            "Apakah Anda membandingkan beberapa gambar? Setiap gambar bisa bervariasi karena faktor keberuntungan, jadi nilailah sebuah prompt setelah beberapa kali percobaan."
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Negative Prompt Anime AI (Panduan SDXL & Illustrious)",
      "description": "Pelajari cara kerja negative prompt dan daftar terbaik untuk anime, SDXL, dan Illustrious agar hasil gambar lebih rapi dan berkualitas.",
      "summaryTitle": "Negative Prompt untuk Anime, SDXL, dan Illustrious",
      "summaryDescription": "Daftar negative prompt siap pakai dan tips agar tidak berlebihan saat menggunakannya.",
      "coverAlt": "Ilustrasi anime buatan AI seorang wanita melukis di kanvas dalam studio seni yang terang",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Negative prompt memberi tahu model apa yang tidak ingin Anda lihat dalam gambar. Pada model Stable Diffusion, gambar akan dijauhkan dari elemen yang Anda tulis di sana. Ini paling sering digunakan untuk mengurangi masalah tangan rusak, kualitas rendah, serta teks atau watermark yang tidak diinginkan."
        },
        {
          "type": "compare",
          "title": "Dengan dan tanpa negative prompt (prompt sama, seed sama)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Tanpa negative prompt",
              "alt": "Ilustrasi buatan AI seorang wanita di bawah bunga sakura yang dibuat tanpa negative prompt"
            },
            {
              "image": "np-il-on",
              "label": "Dengan negative prompt",
              "alt": "Ilustrasi buatan AI seorang wanita di bawah bunga sakura yang dibuat dengan negative prompt"
            }
          ],
          "caption": "Model berbasis Illustrious (flanimeIllustriousXL) dengan negative prompt yang ditambahkan atau dihapus."
        },
        {
          "type": "h2",
          "text": "Negative prompt dasar yang bisa Anda salin"
        },
        {
          "type": "code",
          "caption": "Negative prompt serbaguna",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Kualitas gambar: worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomi: bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Elemen tidak diinginkan: text, signature, watermark, logo, username",
            "Kontrol gaya: 3d, realistic (saat Anda menginginkan gaya anime) atau anime (saat Anda menginginkan tampilan foto)"
          ]
        },
        {
          "type": "h2",
          "text": "Negative prompt untuk model Illustrious dan Pony"
        },
        {
          "type": "p",
          "text": "Beberapa keluarga model memiliki tag kualitas tersendiri. Model berbasis Illustrious sering digunakan dengan worst aesthetic dan displeasing di negative prompt, sementara model berbasis Pony menggunakan score_6, score_5, score_4. Periksa halaman model untuk melihat set yang direkomendasikan."
        },
        {
          "type": "code",
          "caption": "Contoh gaya Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Jangan berlebihan"
        },
        {
          "type": "p",
          "text": "Negative prompt yang terlalu panjang tidak selalu lebih baik. Terlalu banyak tag dapat melemahkan elemen yang sebenarnya Anda inginkan dan membuat gambar terlihat datar. Mulailah dengan daftar dasar di atas dan tambahkan satu tag sekaligus hanya jika masalah tertentu muncul."
        },
        {
          "type": "tip",
          "text": "Banyak pembuat model mempublikasikan negative prompt yang direkomendasikan. Lihat deskripsi model atau pengaturan gambar populer yang dibuat dengan model tersebut."
        },
        {
          "type": "h2",
          "text": "Model yang tidak menggunakan negative prompt"
        },
        {
          "type": "p",
          "text": "Model yang diinstruksikan dengan kalimat, seperti Gemini, mungkin tidak memiliki kolom negative prompt atau memperlakukannya secara berbeda. Dalam kasus tersebut, tulis instruksi di prompt utama, misalnya \"no text\" atau \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Pilih tag negatif di generator"
        },
        {
          "type": "p",
          "text": "Di generator Aipictors, negative prompt juga memiliki fitur Pilih dari kata kunci dengan tag yang dikelompokkan berdasarkan kualitas rendah, anatomi, teks dan logo, serta lainnya, ditambah Set yang direkomendasikan."
        },
        {
          "type": "links",
          "title": "Baca selanjutnya",
          "items": [
            {
              "label": "Cara menulis prompt AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Daftar tag Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Cara memilih model",
              "to": "/guides/choose-model"
            },
            {
              "label": "Generator gambar AI gratis",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Panduan Memilih Model AI Anime Stable Diffusion Terbaik",
      "description": "Cara memilih model AI art: perbedaan SD1.5, SDXL, Illustrious, FLUX, dan Gemini untuk hasil gambar anime, semi-realis, atau pemandangan.",
      "summaryTitle": "Panduan Memilih Model AI Anime Stable Diffusion Terbaik",
      "summaryDescription": "Perbandingan SD1.5, SDXL, Illustrious, FLUX, dan Gemini berdasarkan kebutuhan gambar Anda.",
      "coverAlt": "Pemandangan fantasi buatan AI berupa kota di pulau melayang dengan air terjun saat matahari terbenam",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Prompt yang sama bisa terlihat sangat berbeda di model lain, jadi memilih model berarti menentukan gaya gambar Anda. Panduan ini menggunakan jenis model yang tersedia di generator gambar Aipictors sebagai contoh."
        },
        {
          "type": "h2",
          "text": "Keluarga model"
        },
        {
          "type": "list",
          "items": [
            "SD1.5: generasi yang lebih ringan dengan variasi model yang sangat banyak, mulai dari anime hingga semi-realis, banyak di antaranya memiliki gaya khas yang kuat",
            "SDXL: gambar lebih besar dengan detail lebih halus. Model anime populer seperti Animagine XL dan model berbasis Illustrious termasuk di sini, dan tag gaya Danbooru bekerja dengan sangat baik",
            "FLUX: mahir dalam mengikuti instruksi kalimat dan menggambar teks yang dapat dibaca di dalam gambar",
            "Gemini (Nano Banana): Anda dapat memberikan instruksi dalam kalimat biasa, dan model ini sangat baik dalam mengedit menggunakan gambar referensi"
          ]
        },
        {
          "type": "p",
          "text": "Gaya prompt berubah tergantung keluarga modelnya. SD1.5 dan SDXL lebih menyukai tag bahasa Inggris yang dipisahkan koma, sedangkan FLUX dan Gemini lebih menyukai kalimat alami. Saat Anda mengganti model, sesuaikan juga prompt Anda."
        },
        {
          "type": "compare",
          "title": "Prompt yang sama pada tiga model",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Ilustrasi anime buatan AI seorang wanita memegang cangkir kopi di kafe, dibuat dengan model anime"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-realis)",
              "alt": "Gambar semi-realis buatan AI seorang wanita memegang cangkir kopi di kafe"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (realistis)",
              "alt": "Gambar realistis buatan AI seorang wanita memegang cangkir kopi di kafe"
            }
          ],
          "caption": "Seorang wanita memegang cangkir kopi di kafe, dibuat dengan seed yang sama. Tag kualitas mengikuti rekomendasi masing-masing model, dan model realistis juga ditambahkan 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Pilih berdasarkan apa yang ingin Anda gambar"
        },
        {
          "type": "list",
          "items": [
            "Gadis anime dan karakter: model anime SDXL (Animagine, berbasis Illustrious) atau model ilustrasi SD1.5",
            "Orang realistis seperti foto: model semi-realis atau realistis. Tag cahaya dan kamera (natural light, 35mm photo) bekerja dengan baik",
            "Latar belakang dan pemandangan: model yang berfokus pada latar belakang atau model dengan banyak contoh pemandangan",
            "Instruksi kalimat mendetail atau gambar referensi: FLUX atau Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Lihat contoh gambar terlebih dahulu"
        },
        {
          "type": "p",
          "text": "Deskripsi model saja jarang menunjukkan apa yang sebenarnya akan Anda dapatkan. Aipictors mencatat model yang digunakan untuk setiap gambar, sehingga Anda dapat membandingkan gambar dan prompt yang sering digunakan berdasarkan model. Mencoba model dan prompt dari gambar yang Anda sukai adalah cara tercepat untuk memulai."
        },
        {
          "type": "links",
          "title": "Koleksi prompt berdasarkan model",
          "items": [
            {
              "label": "Semua model",
              "to": "/prompts#models"
            },
            {
              "label": "prompt animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "prompt blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "prompt GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Biaya dan batas harian"
        },
        {
          "type": "p",
          "text": "Generator Aipictors dapat digunakan setiap hari dengan akun gratis. Berapa banyak poin yang digunakan setiap gambar bergantung pada model dan ukuran gambar, dan langganan akan meningkatkan batas harian serta membuka lebih banyak fitur. Lihat halaman paket untuk detail terkini."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Generator gambar AI gratis",
              "to": "/generation"
            },
            {
              "label": "Paket dan keuntungan",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Cara Membuat Prompt Karakter AI yang Konsisten",
      "description": "Pelajari cara menulis prompt karakter AI agar konsisten: deskripsikan rambut, mata, pakaian, dan gunakan teknik prompt yang tepat.",
      "summaryTitle": "Tips Prompt Karakter AI Konsisten",
      "summaryDescription": "Jaga wajah, rambut, dan pakaian karakter tetap sama di setiap gambar dengan teknik prompt yang tepat.",
      "coverAlt": "Ilustrasi anime buatan AI seorang wanita dengan potongan rambut bob perak dan mantel krem duduk di dekat jendela kafe saat hujan",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Baik saat menggambar karakter favorit maupun karakter orisinal (OC), masalah umum yang sering terjadi adalah tampilan karakter yang berubah-ubah. Beberapa perubahan pada cara Anda menulis prompt dapat mengurangi masalah ini secara signifikan."
        },
        {
          "type": "h2",
          "text": "Jangan hanya mengandalkan nama karakter"
        },
        {
          "type": "p",
          "text": "Beberapa model dapat menggambar karakter terkenal hanya dari namanya (biasanya ditulis dalam bahasa Inggris). Namun, pemahaman model terhadap karakter bisa berbeda-beda, jadi deskripsikan juga ciri visualnya: gaya rambut, warna rambut, warna mata, pakaian, dan aksesori."
        },
        {
          "type": "code",
          "caption": "Contoh: menambahkan ciri visual",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Tag rambut, mata, dan pakaian berdasarkan kategori",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Karakter orisinal: menetapkan prompt karakter"
        },
        {
          "type": "list",
          "items": [
            "Tentukan gaya rambut, warna, warna mata, bentuk tubuh, dan pakaian, lalu tulis dengan tag yang sama dalam urutan yang sama setiap saat.",
            "Letakkan adegan (tempat, pose, ekspresi) di bagian akhir dan ubah hanya bagian tersebut.",
            "Gunakan model yang sama, karena model yang berbeda akan mengubah wajah meskipun prompt-nya sama.",
            "Saat Anda mendapatkan gambar yang disukai, simpan prompt dan pengaturannya."
          ]
        },
        {
          "type": "compare",
          "title": "Tag karakter tetap, hanya adegan yang berubah",
          "items": [
            {
              "image": "cp-library",
              "label": "Membaca di perpustakaan",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan potongan rambut bob perak dan turtleneck hitam sedang membaca buku di perpustakaan"
            },
            {
              "image": "cp-rain",
              "label": "Malam hujan di kota",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan potongan rambut bob perak dan mantel krem memegang payung transparan di malam hari yang hujan"
            },
            {
              "image": "cp-sea",
              "label": "Di tepi laut saat matahari terbenam",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan potongan rambut bob perak dan mantel krem berdiri di tepi laut saat matahari terbenam"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings tetap sama di ketiga gambar; hanya tag adegan di akhir yang berubah. Model dan seed juga tetap sama."
        },
        {
          "type": "code",
          "caption": "8 tag pertama mendeskripsikan karakter dan tidak pernah berubah; hanya 2 tag terakhir (adegan) yang berubah.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Di generator Aipictors, pengaturan setiap gambar disimpan di Riwayat pembuatan Anda. Muat pengaturan dari gambar yang Anda sukai dan ubah hanya tag adegan untuk membuat gambar berikutnya."
        },
        {
          "type": "h2",
          "text": "Etika fan art"
        },
        {
          "type": "p",
          "text": "Saat menggambar karakter yang sudah ada, periksa pedoman resmi dan aturan situs tempat Anda memposting. Di Aipictors, menambahkan nama karakter dan nama seri sebagai tag membantu penggemar lain menemukan karya Anda."
        },
        {
          "type": "links",
          "title": "Koleksi prompt karakter",
          "items": [
            {
              "label": "Karakter dan seri",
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
              "label": "Karakter orisinal",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Panduan Lengkap Tag Danbooru untuk Prompt AI Anime",
      "description": "Daftar tag Danbooru untuk prompt AI anime berdasarkan kategori: kualitas, rambut, mata, ekspresi, pose, pakaian, latar, pencahayaan, dan negatif.",
      "summaryTitle": "Panduan Lengkap Tag Danbooru untuk Prompt AI Anime",
      "summaryDescription": "Kumpulan tag rambut, mata, pakaian, pose, latar, pencahayaan, dan negatif yang efektif untuk model anime.",
      "coverAlt": "Ilustrasi anime buatan AI menampilkan seorang wanita di meja yang penuh dengan buku catatan dan catatan tempel warna-warni di malam hari",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Tag Danbooru adalah tag bahasa Inggris singkat yang digunakan untuk melabeli ilustrasi anime. Sebagian besar model gambar anime (checkpoint anime SD1.5, SDXL, Illustrious, NoobAI, dan model berbasis Pony) dilatih menggunakan gambar dengan label ini, sehingga menulis prompt menggunakan tag Danbooru adalah cara paling akurat untuk mendapatkan hasil yang diinginkan. Daftar ini disusun berdasarkan kategori dan menggunakan tag yang sama dengan fitur Pilih dari kata kunci di generator gambar Aipictors."
        },
        {
          "type": "h2",
          "text": "Cara kerja tag Danbooru dalam prompt"
        },
        {
          "type": "list",
          "items": [
            "Gunakan huruf kecil bahasa Inggris. Spasi dan garis bawah dianggap sama: long hair dan long_hair adalah tag yang sama.",
            "Pisahkan setiap tag dengan koma.",
            "Urutan yang disarankan: jumlah karakter (1girl) → penampilan → ekspresi dan pose → tempat → pencahayaan dan kamera.",
            "Tag seperti spring (season) atau watercolor (medium) menggunakan tanda kurung untuk membedakan kata dengan arti ganda. Karena tanda kurung juga berfungsi sebagai pembobotan di banyak alat, beberapa orang menggunakan escape seperti spring \\(season\\).",
            "Tag yang diletakkan di awal cenderung memiliki efek lebih kuat, jadi letakkan tag yang paling penting di depan."
          ]
        },
        {
          "type": "code",
          "caption": "Contoh: seorang gadis di bawah pohon sakura",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tag kualitas"
        },
        {
          "type": "p",
          "text": "Biasanya diletakkan di awal prompt. amazing quality, very aesthetic, dan newest sering direkomendasikan untuk model berbasis Illustrious; score_9, score_8_up, dan source_anime digunakan untuk model berbasis Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Orang dan jumlah karakter"
        },
        {
          "type": "p",
          "text": "Tentukan siapa yang ada di dalam gambar terlebih dahulu. Menggabungkan 1girl dengan solo membuat gambar karakter tunggal lebih mungkin muncul; no humans adalah tag untuk pemandangan murni."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tag gaya rambut"
        },
        {
          "type": "p",
          "text": "Deskripsikan panjang (long hair), cara mengikat (ponytail, twintails), dan poni (blunt bangs) sebagai tag terpisah. Model anime merespons jauh lebih baik terhadap tag singkat ini daripada kalimat panjang."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Hanya tag gaya rambut yang berubah",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan gaya rambut ponytail"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan potongan rambut bob hitam"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan satu kepang rambut"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag warna rambut"
        },
        {
          "type": "p",
          "text": "Nama warna + hair. Untuk lebih dari satu warna, gunakan multicolored hair, two-tone hair, atau gradient hair; colored inner hair menambahkan warna di bagian dalam."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tag mata"
        },
        {
          "type": "p",
          "text": "Nama warna + eyes. Beberapa tag berasal dari bahasa Jepang, seperti tsurime (mata naik), tareme (mata turun), dan jitome (tatapan setengah tertutup)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tag ekspresi dan tatapan"
        },
        {
          "type": "p",
          "text": "Kombinasikan ekspresi wajah (smile, blush, pout) dengan arah pandangan karakter (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tag pose dan aksi"
        },
        {
          "type": "p",
          "text": "Postur tubuh (standing, sitting), gestur tangan (v, hand on hip), dan objek yang dipegang (holding umbrella, holding sword) semuanya merupakan tag terpisah."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tag pakaian dan kostum"
        },
        {
          "type": "p",
          "text": "Sebutkan pakaian secara langsung: school uniform, serafuku (sailor uniform), kimono, maid. Letakkan warna di depan jika perlu, contohnya white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Hanya tag pakaian yang berubah",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Ilustrasi anime buatan AI seorang wanita mengenakan hoodie"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Ilustrasi anime buatan AI seorang wanita mengenakan kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Ilustrasi anime buatan AI seorang wanita mengenakan setelan bisnis"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag aksesori"
        },
        {
          "type": "p",
          "text": "Hiasan rambut, topi, kacamata, sayap, dan halo: detail kecil yang membuat karakter lebih mudah dikenali."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tag latar belakang dan lokasi"
        },
        {
          "type": "p",
          "text": "simple background dan white background cocok untuk lembar karakter; outdoors, scenery, dan tempat spesifik (classroom, cafe, shrine) memberikan latar suasana pada gambar."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tag cuaca, waktu, dan musim"
        },
        {
          "type": "p",
          "text": "Waktu (sunset, night), langit (blue sky, starry sky), dan motif musiman (cherry blossoms, autumn leaves) sangat berpengaruh dalam mengubah suasana gambar."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tag pencahayaan dan warna"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field, dan tag warna seperti pastel colors atau vibrant colors mengontrol tampilan keseluruhan."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Hanya tag pencahayaan dan cuaca yang berubah",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Ilustrasi anime buatan AI seorang wanita dengan pencahayaan latar matahari terbenam"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Ilustrasi anime buatan AI seorang wanita di kota pada malam hari dengan lampu neon"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Ilustrasi anime buatan AI seorang wanita di tengah hujan di bawah langit mendung"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tag komposisi dan kamera"
        },
        {
          "type": "p",
          "text": "Framing (portrait, upper body, cowboy shot, full body) dan posisi kamera (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Tag gaya seni"
        },
        {
          "type": "p",
          "text": "Rendering dan media: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Tag prompt negatif"
        },
        {
          "type": "p",
          "text": "Hal-hal yang tidak diinginkan ditulis sebagai tag di kolom prompt negatif. Anda tidak perlu menggunakan semuanya: mulailah dengan tag kualitas dan tambahkan tag tubuh atau teks hanya jika masalah tersebut muncul."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Pilih tag di generator alih-alih mengetiknya"
        },
        {
          "type": "p",
          "text": "Di generator Aipictors, tombol Pilih dari kata kunci di dekat kotak prompt akan membuka pemilih dengan 479 tag bergaya Danbooru yang disusun dalam tab kategori. Cari, ketuk untuk menambahkan tag, dan gunakan Set yang direkomendasikan atau tag Baru digunakan Anda. Prompt negatif memiliki pemilih yang sama. Anda bisa membuat gambar secara gratis setiap hari dengan akun."
        },
        {
          "type": "links",
          "title": "Coba tag ini",
          "items": [
            {
              "label": "Buat dengan prompt ini",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Generator gambar AI gratis",
              "to": "/generation"
            },
            {
              "label": "Cara menulis prompt AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Prompt negatif",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Koleksi prompt",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Cara Membuat dan Posting AI Art di Aipictors (Gratis)",
      "description": "Panduan langkah demi langkah membuat AI art dengan generator gratis Aipictors dan cara posting agar orang lain bisa belajar dari prompt Anda.",
      "summaryTitle": "Dari Membuat hingga Posting di Aipictors",
      "summaryDescription": "Buat gambar dengan generator gratis dan posting karya Anda beserta prompt-nya.",
      "coverAlt": "Ilustrasi AI yang menampilkan meja nyaman dengan laptop yang memperlihatkan gambar anime penuh warna, tablet gambar, dan tanaman di pagi hari",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors adalah situs untuk memposting dan melihat AI art yang dilengkapi dengan generator gambar bawaan. Panduan ini akan menjelaskan alur lengkapnya, mulai dari membuat gambar hingga mempostingnya sebagai karya."
        },
        {
          "type": "h2",
          "text": "1. Buat akun"
        },
        {
          "type": "p",
          "text": "Pendaftaran gratis. Anda bisa mendaftar menggunakan alamat email atau akun media sosial. Setelah masuk, Anda bisa membuat gambar, serta menyukai, mengomentari, dan mengikuti kreator lain."
        },
        {
          "type": "h2",
          "text": "2. Buat gambar di generator"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Buka generator (www.aipictors.com/generation)",
            "Pilih model yang ingin digunakan",
            "Masukkan prompt dan negative prompt",
            "Atur ukuran gambar dan pengaturan lainnya, lalu tekan Buat",
            "Setiap gambar disimpan di Riwayat pembuatan, jadi pilih gambar yang Anda sukai"
          ]
        },
        {
          "type": "tip",
          "text": "Karya yang membagikan Info Pembuatan akan menampilkan prompt di halaman karya, sehingga orang lain bisa belajar darinya. Di halaman koleksi prompt, Buat dengan prompt ini akan membuka generator dengan prompt yang sudah terisi otomatis."
        },
        {
          "type": "h2",
          "text": "3. Posting sebagai karya"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Buka halaman posting gambar dan gunakan Pilih dari riwayat pembuatan untuk memilih gambar Anda (Anda juga bisa mengunggah gambar dari perangkat Anda)",
            "Tulis judul dan deskripsi",
            "Pilih Batasan umur (semua umur, R15, R18, dan sebagainya)",
            "Tambahkan tag (maksimal 10; saran tag otomatis tersedia)",
            "Pilih apakah ingin membagikan Info Pembuatan (prompt dan pengaturan)",
            "Publikasikan sekarang atau atur Postingan Terjadwal"
          ]
        },
        {
          "type": "p",
          "text": "Saat Anda membagikan info pembuatan, prompt dan model akan muncul di halaman karya dan membantu orang lain. Prompt yang dibagikan juga dapat dihitung dalam koleksi prompt."
        },
        {
          "type": "h2",
          "text": "4. Bantu orang lain menemukan karya Anda"
        },
        {
          "type": "list",
          "items": [
            "Tambahkan tag nama karakter, seri, dan apa yang Anda gambar (cat ears, scenery, dan sebagainya)",
            "Ikuti Tema hari ini dan acara yang ada",
            "Coba Penilaian AI untuk mendapatkan komentar dan skor pada karya Anda"
          ]
        },
        {
          "type": "links",
          "title": "Baca selanjutnya",
          "items": [
            {
              "label": "Cara menulis prompt AI anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Tentang generator gambar",
              "to": "/generation/about"
            },
            {
              "label": "Bantuan",
              "to": "/help"
            },
            {
              "label": "Tema hari ini",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Tips AI Art: Hindari Logo, Red Cross, dan Tanda Tak Diinginkan",
      "description": "Tips penting sebelum posting AI art: cara mencegah logo, watermark, dan tanda lain yang sering muncul secara tidak sengaja pada hasil generate.",
      "summaryTitle": "Tips AI Art untuk Semua Pengguna",
      "summaryDescription": "Cara menghindari tanda yang tidak diinginkan pada gambar AI saat proses generate.",
      "coverAlt": "Ilustrasi galeri seni kecil yang nyaman dengan bingkai gambar berwarna-warni di dinding dan pencahayaan hangat",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "AI terkadang menghasilkan elemen yang tidak Anda minta. Meskipun sering kali tidak masalah, ada beberapa hal yang perlu diperhatikan. Memeriksa gambar sebelum posting akan membuat pengalaman bagi kreator dan penonton menjadi lebih nyaman."
        },
        {
          "type": "h2",
          "text": "Hal-hal yang sering muncul tanpa disengaja"
        },
        {
          "type": "list",
          "items": [
            "Simbol red cross (palang merah dengan latar putih): penggunaannya dibatasi oleh hukum. Simbol ini sering muncul pada kotak P3K atau pakaian perawat, jadi sebaiknya gunakan green cross atau simbol hati sebagai alternatif yang lebih aman.",
            "Logo perusahaan atau brand nyata: tanda menyerupai logo sering muncul pada pakaian, papan petunjuk, atau kaleng.",
            "Teks yang hampir terbaca, tanda tangan, dan watermark: elemen ini dapat mengganggu dan terkadang terlihat seperti tanda tangan orang lain.",
            "Wajah yang terlalu mirip orang asli: gambar yang menyerupai selebritas dapat menyinggung pihak yang bersangkutan."
          ]
        },
        {
          "type": "h2",
          "text": "Cara mencegahnya saat melakukan generate"
        },
        {
          "type": "list",
          "items": [
            "Tambahkan ke negative prompt: logo, text, watermark, signature, dan red cross untuk mengurangi kemunculannya.",
            "Untuk adegan medis atau rumah sakit, mintalah bentuk lain di prompt, seperti green cross atau heart symbol.",
            "Jika tanda tersebut tetap muncul, pilih gambar lain atau lakukan generate ulang dengan seed yang berbeda."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Contoh negative prompt"
        },
        {
          "type": "h2",
          "text": "Sebelum Anda posting"
        },
        {
          "type": "list",
          "items": [
            "Perbesar gambar dan periksa bagian tepi serta latar belakang untuk memastikan tidak ada elemen yang tidak diinginkan.",
            "Pilih Rating yang sesuai dengan konten (all ages, R15, R18, dan sebagainya)."
          ]
        },
        {
          "type": "tip",
          "text": "Jika ragu, bacalah pedoman yang berlaku. Jika Anda menemukan karya yang bermasalah, gunakan Laporkan masalah dari menu … di halaman karya tersebut untuk memberi tahu tim Aipictors."
        },
        {
          "type": "links",
          "title": "Baca selanjutnya",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Pedoman",
              "to": "/guideline"
            },
            {
              "label": "Dari generate hingga posting",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
