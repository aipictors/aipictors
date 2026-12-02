import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { fitPhotoToGenerationSize } from "~/routes/($lang).generation._index/utils/photo-composite"
import {
  photoCompositeMaterials,
  toPhotoCompositePhotoUrl,
} from "~/routes/($lang).generation._index/utils/photo-composite-catalog"

type Props = {
  children: React.ReactNode
  /** 選んだ写真（生成サイズにそろえた data URL）と、素材の ID */
  onPick(dataUrl: string, materialId: string): void
}

/**
 * 写真に合成する背景を素材から選ぶ（3D の構図モード用。キャラの位置は 3D の人物で決める）
 */
export function PhotoMaterialPicker(props: Props) {
  const { t, i18n } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const pick = async (materialId: string) => {
    setBusyId(materialId)
    try {
      const fitted = await fitPhotoToGenerationSize(
        toPhotoCompositePhotoUrl(materialId),
      )
      props.onPick(fitted.dataUrl, materialId)
      setIsOpen(false)
    } catch {
      toast(t`写真を読み込めませんでした。もう一度お試しください。`)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t`背景の写真を選ぶ`}</DialogTitle>
          <DialogDescription>
            {t`選んだ写真の上に 3D の人物を置くと、人物の部分だけがイラストになり、写真はそのまま残ります。`}
          </DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photoCompositeMaterials.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={busyId !== null}
                className="w-full overflow-hidden rounded-xl border text-left transition-colors hover:border-fuchsia-400 disabled:opacity-60"
                onClick={() => void pick(item.id)}
              >
                <div className="aspect-[3/2] bg-muted">
                  <img
                    src={toPhotoCompositePhotoUrl(item.id)}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </div>
                <p className="px-2 py-1.5 font-medium text-sm">
                  {i18n._(item.title)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
