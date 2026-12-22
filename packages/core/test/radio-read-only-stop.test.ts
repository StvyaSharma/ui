// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { radioGroup } from "../src/components/radio/radio"
import { attrs, bind } from "../src/foundation/kernel/part"
import type { Part } from "../src/foundation/kernel/primitive-types"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

test("a radio focused in a read-only group takes the tab stop until focus leaves", async () => {
  const instance = radioGroup({
    id: "plan",
    readOnly: true,
    defaultValue: "pro",
  })
  const group = document.body.appendChild(document.createElement("div"))
  const parts: Record<string, Part> = {}
  const radios = Object.fromEntries(
    ["free", "pro", "team"].map((value) => {
      const el = group.appendChild(document.createElement("button"))
      parts[value] = instance.part("root", { value })
      cleanups.push(bind(parts[value], el))
      return [value, el]
    })
  )
  const after = document.body.appendChild(document.createElement("button"))
  cleanups.push(bind(instance.part("group"), group), () => instance.destroy())
  await Promise.resolve()
  const stops = () =>
    Object.keys(parts).filter((value) => attrs(parts[value]).tabindex === "0")
  expect(stops()).toEqual(["pro"])
  radios.free.focus()
  await Promise.resolve()
  expect(instance.get().value).toBe("pro")
  expect(stops()).toEqual(["free"])
  after.focus()
  await Promise.resolve()
  expect(stops()).toEqual(["pro"])
})
