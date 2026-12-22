// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { command } from "../src/components/command/command"

const said = () =>
  document.querySelector("[data-ui-sdk-announcer]")?.textContent ?? ""

const palette = () =>
  command({
    id: "palette",
    items: [
      { value: "new-file", label: "New file" },
      { value: "new-folder", label: "New folder" },
    ],
  })

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

test("a Command that stays says how many results the search found", () => {
  const instance = palette()
  instance.api.setQuery("f")
  vi.advanceTimersByTime(1000)
  expect(said()).toMatch(/2 results/)
  instance.destroy()
})

test("a Command destroyed while typing pauses says nothing", () => {
  const instance = palette()
  instance.api.setQuery("f")
  vi.advanceTimersByTime(50)
  instance.destroy()
  vi.advanceTimersByTime(1000)
  expect(said()).toBe("")
})
