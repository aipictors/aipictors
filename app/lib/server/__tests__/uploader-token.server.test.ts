import { describe, expect, test } from "bun:test"
import {
  isUploaderTokenShape,
  verifyUploaderToken,
} from "~/lib/server/uploader-token.server"

const b64url = (value: string) =>
  btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

const hs256 = `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url('{"userId":"1"}')}.sig`
const rs256 = `${b64url('{"alg":"RS256","kid":"x"}')}.${b64url('{"sub":"1"}')}.sig`

const fetcherReturning = (status: number) => {
  const calls: string[] = []
  const fetcher = (async (input: string | URL | Request) => {
    calls.push(String(input))
    return new Response("", { status })
  }) as never
  return { fetcher, calls }
}

describe("isUploaderTokenShape", () => {
  test("HS256 の JWT だけ（Firebase の RS256・壊れた値は聞かない）", () => {
    expect(isUploaderTokenShape(`Bearer ${hs256}`)).toBe(true)
    expect(isUploaderTokenShape(`Bearer ${rs256}`)).toBe(false)
    expect(isUploaderTokenShape("Bearer abc")).toBe(false)
    expect(isUploaderTokenShape(hs256)).toBe(false)
  })
})

describe("verifyUploaderToken", () => {
  test("uploader が 404（トークンは正しい・ルートが無い）なら通す", async () => {
    const { fetcher, calls } = fetcherReturning(404)
    expect(await verifyUploaderToken(`Bearer ${hs256}x`, fetcher)).toBe(true)
    expect(calls).toEqual(["https://uploader.aipictors.com/"])
  })

  test("401 や通信の失敗は通さない", async () => {
    expect(
      await verifyUploaderToken(
        `Bearer ${hs256}y`,
        fetcherReturning(401).fetcher,
      ),
    ).toBe(false)
    const failing = (async () => {
      throw new Error("network")
    }) as never
    expect(await verifyUploaderToken(`Bearer ${hs256}z`, failing)).toBe(false)
  })

  test("Firebase のトークンは uploader に送らない", async () => {
    const { fetcher, calls } = fetcherReturning(404)
    expect(await verifyUploaderToken(`Bearer ${rs256}`, fetcher)).toBe(false)
    expect(calls).toEqual([])
  })
})
