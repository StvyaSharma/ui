// @vitest-environment jsdom
import { expect, test } from "vitest"
import {
  isFocusFromKeyboard,
  trackInput,
} from "../src/foundation/kernel/modality"

test("keys in a document after the first count once a part there tracks input", () => {
  document.dispatchEvent(new Event("pointerdown"))
  expect(isFocusFromKeyboard()).toBe(false)
  const other = document.implementation.createHTMLDocument()
  const trigger = other.body.appendChild(other.createElement("button"))
  trackInput(trigger)
  other.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }))
  expect(isFocusFromKeyboard()).toBe(true)
  other.dispatchEvent(new Event("pointerdown"))
  expect(isFocusFromKeyboard()).toBe(false)
})
