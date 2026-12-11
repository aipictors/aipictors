import { describe, expect, test } from "bun:test"
import { MemoryRouter } from "react-router-dom"
import { fireEvent, render as baseRender, screen } from "@testing-library/react"
import {
  FavoriteStarButton,
  type ModelLibraryItemActions,
} from "../model-library-items"
import { ModelLibraryDetailPanel } from "../model-library-detail-panel"
import { ModelLibraryScrollRow } from "../model-library-scroll-row"
import { ModelLibrarySelectedBar } from "../model-library-selected-bar"
import type { ModelLibraryItem } from "../model-library-types"
import { fromOfficialLora, fromUserModel } from "../model-library-utils"
import type { UserModel } from "~/lib/user-models/types"

// 詳細パネルの R-18 判定が URL を読むので、ルーターで包む
const render = (ui: React.ReactElement) =>
  baseRender(<MemoryRouter>{ui}</MemoryRouter>)

const userModel = (patch: Partial<UserModel>): UserModel => ({
  id: "a",
  userId: "other",
  kind: "LORA",
  name: "水彩タッチ",
  description: "水彩風になる LoRA です",
  baseModel: "ILLUSTRIOUS",
  triggerWords: "watercolor, soft",
  recommendedWeight: 0.8,
  rating: "G",
  tags: [],
  thumbnailUrl: "https://example.com/t.png",
  sampleImageUrls: ["https://example.com/1.png", "https://example.com/2.png"],
  sha256: "x",
  sizeBytes: 100,
  status: "READY",
  useCount: 10,
  lastUsedAt: null,
  createdAt: 1,
  updatedAt: 1,
  ...patch,
})

const actions = (
  patch: Partial<ModelLibraryItemActions>
): ModelLibraryItemActions => ({
  onEdit: () => {},
  onDelete: () => {},
  isSelected: () => false,
  openInNewTab: false,
  ...patch,
})

describe("FavoriteStarButton", () => {
  test("押すと追加・解除を呼び、カードのクリックには伝えない", () => {
    const toggled: string[] = []
    let activated = 0
    const item = fromUserModel(userModel({ id: "m1" }), null)
    render(
      <div role="presentation" onClick={() => activated++}>
        <FavoriteStarButton
          item={item}
          actions={actions({ onToggleFavorite: (i) => toggled.push(i.key) })}
        />
      </div>
    )
    const star = screen.getByTestId("model-library-favorite-star")
    expect(star.getAttribute("aria-pressed")).toBe("false")
    fireEvent.click(star)
    expect(toggled).toEqual(["user:m1"])
    expect(activated).toBe(0)
  })

  test("お気に入りのときは塗りつぶしの星で aria-pressed", () => {
    const item = fromUserModel(userModel({ id: "m1" }), null, ["m1"])
    render(
      <FavoriteStarButton
        item={item}
        actions={actions({ onToggleFavorite: () => {} })}
      />
    )
    const star = screen.getByTestId("model-library-favorite-star")
    expect(star.getAttribute("aria-pressed")).toBe("true")
    expect(star.querySelector("svg")?.getAttribute("class")).toContain(
      "fill-amber-400"
    )
  })

  test("ログインしていないとき（canToggleFavorite が false）や保存先が無いときは出さない", () => {
    const item = fromUserModel(userModel({}), null)
    const { container, rerender } = render(
      <FavoriteStarButton
        item={item}
        actions={actions({
          onToggleFavorite: () => {},
          canToggleFavorite: () => false,
        })}
      />
    )
    expect(container.querySelector("button")).toBeNull()
    rerender(<FavoriteStarButton item={item} actions={actions({})} />)
    expect(container.querySelector("button")).toBeNull()
  })
})

