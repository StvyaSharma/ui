// @vitest-environment jsdom
import { expect, test } from "vitest"
import { applyAttrs, applyGiven } from "../src/foundation/kernel/live"

function element(html: string) {
  const host = document.createElement("div")
  host.innerHTML = html
  return host.firstElementChild as HTMLElement
}

test("given classes join the author's, and leave with the next call", () => {
  const el = element(`<button class="mine">Save</button>`)
  applyGiven(el, { class: ["tab", ["active", false, undefined]] }, "given")
  expect([...el.classList]).toEqual(["mine", "tab", "active"])
  applyGiven(el, { class: "tab wide" }, "given")
  expect([...el.classList]).toEqual(["mine", "tab", "wide"])
  applyGiven(el, {}, "given")
  expect(el.className).toBe("mine")
})

test("given attributes sit beside the part's own, each on its channel", () => {
  const el = element(`<div data-author="yes"></div>`)
  applyAttrs(el, { role: "tablist", "data-slot": "tabs-list" }, "render")
  applyGiven(
    el,
    { "data-size": "sm", inert: true, "data-count": 3, hidden: false },
    "given"
  )
  expect(el.getAttribute("data-size")).toBe("sm")
  expect(el.getAttribute("inert")).toBe("")
  expect(el.getAttribute("data-count")).toBe("3")
  expect(el.hasAttribute("hidden")).toBe(false)
  applyGiven(el, {}, "given")
  expect(el.hasAttribute("data-size")).toBe(false)
  expect(el.getAttribute("role")).toBe("tablist")
  expect(el.getAttribute("data-author")).toBe("yes")
})

test("a given style joins the author's, declaration by declaration", () => {
  const el = element(`<div style="color: red"></div>`)
  applyGiven(el, { style: "--gap:4px" }, "given")
  expect(el.style.color).toBe("red")
  expect(el.style.getPropertyValue("--gap")).toBe("4px")
})
