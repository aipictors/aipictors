import { useLingui } from "@lingui/react/macro"
import type { FragmentOf } from "gql.tada"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion"
import { Button } from "~/components/ui/button"
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "~/components/ui/dialog"
import { useLocale } from "~/hooks/use-locale"
import { translatePromptKeywordLabel } from "~/lib/prompt-keyword-labels"
import { ScrollArea } from "~/components/ui/scroll-area"
import { PromptCategoryIcon } from "~/routes/($lang).generation._index/components/prompt-view/prompt-category-icon"
import type { PromptCategoryContextFragment } from "~/routes/($lang).generation._index/contexts/generation-query-context"

type Props = {
  selectedPromptIds: string[]
  onClose(): void
  promptCategories: FragmentOf<typeof PromptCategoryContextFragment>[]
  onSelect(id: string): void
}

export function PromptCategoriesDialogContent(props: Props) {
  const { t, i18n } = useLingui()
  const locale = useLocale()
  const defaultOpenCategories = props.promptCategories
    .filter((category) =>
      category.prompts.some((prompt) =>
        props.selectedPromptIds.includes(prompt.id),
      ),
    )
    .map((category) => category.id)

  return (
    <>
      <DialogContent className="md:max-w-(--breakpoint-md) lg:max-w-(--breakpoint-lg) xl:max-w-(--breakpoint-xl)">
        <DialogHeader />
        <ScrollArea className="h-full max-h-[80vh] overflow-auto">
          <Accordion
            type="multiple"
            className="w-full pr-4"
            defaultValue={defaultOpenCategories}
          >
            {props.promptCategories.map((promptCategory) => (
              <AccordionItem value={promptCategory.id} key={promptCategory.id}>
                <AccordionTrigger>
                  <div className="flex flex-col space-y-2">
                    <div className="flex gap-x-4">
                      <PromptCategoryIcon name={promptCategory.name} />
                      <p>
                        {translatePromptKeywordLabel(
                          i18n,
                          locale,
                          promptCategory.name,
                        )}
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="flex flex-wrap gap-2">
                  {promptCategory.prompts.map((prompt) => (
                    <Button
                      variant={
                        props.selectedPromptIds.includes(prompt.id)
                          ? "default"
                          : "secondary"
                      }
                      size={"sm"}
                      key={prompt.id}
                      onClick={() => {
                        props.onSelect(prompt.id)
                      }}
                    >
                      {translatePromptKeywordLabel(
                        i18n,
                        locale,
                        prompt.name,
                        prompt.words,
                      )}
                    </Button>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollArea>
        <DialogFooter>
          <Button className="w-full" onClick={props.onClose}>
            {t`完了`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </>
  )
}
