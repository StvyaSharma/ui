// @vitest-environment jsdom
import { expect, test } from "vitest"
import { drawer } from "../src/components/drawer/drawer"
import { bind } from "../src/foundation/kernel/part"

Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

test("a drawer open from the start closes on Escape before its sheet code arrives", () => {
  const instance = drawer({ id: "d", defaultOpen: true })
  const host = document.body.appendChild(document.createElement("div"))
  const el = host.appendChild(document.createElement("div"))
  const input = el.appendChild(document.createElement("input"))
  const unbind = bind(instance.part("content"), el)
  input.focus()
  input.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  expect(instance.get().open).toBe(false)
  unbind()
  instance.destroy()
  host.remove()
})
