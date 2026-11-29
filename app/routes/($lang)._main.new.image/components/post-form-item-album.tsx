import { useLingui } from "@lingui/react/macro"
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

type Props = {
  album: string | null
  albums: Album[]
  setAlbumId: (value: string | null) => void
}

/**
 * シリーズ入力
 */
export function PostFormItemAlbum(props: Props) {
  const { t } = useLingui()
  const hasAlbums = props.albums.length > 0

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`シリーズ`}</p>
        <Select
          disabled={!hasAlbums}
          value={props.album ?? "__none__"}
          onValueChange={(value) => {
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
        {!hasAlbums && (
          <p className="text-muted-foreground text-xs">
            {t`シリーズがまだない場合は、マイページのシリーズ管理から追加できます。`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
