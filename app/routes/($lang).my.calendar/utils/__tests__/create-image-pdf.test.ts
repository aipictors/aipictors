import { expect, test } from "bun:test"
import { createImagePdf } from "~/routes/($lang).my.calendar/utils/create-image-pdf"

test("xref の位置が各オブジェクトの先頭を指し、JPEG がそのまま入る", async () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])
  const blob = createImagePdf([
    { jpeg, width: 2480, height: 3508 },
    { jpeg, width: 2480, height: 3508 },
  ])
  expect(blob.type).toBe("application/pdf")
  const text = new TextDecoder("latin1").decode(await blob.arrayBuffer())
  expect(text.startsWith("%PDF-1.4\n")).toBe(true)
  expect(text).toContain("/Count 2 /Kids [3 0 R 6 0 R]")

  const xref = Number(text.match(/startxref\n(\d+)/)?.[1])
  expect(text.slice(xref, xref + 4)).toBe("xref")
  const offsets = [...text.slice(xref).matchAll(/(\d{10}) 00000 n \n/g)]
  expect(offsets).toHaveLength(8)
  offsets.forEach((match, index) => {
    expect(text.slice(Number(match[1]))).toStartWith(`${index + 1} 0 obj\n`)
  })
})