describe("ModelLibraryScrollRow", () => {
  const setup = () => {
    render(
      <ModelLibraryScrollRow>
        <button type="button">SDXL</button>
        <button type="button">MoSS Image</button>
      </ModelLibraryScrollRow>
    )
    const row = screen.getByTestId("model-library-chips")
    Object.defineProperty(row, "clientWidth", { value: 300 })
    Object.defineProperty(row, "scrollWidth", { value: 1000 })
    return row
  }

  test("縦のホイールで横にスクロールし、ページのスクロールは止める", () => {
    const row = setup()
    const event = new WheelEvent("wheel", {
      deltaY: 120,
      cancelable: true,
      bubbles: true,
    })
    row.dispatchEvent(event)
    expect(row.scrollLeft).toBe(120)
    expect(event.defaultPrevented).toBe(true)
  })

  test("端まで動いたあとはホイールを横に回さない（後ろのスクロールを邪魔しない）", () => {
    const row = setup()
    row.scrollLeft = 700
    const event = new WheelEvent("wheel", {
      deltaY: 120,
      cancelable: true,
      bubbles: true,
    })
    row.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  test("マウスでつかんで動かすと横に動き、動かしたあとのクリックはチップに届かない", () => {
    const row = setup()
    let clicked = 0
    const chip = row.querySelector("button") as HTMLButtonElement
    chip.addEventListener("click", () => clicked++)
    fireEvent.pointerDown(row, {
      pointerType: "mouse",
      button: 0,
      clientX: 200,
    })
    fireEvent.pointerMove(row, { pointerType: "mouse", clientX: 120 })
    expect(row.scrollLeft).toBe(80)
    fireEvent.pointerUp(row, { pointerType: "mouse" })
    fireEvent.click(chip)
    expect(clicked).toBe(0)
  })
})

describe("ModelLibrarySelectedBar", () => {
  test("使用中のチェックポイントと LoRA を出し、LoRA だけ外せる", () => {
    const lora = fromUserModel(userModel({ id: "l1", name: "水彩" }), null)
    const checkpoint = fromUserModel(
      userModel({ id: "c1", kind: "CHECKPOINT", name: "土台" }),
      null
    )
    const items = new Map<string, ModelLibraryItem>([
      [lora.key, lora],
      [checkpoint.key, checkpoint],
    ])
    const removed: string[] = []
    render(
      <ModelLibrarySelectedBar
        keys={[lora.key, checkpoint.key]}
        resolve={(key) => items.get(key) ?? null}
        viewerUserId={null}
        onRemoveLora={(item) => removed.push(item.key)}
      />
    )
    expect(
      screen.getByTestId("model-library-selected-checkpoint").textContent
    ).toContain("土台")
    expect(
      screen.getByTestId("model-library-selected-lora").textContent
    ).toContain("水彩")
    const buttons = screen
      .getByTestId("model-library-selected-bar")
      .querySelectorAll("button[aria-label]")
    expect(buttons.length).toBe(1)
    fireEvent.click(buttons[0] as HTMLButtonElement)
    expect(removed).toEqual(["user:l1"])
  })

  test("何も選んでいなければ出さない", () => {
    const { container } = render(
      <ModelLibrarySelectedBar
        keys={[]}
        resolve={() => null}
        viewerUserId={null}
      />
    )
    expect(container.firstChild).toBeNull()
  })
})

describe("ModelLibraryDetailPanel", () => {
  test("選んでいないときは案内を出す", () => {
    render(
      <ModelLibraryDetailPanel item={null} isSelected={false} isUsable={null} />
    )
    expect(screen.getByTestId("model-library-detail-empty")).toBeTruthy()
  })

  test("みんなの LoRA は説明・ベースモデル・作例・トリガーワードを出し、「使う」を押せる", () => {
    const item = fromUserModel(userModel({}), null)
    const used: string[] = []
    render(
      <ModelLibraryDetailPanel
        item={item}
        isSelected={false}
        isUsable={null}
        onUse={(i) => used.push(i.key)}
      />
    )
    expect(
      screen.getByTestId("model-library-detail-description").textContent
    ).toBe("水彩風になる LoRA です")
    expect(screen.getByTestId("model-library-detail-base").textContent).toBe(
      "Illustrious"
    )
    expect(
      screen
        .getByTestId("model-library-detail-examples")
        .querySelectorAll("img").length
    ).toBe(3)
    expect(screen.getByText("watercolor")).toBeTruthy()
    fireEvent.click(screen.getByTestId("model-library-detail-use"))
    expect(used).toEqual(["user:a"])
  })

  test("選択中の LoRA は「LoRA から外す」、効かない組み合わせは注意を出す", () => {
    const item = fromOfficialLora(
      {
        id: "5",
        name: "lora-a",
        description: "公式の説明",
        thumbnailImageURL: "https://example.com/l.png",
      },
      []
    )
    render(
      <ModelLibraryDetailPanel
        item={item}
        isSelected
        isUsable={false}
        onUse={() => {}}
      />
    )
    expect(
      screen.getByTestId("model-library-detail-use").textContent
    ).toContain("外す")
    expect(
      screen.getByTestId("model-library-detail-description").textContent
    ).toBe("公式の説明")
  })

  test("説明が空ならチェックポイント・LoRA の意味の説明を出す", () => {
    const item = fromUserModel(userModel({ description: "  " }), null)
    render(
      <ModelLibraryDetailPanel item={item} isSelected={false} isUsable={null} />
    )
    expect(
      screen.getByTestId("model-library-detail-description").textContent
    ).toContain("キャラ・画風・服など")
  })
})
