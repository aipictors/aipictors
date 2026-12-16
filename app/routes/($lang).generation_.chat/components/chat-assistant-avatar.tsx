import { cn } from "~/lib/utils"

const PICTOR_CHAN_ICON_URL = "https://assets.aipictors.com/pictorchanicon.webp"

export type ChatAssistantState = "idle" | "talking" | "thinking" | "generating"

type Props = {
  state: ChatAssistantState
  size?: "sm" | "md"
  className?: string
}

/**
 * アシスタント（ぴくたーちゃん）の顔。静止画 1 枚に CSS の動きだけ付ける（動画・Live2D は使わない）
 * - thinking: ゆらゆら＋点々 / generating: まわりが光る / talking: 一度はねる
 */
export function ChatAssistantAvatar(props: Props) {
  const size = props.size === "sm" ? "size-8" : "size-10"
  return (
    <span
      className={cn("relative inline-flex shrink-0", size, props.className)}
      data-state={props.state}
      aria-hidden="true"
    >
      {props.state === "generating" && (
        <span className="absolute inset-[-3px] animate-spin rounded-full bg-[conic-gradient(from_0deg,#d946ef,#8b5cf6,#38bdf8,#d946ef)] [animation-duration:2.4s] motion-reduce:animate-none" />
      )}
      <img
        src={PICTOR_CHAN_ICON_URL}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        className={cn(
          "relative size-full rounded-full border-2 border-background bg-white object-cover",
          props.state === "thinking" &&
            "motion-safe:animate-[chat-sway_1.6s_ease-in-out_infinite]",
          props.state === "talking" &&
            "motion-safe:animate-[chat-hop_0.5s_ease-out_1]",
        )}
      />
      {props.state === "thinking" && (
        <span className="-right-1 -top-1 absolute flex gap-0.5 rounded-full bg-background px-1 py-0.5 shadow">
          <span className="size-1 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.3s]" />
          <span className="size-1 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.15s]" />
          <span className="size-1 animate-bounce rounded-full bg-violet-500" />
        </span>
      )}
      <style>{`@keyframes chat-sway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}@keyframes chat-hop{0%{transform:translateY(0)}40%{transform:translateY(-4px)}100%{transform:translateY(0)}}`}</style>
    </span>
  )
}
