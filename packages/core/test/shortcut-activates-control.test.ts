// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createShortcuts } from "../src/foundation/shortcuts/create-shortcuts"

const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

const control = (html: string) => {
  document.body.innerHTML = html
  return document.body.firstElementChild!
}

afterEach(() => {
  document.body.replaceChildren()
})

test("Enter and Space on a button stay with the button", () => {
  const set = createShortcuts()
  const enter = vi.fn()
  const space = vi.fn()
  set.register("enter", enter)
  set.register("space", space)
  const button = control(`<button type="button">Save</button>`)
  expect(press(button, "Enter")).toBe(false)
  expect(press(button, " ")).toBe(false)
  expect(enter).not.toHaveBeenCalled()
  expect(space).not.toHaveBeenCalled()
  set.destroy()
})

test("Enter on a link and Space on a checkbox stay with them, other keys don't", () => {
  const set = createShortcuts()
  const enter = vi.fn()
  const space = vi.fn()
  set.register("enter", enter)
  set.register("space", space)
  const link = control(`<a href="#next">Next</a>`)
  expect(press(link, "Enter")).toBe(false)
  expect(press(link, " ")).toBe(true)
  const checkbox = control(`<input type="checkbox" />`)
  expect(press(checkbox, " ")).toBe(false)
  expect(press(checkbox, "Enter")).toBe(true)
  expect(enter).toHaveBeenCalledTimes(1)
  expect(space).toHaveBeenCalledTimes(1)
  set.destroy()
})

test("a shortcut with Command or Control still runs from a button", () => {
  const set = createShortcuts()
  const send = vi.fn()
  set.register("ctrl+enter", send)
  const button = control(`<button type="button">Save</button>`)
  expect(press(button, "Enter", { ctrlKey: true })).toBe(true)
  expect(send).toHaveBeenCalledTimes(1)
  set.destroy()
})

test("Enter on the page runs its shortcut", () => {
  const set = createShortcuts()
  const enter = vi.fn()
  set.register("enter", enter)
  expect(press(document.body, "Enter")).toBe(true)
  expect(enter).toHaveBeenCalledTimes(1)
  set.destroy()
})
