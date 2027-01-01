import { describe, expect, it } from "bun:test"
import { measureTextareaHeight } from "~/utils/measure-textarea-height"

describe("measureTextareaHeight", () => {
  it("入力欄の高さを変えずに測り、複製を残さない", () => {
    const element = document.createElement("textarea")
    element.value = "一行目\n二行目\n三行目"
    element.style.height = "123px"
    document.body.appendChild(element)

    const height = measureTextareaHeight(element)

    expect(typeof height).toBe("number")
    expect(element.style.height).toBe("123px")
    expect(document.querySelectorAll("textarea").length).toBe(1)
    expect(element.value).toBe("一行目\n二行目\n三行目")

    document.body.removeChild(element)
  })

  it("続けて測っても複製が増えない", () => {
    const element = document.createElement("textarea")
    document.body.appendChild(element)

    measureTextareaHeight(element)
    measureTextareaHeight(element)

    expect(document.querySelectorAll("textarea").length).toBe(1)
    document.body.removeChild(element)
  })
})
