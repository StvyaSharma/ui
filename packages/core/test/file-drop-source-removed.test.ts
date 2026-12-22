// @vitest-environment jsdom
import { expect, test } from "vitest"
import {
  carriesFiles,
  guardFileDrops,
} from "../src/components/file-input/file-drop"

const fileDrag = {
  dataTransfer: { types: ["Files"], items: [] },
} as unknown as DragEvent

const drag = (source: Element, type: "dragstart" | "dragend") =>
  source.dispatchEvent(new Event(type, { bubbles: true }))

test("a drag in the page isn't a file drag until it ends", () => {
  const release = guardFileDrops()
  const source = document.body.appendChild(document.createElement("div"))
  drag(source, "dragstart")
  expect(carriesFiles(fileDrag)).toBe(false)
  drag(source, "dragend")
  expect(carriesFiles(fileDrag)).toBe(true)
  source.remove()
  release()
})

test("a drag whose source left the page mid-drag still ends, so files drop again", () => {
  const release = guardFileDrops()
  const source = document.body.appendChild(document.createElement("div"))
  drag(source, "dragstart")
  source.remove()
  drag(source, "dragend")
  expect(carriesFiles(fileDrag)).toBe(true)
  release()
})
