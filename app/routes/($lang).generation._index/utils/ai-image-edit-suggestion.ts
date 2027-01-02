/**
 * 「画像から生成」に、元の画像のどこをどう直すかを文章で書いているか。
 * 「画像から生成」はモデルの絵柄で描き直す機能なので、「服を変えて、顔はそのまま」のような指示は通らない。
 * 解約の理由でいちばん多かった「顔が別人になる・指示が無視される」がこの使い方だったので、AI 画像修正を案内する
 */
const EDIT_INSTRUCTIONS = [
  // 日本語
  /そのまま|のままで|を保っ|を維持|変えて|替えて|変更|直して|修正|消して|なくして|取って|外して|(追加|削除|配置|変換)して|足して|(着|履|被|持)(せて|かせて|たせて)|[にくを]して|(して|って|いて)(ください|下さい|ほしい|欲しい)|お願い/,
  /(元|この|添付|参考|参照|アップロード)の?(画像|写真|絵|イラスト|人物|キャラ|顔|子|人)/,
  // 英語
  /\b(change|replace|remove|erase|turn|convert|transform|keep|preserve|edit|modify|add|make)\s+(the|this|that|her|him|his|it|them|only|a|an|my)\b/i,
  /\bsame\s+(face|person|pose|character|hair|outfit|composition)\b/i,
  /\b(this|the|attached|uploaded|reference|original)\s+(image|photo|picture|person)\b/i,
  // 韓国語
  /바꿔|바꾸|변경|유지|그대로|해\s?줘|해\s?주세요|(이|원본|첨부)\s?(사진|그림|이미지)/,
  // 中国語
  /改成|改为|改為|换成|換成|变成|變成|保持|不变|不變|去掉|(这|這)(张|張|个|個)|(原|参考|參考)(图|圖)/,
  // ベトナム語
  /thay đổi|giữ nguyên|đổi .+ thành|bức (ảnh|hình) này/i,
]

/** R18・肌の露出を増やす指示。AI 画像修正では断られるので案内しない（文の途中にも出るので、タグ用の isSensitiveKeyword は使わない） */
const SENSITIVE =
  /裸|脱が|脱い|脱ぐ|下着|水着|ビキニ|乳|おっぱい|胸|尻|股|性器|性的|エロ|えっち|エッチ|セクシー|喘|挿入|精液|拘束|nude|naked|nsfw|undress|topless|bikini|lingerie|underwear|breast|nipple|pussy|penis|\bsex|cum\b|벗|누드|알몸|속옷|비키니|가슴|섹스|야한|裸|脱|脫|内衣|內衣|比基尼|胸|色情|瑟瑟|khỏa thân|đồ lót/i

export const isImageEditInstruction = (promptText: string) => {
  const text = promptText.trim()
  if (text === "") return false
  if (SENSITIVE.test(text)) return false
  return EDIT_INSTRUCTIONS.some((pattern) => pattern.test(text))
}
