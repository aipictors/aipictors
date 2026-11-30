import { useLingui } from "@lingui/react/macro"
import type { Tag } from "~/components/tag/tag-input"
import { Button } from "~/components/ui/button"
import { useContentText } from "~/hooks/use-content-text"
import { WorkTagInput } from "~/routes/($lang)._main.posts.$post._index/components/work-tag-input"
import { Link } from "~/lib/app/locale-router"
import { PlusIcon } from "lucide-react"
import React, { useEffect } from "react"

type Props = {
  tagNames: string[]
  /** タグ名 → 英語名。英語の画面では英語名を表示し、英語で表せないタグは出さない */
  enTagNames?: ReadonlyMap<string, string | null>
  /** タグ名 → 画面の言語の名前（API の localizedTagNames）。編集で増えたタグは含まない */
  localizedTagNames?: ReadonlyMap<string, string | null>
  setTagNames: React.Dispatch<React.SetStateAction<string[]>>
  isEditable?: boolean
  postId: string
  /** R18 の作品ページ（タグのリンクを /r に） */
  isSensitive?: boolean
}

export function WorkArticleTags(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()

  const [isOpenEdit, setIsOpenEdit] = React.useState(false)

  const [tags, setTags] = React.useState<Tag[]>([
    ...props.tagNames.map((tagName) => ({ id: tagName, text: tagName })),
  ])

  useEffect(() => {
    setTags([
      ...props.tagNames.map((tagName) => ({ id: tagName, text: tagName })),
    ])
  }, [props.tagNames])

  return (
    <>
      <div className="flex flex-row flex-wrap items-center gap-x-4">
        {props.tagNames.map((tagName) => {
          const label = t.tag(
            tagName,
            props.enTagNames?.get(tagName),
            null,
            props.localizedTagNames?.get(tagName),
          )
          if (label === null) return null
          return (
            <Link
              to={`${props.isSensitive ? "/r" : ""}/tags/${tagName}`}
              key={tagName}
              className="p-0"
            >
              <Button className="p-0" variant={"link"}>{`#${label}`}</Button>
            </Link>
          )
        })}
        {props.isEditable && (
          <Button
            onClick={() => {
              setIsOpenEdit(!isOpenEdit)
            }}
            aria-label={tl`タグを編集`}
            className="size-8"
            size={"icon"}
            variant={"ghost"}
          >
            <PlusIcon />
          </Button>
        )}
      </div>
      {isOpenEdit && (
        <WorkTagInput
          postId={props.postId}
          setTagNames={props.setTagNames}
          tags={tags}
          setTags={setTags}
          isEditable={true}
          setIsOpenEdit={setIsOpenEdit}
        />
      )}
    </>
  )
}
