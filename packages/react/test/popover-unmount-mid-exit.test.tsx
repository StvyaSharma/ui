// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const noAnimations = () => []
Element.prototype.getAnimations = noAnimations
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

afterEach(async () => {
  Element.prototype.getAnimations = noAnimations
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const settle = () =>
  React.act(() => new Promise((resolve) => setTimeout(resolve, 20)))

test("a popover removed while it animates out ends its exit at once", async () => {
  const completed: boolean[] = []
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(
      <Popover
        defaultOpen
        onOpenChangeComplete={(open) => completed.push(open)}
      >
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <button>Inside</button>
        </PopoverContent>
      </Popover>
    )
  )
  await settle()
  Element.prototype.getAnimations = () =>
    [
      {
        finished: new Promise(() => {}),
        finish() {},
        cancel() {},
        effect: { getComputedTiming: () => ({ endTime: 300, localTime: 0 }) },
      },
    ] as unknown as Animation[]
  const inside = [...document.querySelectorAll("button")].find(
    (button) => button.textContent === "Inside"
  )!
  inside.focus()
  await React.act(async () => {
    inside.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    )
  })
  expect(completed).not.toContain(false)
  await React.act(async () => root!.unmount())
  root = undefined
  expect(completed).toContain(false)
  const { requestAnimationFrame } = globalThis
  Reflect.deleteProperty(globalThis, "requestAnimationFrame")
  try {
    await new Promise((resolve) => setTimeout(resolve, 500))
  } finally {
    globalThis.requestAnimationFrame = requestAnimationFrame
  }
})
