// @vitest-environment jsdom
import { button } from "@ui-sdk/core/button"
import { tabs } from "@ui-sdk/core/tabs"
import { afterEach, expect, test } from "vitest"
import { defineButtonElements } from "../src/button"
import { providePartAttributes } from "../src/index"
import { defineTabsElements } from "../src/tabs"

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

const markup = (id: string, inside = "Panel") => `
  <ui-tabs id="${id}" default-value="one">
    <ui-tabs-list>
      <ui-tabs-tab value="one"><button class="mine">One</button></ui-tabs-tab>
    </ui-tabs-list>
    <ui-tabs-panel value="one">${inside}</ui-tabs-panel>
  </ui-tabs>`

afterEach(() => document.body.replaceChildren())

const part = (id: string, slot: string) =>
  document.querySelector(
    `#${id}[data-slot="${slot}"], #${id} [data-slot="${slot}"]`
  )!

test("every part of the primitive inside the element gets the attributes of its slot, the root too", async () => {
  defineTabsElements()
  document.body.innerHTML = `<main>${markup("a")}</main>`
  providePartAttributes(document.querySelector("main")!, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect(part("a", "tabs").className).toBe("tabs")
  expect(part("a", "tabs-list").className).toBe("tabs-list")
  expect(part("a", "tabs-panel").className).toBe("tabs-panel")
})

test("its classes join the ones the author wrote on the element", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect([...part("a", "tabs-tab").classList].sort()).toEqual([
    "mine",
    "tabs-tab",
  ])
})

test("the parts of another primitive are left alone, and the nearest element wins", async () => {
  defineTabsElements()
  defineButtonElements()
  document.body.innerHTML = `
    ${markup("a", "<ui-button><button>Save</button></ui-button>")}
    <section>${markup("b")}</section>`
  providePartAttributes(document.body, tabs, () => ({ class: "outer" }))
  providePartAttributes(document.querySelector("section")!, tabs, () => ({
    class: "inner",
  }))
  await wait()
  expect(part("a", "tabs-list").className).toBe("outer")
  expect(part("b", "tabs-list").className).toBe("inner")
  expect(document.querySelector("ui-button button")!.className).toBe("")
  providePartAttributes(document.body, button, () => ({ class: "themed" }))
  await wait()
  expect(document.querySelector("ui-button button")!.className).toBe("themed")
})

test("parts already on the page take the attributes, and a second call replaces them", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  await wait()
  providePartAttributes(document.body, tabs, () => ({
    class: "first",
    "data-size": "sm",
  }))
  await wait()
  const list = part("a", "tabs-list")
  expect(list.className).toBe("first")
  expect(list.getAttribute("data-size")).toBe("sm")
  providePartAttributes(document.body, tabs, () => ({ class: "second" }))
  await wait()
  expect(list.className).toBe("second")
  expect(list.hasAttribute("data-size")).toBe(false)
})
