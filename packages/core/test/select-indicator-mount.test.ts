// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { select } from "../src/components/select/select"
import { selectItemIndicator } from "../src/components/select/select-parts"
import { bind } from "../src/foundation/kernel/part"

Element.prototype.getAnimations ??= () => []

afterEach(() => document.body.replaceChildren())

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
]

test("the check of an item selected from the start shows without animating in, and one chosen later animates in", () => {
  const instance = select({
    id: "fruit",
    items: fruits,
    defaultValue: "banana",
  })
  instance.use(selectItemIndicator)
  expect(instance.api.getValue()).toBe("banana")
  const first = document.body.appendChild(document.createElement("span"))
  const unbindFirst = bind(
    instance.part("item-indicator", { item: "banana" }),
    first
  )
  expect(first.hasAttribute("data-starting-style")).toBe(false)
  instance.api.setValue("apple")
  const next = document.body.appendChild(document.createElement("span"))
  const unbindNext = bind(
    instance.part("item-indicator", { item: "apple" }),
    next
  )
  expect(next.hasAttribute("data-starting-style")).toBe(true)
  unbindFirst()
  unbindNext()
  instance.destroy()
})
