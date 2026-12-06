import { describe, expect, test, vi } from "vitest"
import {
  createInteraction,
  createNativeRange,
  normalizeRange,
} from "../src/native"

describe("host-independent interactions", () => {
  test("preserves explicit null and false values", () => {
    expect(
      createInteraction<string | null>(
        { value: null, defaultValue: "default" },
        "fallback"
      ).getValue()
    ).toBeNull()
    expect(
      createInteraction({ value: false, defaultValue: true }, true).getValue()
    ).toBe(false)
  })

  test("notifies once for an uncontrolled change and ignores later defaults", () => {
    const interaction = createInteraction({ defaultValue: "a" }, "fallback")
    const listener = vi.fn()
    interaction.subscribe(listener)
    expect(interaction.change("b", { reason: "press" })).toBe(true)
    expect(interaction.change("b", { reason: "press" })).toBe(false)
    interaction.update({ defaultValue: "c" })
    expect(interaction.getValue()).toBe("b")
    expect(listener).toHaveBeenCalledTimes(1)
  })

  test("requests controlled changes without committing until the owner updates", () => {
    const onValueChange = vi.fn()
    const interaction = createInteraction(
      { value: "a", onValueChange },
      "fallback"
    )
    interaction.change("b", { reason: "press" })
    expect(onValueChange).toHaveBeenCalledWith(
      "b",
      expect.objectContaining({ reason: "press", source: "user" })
    )
    expect(interaction.getValue()).toBe("a")
    interaction.update({ value: "b", onValueChange })
    expect(interaction.getValue()).toBe("b")
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  test("cancellation prevents writes and notifications", () => {
    const interaction = createInteraction(
      { onValueChange: (_value: boolean, details) => details.cancel() },
      false
    )
    const listener = vi.fn()
    interaction.subscribe(listener)
    expect(interaction.change(true, { reason: "press" })).toBe(false)
    expect(interaction.getValue()).toBe(false)
    expect(listener).not.toHaveBeenCalled()
  })

  test.each([{ disabled: true }, { readOnly: true }])(
    "blocks edits while %j",
    (options) => {
      const onValueChange = vi.fn()
      const interaction = createInteraction<number>(
        { ...options, onValueChange },
        0
      )
      expect(
        interaction.change(1, { reason: "increment", source: "accessibility" })
      ).toBe(false)
      expect(onValueChange).not.toHaveBeenCalled()
    }
  )

  test("a nested change wins over the request that called it", () => {
    const interaction = createInteraction(
      {
        onValueChange(value: number) {
          if (value === 10) {
            interaction.change(5, { reason: "programmatic" })
          }
        },
      },
      0
    )
    interaction.change(10, { reason: "press" })
    expect(interaction.getValue()).toBe(5)
  })

  test("unsubscribing stops notifications", () => {
    const interaction = createInteraction<number>({}, 0)
    const listener = vi.fn()
    const unsubscribe = interaction.subscribe(listener)
    unsubscribe()
    interaction.change(1, { reason: "programmatic" })
    expect(listener).not.toHaveBeenCalled()
  })
})

describe("native ranges", () => {
  test("snaps decimal steps without drift and clamps at either bound", () => {
    const range = createNativeRange({
      min: 0,
      max: 1,
      step: 0.1,
      defaultValue: 0.2,
    })
    range.increment({ source: "accessibility" })
    expect(range.getValue()).toBe(0.3)
    range.setValue(9)
    expect(range.getValue()).toBe(1)
    expect(range.increment()).toBe(false)
    range.setValue(-1)
    expect(range.getValue()).toBe(0)
    expect(range.decrement()).toBe(false)
  })

  test.each([
    { min: 2, max: 1 },
    { step: 0 },
    { step: Infinity },
    { min: NaN },
  ])("rejects invalid bounds %j", (options) => {
    expect(() => normalizeRange(0, options)).toThrow(RangeError)
  })

  test("updates bounds without emitting user changes", () => {
    const onValueChange = vi.fn()
    const range = createNativeRange({ defaultValue: 80, onValueChange })
    range.update({ max: 50, onValueChange })
    expect(range.getValue()).toBe(50)
    expect(range.increment()).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
