import { expect, test } from "vitest"
import { slider as createSlider } from "../src/components/slider/slider"

test("commits the value a listener rounded an adjustment to", () => {
  const committed: unknown[] = []
  const slider = createSlider({
    id: "volume",
    defaultValue: 20,
    onValueChange: (value) => {
      if (value === 37) {
        slider.api.setValue(40)
      }
    },
    onValueCommit: (value) => {
      committed.push(value)
    },
  })
  slider.api.internal.adjust(0, 37, new Event("input"))
  expect([slider.get().value, committed]).toEqual([40, [40]])
})

test("commits an adjustment a controlled slider hasn't been given yet", () => {
  const committed: unknown[] = []
  const slider = createSlider({
    id: "volume",
    value: 20,
    onValueCommit: (value) => {
      committed.push(value)
    },
  })
  slider.api.internal.adjust(0, 37, new Event("input"))
  expect(committed).toEqual([37])
})
