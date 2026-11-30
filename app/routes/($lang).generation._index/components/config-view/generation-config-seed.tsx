import { useLingui } from "@lingui/react/macro"
import { DicesIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import { ConfigSectionHeader } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"

type Props = {
  value: number
  onChange(value: number): void
}

export function GenerationConfigSeed(props: Props) {
  const { t } = useLingui()

  return (
    <div className="flex flex-col gap-y-2">
      <ConfigSectionHeader
        title="Seed"
        tooltip={t`キャラや構図などを固定したいときに使用します。-1にするとランダムになります。`}
      />
      <div className="flex gap-x-2">
        <Input
          type="number"
          aria-label={t`シード値`}
          value={props.value}
          className="flex-1"
          onChange={(event) => {
            props.onChange(Number(event.target.value))
          }}
        />
        <div className="flex space-x-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={t`ランダムなシード`}
                  size={"icon"}
                  // ランダム（-1）のときは色を付けて、今の状態が見て分かるようにする
                  variant={props.value === -1 ? "default" : "outline"}
                  className="shrink-0"
                  disabled={props.value === -1}
                  onClick={() => {
                    props.onChange(-1)
                  }}
                >
                  <DicesIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t`Seed値をランダムにする`}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {/* <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size={"icon"} variant={"secondary"}>
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{"前回生成に使用したSeed値を復元する"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider> */}
        </div>
      </div>
    </div>
  )
}
