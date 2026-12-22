// @vitest-environment jsdom
// A virtualizer scrolls to `details.index`, which counts the data's rows. A
// select-all or create option pinned around them has no row of its own.
import { afterEach, expect, test } from "vitest"
import { combobox } from "../src/components/combobox/combobox"
import { CREATE } from "../src/components/combobox/combobox-api"
import {
  comboboxCreate,
  comboboxSelectAll,
} from "../src/components/combobox/combobox-parts"
import { bind } from "../src/foundation/kernel/part"
import { selectAllKey } from "../src/foundation/lists/listbox-keys"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
})

const items = [
  { value: "backlog", label: "Backlog" },
  { value: "todo", label: "Todo" },
  { value: "done", label: "Done" },
]

// A list with an option pinned before the rows a virtualizer renders, bound
// the way an adapter binds it.
function mountList(pinned: "select-all" | "create") {
  const heard: [unknown, number][] = []
  const instance = combobox({
    id: "c",
    items,
    multiple: pinned === "select-all",
    onHighlight: (value, { index }) => heard.push([value, index]),
  })
  instance.use(pinned === "select-all" ? comboboxSelectAll : comboboxCreate)
  const place = (el: HTMLElement, part: Parameters<typeof bind>[0]) =>
    cleanups.push(bind(part, el))
  const input = document.body.appendChild(document.createElement("input"))
  place(input, instance.part("input"))
  const option = document.body.appendChild(document.createElement("div"))
  place(
    option,
    pinned === "select-all"
      ? instance.part("select-all", { id: selectAllKey() })
      : instance.part("create", { onCreate: () => {} })
  )
  const list = document.body.appendChild(document.createElement("div"))
  place(list, instance.part("list"))
  for (const item of items) {
    const el = list.appendChild(document.createElement("div"))
    el.textContent = item.label
    place(el, instance.part("item", { value: item.value }))
  }
  cleanups.push(() => instance.destroy())
  instance.api.open()
  return { instance, heard }
}

test("a select-all option before the rows doesn't move a row's index", () => {
  const { instance, heard } = mountList("select-all")
  instance.api.highlight("done")
  expect(heard.at(-1)).toEqual(["done", 2])
  instance.api.internal.listbox.highlight(selectAllKey())
  expect(heard.at(-1)?.[1]).toBe(-1)
})

test("a create option before the rows doesn't move a row's index", () => {
  const { instance, heard } = mountList("create")
  instance.api.setQuery("o")
  instance.api.highlight("todo")
  expect(heard.at(-1)).toEqual(["todo", 1])
  instance.api.internal.listbox.highlight(CREATE)
  expect(heard.at(-1)?.[1]).toBe(-1)
})
