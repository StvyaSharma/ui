// @vitest-environment jsdom
import { expect, test } from "vitest"
import { createGridFocus } from "../src/index"

test("an arrow at the grid's edge is handled, and the active cell stays put", () => {
  let state = { active: { row: 0, col: 0 } }
  const context = {
    store: {
      get: () => state,
      set: (patch: Partial<typeof state>) => (state = { ...state, ...patch }),
    },
    options: () => ({}),
    parts: () => [],
  }
  const grid = createGridFocus(context as never, {
    key: "active",
    rows: () => 2,
    cols: () => 2,
  })
  const event = new KeyboardEvent("keydown", {
    key: "ArrowUp",
    cancelable: true,
  })
  expect(grid.keydown(event)).toBe(true)
  expect(event.defaultPrevented).toBe(true)
  expect(state.active).toEqual({ row: 0, col: 0 })
})
