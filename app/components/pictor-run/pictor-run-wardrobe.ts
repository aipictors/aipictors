import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
/**
 * ミニゲーム「ぴくたーちゃんラン」のきせかえ。
 * 走って集めたコインをためて、ぼうし・せなかのかざり・服の色を買い、身につける。
 * ためたコインと買ったものは、この端末（localStorage）に覚える。
 * 身につけているものはロビーの通信で送り、ほかの人の画面にも出る
 */

export type PictorRunWardrobeSlot = "head" | "back" | "shirt" | "skirt"

export const PICTOR_RUN_WARDROBE_SLOTS: readonly {
  slot: PictorRunWardrobeSlot
  label: MessageDescriptor
}[] = [
  { slot: "head", label: msg`あたま` },
  { slot: "back", label: msg`せなか` },
  { slot: "shirt", label: msg`シャツ` },
  { slot: "skirt", label: msg`スカート` },
]

export type PictorRunWardrobeItem = {
  /** 通信と保存に使う名前（英小文字と数字。変えない） */
  id: string
  slot: PictorRunWardrobeSlot
  icon: string
  label: MessageDescriptor
  price: number
  /** 服の色（シャツ・スカート）。一覧の色見本にも使う */
  color?: number
}

export const PICTOR_RUN_WARDROBE_ITEMS: readonly PictorRunWardrobeItem[] = [
  {
    id: "ribbon",
    slot: "head",
    icon: "🎀",
    label: msg`リボン`,
    price: 30,
  },
  {
    id: "catears",
    slot: "head",
    icon: "🐱",
    label: msg`ねこみみ`,
    price: 100,
  },
  {
    id: "hat",
    slot: "head",
    icon: "🧙",
    label: msg`とんがりぼうし`,
    price: 120,
  },
  {
    id: "halo",
    slot: "head",
    icon: "😇",
    label: msg`てんしのわ`,
    price: 300,
  },
  {
    id: "crown",
    slot: "head",
    icon: "👑",
    label: msg`おうかん`,
    price: 500,
  },
  {
    id: "bag",
    slot: "back",
    icon: "🎒",
    label: msg`ランドセル`,
    price: 150,
  },
  {
    id: "wings",
    slot: "back",
    icon: "🪽",
    label: msg`てんしのはね`,
    price: 300,
  },
  {
    id: "s-pink",
    slot: "shirt",
    icon: "👚",
    label: msg`ピンクのシャツ`,
    price: 50,
    color: 0xffa9c6,
  },
  {
    id: "s-sky",
    slot: "shirt",
    icon: "👕",
    label: msg`みずいろのシャツ`,
    price: 50,
    color: 0x9fd4ff,
  },
  {
    id: "s-lemon",
    slot: "shirt",
    icon: "👕",
    label: msg`レモンのシャツ`,
    price: 50,
    color: 0xffe98a,
  },
  {
    id: "s-mint",
    slot: "shirt",
    icon: "👕",
    label: msg`ミントのシャツ`,
    price: 50,
    color: 0xa6ecc8,
  },
  {
    id: "s-black",
    slot: "shirt",
    icon: "👕",
    label: msg`くろいシャツ`,
    price: 80,
    color: 0x4a4a58,
  },
  {
    id: "k-red",
    slot: "skirt",
    icon: "👗",
    label: msg`あかいスカート`,
    price: 50,
    color: 0xd8434f,
  },
  {
    id: "k-pink",
    slot: "skirt",
    icon: "👗",
    label: msg`ピンクのスカート`,
    price: 50,
    color: 0xff8fb4,
  },
  {
    id: "k-green",
    slot: "skirt",
    icon: "👗",
    label: msg`みどりのスカート`,
    price: 50,
    color: 0x3f9a6a,
  },
  {
    id: "k-beige",
    slot: "skirt",
    icon: "👗",
    label: msg`ベージュのスカート`,
    price: 50,
    color: 0xd9bf94,
  },
]

/** 身につけているもの（場所ごとに 1 つ。なにもなければ null） */
export type PictorRunOutfit = Record<PictorRunWardrobeSlot, string | null>

export const PICTOR_RUN_EMPTY_OUTFIT: PictorRunOutfit = {
  head: null,
  back: null,
  shirt: null,
  skirt: null,
}

export type PictorRunWardrobe = {
  /** ためたコイン */
  coins: number
  /** 買ったもの */
  owned: string[]
  outfit: PictorRunOutfit
}

const WARDROBE_KEY = "pictor-run-wardrobe"

const findItem = (id: unknown) =>
  PICTOR_RUN_WARDROBE_ITEMS.find((item) => item.id === id) ?? null

/** 通信で送る形（あたま,せなか,シャツ,スカート の順。ないところは空） */
export function encodePictorRunOutfit(outfit: PictorRunOutfit): string {
  return PICTOR_RUN_WARDROBE_SLOTS.map(({ slot }) => outfit[slot] ?? "").join(
    ",",
  )
}

/** 通信で届いたものを読む（知らないもの・場所のちがうものは捨てる） */
export function decodePictorRunOutfit(value: string | null): PictorRunOutfit {
  const ids = (value ?? "").split(",")
  const outfit = { ...PICTOR_RUN_EMPTY_OUTFIT }
  PICTOR_RUN_WARDROBE_SLOTS.forEach(({ slot }, index) => {
    const item = findItem(ids[index])
    if (item?.slot === slot) outfit[slot] = item.id
  })
  return outfit
}

export function loadPictorRunWardrobe(): PictorRunWardrobe {
  const empty: PictorRunWardrobe = {
    coins: 0,
    owned: [],
    outfit: { ...PICTOR_RUN_EMPTY_OUTFIT },
  }
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(WARDROBE_KEY) ?? "null",
    ) as Partial<PictorRunWardrobe> | null
    if (!saved) return empty
    const owned = (Array.isArray(saved.owned) ? saved.owned : []).filter(
      (id) => findItem(id) !== null,
    )
    const outfit = { ...PICTOR_RUN_EMPTY_OUTFIT }
    for (const { slot } of PICTOR_RUN_WARDROBE_SLOTS) {
      const id = saved.outfit?.[slot]
      // 持っているものだけ、身につけられる
      if (id && owned.includes(id) && findItem(id)?.slot === slot) {
        outfit[slot] = id
      }
    }
    return {
      coins: Math.max(0, Math.floor(Number(saved.coins) || 0)),
      owned,
      outfit,
    }
  } catch {
    return empty
  }
}

export function savePictorRunWardrobe(wardrobe: PictorRunWardrobe): void {
  try {
    window.localStorage.setItem(WARDROBE_KEY, JSON.stringify(wardrobe))
  } catch {
    // 保存できなくても、この回は使える
  }
}
