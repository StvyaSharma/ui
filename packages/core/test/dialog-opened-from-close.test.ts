// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { dialog } from "../src/components/dialog/dialog"
import { ref } from "../src/foundation/kernel/part"

Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

afterEach(() => document.body.replaceChildren())

const tick = () => new Promise((done) => setTimeout(done))

function controlled(
  id: string,
  onOpenChangeComplete?: (open: boolean) => void
) {
  let options = { id, open: false, onOpenChangeComplete }
  const instance = dialog(options)
  instance.follow(() => options)
  const el = document.body.appendChild(document.createElement("div"))
  el.append(document.createElement("button"))
  ref(instance.part("content"), { by: "framework", attaches: "all" })(el)
  return (open: boolean) => {
    options = { ...options, open }
    instance.setOptions(options)
  }
}

test("a dialog opened as another finishes closing returns focus where that one would", async () => {
  const opener = document.body.appendChild(document.createElement("button"))
  const handB = controlled("b")
  const handA = controlled("a", (open) => {
    if (!open) {
      // The closed content leaves the page as the next one opens.
      ;(document.activeElement as HTMLElement | null)?.blur()
      handB(true)
    }
  })
  opener.focus()
  handA(true)
  await tick()
  handA(false)
  await tick()
  handB(false)
  await tick()
  expect(document.activeElement).toBe(opener)
})
