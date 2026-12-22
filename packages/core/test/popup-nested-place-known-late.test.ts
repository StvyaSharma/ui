// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { createStore } from "../src/foundation/kernel/store"
import { renderedAt } from "../src/foundation/platform/platform"
import { createPopupLayer, modalTriple } from "../src/foundation/popups/popup"

Element.prototype.getAnimations ??= () => []

const { showPopover, hidePopover } = HTMLElement.prototype
let shown: HTMLElement[] = []
let unbinds: (() => void)[] = []

afterEach(() => {
  unbinds.forEach((unbind) => unbind())
  unbinds = []
  shown = []
  HTMLElement.prototype.showPopover = showPopover
  HTMLElement.prototype.hidePopover = hidePopover
  document.body.replaceChildren()
})

function bindOpen(el: HTMLElement, host?: HTMLElement) {
  const store = createStore({ open: true, mounted: true }, [])
  const popup = createPopupLayer({
    preset: "popover",
    store,
    trigger: () => undefined,
    close: () => store.set({ open: false }),
    modal: () => modalTriple(false),
  })
  unbinds.push(popup.bind(el, host ? { host: () => host } : {}))
}

// React gives a drawer's content its ref before the viewport around it, and
// the viewport is where a popup rendered inside it into a container sits.
test("a popup inside one, rendered into a container, shows above it when where it sits is known only after the outer one binds", async () => {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    shown.push(this)
  }
  HTMLElement.prototype.hidePopover = function () {}
  const viewport = document.body.appendChild(document.createElement("div"))
  const content = viewport.appendChild(document.createElement("div"))
  const inner = document.body.appendChild(document.createElement("div"))
  let place: HTMLElement | undefined
  renderedAt(inner, () => place)
  bindOpen(inner)
  bindOpen(content, viewport)
  place = viewport
  await new Promise((done) => setTimeout(done))
  expect(shown.at(-1)).toBe(inner)
})
