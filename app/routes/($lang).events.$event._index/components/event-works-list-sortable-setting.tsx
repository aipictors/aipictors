import { useLingui } from "@lingui/react/macro"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Drawer, DrawerContent, DrawerTrigger } from "~/components/ui/drawer"
import type { SortType } from "~/types/sort-type"
import { SortListSelector } from "~/components/sort-list-selector"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { Button } from "~/components/ui/button"
import { Dialog, DialogTrigger, DialogContent } from "~/components/ui/dialog"

type Props = {
  nowSort: SortType
  allOrderBy: IntrospectionEnum<"WorkOrderBy">[]
  nowOrderBy: IntrospectionEnum<"WorkOrderBy">
  setSort: (sort: SortType) => void
  onClickTitleSortButton: () => void
  onClickLikeSortButton: () => void
  onClickBookmarkSortButton: () => void
  onClickCommentSortButton: () => void
  onClickViewSortButton: () => void
  onClickAccessTypeSortButton?: () => void
  onClickDateSortButton: () => void
  onClickWorkTypeSortButton: () => void
  onClickIsPromotionSortButton: () => void
}

/**
 * 作品一覧の並び順設定コンポーネント
 */
export function EventWorksListSortableSetting(props: Props) {
  const { t } = useLingui()

  /**
   * 並び順のラベルを取得する関数
   */
  const getLabel = (nowOrderBy: IntrospectionEnum<"WorkOrderBy">) => {
    switch (nowOrderBy) {
      case "LIKES_COUNT":
        return t`いいね！順`
      case "BOOKMARKS_COUNT":
        return t`ブックマーク順`
      case "COMMENTS_COUNT":
        return t`コメント順`
      case "VIEWS_COUNT":
        return t`閲覧数順`
      case "DATE_CREATED":
        return t`日付順`
      case "NAME":
        return t`タイトル順`
      default:
        return t`日付順`
    }
  }
  const onClickLikeSortButton = () => {
    if (props.nowOrderBy === "LIKES_COUNT") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickLikeSortButton()
    }
  }

  const onClickBookmarkSortButton = () => {
    if (props.nowOrderBy === "BOOKMARKS_COUNT") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickBookmarkSortButton()
    }
  }

  const onClickCommentSortButton = () => {
    if (props.nowOrderBy === "COMMENTS_COUNT") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickCommentSortButton()
    }
  }

  const onClickViewSortButton = () => {
    if (props.nowOrderBy === "VIEWS_COUNT") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickViewSortButton()
    }
  }

  const onClickTitleSortButton = () => {
    if (props.nowOrderBy === "NAME") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickTitleSortButton()
    }
  }

  const onClickAccessTypeSortButton =
    props.onClickAccessTypeSortButton !== undefined
      ? () => {
          if (props.nowOrderBy === "ACCESS_TYPE") {
            props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
          } else {
            props.onClickAccessTypeSortButton?.()
          }
        }
      : undefined

  const onClickDateSortButton = () => {
    if (props.nowOrderBy === "DATE_CREATED") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickDateSortButton()
    }
  }

  const onClickWorkTypeSortButton = () => {
    if (props.nowOrderBy === "WORK_TYPE") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickWorkTypeSortButton()
    }
  }

  const _onClickIsPromotionSortButton = () => {
    if (props.nowOrderBy === "IS_PROMOTION") {
      props.setSort(props.nowSort === "ASC" ? "DESC" : "ASC")
    } else {
      props.onClickIsPromotionSortButton()
    }
  }

  return (
    <>
      <div className="block md:hidden">
        <Drawer>
          <DrawerTrigger>
            <div className="flex items-center">
              {getLabel(props.nowOrderBy)}
              {props.nowSort === "ASC" ? <ChevronUp /> : <ChevronDown />}
            </div>
          </DrawerTrigger>
          <DrawerContent>
            <SortListSelector
              sortList={
                onClickAccessTypeSortButton
                  ? [
                      {
                        sort: "ASC",
                        sortType: "LIKES_COUNT",
                        label: t`いいね！順`,
                        callback: onClickLikeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "BOOKMARKS_COUNT",
                        label: t`ブックマーク順`,
                        callback: onClickBookmarkSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "COMMENTS_COUNT",
                        label: t`コメント順`,
                        callback: onClickCommentSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "VIEWS_COUNT",
                        label: t`閲覧数順`,
                        callback: onClickViewSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "NAME",
                        label: t`タイトル順`,
                        callback: onClickTitleSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "WORK_TYPE",
                        label: t`種別順`,
                        callback: onClickWorkTypeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "DATE_CREATED",
                        label: t`日付順`,
                        callback: onClickDateSortButton,
                      },
                    ]
                  : [
                      {
                        sort: "ASC",
                        sortType: "LIKES_COUNT",
                        label: t`いいね！順`,
                        callback: onClickLikeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "BOOKMARKS_COUNT",
                        label: t`ブックマーク順`,
                        callback: onClickBookmarkSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "COMMENTS_COUNT",
                        label: t`コメント順`,
                        callback: onClickCommentSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "VIEWS_COUNT",
                        label: t`閲覧数順`,
                        callback: onClickViewSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "NAME",
                        label: t`タイトル順`,
                        callback: onClickTitleSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "WORK_TYPE",
                        label: t`種別順`,
                        callback: onClickWorkTypeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "DATE_CREATED",
                        label: t`日付順`,
                        callback: onClickDateSortButton,
                      },
                    ]
              }
              nowSort={props.nowSort}
              nowSortType={props.nowOrderBy}
            />
          </DrawerContent>
        </Drawer>
      </div>
      <div className="hidden md:block">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary" className="w-full">
              {getLabel(props.nowOrderBy)}
              {props.nowSort === "ASC" ? <ChevronUp /> : <ChevronDown />}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <SortListSelector
              sortList={
                onClickAccessTypeSortButton
                  ? [
                      {
                        sort: "ASC",
                        sortType: "LIKES_COUNT",
                        label: t`いいね！順`,
                        callback: onClickLikeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "BOOKMARKS_COUNT",
                        label: t`ブックマーク順`,
                        callback: onClickBookmarkSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "COMMENTS_COUNT",
                        label: t`コメント順`,
                        callback: onClickCommentSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "VIEWS_COUNT",
                        label: t`閲覧数順`,
                        callback: onClickViewSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "NAME",
                        label: t`タイトル順`,
                        callback: onClickTitleSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "WORK_TYPE",
                        label: t`種別順`,
                        callback: onClickWorkTypeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "DATE_CREATED",
                        label: t`日付順`,
                        callback: onClickDateSortButton,
                      },
                    ]
                  : [
                      {
                        sort: "ASC",
                        sortType: "LIKES_COUNT",
                        label: t`いいね！順`,
                        callback: onClickLikeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "BOOKMARKS_COUNT",
                        label: t`ブックマーク順`,
                        callback: onClickBookmarkSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "COMMENTS_COUNT",
                        label: t`コメント順`,
                        callback: onClickCommentSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "VIEWS_COUNT",
                        label: t`閲覧数順`,
                        callback: onClickViewSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "NAME",
                        label: t`タイトル順`,
                        callback: onClickTitleSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "WORK_TYPE",
                        label: t`種別順`,
                        callback: onClickWorkTypeSortButton,
                      },
                      {
                        sort: "ASC",
                        sortType: "DATE_CREATED",
                        label: t`日付順`,
                        callback: onClickDateSortButton,
                      },
                    ]
              }
              nowSort={props.nowSort}
              nowSortType={props.nowOrderBy}
            />
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
