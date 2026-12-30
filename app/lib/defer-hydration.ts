import { LOCALE_PREFIX_PATTERN } from "~/lib/i18n/locales"

/**
 * Remix が出す JS の読み込み（<link rel="modulepreload"> と body の最後の <script type="module">）を、
 * ブラウザが最初の描画を済ませてから始めるように書き換える。
 *
 * そのままだと HTML を読んでいる間に 100 本以上の JS の取得が始まり、
 * 回線の遅いスマホでは HTML・CSS・最初の画像と回線を取り合って表示が遅れる
 * （Lighthouse のモバイル計測でも、表示前に取り終えた JS はすべて表示に必要なものとして数えられる）。
 *
 * hydration で React が DOM を突き合わせるので、要素は足したり消したりしない。
 * - modulepreload は rel を読み込まない値に変えておき、描画後に戻す
 * - module script は、描画を待ってから元の中身を Blob のモジュールとして実行する
 *   （静的 import のまま実行するので、評価の順番や manifest を入れるタイミングは元と同じ）
 * - その読み込みが失敗したら（デプロイの切り替わり直後に新しい HTML の JS がまだ無い拠点に当たったときなど）、
 *   1 回だけ読み込み直す。失敗したままだと画面は出ても何も押せず、作品ダイアログも開かなかった
 *   （vite:preloadError の読み込み直しは hydration の後の遅延チャンクだけで、ここは対象外だった。印は CHUNK_RELOAD_SCRIPT と共有）
 */

const DEFERRED_REL = "aipictors-deferred-modulepreload"

/** 準備前に押したログインを、準備を待たずにログインページへ移すまでの時間 */
export const LOGIN_FALLBACK_MS = 6000

/** 操作がないときに hydration を始めるまでの時間（読み込み完了から） */
const HYDRATE_IDLE_MS = 10000

/**
 * 操作されるまで hydration を待つページ（読むのが中心のページ）。
 * 生成・投稿・設定などの操作が中心のページは、これまでどおりすぐ hydration する
 */
const INTERACTION_HYDRATION_PATH = new RegExp(
  String.raw`^(?:\/${LOCALE_PREFIX_PATTERN})?(?:\/r)?(?:\/(?:home|new-works|posts|novels|notes|rankings|ai-rankings|search|themes(?:\/\d{4}\/\d{1,2}\/\d{1,2})?|posts\/[^/]+|stickers(?:\/\d+)?|tags\/[^/]+|models\/(?!upload$|library$|u$)[^/]+|users\/[^/]+))?\/?$`,
)

export const shouldWaitForInteraction = (pathname: string): boolean =>
  INTERACTION_HYDRATION_PATH.test(pathname)

/**
 * Remix の module script の中身を、描画を待ってから実行するものに変える
 */
/** HTML から外したローダーのデータ（Remix の streamController へ渡す script）を置く場所 */
export const CONTEXT_PATH_PREFIX = "/__ctx/"

/** HTML から外したデータを、この場で取り直すときのヘッダー（functions/[[path]].ts） */
export const CONTEXT_ONLY_HEADER = "x-aipictors-context-only"

/** 同じ用途のクエリ（ヘッダーだけだと、配信のキャッシュが HTML を返してしまう） */
export const CONTEXT_ONLY_PARAM = "__ctx_only"

/**
 * hydration の直前に、HTML から外したローダーのデータを読み込んで実行する。
 * 配信のキャッシュから消えていたら、同じページをその場で描画し直してデータだけ受け取る
 */
const toContextLoader = (token: string): string =>
  `await (async function(){var t=await (window.__aipictorsContext||fetchContext());if(t===null){t=await fetch(location.pathname+(location.search?location.search+"&":"?")+"${CONTEXT_ONLY_PARAM}=1",{cache:"no-store"}).then(function(r){return r.text()})}(0,eval)(t)})();\n`

/**
 * ログイン中の人は操作を待たずに hydration するので、データの取得は描画を待たずに始める
 * （待ってから取ると、JS が揃ったあとにデータの往復ぶん 0.5〜0.7 秒余計に待っていた）
 */
const toContextPrefetch = (token: string): string =>
  `function fetchContext(){return fetch("${CONTEXT_PATH_PREFIX}${token}?p="+encodeURIComponent(location.pathname+location.search)).then(function(r){return r.ok?r.text():null}).catch(function(){return null})}try{if(/login_token=/.test(document.cookie)||localStorage.getItem("login_user_token")||localStorage.getItem("aipictors.headerUser")){window.__aipictorsContext=fetchContext()}}catch(e){}\n`

