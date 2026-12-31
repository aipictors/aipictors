import type { SupportedLocale } from "~/lib/i18n/locales"

type NewYearMessages = {
  /** 残りの秒の前後に出す文 */
  until: string
  greeting: string
  thanks: string
  soundOn: string
  soundOff: string
  close: string
}

/** 年越しの 1 分だけ使う文なので、訳のファイルには入れずにここに持つ */
export const NEW_YEAR_MESSAGES: Record<SupportedLocale, NewYearMessages> = {
  ja: {
    until: "2027年まで あと",
    greeting: "あけましておめでとうございます",
    thanks: "2027もよろしくお願いします",
    soundOn: "音を出す",
    soundOff: "音を消す",
    close: "閉じる",
  },
  en: {
    until: "2027 in Japan in",
    greeting: "Happy New Year!",
    thanks: "Thank you for being with us in 2027",
    soundOn: "Sound on",
    soundOff: "Sound off",
    close: "Close",
  },
  "zh-Hant": {
    until: "距離日本的 2027 年還有",
    greeting: "新年快樂！",
    thanks: "2027 年也請多多指教",
    soundOn: "開啟聲音",
    soundOff: "關閉聲音",
    close: "關閉",
  },
  ko: {
    until: "일본의 2027년까지",
    greeting: "새해 복 많이 받으세요!",
    thanks: "2027년에도 잘 부탁드립니다",
    soundOn: "소리 켜기",
    soundOff: "소리 끄기",
    close: "닫기",
  },
  "zh-Hans": {
    until: "距离日本的 2027 年还有",
    greeting: "新年快乐！",
    thanks: "2027 年也请多多关照",
    soundOn: "打开声音",
    soundOff: "关闭声音",
    close: "关闭",
  },
  ru: {
    until: "2027 год в Японии через",
    greeting: "С Новым годом!",
    thanks: "Спасибо, что будете с нами в 2027 году",
    soundOn: "Включить звук",
    soundOff: "Выключить звук",
    close: "Закрыть",
  },
  es: {
    until: "2027 en Japón en",
    greeting: "¡Feliz Año Nuevo!",
    thanks: "Gracias por acompañarnos en 2027",
    soundOn: "Activar sonido",
    soundOff: "Silenciar",
    close: "Cerrar",
  },
  pt: {
    until: "2027 no Japão em",
    greeting: "Feliz Ano Novo!",
    thanks: "Obrigado por estar com a gente em 2027",
    soundOn: "Ativar som",
    soundOff: "Silenciar",
    close: "Fechar",
  },
  de: {
    until: "2027 in Japan in",
    greeting: "Frohes neues Jahr!",
    thanks: "Danke, dass du 2027 dabei bist",
    soundOn: "Ton an",
    soundOff: "Ton aus",
    close: "Schließen",
  },
  fr: {
    until: "2027 au Japon dans",
    greeting: "Bonne année !",
    thanks: "Merci d’être avec nous en 2027",
    soundOn: "Activer le son",
    soundOff: "Couper le son",
    close: "Fermer",
  },
  it: {
    until: "2027 in Giappone tra",
    greeting: "Buon anno!",
    thanks: "Grazie di essere con noi nel 2027",
    soundOn: "Attiva audio",
    soundOff: "Disattiva audio",
    close: "Chiudi",
  },
  id: {
    until: "2027 di Jepang dalam",
    greeting: "Selamat Tahun Baru!",
    thanks: "Terima kasih telah bersama kami di 2027",
    soundOn: "Nyalakan suara",
    soundOff: "Matikan suara",
    close: "Tutup",
  },
  sv: {
    until: "2027 i Japan om",
    greeting: "Gott nytt år!",
    thanks: "Tack för att du är med oss 2027",
    soundOn: "Ljud på",
    soundOff: "Ljud av",
    close: "Stäng",
  },
  hi: {
    until: "जापान में 2027 आने में",
    greeting: "नया साल मुबारक!",
    thanks: "2027 में भी हमारे साथ रहने के लिए धन्यवाद",
    soundOn: "आवाज़ चालू करें",
    soundOff: "आवाज़ बंद करें",
    close: "बंद करें",
  },
  vi: {
    until: "Năm 2027 tại Nhật Bản sau",
    greeting: "Chúc mừng năm mới!",
    thanks: "Cảm ơn bạn đã đồng hành cùng chúng tôi trong năm 2027",
    soundOn: "Bật âm thanh",
    soundOff: "Tắt âm thanh",
    close: "Đóng",
  },
  th: {
    until: "ปี 2027 ที่ญี่ปุ่นในอีก",
    greeting: "สวัสดีปีใหม่!",
    thanks: "ขอบคุณที่อยู่กับเราในปี 2027",
    soundOn: "เปิดเสียง",
    soundOff: "ปิดเสียง",
    close: "ปิด",
  },
}
