/**
 * 日本語・英語以外の言語で訳のない文を数えて警告を出す（bun run i18n:check の最後。止めない）。
 * 訳がない文は英語で出るので本番は壊れない。訳は bun run i18n:translate か GitHub Actions の i18n-translate.yml で入れる
 */
import { readPo } from "./po-file"
import { poPath, shortKey, TRANSLATED_LOCALES } from "./translate-po"

for (const locale of TRANSLATED_LOCALES) {
  const missing = readPo(poPath(locale)).filter(
    (entry) => !entry.obsolete && entry.msgstr === "",
  )
  if (missing.length === 0) continue
  const message = `${locale}: 訳のない文が ${missing.length} 件（英語で出る）。bun run i18n:translate で訳を入れる`
  console.log(
    process.env.GITHUB_ACTIONS
      ? `::warning title=i18n::${message}`
      : `⚠ ${message}`,
  )
  for (const entry of missing.slice(0, 5)) {
    console.log(
      `  ${shortKey(entry)}\t${entry.msgid.slice(0, 40).replace(/\n/g, " ")}`,
    )
  }
}
