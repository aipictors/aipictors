import { useLingui } from "@lingui/react/macro"
import { Share2 } from "lucide-react"
import { Button } from "~/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import { CopyWorkUrlButton } from "~/routes/($lang)._main.posts.$post._index/components/work-action-copy-url"
import { XIntent } from "~/routes/($lang)._main.posts.$post._index/components/work-action-share-x"

type Props = {
  login: string
  name: string
}

export function UserActionShare(props: Props) {
  const { t } = useLingui()
  const userName = props.name

  const currentUrl = `${"https://www.aipictors.com/users/"}${props.login}`

  return (
    <Popover>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button
                size={"icon"}
                variant="secondary"
                aria-label={t`プロフィールを共有`}
                title={t`プロフィールを共有`}
              >
                <Share2 className="size-4" />
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t`プロフィールを共有`}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent className="w-80">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">
              {t`マイページを共有する`}
            </h4>
          </div>
          <div className="grid gap-2">
            <CopyWorkUrlButton currentUrl={currentUrl} />
            <XIntent
              text={`${t`AIイラスト投稿サイトAipictors ${userName}のマイページ`}\n`}
              url={`${currentUrl}\n`}
              hashtags={["Aipictors", "AIIllust"]}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
