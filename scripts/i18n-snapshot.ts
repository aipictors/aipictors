/**
 * 代表的なページを日本語・英語で開き、画面の文言と言語まわりの head（lang・title・description・
 * canonical・hreflang・og:locale・robots）を 2 つのサーバーで比べる。
 * 文言の仕組みを置き換えるとき（docs/i18n.md）に、見た目の文言が変わっていないことを確かめる。
 *
 *   bun scripts/i18n-snapshot.ts <変更前の URL> <変更後の URL> [--out <dir>] [--paths /help,/help/faq]
 *   例: bun scripts/i18n-snapshot.ts https://www.aipictors.com http://localhost:8789
 *   --paths を付けると、代表的なページの代わりにそのページ（カンマ区切り）を比べる
 *
 * 2 つのサーバーを同じページごとに同時に開くので、新着などの一覧の中身の違いは出にくい。
 * 開くたびに中身が変わるページ（トップ・タグ一覧のおすすめなど）は、変更前を 2 回開いて
 * 2 回とも同じだった行が変更後にもあるかだけを見る。違いがあれば終了コード 1
 */

type PageSnapshot = {
  status: number
  location: string | null
  head: string[]
  text: string[]
}

const PATHS = [
  "/",
  "/posts/820608",
  "/posts/838901",
  "/tags/オリジナル",
  "/tags",
  "/rankings",
  "/new-works",
  "/themes",
  "/events",
  "/generation",
  "/plus",
  "/users/41021",
  "/search?q=猫",
  "/about",
  "/terms",
]

const LOCALES = [
  { code: "ja", prefix: "", acceptLanguage: "ja" },
  { code: "en", prefix: "/en", acceptLanguage: "en" },
] as const

const HEAD_META_NAMES = new Set(["description", "robots"])
const HEAD_META_PROPERTIES = new Set(["og:locale", "og:locale:alternate"])

const SITE_URL = "https://www.aipictors.com"

let requestCount = 0

async function snapshot(url: string, acceptLanguage: string) {
  // 配信のキャッシュ（app/lib/edge-page-cache.ts）の古い HTML を比べないように、毎回違うクエリを付けて描画させる
  const fresh = `${url}${url.includes("?") ? "&" : "?"}i18n_snapshot=${Date.now()}-${requestCount++}`
  const response = await fetch(fresh, {
    redirect: "manual",
    headers: {
      "Accept-Language": acceptLanguage,
      "User-Agent": "aipictors-i18n-snapshot",
    },
  })
  const result: PageSnapshot = {
    status: response.status,
    location: response.headers.get("location"),
    head: [],
    text: [],
  }
  if (!response.headers.get("content-type")?.includes("text/html")) {
    return result
  }

  let skipDepth = 0
  let buffer = ""
  const flush = () => {
    const line = buffer.replace(/\s+/g, " ").trim()
    if (line) result.text.push(line)
    buffer = ""
  }

  const rewriter = new HTMLRewriter()
    .on("html", {
      element: (element) => {
        result.head.push(`html lang=${element.getAttribute("lang")}`)
      },
    })
    .on("title", {
      text: (chunk) => {
        if (chunk.text.trim()) result.head.push(`title ${chunk.text.trim()}`)
      },
    })
    .on("meta", {
      element: (element) => {
        const name = element.getAttribute("name")
        const property = element.getAttribute("property")
        const content = element.getAttribute("content")
        if (name && HEAD_META_NAMES.has(name)) {
          result.head.push(`meta ${name}=${content}`)
        }
        if (property && HEAD_META_PROPERTIES.has(property)) {
          result.head.push(`meta ${property}=${content}`)
        }
      },
    })
    .on("link", {
      element: (element) => {
        const rel = element.getAttribute("rel")
        if (rel === "canonical") {
          result.head.push(`canonical ${element.getAttribute("href")}`)
        }
        if (rel === "alternate" && element.getAttribute("hreflang")) {
          result.head.push(
            `hreflang ${element.getAttribute("hreflang")} ${element.getAttribute("href")}`,
          )
        }
      },
    })
    .on("script, style, noscript, template, svg", {
      element: (element) => {
        skipDepth++
        element.onEndTag(() => {
          skipDepth--
        })
      },
    })
    .on("body *", {
      element: (element) => {
        // 文言が要素の区切りで混ざらないように、要素ごとに行を分ける
        flush()
        for (const name of ["aria-label", "title", "placeholder", "alt"]) {
          const value = element.getAttribute(name)?.trim()
          if (value) result.text.push(`@${name}=${value}`)
        }
      },
      text: (chunk) => {
        if (skipDepth === 0) buffer += chunk.text
        if (chunk.lastInTextNode) flush()
      },
    })

  await rewriter.transform(response).text()
  flush()
  return result
}

