import { RemixBrowser } from "@remix-run/react"
import { StrictMode, startTransition } from "react"
import { hydrateRoot } from "react-dom/client"
import { loadCatalog } from "~/i18n/catalog-loader"
import { removeEdgeInjectedHeadTags } from "~/utils/edge-injected-head-tags"
import { getPathLocale } from "~/utils/locale-path"

// Cloudflare が配信時に <head> へ足すタグは React の描画に無いので、hydration の前に外す
// （残すと <head> の突き合わせが失敗し、ページ全体をブラウザで描き直していた）
removeEdgeInjectedHeadTags(document)

// 日本語・英語以外の画面は、サーバーと同じ文で描くために翻訳ファイルを読んでから hydration する
// （<head> の preload で HTML と同時に取りに行っている。app/root.tsx）
loadCatalog(getPathLocale(window.location.pathname)).finally(() => {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <RemixBrowser />
      </StrictMode>,
    )
  })
})