export const toDeferredModuleScript = (
  source: string,
  options: { waitForInteraction?: boolean; contextToken?: string } = {},
): string => {
  const json = JSON.stringify(source).replaceAll("<", "\\u003c")
  // 閲覧ページでは、操作（タップ・クリック・キー入力・スクロール・マウス移動）があるか、
  // 読み込み完了から HYDRATE_IDLE_MS たつまで hydration を始めない。
  // 表示はサーバーの HTML のままで、リンクは普通に移動できる。hydration（スマホで 1〜2 秒メインスレッドを使う）が
  // 表示直後のスクロールや画像の表示を止めていた。
  // ログインしている人はヘッダーなどがログイン後の表示に変わる必要があるので、待たない
  // login_user_token は生成ページを開くまで入らないので、ヘッダーのアイコンの控えも見る（app/utils/header-user-snapshot.ts）
  const waitForInteraction = options.waitForInteraction
    ? `await new Promise(function(r){try{if(/login_token=/.test(document.cookie)||localStorage.getItem("login_user_token")||localStorage.getItem("aipictors.headerUser")){r();return}}catch(e){}var d=false,es=["pointerdown","keydown","touchstart","scroll","wheel","mousemove"];function go(){if(d)return;d=true;es.forEach(function(e){removeEventListener(e,go,true)});r()}es.forEach(function(e){addEventListener(e,go,{capture:true,passive:true})});function idle(){setTimeout(go,${HYDRATE_IDLE_MS})}if(document.readyState==="complete")idle();else addEventListener("load",idle,{once:true})});\n`
    : ""
  // 最初の描画を待つ（first-contentful-paint か、2 フレーム描画されたとき。中身が画像や文字でないページもあるため）。
  // 裏のタブでは描画されないので待たない。万一描画が来なくても 5 秒で始める
  // （以前は 1 秒で始めていたが、計測環境では描画より先に JS の読み込みが始まっていた）
  // そのあと、優先して読む画像（fetchpriority="high"、ページで最初に大きく見える作品）が読み終わるのも待つ。
  // JS と回線を取り合うと、いちばん大きい画像（LCP）の表示が遅れるため。こちらは最大 1.5 秒で打ち切る
  // hydration の前に押されたボタン（と data-replay-click を付けた要素。作品ページの大きい画像など）を覚えておく
  // （app/lib/replay-pending-click.ts が hydration 後に押し直す）。
  // 最初の操作で hydration が始まるので、覚えておかないと最初のタップがなかったことになる
  // 押されたキー（作品ページの ← → で前後の作品へ移る、app/routes/($lang)._main.posts.$post._index/components/work-prev-next-bar.tsx）も覚えておく
  // ヘッダーの「ログイン」（準備前はログインページへのリンク）を準備の途中で押したときは、ページを移動せず
  // 準備を急がせて、終わったらその場でログインのダイアログを開く（replayPendingLogin）。移動すると
  // ログインページでも JS（約 140 本）を読み直して準備をやり直し、遅い PC では重い状態が続いていた。
  // ${LOGIN_FALLBACK_MS / 1000} 秒たっても準備が終わらなければ、今までどおりログインページへ移る
  // 閲覧ページ（操作まで準備を待つページ）だけ
  const pendingLogin = options.waitForInteraction
    ? `addEventListener("click",function(e){if(window.__aipictorsHydrated||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var a=e.target&&e.target.closest&&e.target.closest("a[data-login-link]");if(!a)return;e.preventDefault();window.__aipictorsPendingLogin={href:a.href,at:Date.now()};try{dispatchEvent(new Event("pointerdown"))}catch(x){}setTimeout(function(){if(!window.__aipictorsHydrated&&window.__aipictorsPendingLogin){window.__aipictorsPendingLogin=undefined;location.href=a.href}},${LOGIN_FALLBACK_MS})},{capture:true});\n`
    : ""
  return `${options.contextToken ? toContextPrefetch(options.contextToken) : ""}${pendingLogin}addEventListener("click",function(e){if(window.__aipictorsHydrated)return;var b=e.target&&e.target.closest&&e.target.closest("button,[data-replay-click]");if(b&&!b.closest("a,form")){var p=window.__aipictorsPendingClick,n=Date.now();window.__aipictorsPendingClick={el:b,at:n,x:e.clientX,y:e.clientY,isDouble:!!p&&p.el===b&&n-p.at<350&&e.pointerType!=="mouse"}}},{capture:true,passive:true});
addEventListener("keydown",function(e){if(window.__aipictorsHydrated||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;window.__aipictorsPendingKey={code:e.code,at:Date.now()}},{capture:true,passive:true});
await new Promise(function(r){if(document.visibilityState==="hidden"){r();return}var d=false;function f(){if(!d){d=true;setTimeout(r,0)}}try{new PerformanceObserver(function(l){if(l.getEntriesByName("first-contentful-paint").length>0)f()}).observe({type:"paint",buffered:true})}catch(e){}requestAnimationFrame(function(){requestAnimationFrame(f)});setTimeout(f,5000)});
${waitForInteraction}await Promise.race([Promise.all(Array.prototype.map.call(document.querySelectorAll('img[fetchpriority="high"]'),function(i){return i.complete?0:new Promise(function(r){i.addEventListener("load",r,{once:true});i.addEventListener("error",r,{once:true})})})),new Promise(function(r){setTimeout(r,1500)})]);
document.querySelectorAll('link[rel="aipictors-deferred-stylesheet"]').forEach(function(l){l.rel="stylesheet"});
document.querySelectorAll('link[rel="${DEFERRED_REL}"]').forEach(function(l){l.rel="modulepreload"});
${options.contextToken ? toContextLoader(options.contextToken) : ""}const source = ${json}.replace(/(from\\s*|import\\s*\\(\\s*|import\\s+)"\\//g, "$1\\"" + location.origin + "/");
await import(URL.createObjectURL(new Blob([source], { type: "text/javascript" }))).catch(function(e){try{if(!window.__aipictorsLeaving&&!sessionStorage.getItem("aipictors-chunk-reload")){sessionStorage.setItem("aipictors-chunk-reload","1");location.reload();return}}catch(_){}throw e});`
}

