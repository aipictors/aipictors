import { useLingui } from "@lingui/react/macro"
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "lucide-react"
import { useState, useSyncExternalStore } from "react"
import { Button } from "~/components/ui/button"
import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "~/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { useLocale } from "~/hooks/use-locale"
import { useLocaleSwitch } from "~/hooks/use-locale-switch"
import { getLocaleConfig, type LocaleConfig } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"

/** 一覧の 1 行の中身（言語の名前はどの画面でもその言語で書き、lang を付ける） */
function LocaleOptionLabel(props: { item: LocaleConfig; isCurrent: boolean }) {
  return (
    <>
      <CheckIcon
        aria-hidden
        className={cn(
          "size-4 shrink-0",
          props.isCurrent ? "text-primary" : "invisible",
        )}
      />
      <span lang={props.item.hreflang} className="truncate">
        {props.item.nativeName}
      </span>
    </>
  )
}

/**
 * 言語の一覧（2 列）。フッター・ポップオーバー用
 */
export function LocaleOptionGrid(props: { onSelect?: () => void }) {
  const { locale, items, hrefFor, onLinkClick } = useLocaleSwitch()

  return (
    <ul className="grid grid-cols-2 gap-0.5">
      {items.map((item) => {
        const isCurrent = item.code === locale
        return (
          <li key={item.code}>
            <a
              href={hrefFor(item.code)}
              hrefLang={item.hreflang}
              aria-current={isCurrent ? "true" : undefined}
              onClick={(event) => {
                onLinkClick(item.code)(event)
                props.onSelect?.()
              }}
              className={cn(
                "flex min-h-9 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent && "font-semibold",
              )}
            >
              <LocaleOptionLabel item={item} isCurrent={isCurrent} />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

type ButtonProps = {
  className?: string
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
}

/**
 * 地球のアイコンと今の言語の名前のボタン。押すと言語の一覧を出す（フッター・左のメニュー）
 */
export function LocaleSwitcherButton(props: ButtonProps) {
  const { t } = useLingui()
  const locale = useLocale()
  const [isOpen, setIsOpen] = useState(false)
  const { nativeName, hreflang } = getLocaleConfig(locale)

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-8 gap-1.5 rounded-full px-3 text-xs",
            props.className,
          )}
        >
          <GlobeIcon aria-hidden className="size-4" />
          <span className="sr-only">{t`言語/Language`}: </span>
          <span lang={hreflang}>{nativeName}</span>
          <ChevronDownIcon aria-hidden className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      {/* PC の左のメニュー（z-[60]）・スマホの左のメニュー（Sheet の z-[90]）より前に出す */}
      <PopoverContent
        side={props.side ?? "top"}
        align={props.align ?? "start"}
        className="z-[100] max-h-[min(70vh,26rem)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto p-2"
      >
        <p className="px-2 pt-1 pb-1.5 font-semibold text-muted-foreground text-xs">
          {t`言語/Language`}
        </p>
        <LocaleOptionGrid onSelect={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

/**
 * ヘッダーの地球のアイコン（ログインの有無・PC とスマホに関係なくいつも出す）。
 * 日本語が読めない人が最初に探す場所なので、メニューの奥にしまわない。押すと言語の一覧を出す
 */
export function LocaleSwitcherIconButton(props: { className?: string }) {
  const { t } = useLingui()
  const locale = useLocale()
  const [isOpen, setIsOpen] = useState(false)
  const { nativeName } = getLocaleConfig(locale)
  const label = `${t`言語/Language`}: ${nativeName}`

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          className={cn("icon-motion size-9 shrink-0 md:size-10", props.className)}
        >
          {/* 隣のお知らせのベルと同じ大きさ（PC は 20px）。大きさが違うと線が太く・濃く見えて色がそろわなかった */}
          <GlobeIcon aria-hidden className="size-[22px] md:size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="z-[100] max-h-[min(70vh,26rem)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto p-2"
      >
        <p className="px-2 pt-1 pb-1.5 font-semibold text-muted-foreground text-xs">
          {t`言語/Language`}
        </p>
        <LocaleOptionGrid onSelect={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

type SubProps = {
  triggerClassName?: string
  iconClassName?: string
  textClassName?: string
}

/**
 * ヘッダーのメニューの中で言語の一覧をサブメニューにせず、メニューの中に開く画面の幅。
 * スマホではメニューが画面の右端にあり、横に出すサブメニューが画面の左外にはみ出して左の列（日本語など）が選べなくなるため
 */
export const LOCALE_MENU_INLINE_QUERY = "(max-width: 767px)"

function subscribeInlineQuery(onChange: () => void) {
  const query = window.matchMedia(LOCALE_MENU_INLINE_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useIsLocaleMenuInline() {
  return useSyncExternalStore(
    subscribeInlineQuery,
    () => window.matchMedia(LOCALE_MENU_INLINE_QUERY).matches,
    () => false,
  )
}

/**
 * ヘッダーのメニュー（ログイン中・未ログイン）の中の言語。地球のアイコンと今の言語、開くと 2 列の一覧。
 * PC では横のサブメニュー、スマホではメニューの中に開く
 */
export function LocaleDropdownSub(props: SubProps) {
  const { t } = useLingui()
  const { locale, items, hrefFor, onLinkClick } = useLocaleSwitch()
  const { nativeName, hreflang } = getLocaleConfig(locale)
  const isInline = useIsLocaleMenuInline()
  const [isInlineOpen, setIsInlineOpen] = useState(false)

  const triggerLabel = (
    <>
      <GlobeIcon
        aria-hidden
        className={props.iconClassName ?? "mr-2 inline-block w-4"}
      />
      <span className={cn("flex-1", props.textClassName)}>
        {t`言語/Language`}
      </span>
      <span
        lang={hreflang}
        className="ml-3 max-w-[7rem] truncate text-muted-foreground text-xs"
      >
        {nativeName}
      </span>
    </>
  )

  const options = items.map((item) => {
    const isCurrent = item.code === locale
    return (
      <DropdownMenuItem
        key={item.code}
        asChild
        className={cn("gap-1.5", isCurrent && "font-semibold")}
      >
        <a
          href={hrefFor(item.code)}
          hrefLang={item.hreflang}
          aria-current={isCurrent ? "true" : undefined}
          onClick={onLinkClick(item.code)}
        >
          <LocaleOptionLabel item={item} isCurrent={isCurrent} />
        </a>
      </DropdownMenuItem>
    )
  })

  if (isInline) {
    return (
      <>
        <DropdownMenuItem
          className={props.triggerClassName}
          aria-expanded={isInlineOpen}
          onSelect={(event) => {
            // 押してもメニューを閉じずに、下に一覧を開く
            event.preventDefault()
            setIsInlineOpen((value) => !value)
          }}
        >
          {triggerLabel}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "ml-1 size-3.5 shrink-0 opacity-60 transition-transform",
              isInlineOpen && "rotate-180",
            )}
          />
        </DropdownMenuItem>
        {isInlineOpen && (
          <div className="grid grid-cols-2 gap-0.5 py-1">{options}</div>
        )}
      </>
    )
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={props.triggerClassName}>
        {triggerLabel}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent className="grid max-h-[min(70vh,26rem)] w-[min(21rem,calc(100vw-1rem))] grid-cols-2 gap-0.5 overflow-y-auto p-1.5">
          {options}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
