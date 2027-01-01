import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { useRef } from "react"
import { Card, CardContent } from "~/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { Album } from "~/routes/($lang)._main.new.image/types/album"
import { shouldCheckAlbumLimit } from "~/routes/($lang)._main.new.image/utils/should-check-album-limit"

type Props = {
  album: string | null
  albums: Album[]
  setAlbumId: (value: string | null) => void
  /** 作品の編集（もともと入っているシリーズには、上限の案内を出さない） */
  isEditMode?: boolean
}

/**
 * シリーズ入力
 */
export function PostFormItemAlbum(props: Props) {
  const { t } = useLingui()
  const hasAlbums = props.albums.length > 0

  // 編集では、作品を読み込んだあとに入ってくる最初のシリーズが「もともと入っているシリーズ」
  const originalAlbumRef = useRef<string | null>(null)
  const isPickedRef = useRef(false)
  if (props.isEditMode && !isPickedRef.current) {
    originalAlbumRef.current = props.album
  }

  // 作品数の確認は、シリーズを選んだときだけ（一覧で全部のシリーズを数えない）
  const { data } = useQuery(albumLimitQuery, {
    skip: !shouldCheckAlbumLimit(props.album, originalAlbumRef.current),
    variables: { id: props.album ?? "" },
    fetchPolicy: "cache-and-network",
  })
  const reachedLimit =
    data?.album?.id === props.album
      ? (data?.album?.reachedWorksLimit ?? null)
      : null

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`シリーズ`}</p>
        <Select
          disabled={!hasAlbums}
          value={props.album ?? "__none__"}
          onValueChange={(value) => {
            isPickedRef.current = true
            props.setAlbumId(value === "__none__" ? null : value)
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={
                hasAlbums
                  ? t`シリーズを選択`
                  : t`利用可能なシリーズがありません`
              }
            />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="__none__">
                {t`シリーズを選択しない`}
              </SelectItem>
              {props.albums.map((album) => (
                <SelectItem key={album.id} value={album.id}>
                  {album.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {reachedLimit !== null && (
          <p role="alert" className="text-destructive text-sm">
            {t`このシリーズは上限（${reachedLimit}作品）に達しているため、新しい作品を追加できません。ほかのシリーズを選んでください。`}
          </p>
        )}
        {!hasAlbums && (
          <p className="text-muted-foreground text-xs">
            {t`シリーズがまだない場合は、マイページのシリーズ管理から追加できます。`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

const albumLimitQuery = graphql(
  `query PostFormAlbumLimit($id: ID!) {
    album(id: $id) {
      id
      reachedWorksLimit
    }
  }`,
)
