/**
 * プロフィールのヘッダー画像に重ねるガチャのヘッダー枠。
 * ヘッダーはスマホも PC も 3:1 なので、どちらも PC 用の絵（1200×400）を使う
 * （スマホ用の 5:2 の絵は、3:1 で保存したヘッダー画像の左右と枠の飾りが切れていた）。
 * 止まった絵（base）の上に、ほとんど透明な動く絵（motion）を重ねる。動きを減らす設定の人には動く絵を出さない
 */
export function GachaHeaderFrameOverlay(props: { slug: string }) {
  const base = `/header-frames/${props.slug}`
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <img
        src={`${base}.pc.webp`}
        alt=""
        className="absolute inset-0 size-full object-fill"
        decoding="async"
      />
      <img
        src={`${base}.pc.motion.webp`}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-fill motion-reduce:hidden"
        decoding="async"
      />
    </div>
  )
}
