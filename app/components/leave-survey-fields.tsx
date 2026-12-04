import { useLingui } from "@lingui/react/macro"
import { LightbulbIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  LEAVE_SURVEY_MIN_TEXT,
  type LeaveSurveyAnswer,
  type LeaveSurveyKind,
  leaveSurveyMissing,
  leaveSurveyReasons,
  visibleLeaveSurveyGroups,
  visibleLeaveSurveyHints,
} from "~/utils/leave-survey"

/**
 * 解約・退会の理由のアンケート（主な理由 → 理由ごとの追加質問（複数選択・必須） → やめなくても解決できる案内 → 詳しい説明（必須） → 改善してほしいこと（任意））
 * 質問の中身は app/utils/leave-survey.ts
 */
export function LeaveSurveyFields(props: {
  kind: LeaveSurveyKind
  value: LeaveSurveyAnswer
  onChange: (value: LeaveSurveyAnswer) => void
  onReasonSelect?: (reason: string) => void
}) {
  const { t: tl, i18n } = useLingui()
  const reasons = leaveSurveyReasons(props.kind)
  const reason = reasons.find((item) => item.value === props.value.reason)
  const groups = visibleLeaveSurveyGroups(reason, props.value.choices)
  const hints = visibleLeaveSurveyHints(reason, props.value.choices)
  const textLength = props.value.text.trim().length
  const missing = leaveSurveyMissing(props.kind, props.value)

  const toggle = (groupId: string, optionValue: string) => {
    const current = props.value.choices[groupId] ?? []
    const next = current.includes(optionValue)
      ? current.filter((value) => value !== optionValue)
      : [...current, optionValue]
    props.onChange({
      ...props.value,
      choices: { ...props.value.choices, [groupId]: next },
    })
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        {reasons.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition",
              props.value.reason === option.value
                ? "border-sky-500 bg-sky-500/10"
                : "hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name={`leave-reason-${props.kind}`}
              value={option.value}
              checked={props.value.reason === option.value}
              onChange={() => {
                // 理由を変えたら、前の理由の追加質問の答えは捨てる
                props.onChange({
                  ...props.value,
                  reason: option.value,
                  choices: {},
                  text: "",
                })
                props.onReasonSelect?.(option.value)
              }}
            />
            {i18n._(option.label)}
          </label>
        ))}
      </div>

      {reason && (
        <div className="grid gap-3 rounded-lg bg-muted/50 p-3">
          {groups.map((group) => (
            <div key={group.id} className="grid gap-1.5">
              <p className="font-medium text-sm">
                {i18n._(group.question)}
                <span className="ml-1 text-red-500 text-xs">{tl`必須`}</span>
                <span className="ml-1 font-normal text-muted-foreground text-xs">
                  {tl`（いくつでも）`}
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.options.map((option) => {
                  const selected = (
                    props.value.choices[group.id] ?? []
                  ).includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(group.id, option.value)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition",
                        selected
                          ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "bg-background hover:bg-muted",
                      )}
                    >
                      {i18n._(option.label)}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          {hints.length > 0 && (
            <div className="grid gap-2 rounded-lg border border-amber-400/60 bg-amber-50/70 p-3 text-sm dark:bg-amber-950/20">
              <p className="flex items-center gap-1.5 font-medium">
                <LightbulbIcon className="size-4 text-amber-500" />
                {tl`やめなくても解決できるかもしれません`}
              </p>
              {hints.map((hint) => (
                <div
                  key={hint.text.id ?? hint.text.message}
                  className="grid gap-1"
                >
                  <p className="text-muted-foreground leading-6">
                    {i18n._(hint.text)}
                  </p>
                  {hint.links && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {hint.links.map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 underline-offset-2 hover:underline"
                        >
                          {i18n._(link.label)}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {reason.text && (
            <div className="grid gap-1.5">
              <p className="font-medium text-sm">
                {i18n._(reason.text.label)}
                {reason.text.required && (
                  <span className="ml-1 text-red-500 text-xs">{tl`必須`}</span>
                )}
              </p>
              <textarea
                value={props.value.text}
                onChange={(event) =>
                  props.onChange({ ...props.value, text: event.target.value })
                }
                maxLength={500}
                rows={3}
                placeholder={i18n._(reason.text.placeholder)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
              {reason.text.required && textLength < LEAVE_SURVEY_MIN_TEXT && (
                <p className="text-muted-foreground text-xs">
                  {tl`${LEAVE_SURVEY_MIN_TEXT}文字以上で入力してください（あと${LEAVE_SURVEY_MIN_TEXT - textLength}文字）`}
                </p>
              )}
            </div>
          )}
          {(missing.groups.length > 0 || missing.text) && (
            <p className="text-red-500 text-xs">
              {missing.groups.length > 0 && missing.text
                ? tl`必須の質問にすべて答えて、詳しい内容を書いてください`
                : missing.groups.length > 0
                  ? tl`必須の質問それぞれで 1 つ以上選んでください`
                  : tl`詳しい内容を書いてください`}
            </p>
          )}
          <div className="grid gap-1.5">
            <p className="font-medium text-sm">
              {tl`改善してほしいこと`}
              <span className="ml-1 font-normal text-muted-foreground text-xs">
                {tl`（任意）`}
              </span>
            </p>
            <textarea
              value={props.value.improvement}
              onChange={(event) =>
                props.onChange({
                  ...props.value,
                  improvement: event.target.value,
                })
              }
              maxLength={1000}
              rows={2}
              placeholder={tl`あれば自由に書いてください`}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  )
}
