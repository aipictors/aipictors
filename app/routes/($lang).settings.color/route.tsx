import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { LayoutGridIcon, PaletteIcon } from "lucide-react"
import { useState } from "react"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { useTheme } from "~/components/theme-provider"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import { Separator } from "~/components/ui/separator"
import { Switch } from "~/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { config, META } from "~/config"
import { useListLikeCountHidden } from "~/hooks/use-list-like-count-hidden"
import { cn } from "~/lib/utils"
import { SettingsHeader } from "~/routes/($lang).settings/components/settings-header"
import { SettingsSection } from "~/routes/($lang).settings/components/settings-section"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.SETTINGS_COLOR, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export default function SettingColor() {
  const { t: tl } = useLingui()
  const [activeTab, setActiveTab] = useState<string>("sampleTab1")
  const [activePage, setActivePage] = useState<number>(1)
  const { theme, setTheme } = useTheme()
  const [isListLikeCountHidden, setIsListLikeCountHidden] =
    useListLikeCountHidden()

  const handleTabClick = (value: string) => setActiveTab(value)

  const setColorTheme = (mode: string, color: string) => {
    setTheme(
      mode === "system"
        ? "system"
        : color === "none"
          ? mode
          : `${mode}-${color}`,
    )
  }

  const getMode = (theme: string): string => {
    if (["system", "light", "dark"].includes(theme)) return theme
    return theme.startsWith("light-")
      ? "light"
      : theme.startsWith("dark-")
        ? "dark"
        : "system"
  }

  const getColorSchema = (theme: string): string => {
    if (["system", "light", "dark"].includes(theme)) return "none"
    return theme.replace(/(light|dark)-/, "") ?? "none"
  }

  const mode = getMode(theme ?? "system")
  const colorSchema = getColorSchema(theme ?? "system")

  const themeRadio = (value: string, label: string) => (
    <div
      className={cn(
        "flex w-full cursor-pointer items-center space-x-2 rounded-lg border p-2 transition duration-150 hover:bg-gray-100 dark:hover:bg-gray-800",
        { "bg-gray-100 bg-opacity-50 dark:bg-gray-800": mode === value },
      )}
    >
      <RadioGroupItem value={value} id={value} className="peer hidden" />
      <label
        htmlFor={value}
        className="flex w-full cursor-pointer items-center peer-checked:text-blue-500"
      >
        <span className="flex size-4 items-center justify-center rounded-full border border-gray-300 transition duration-150 peer-checked:border-blue-500 peer-checked:bg-blue-500" />
        <span className="ml-2">{label}</span>
      </label>
    </div>
  )

  const themeRadioColor = (
    value: string,
    label: string,
    colorValue: string,
  ) => (
    <div
      className={cn(
        "flex w-full cursor-pointer items-center space-x-2 rounded-lg border p-2 transition duration-150 hover:bg-gray-100 dark:hover:bg-gray-800",
        { "bg-gray-100 bg-opacity-50 dark:bg-gray-800": colorSchema === value },
      )}
    >
      <RadioGroupItem value={value} id={value} className="peer hidden" />
      <label
        htmlFor={value}
        className="flex w-full cursor-pointer items-center peer-checked:text-blue-500"
      >
        <span
          className={cn(
            "flex size-4 items-center justify-center rounded-full transition duration-150 peer-checked:ring-2 peer-checked:ring-blue-500",
            colorValue,
          )}
        />
        <span className="ml-2">{label}</span>
      </label>
    </div>
  )

  return (
    <div className="flex flex-col space-y-4">
      <div className="block md:hidden">
        <SettingsHeader title={tl`画面の表示・テーマ`} />
      </div>
      {/* 一覧のいいね数はカラーテーマの中にあって見つからないという声があったので、見出しを分けて先頭に置く */}
      <SettingsSection
        id="list-display"
        icon={<LayoutGridIcon />}
        title={tl`一覧の表示`}
        description={tl`新着・お題・検索などの作品一覧の見え方です。この端末（ブラウザ）だけの設定です。`}
      >
        <label
          htmlFor="list-like-count"
          className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 md:px-5"
        >
          <span className="space-y-1">
            <span className="block font-medium text-sm">
              {tl`作品一覧にいいね数を表示する`}
            </span>
            <span className="block text-muted-foreground text-xs">
              {tl`オフにすると、新着・お題・検索などの一覧でいいね数を隠します。作品を開いたときやランキングでは表示されます。この端末だけの設定です。`}
            </span>
          </span>
          <Switch
            id="list-like-count"
            checked={!isListLikeCountHidden}
            onCheckedChange={(isShown) => setIsListLikeCountHidden(!isShown)}
          />
        </label>
      </SettingsSection>
      <SettingsSection
        id="theme"
        icon={<PaletteIcon />}
        title={tl`テーマ`}
        description={tl`ライト・ダークと、ボタンなどの色です`}
      >
        <div className="space-y-2 px-4 py-3.5 md:px-5">
          <RadioGroup
            value={mode}
            name="mode"
            onValueChange={(value) => setColorTheme(value, colorSchema)}
            className="space-y-2"
          >
            <div className="space-y-2">
              {themeRadio("system", tl`デバイスのモードを使用する`)}
              {themeRadio("light", tl`ライトモード`)}
              {themeRadio("dark", tl`ダークモード`)}
            </div>
            <p className="text-sm">
              {tl`ライトかダークを選択すると色も選べます。`}
            </p>
            <Separator />
          </RadioGroup>
          <div
            className={cn("space-y-2", { "opacity-20": theme === "system" })}
          >
            <RadioGroup
              value={colorSchema}
              name="colorSchema"
              onValueChange={(value) => setColorTheme(mode, value)}
              className="space-y-2"
            >
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {themeRadioColor("none", tl`デフォルト`, "bg-gray-100")}
                {themeRadioColor("gray", tl`グレー`, "bg-gray-500")}
                {themeRadioColor("red", tl`レッド`, "bg-red-500")}
                {themeRadioColor("pink", tl`ピンク`, "bg-pink-500")}
                {themeRadioColor("orange", tl`オレンジ`, "bg-orange-500")}
                {themeRadioColor("green", tl`グリーン`, "bg-green-500")}
                {themeRadioColor("blue", tl`ブルー`, "bg-blue-500")}
                {themeRadioColor("yellow", tl`イエロー`, "bg-yellow-500")}
                {themeRadioColor("violet", tl`バイオレット`, "bg-violet-500")}
              </div>
            </RadioGroup>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="default">{tl`ボタン`}</Button>
              <Button variant="destructive">{tl`destructive`}</Button>
              <Button variant="outline">{tl`outline`}</Button>
              <Button variant="secondary">{tl`secondary`}</Button>
              <Button variant="ghost">{tl`ghost`}</Button>
              <Button variant="link">{tl`link`}</Button>
            </div>
            <div className="mt-4 space-y-2">
              <Input
                className="mx-2 w-80"
                id="sampleText1"
                placeholder={tl`プレースホルダー`}
                onChange={(_e) => {}}
              />
              <Input
                className="mx-2 w-80"
                id="sampleText2"
                placeholder=""
                value={tl`入力済み`}
                onChange={(_e) => {}}
              />
            </div>
            <Tabs>
              <div className="border-b">
                <TabsList className="flex space-x-2">
                  <TabsTrigger
                    value="sampleTab1"
                    onClick={() => handleTabClick("sampleTab1")}
                    className={activeTab === "sampleTab1" ? "active-tab" : ""}
                  >
                    {tl`タブ1`}
                  </TabsTrigger>
                  <TabsTrigger
                    value="sampleTab2"
                    onClick={() => handleTabClick("sampleTab2")}
                    className={activeTab === "sampleTab2" ? "active-tab" : ""}
                  >
                    {tl`タブ2`}
                  </TabsTrigger>
                  <TabsTrigger
                    value="sampleTab3"
                    onClick={() => handleTabClick("sampleTab3")}
                    className={activeTab === "sampleTab3" ? "active-tab" : ""}
                  >
                    {tl`タブ3`}
                  </TabsTrigger>
                </TabsList>
              </div>
            </Tabs>
            <ResponsivePagination
              perPage={32}
              maxCount={200}
              currentPage={activePage}
              onPageChange={(page: number) => setActivePage(page)}
            />
          </div>
        </div>
      </SettingsSection>
    </div>
  )
}
