import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import { ExpansionTransition } from "~/components/expansion-transition"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import type { PNGInfo } from "~/utils/get-extract-info-from-png"

type Props = {
  pngInfo: PNGInfo | null
  setPngInfo: (value: PNGInfo | null) => void
}

/**
 * 生成パラメータ入力
 */
export function PostFormItemGenerationParams(props: Props) {
  const { t } = useLingui() // 翻訳フックの使用

  const handleChange = (field: keyof PNGInfo["params"], value: string) => {
    if (!props.pngInfo) return

    const updatedPngInfo = {
      ...props.pngInfo,
      params: {
        ...props.pngInfo?.params,
        [field]: value,
      },
    }
    props.setPngInfo(updatedPngInfo)
  }

  const handleSrcChange = (value: string) => {
    if (!props.pngInfo) return

    const updatedPngInfo = {
      ...props.pngInfo,
      src: value,
    }
    props.setPngInfo(updatedPngInfo)
  }

  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <Card>
      <CardContent className="flex flex-col space-y-4 pt-4 pb-4">
        <ExpansionTransition
          triggerChildren={
            <Button variant={"secondary"} className="w-full">
              {t`生成情報`}
              {isExpanded ? t`を閉じる` : t`を開く`}
            </Button>
          }
          onExpandChange={setIsExpanded}
        >
          <div className="flex flex-col space-y-4">
            <p className="text-xs">{t`プロンプト`}</p>
            <Textarea
              onChange={(event) => handleChange("prompt", event.target.value)}
              maxLength={10000}
              value={props.pngInfo?.params?.prompt ?? ""}
              placeholder={t`Prompts`}
              className="max-h-24 w-full overflow-y-auto"
            />
            {/* ネガティブプロンプト */}
            <p className="text-xs">
              {t({
                message: `ネガティブプロンプト`,
                context: "Negative Prompt",
              })}
            </p>
            <Textarea
              onChange={(event) =>
                handleChange("negativePrompt", event.target.value)
              }
              value={props.pngInfo?.params?.negativePrompt ?? ""}
              maxLength={10000}
              placeholder={t`Negative Prompts`}
              className="max-h-24 w-full overflow-y-auto"
            />
            {/* Seed, Steps, Scale */}
            <p className="text-xs">{t`詳細`}</p>
            <div className="flex flex-col space-y-4">
              <div className="flex space-x-2">
                <Input
                  onChange={(event) => handleChange("seed", event.target.value)}
                  value={props.pngInfo?.params?.seed ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Seed`}
                  className="w-full"
                />
                <Input
                  onChange={(event) =>
                    handleChange("steps", event.target.value)
                  }
                  value={props.pngInfo?.params?.steps ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Steps`}
                  className="w-full"
                />
                <Input
                  onChange={(event) =>
                    handleChange("scale", event.target.value)
                  }
                  value={props.pngInfo?.params?.scale ?? ""}
                  minLength={6}
                  maxLength={100}
                  type="text"
                  placeholder={t`Scale`}
                  className="w-full"
                />
              </div>
              <div className="flex space-x-2">
                <Input
                  onChange={(event) =>
                    handleChange("sampler", event.target.value)
                  }
                  value={props.pngInfo?.params?.sampler ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Sampler`}
                  className="w-full"
                />
                <Input
                  onChange={(event) =>
                    handleChange("strength", event.target.value)
                  }
                  value={props.pngInfo?.params?.strength ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Strength`}
                  className="w-full"
                />
                <Input
                  onChange={(event) =>
                    handleChange("noise", event.target.value)
                  }
                  value={props.pngInfo?.params?.noise ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Noise`}
                  className="w-full"
                />
              </div>
              <div className="flex space-x-2">
                <Input
                  onChange={(event) =>
                    handleChange("model", event.target.value)
                  }
                  value={props.pngInfo?.params?.model ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Model`}
                  className="w-full"
                />
                <Input
                  onChange={(event) =>
                    handleChange("modelHash", event.target.value)
                  }
                  value={props.pngInfo?.params?.modelHash ?? ""}
                  minLength={1}
                  maxLength={100}
                  type="text"
                  placeholder={t`Model Hash`}
                  className="w-full"
                />
              </div>
            </div>
            <Textarea
              onChange={(event) => handleSrcChange(event.target.value)}
              value={props.pngInfo?.src ?? ""}
              maxLength={10000}
              placeholder={t`Other`}
              className="w-full"
            />
          </div>
        </ExpansionTransition>
      </CardContent>
    </Card>
  )
}
