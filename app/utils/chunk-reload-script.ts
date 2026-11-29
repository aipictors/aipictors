/**
 * デプロイで古いチャンクが無くなったときに一度だけ再読み込みする（root.tsx の head に置く）。
 *
 * hydration の前にリンクを押すと、ブラウザが次のページへの移動を始めた時点で読み込み中の JS が打ち切られ、
 * vite:preloadError が出る。そこで読み込み直すと移動が取り消されて今のページに戻り、
 * 「リンクを押しても移動しない」ように見えていた。リンクで移動を始めたあと（window.__aipictorsLeaving）は読み込み直さない。
 * React Router の <Link> は preventDefault するので、bubble の window で defaultPrevented でないものだけを移動として扱う。
 * beforeunload は Firefox で bfcache が効かなくなるので使わない
 */
export const CHUNK_RELOAD_SCRIPT =
  "(function(){var K='aipictors-chunk-reload',t=0;function leave(v){window.__aipictorsLeaving=v;clearTimeout(t);if(v)t=setTimeout(function(){window.__aipictorsLeaving=false},10000)}" +
  "addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;try{var u=new URL(a.href,location.href);if(u.protocol!=='http:'&&u.protocol!=='https:')return;if(u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search&&u.hash)return}catch(_){return}leave(true)});" +
  "addEventListener('pageshow',function(){leave(false)});" +
  "addEventListener('vite:preloadError',function(e){try{if(window.__aipictorsLeaving){e.preventDefault();return}if(sessionStorage.getItem(K))return;sessionStorage.setItem(K,'1');e.preventDefault();location.reload()}catch(_){}});" +
  "addEventListener('load',function(){setTimeout(function(){try{sessionStorage.removeItem(K)}catch(_){}},10000)})})()"

declare global {
  interface Window {
    /** リンクで別のページへ移動を始めたところ（CHUNK_RELOAD_SCRIPT） */
    __aipictorsLeaving?: boolean
  }
}