export const deferHydration = (
  response: Response,
  pathname = "",
  options: {
    /**
     * HTML から外したローダーのデータを保存する。渡したときだけ外す（閲覧ページのみ）。
     * ローダーのデータ（圧縮後 20〜30KB）は hydration にしか使わないので、最初の HTML を小さくする
     */
    storeContext?: (token: string, script: string) => void
    /** データだけを返す（キャッシュから消えていたときの取り直し） */
    onContext?: (script: string) => void
  } = {},
): Response => {
  const waitForInteraction = shouldWaitForInteraction(pathname)
  const contentType = response.headers.get("Content-Type") ?? ""
  if (!contentType.includes("text/html") || !response.body) return response

  let source = ""
  const extract =
    waitForInteraction && (options.storeContext || options.onContext)
  const contextToken = extract ? crypto.randomUUID() : undefined
  const contextScripts: string[] = []
  let inlineSource = ""

  return new HTMLRewriter()
    .on("script:not([type]):not([src])", {
      text(chunk) {
        if (!extract) return
        inlineSource += chunk.text
        if (!chunk.lastInTextNode) {
          chunk.remove()
          return
        }
        // 要素は残して中身だけ外す（hydration で React は script の中身を比べない）
        // データを流し込む script（enqueue / close）だけを外す。stream を作る script は残す
        if (
          inlineSource
            .trimStart()
            .startsWith("window.__remixContext.streamController.")
        ) {
          contextScripts.push(inlineSource)
          chunk.replace("")
        } else {
          chunk.replace(inlineSource, { html: true })
        }
        inlineSource = ""
      },
    })
    .onDocument({
      end() {
        if (!extract || !contextToken) return
        const script = contextScripts.join(";\n")
        options.storeContext?.(contextToken, script)
        options.onContext?.(script)
      },
    })
    .on('link[rel="modulepreload"]', {
      element(element) {
        element.setAttribute("rel", DEFERRED_REL)
      },
    })
    .on('script[type="module"]', {
      text(chunk) {
        source += chunk.text
        if (!chunk.lastInTextNode) {
          chunk.remove()
          return
        }
        const replaced = source.includes("window.__remixRouteModules")
          ? toDeferredModuleScript(source, { waitForInteraction, contextToken })
          : source
        chunk.replace(replaced, { html: true })
        source = ""
      },
    })
    .transform(response)
}
