import { RemixBrowser } from "@remix-run/react"
import { StrictMode, startTransition } from "react"
import { hydrateRoot } from "react-dom/client"
import { loadLinguiCatalog } from "~/lib/i18n/lingui"
import { removeEdgeInjectedHeadTags } from "~/utils/edge-injected-head-tags"
import { getPathLocale } from "~/utils/locale-path"

// Cloudflare が配信時に <head> へ足すタグは React の描画に無いので、hydration の前に外す
// （残すと <head> の突き合わせが失敗し、ページ全体をブラウザで描き直していた）
removeEdgeInjectedHeadTags(document)

// 日本語以外のページは、訳を読み終えてから hydration する（サーバーの HTML と同じ文言で描くため）
loadLinguiCatalog(getPathLocale(window.location.pathname))
  .catch(() => {})
  .finally(hydrate)

function hydrate() {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <RemixBrowser />
      </StrictMode>,
    )
  })
}
