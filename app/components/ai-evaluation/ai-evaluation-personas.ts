import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * AI 評価者（作品ページの AI 評価・評価ノートで共通）
 */
export const AI_EVALUATOR_PERSONALITIES = [
  "pictor_chan",
  "female",
  "male",
  "sage",
  "robot",
] as const

export type AiEvaluatorPersonality = (typeof AI_EVALUATOR_PERSONALITIES)[number]

export const AI_EVALUATOR_AVATARS: Record<string, string> = {
  female: "/images/ai-avatars/girl-128.webp",
  male: "/images/ai-avatars/man-128.webp",
  robot: "/images/ai-avatars/robot-128.webp",
  sage: "/images/ai-avatars/sage-128.webp",
  pictor_chan: "/images/ai-avatars/pictor-chan-128.webp",
}

type PersonaMeta = {
  name: MessageDescriptor
  /** 評価ノートの見出しの下に出す一言 */
  tagline: MessageDescriptor
  /** 見出しの背景の色 */
  accent: string
}

export const AI_EVALUATOR_META: Record<AiEvaluatorPersonality, PersonaMeta> = {
  pictor_chan: {
    name: msg`ぴくたーちゃん`,
    tagline: msg`Aipictors の看板娘。好きなところを見つけて、うれしそうに話します`,
    accent: "from-fuchsia-500/20 via-pink-400/10 to-amber-300/10",
  },
  female: {
    name: msg`女性AI`,
    tagline: msg`やわらかい言葉で、雰囲気や気持ちの伝わり方を見ます`,
    accent: "from-rose-400/20 via-pink-300/10 to-transparent",
  },
  male: {
    name: msg`男性AI`,
    tagline: msg`率直に、構図や見せ方の工夫を見ます`,
    accent: "from-sky-500/20 via-cyan-400/10 to-transparent",
  },
  sage: {
    name: msg`賢人AI`,
    tagline: msg`落ち着いた目で、表現の深さや意図を見ます`,
    accent: "from-amber-500/20 via-yellow-400/10 to-transparent",
  },
  robot: {
    name: msg`ロボットAI`,
    tagline: msg`光・色・質感を、分析するように見ます`,
    accent: "from-slate-500/20 via-zinc-400/10 to-transparent",
  },
}

export const isAiEvaluatorPersonality = (
  value: string | null | undefined,
): value is AiEvaluatorPersonality =>
  AI_EVALUATOR_PERSONALITIES.includes(value as AiEvaluatorPersonality)

/** 総合点の言葉と色（点数の目安は採点の基準と揃える） */
export const toScoreBand = (score: number) => {
  if (score >= 90)
    return {
      label: msg`圧巻`,
      ring: "#d946ef",
      text: "text-fuchsia-600 dark:text-fuchsia-400",
    }
  if (score >= 80)
    return {
      label: msg`とても良い`,
      ring: "#f59e0b",
      text: "text-amber-600 dark:text-amber-400",
    }
  if (score >= 70)
    return {
      label: msg`良い`,
      ring: "#10b981",
      text: "text-emerald-600 dark:text-emerald-400",
    }
  if (score >= 60)
    return {
      label: msg`いい感じ`,
      ring: "#0ea5e9",
      text: "text-sky-600 dark:text-sky-400",
    }
  return {
    label: msg`伸びしろあり`,
    ring: "#94a3b8",
    text: "text-slate-600 dark:text-slate-300",
  }
}
