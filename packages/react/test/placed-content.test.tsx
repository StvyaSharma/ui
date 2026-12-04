// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Select, SelectContent, SelectTrigger } from "../src/select"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}

const items = ["Apple", "Banana"]
const Styled = () => <SelectContent className="styled" />
const view = (styled = true) => (
  <Select items={items} defaultOpen>
    <SelectTrigger />
    {styled && <Styled />}
  </Select>
)
const contents = () => [
  ...document.querySelectorAll('[data-slot="select-content"]'),
]

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  document.body.replaceChildren()
})

const host = () => document.body.appendChild(document.createElement("div"))

test.each([false, true])(
  "content inside a component of the app's own is the only one from the first render, strict mode %s",
  async (strict) => {
    const seen: number[] = []
    const observer = new MutationObserver(() => seen.push(contents().length))
    observer.observe(document.body, { childList: true, subtree: true })
    root = createRoot(host())
    await React.act(async () =>
      root!.render(
        strict ? <React.StrictMode>{view()}</React.StrictMode> : view()
      )
    )
    observer.disconnect()
    expect(contents()).toHaveLength(1)
    expect(contents()[0]!.classList.contains("styled")).toBe(true)
    expect(Math.max(0, ...seen)).toBeLessThanOrEqual(1)
  }
)

test("the root renders its own content once the app's leaves, and drops it when it's back", async () => {
  root = createRoot(host())
  await React.act(async () => root!.render(view()))
  await React.act(async () => root!.render(view(false)))
  expect(contents()).toHaveLength(1)
  expect(contents()[0]!.classList.contains("styled")).toBe(false)
  await React.act(async () => root!.render(view()))
  expect(contents()).toHaveLength(1)
  expect(contents()[0]!.classList.contains("styled")).toBe(true)
})
