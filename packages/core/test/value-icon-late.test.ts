// @vitest-environment jsdom
// A value icon copies the selected item's icon. An icon library can fill an
// icon in after it renders, like an SVG it loads, and the copy follows.
import { afterEach, expect, test } from "vitest"
import type { PrimitiveInstance } from "../src/foundation/kernel/primitive-types"
import { combobox } from "../src/components/combobox/combobox"
import { comboboxItemIcons } from "../src/components/combobox/combobox-parts"
import { select } from "../src/components/select/select"
import { selectItemIcons } from "../src/components/select/select-parts"
import { bind } from "../src/foundation/kernel/part"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
})

const settle = () => new Promise((resolve) => setTimeout(resolve))

const cases = [
  {
    name: "select",
    make: () => {
      const instance = select({ id: "s", defaultValue: "done" })
      instance.use(selectItemIcons)
      return instance
    },
  },
  {
    name: "combobox",
    make: () => {
      const instance = combobox({ id: "c", defaultValue: "done" })
      instance.use(comboboxItemIcons)
      return instance
    },
  },
] as const

test.each(cases)(
  "a $name's value icon shows what its item's icon renders later",
  async ({ make }) => {
    const instance = make() as PrimitiveInstance
    const place = (
      el: HTMLElement,
      part: Parameters<typeof bind>[0],
      parent: HTMLElement = document.body
    ) => {
      parent.append(el)
      cleanups.push(bind(part, el))
      return el
    }
    const list = place(document.createElement("div"), instance.part("list"))
    const option = place(
      document.createElement("div"),
      instance.part("item", { value: "done" }),
      list
    )
    option.append("Done")
    const icon = place(
      document.createElement("span"),
      instance.part("item-icon", { item: "done" }),
      option
    )
    const value = place(
      document.createElement("span"),
      instance.part("value-icon")
    )
    cleanups.push(() => instance.destroy())
    await settle()
    expect(value.innerHTML).toBe("")
    icon.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"></path></svg>'
    await settle()
    expect(value.innerHTML).toBe(icon.innerHTML)
    icon.querySelector("path")!.setAttribute("d", "M6 6l12 12")
    await settle()
    expect(value.innerHTML).toBe(icon.innerHTML)
  }
)

test.each(cases)(
  "a $name's value icon keeps its copy when the icon is emptied as its item leaves",
  async ({ make }) => {
    const instance = make() as PrimitiveInstance
    const place = (
      el: HTMLElement,
      part: Parameters<typeof bind>[0],
      parent: HTMLElement = document.body
    ) => {
      parent.append(el)
      const unbind = bind(part, el)
      cleanups.push(unbind)
      return { el, unbind }
    }
    const list = place(document.createElement("div"), instance.part("list"))
    const option = place(
      document.createElement("div"),
      instance.part("item", { value: "done" }),
      list.el
    )
    option.el.append("Done")
    const icon = place(
      document.createElement("span"),
      instance.part("item-icon", { item: "done" }),
      option.el
    )
    const svg =
      '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"></path></svg>'
    icon.el.innerHTML = svg
    const value = place(
      document.createElement("span"),
      instance.part("value-icon")
    )
    cleanups.push(() => instance.destroy())
    await settle()
    expect(value.el.innerHTML).toBe(svg)
    icon.unbind()
    cleanups = cleanups.filter((cleanup) => cleanup !== icon.unbind)
    icon.el.replaceChildren()
    icon.el.remove()
    await settle()
    expect(value.el.innerHTML).toBe(svg)
  }
)
