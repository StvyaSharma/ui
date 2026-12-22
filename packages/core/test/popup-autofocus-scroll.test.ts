// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { createStore } from "../src/foundation/kernel/store"
import { createPopupLayer, modalTriple } from "../src/foundation/popups/popup"

Element.prototype.getAnimations ??= () => []
Element.prototype.scrollTo ??= () => {}

let unbind: (() => void) | undefined

afterEach(() => {
  unbind?.()
  unbind = undefined
  document.body.replaceChildren()
})

function scrollBox(start: number) {
  let top = start
  const box = document.body.appendChild(document.createElement("div"))
  Object.defineProperty(box, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = value
    },
  })
  box.scrollTo = ((options: ScrollToOptions) => {
    top = options.top ?? top
  }) as typeof box.scrollTo
  return box
}

test("a field that focuses as the content mounts keeps the box around the opener scrolled where it was, when the trigger is inside the content", () => {
  const box = scrollBox(40)
  const opener = box.appendChild(document.createElement("button"))
  const store = createStore({ open: false, mounted: false }, [])
  const popup = createPopupLayer({
    preset: "combobox",
    store,
    trigger: () => undefined,
    close: () => store.set({ open: false }),
    modal: () => modalTriple(false),
  })
  opener.focus()
  store.set({ open: true, mounted: true })
  const el = document.body.appendChild(document.createElement("div"))
  const field = el.appendChild(document.createElement("input"))
  field.focus()
  box.scrollTop = 0
  unbind = popup.bind(el)
  expect(box.scrollTop).toBe(40)
})