/** 2 つの行の並びの違い（LCS で、片方にだけある行を出す） */
function diffLines(before: string[], after: string[]) {
  const n = before.length
  const m = after.length
  const table = Array.from({ length: n + 1 }, () =>
    new Uint32Array(m + 1).fill(0),
  )
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] =
        before[i] === after[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  const lines: string[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      lines.push(`- ${before[i++]}`)
    } else {
      lines.push(`+ ${after[j++]}`)
    }
  }
  while (i < n) lines.push(`- ${before[i++]}`)
  while (j < m) lines.push(`+ ${after[j++]}`)
  return lines
}

/** 2 つの行の並びに共通する行（LCS） */
function commonLines(a: string[], b: string[]) {
  const removed = new Set<number>()
  let i = 0
  for (const line of diffLines(a, b)) {
    if (!line.startsWith("- ")) continue
    // diffLines は a の順に「- 」を出すので、a の中の位置を前から探す
    while (i < a.length && a[i] !== line.slice(2)) i++
    removed.add(i++)
  }
  return a.filter((_, index) => !removed.has(index))
}

async function main() {
  const args = process.argv.slice(2)
  const optionIndexes = ["--out", "--paths"].flatMap((name) => {
    const index = args.indexOf(name)
    return index >= 0 ? [index, index + 1] : []
  })
  const optionValue = (name: string) => {
    const index = args.indexOf(name)
    return index >= 0 ? args[index + 1] : null
  }
  const outDir = optionValue("--out")
  const paths = optionValue("--paths")?.split(",") ?? PATHS
  const [beforeBase, afterBase] = args.filter(
    (_, index) => !optionIndexes.includes(index),
  )
  if (!beforeBase || !afterBase) {
    console.error(
      "使い方: bun scripts/i18n-snapshot.ts <変更前の URL> <変更後の URL> [--out <dir>] [--paths /a,/b]",
    )
    process.exit(2)
  }

  let changedPages = 0
  for (const locale of LOCALES) {
    for (const path of paths) {
      const pagePath = `${locale.prefix}${path === "/" && locale.prefix ? "" : path}`
      const [before, after, beforeAgain] = await Promise.all([
        snapshot(`${beforeBase}${pagePath}`, locale.acceptLanguage),
        snapshot(`${afterBase}${pagePath}`, locale.acceptLanguage),
        snapshot(`${beforeBase}${pagePath}`, locale.acceptLanguage),
      ])
      // 比べる相手のホスト名は違ってよいので、URL のホストは同じにそろえる
      const normalize = (snapshot: PageSnapshot, base: string) =>
        [
          `status ${snapshot.status}`,
          ...(snapshot.location
            ? [`location ${snapshot.location.replace(base, "")}`]
            : []),
          ...snapshot.head,
          ...snapshot.text,
        ].map((line) =>
          // canonical などはサイトの URL で出るので、比べる相手が本番でも手元でも同じになるようにそろえる
          line
            .replaceAll(base, "<origin>")
            .replaceAll(SITE_URL, "<origin>"),
        )
      const afterLines = normalize(after, afterBase)
      const firstLines = normalize(before, beforeBase)
      const noise = diffLines(firstLines, normalize(beforeAgain, beforeBase))
      const isUnstable = noise.length > 0
      // 開くたびに変わるページは、変更前の 2 回で同じだった行だけを比べる（変更後で消えた行だけを違いとする）
      const beforeLines = isUnstable
        ? commonLines(firstLines, normalize(beforeAgain, beforeBase))
        : firstLines
      const diff = isUnstable
        ? diffLines(beforeLines, afterLines).filter((line) =>
            line.startsWith("- "),
          )
        : diffLines(beforeLines, afterLines)
      if (outDir) {
        const name = `${locale.code}${path.replace(/[^\w぀-鿿]+/g, "_")}`
        await Bun.write(`${outDir}/before/${name}.txt`, beforeLines.join("\n"))
        await Bun.write(`${outDir}/after/${name}.txt`, afterLines.join("\n"))
      }
      if (diff.length === 0) {
        console.log(
          `same     ${pagePath} (${afterLines.length} 行${isUnstable ? `、開くたびに変わる ${noise.length} 行を除く` : ""})`,
        )
        continue
      }
      changedPages++
      console.log(`changed  ${pagePath} (${diff.length} 行)`)
      for (const line of diff.slice(0, 40)) console.log(`    ${line}`)
      if (diff.length > 40) console.log(`    …ほか ${diff.length - 40} 行`)
    }
  }
  console.log(
    changedPages === 0
      ? "違いはありません"
      : `${changedPages} ページに違いがあります`,
  )
  process.exit(changedPages === 0 ? 0 : 1)
}

await main()

export {}
