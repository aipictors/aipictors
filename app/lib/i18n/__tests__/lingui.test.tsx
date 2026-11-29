import { describe, expect, test } from "bun:test"
import { msg, plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { render, screen } from "@testing-library/react"
import { getLinguiI18n, isLinguiCatalogReady } from "~/lib/i18n/lingui"
import { LinguiProvider } from "~/lib/i18n/lingui-provider"

function Greeting(props: { name: string }) {
  const { t } = useLingui()
  return <p>{t`${props.name} のほかの作品`}</p>
}

describe("画面の文言（Lingui）", () => {
  test("日本語は訳のファイルを読まずに、コードの元の文を出す", () => {
    expect(isLinguiCatalogReady("ja")).toBe(true)
    render(
      <LinguiProvider locale="ja">
        <Greeting name="みやび" />
      </LinguiProvider>,
    )
    expect(screen.getByText("みやび のほかの作品")).toBeTruthy()
  })

  test("変数と複数形を元の文から組み立てる", () => {
    const i18n = getLinguiI18n("ja")
    const count = 3
    expect(i18n._(msg`作品 ${count} 件`)).toBe("作品 3 件")
    expect(
      i18n._(msg`${plural(count, { one: "# work", other: "# works" })}`),
    ).toBe("3 works")
  })

  test("言語ごとに別の I18n を使う（別の言語のリクエストと混ざらない）", () => {
    expect(getLinguiI18n("ja")).not.toBe(getLinguiI18n("en"))
    expect(getLinguiI18n("ja").locale).toBe("ja")
    expect(getLinguiI18n("en").locale).toBe("en")
  })
})

test("言語の設定の外で描いても元の文（日本語）を出す", () => {
  render(<Greeting name="もみ" />)
  expect(screen.getByText("もみ のほかの作品")).toBeTruthy()
})
