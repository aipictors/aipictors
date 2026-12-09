import { describe, expect, test } from "bun:test"
import { mergeSdEndpoints, parseExtraEndpoints } from "./sd-endpoints.server"

const FREE = "https://free-8000.proxy.runpod.net"
const PAID = "https://paid-8000.proxy.runpod.net"
const NIGHT = "https://night-8000.proxy.runpod.net"
const CHEAP = "https://cheap-8000.proxy.runpod.net"

describe("mergeSdEndpoints", () => {
  test("KV に何もなければ常設の分だけ", () => {
    expect(mergeSdEndpoints([FREE, PAID], { night: null, free: null })).toEqual(
      [FREE, PAID],
    )
  })

  test("夜だけ動く GPU は足す", () => {
    expect(
      mergeSdEndpoints([FREE, PAID], { night: NIGHT, free: null }),
    ).toEqual([FREE, PAID, NIGHT])
  })

  test("無料用の置き換え先は、止めた元の無料用 GPU と入れ替える（台数を増やさない）", () => {
    expect(
      mergeSdEndpoints([FREE, PAID], { night: NIGHT, free: CHEAP }),
    ).toEqual([CHEAP, PAID, NIGHT])
  })

  test("同じ URL は重ねない", () => {
    expect(mergeSdEndpoints([FREE, PAID], { night: PAID, free: FREE })).toEqual(
      [FREE, PAID],
    )
  })

  test("有料用の置き換え先は、止めた元の有料用 GPU と入れ替える", () => {
    const PAID_CHEAP = "https://paidcheap-8000.proxy.runpod.net"
    expect(
      mergeSdEndpoints([FREE, PAID], {
        night: null,
        free: CHEAP,
        paid: PAID_CHEAP,
      }),
    ).toEqual([CHEAP, PAID_CHEAP])
    expect(
      mergeSdEndpoints([FREE, PAID], {
        night: NIGHT,
        free: null,
        paid: PAID_CHEAP,
      }),
    ).toEqual([FREE, PAID_CHEAP, NIGHT])
  })

  test("混んでいるときの 4 台目も数える", () => {
    const FOURTH = "https://fourth-8000.proxy.runpod.net"
    expect(
      mergeSdEndpoints([FREE, PAID], {
        night: NIGHT,
        free: null,
        fourth: FOURTH,
      }),
    ).toEqual([FREE, PAID, NIGHT, FOURTH])
    expect(
      mergeSdEndpoints([FREE, PAID], { night: null, free: null, fourth: null }),
    ).toEqual([FREE, PAID])
  })

  test("5 台目も数える", () => {
    const FOURTH = "https://fourth-8000.proxy.runpod.net"
    const FIFTH = "https://fifth-8000.proxy.runpod.net"
    expect(
      mergeSdEndpoints([FREE, PAID], {
        night: NIGHT,
        free: null,
        fourth: FOURTH,
        fifth: FIFTH,
      }),
    ).toEqual([FREE, PAID, NIGHT, FOURTH, FIFTH])
  })

  test("台数の自動調整の 6 台目から先も数える", () => {
    const SIXTH = "https://sixth-8000.proxy.runpod.net"
    expect(
      mergeSdEndpoints([FREE, PAID], {
        night: NIGHT,
        free: null,
        extra: [SIXTH],
      }),
    ).toEqual([FREE, PAID, NIGHT, SIXTH])
  })
})

describe("parseExtraEndpoints", () => {
  test("RunPod の URL だけ通す", () => {
    expect(
      parseExtraEndpoints(
        JSON.stringify([
          "https://abc123-8000.proxy.runpod.net/",
          "https://evil.example/",
          3,
        ]),
      ),
    ).toEqual(["https://abc123-8000.proxy.runpod.net"])
    expect(parseExtraEndpoints(null)).toEqual([])
    expect(parseExtraEndpoints("{")).toEqual([])
  })
})
