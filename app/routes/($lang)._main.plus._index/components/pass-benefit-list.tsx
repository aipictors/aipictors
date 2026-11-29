import { useLingui } from "@lingui/react/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { getVideoUploadLimits } from "~/utils/video-upload-limit"

type Props = {
  passType: IntrospectionEnum<"PassType">
}

export function PassBenefitList(props: Props) {
  const { t } = useLingui()
  const videoUploadLimits = getVideoUploadLimits(props.passType)

  return (
    <ul className="ml-6 list-disc space-y-2">
      <li>{t`広告の非表示`}</li>
      <li>{t`認証マークの表示`}</li>
      <li>
        {t`動画投稿の上限が${videoUploadLimits.maxDurationSeconds}秒/本・1日合計${videoUploadLimits.dailyTotalDurationSeconds}秒に拡張`}
      </li>
    </ul>
  )
}
