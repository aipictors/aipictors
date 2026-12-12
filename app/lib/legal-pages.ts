import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

type LegalText = MessageDescriptor

type LegalPage = {
  path: string
  title: LegalText
  /**
   * ページの冒頭に出す「このページの要点」（本文の言い換え。新しい約束はしない。正文は本文）
   */
  points?: LegalText[]
  /**
   * ページの中身（本文・要点・ナビ）を最後に変えた日。サイトマップの lastmod にするので、変えたときだけ上げる
   */
  updatedAt: string
}

/**
 * 規約・ポリシーのページの一覧（ページの下の共通ナビ・ヘルプのリンク集・Search for Agents のサイトマップで使う）
 */
export const LEGAL_PAGES: LegalPage[] = [
  {
    path: "/terms",
    title: msg`利用規約`,
    points: [
      msg`Aipictors を使うすべての方に適用されるルールです（利用登録・閲覧・プロフィール・投稿・年齢制限・禁止事項など）。`,
      msg`複数アカウントの登録は禁止です。R18 用のサブアカウントを 1 つだけ作れます（サブアカウントでは生成機能を使えません）。`,
      msg`生成機能での禁止事項、児童ポルノと認定されるおそれのある内容、歌詞の掲載についての決まりがあります。`,
      msg`有償のコイン・クリエイター報酬・有料リクエストについては、それぞれの規約もあわせて適用されます。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/terms/r18",
    title: msg`R18・R18G の追加規約`,
    points: [
      msg`R-18・R-18G の作品を閲覧・投稿・生成するときの追加ルールで、利用規約とあわせて適用されます。`,
      msg`R-18・R-18G は 18 歳以上の方だけが閲覧・投稿・生成できます。年齢区分は内容に合わせて必ず設定し、迷ったら厳しいほうを選びます。`,
      msg`性器や結合部などは、イラスト・リアルを問わず判別できないように修正（モザイク等）が必要です。`,
      msg`児童の保護のため、年齢区分にかかわらず投稿・生成が禁止されている作品があります。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/guideline",
    title: msg({
      message: `コミュニティガイドライン`,
      context: "Community guidelines",
    }),
    points: [
      msg`Aipictors を安全で創造的な場所にするための、基本ルール・投稿ルール・交流ルール・禁止事項・通報についてのガイドラインです。`,
      msg`利用規約・R18 の追加規約とあわせて読んでください。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/privacy",
    title: msg({ message: `プライバシーポリシー`, context: "Privacy policy" }),
    points: [
      msg`取得した個人情報の利用目的と、第三者に開示する場合についての方針です。`,
      msg`クリエイター報酬の支払いのための本人確認・口座などの情報は、決済代行事業者 Stripe が取り扱います。`,
      msg`Cookie とアクセス解析ツールの使用についても書かれています。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/generation/terms",
    title: msg`画像生成の利用規約`,
    points: [
      msg`画像生成機能で禁止されている使い方をまとめた規約です。`,
      msg`無修正の性的な画像、児童ポルノと誤認されるおそれのある画像、複数アカウントでの生成などが禁止されています。`,
      msg`生成結果は確認され、不適切な利用には利用停止の対応があります。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/premium-coins/policy",
    title: msg({
      message: `プレミアムコイン規約`,
      context: "Premium coin terms",
    }),
    updatedAt: "2026-11-27",
  },
  {
    path: "/creator-rewards/terms",
    title: msg`クリエイター報酬規約`,
    points: [
      msg`参加者が受けた推しに応じて、運営が売上から参加者に報酬を支払うプログラムの条件です。`,
      msg`参加できるのは 18 歳以上で、日本国内の銀行口座を持ち、Stripe で本人確認と口座登録をした方です。`,
      msg`対象は参加者への推し（作品を通さない推し）に使われた、有料で購入されたプレミアムコインなどで、コイン 1,000 枚につき 500 円です。R18・R18G の作品を公開している方は対象外です。`,
      msg`保留・締め・支払い、税金、取消しについては本文を確認してください。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/requests/terms",
    title: msg({
      message: `有料リクエスト規約`,
      context: "Paid request terms",
    }),
    points: [
      msg`コインでクリエイターにイラストなどを依頼する有料リクエストの規約です。`,
      msg`申し込むとコインを運営が預かり、お断り・期限切れ・キャンセル等のときは同じ種類のコインで全額返却します。`,
      msg`完了のときに手数料が差し引かれます。納品物の権利と利用の範囲、トラブルのときの扱いも定めています。`,
    ],
    updatedAt: "2026-11-27",
  },
  {
    path: "/copyright",
    title: msg`著作権ポリシー`,
    points: [
      msg`権利者の方が、自分の著作物が許可なく使われているときに申請できる窓口（申請フォーム）です。確認のうえ、公開停止・非公開・削除などに対応します。`,
      msg`みんなのモデル（LoRA・チェックポイント）をアップロードする方は、作者の許諾（再配布・有料の画像生成サービスでの利用）を自分で確かめる責任があります。`,
      msg`公開停止や削除が誤りだと考える方は、異議申し立てができます。復元までの流れと、繰り返し侵害する方の扱いも書かれています。`,
    ],
    updatedAt: "2026-12-12",
  },
  {
    path: "/fan-works-policy",
    title: msg`二次創作と収益化について`,
    updatedAt: "2026-11-27",
  },
  {
    path: "/company",
    title: msg`運営会社`,
    updatedAt: "2026-11-27",
  },
]
