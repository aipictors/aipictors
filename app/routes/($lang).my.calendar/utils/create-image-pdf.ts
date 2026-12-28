/** A4 縦（pt） */
const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89

export type PdfPageImage = {
  jpeg: Uint8Array
  width: number
  height: number
}

/**
 * JPEG を 1 ページに 1 枚ずつ敷き詰めた A4 縦の PDF を作る。
 * JPEG は PDF にそのまま入れられるので、PDF のライブラリ（数百 KB）は使わない
 */
export function createImagePdf(images: PdfPageImage[]): Blob {
  const encoder = new TextEncoder()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  const offsets: number[] = []
  let position = 0

  const write = (data: string | Uint8Array) => {
    const bytes =
      typeof data === "string"
        ? new Uint8Array(encoder.encode(data))
        : new Uint8Array(data)
    chunks.push(bytes)
    position += bytes.length
  }
  // オブジェクトは 1 番から順に書く（xref は番号順に位置を並べる）
  const beginObject = () => {
    offsets.push(position)
    write(`${offsets.length} 0 obj\n`)
  }

  // 2 行目のバイナリの注釈は、転送するソフトに文字のファイルと間違えられないため
  write("%PDF-1.4\n")
  write(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  // 1: Catalog、2: Pages、3 から 1 ページにつき Page・中身・画像の 3 つ
  const pageIds = images.map((_, index) => 3 + index * 3)
  beginObject()
  write("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
  beginObject()
  write(
    `<< /Type /Pages /Count ${images.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>\nendobj\n`,
  )

  images.forEach((image, index) => {
    const pageId = pageIds[index]
    beginObject()
    write(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /XObject << /Im0 ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>\nendobj\n`,
    )
    const content = `q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /Im0 Do Q`
    beginObject()
    write(
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`,
    )
    beginObject()
    write(
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`,
    )
    write(image.jpeg)
    write("\nendstream\nendobj\n")
  })

  const xref = position
  // xref の 1 行は改行を含めてちょうど 20 バイト
  write(
    `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets
      .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
      .join("")}`,
  )
  write(
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  )
  return new Blob(chunks, { type: "application/pdf" })
}
