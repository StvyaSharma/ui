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

test("a class or an attribute the author wrote too stays theirs once it's no longer given", () => {
  const el = element(`<div class="mine" data-size="lg"></div>`)
  applyGiven(el, { class: "mine extra", "data-size": "sm" }, "given")
  expect([...el.classList]).toEqual(["mine", "extra"])
  expect(el.getAttribute("data-size")).toBe("sm")
  applyGiven(el, {}, "given")
  expect(el.className).toBe("mine")
  expect(el.getAttribute("data-size")).toBe("lg")
})

test("a given class written over comes back with the next call", () => {
  const el = element(`<button></button>`)
  applyGiven(el, { class: "tab" }, "given")
  el.className = "mine"
  applyGiven(el, { class: "tab" }, "given")
  expect([...el.classList]).toEqual(["mine", "tab"])
})

test("classes and styles can be objects", () => {
  const el = element(`<div></div>`)
  applyGiven(
    el,
    {
      class: { on: true, off: false },
      style: { marginTop: "4px", "--gap": 0 },
    },
    "given"
  )
  expect(el.className).toBe("on")
  expect(el.style.marginTop).toBe("4px")
  expect(el.style.getPropertyValue("--gap")).toBe("0")
})

test("nothing given, before or now, leaves the element untouched", () => {
  const el = element(`<div></div>`)
  applyGiven(el, {}, "given")
  applyAttrs(el, { role: "tablist" }, "render")
  expect(el.outerHTML).toBe(`<div role="tablist"></div>`)
})

test("an attribute the author wrote comes back after it was given more than once", () => {
  const el = element(`<div data-size="lg"></div>`)
  applyGiven(el, { "data-size": "sm" }, "given")
  applyGiven(el, { "data-size": "sm" }, "given")
  applyGiven(el, {}, "given")
  expect(el.getAttribute("data-size")).toBe("lg")
})

test("a declaration the author wrote comes back once it's no longer given", () => {
  const el = element(`<div style="color: blue"></div>`)
  applyGiven(el, { style: { color: "red", marginTop: "4px" } }, "given")
  applyGiven(el, { style: { color: "red" } }, "given")
  expect(el.style.color).toBe("red")
  expect(el.style.marginTop).toBe("")
  applyGiven(el, {}, "given")
  expect(el.style.color).toBe("blue")
})
