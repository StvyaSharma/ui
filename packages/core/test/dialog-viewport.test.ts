// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { dialog } from "../src/components/dialog/dialog"
import { attrs, present } from "../src/foundation/kernel/part"
import { mount } from "../src/testing/mount"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

const placed = (instance: ReturnType<typeof dialog>, keepMounted = false) =>
  instance.part("viewport", { placed: true, keepMounted })

test("a viewport the app placed renders with the dialog, and the content's own only for a sheet", () => {
  const closed = dialog({ id: "d" })
  expect(present(placed(closed))).toBe(false)
  expect(present(placed(closed, true))).toBe(true)
  const open = dialog({ id: "d", defaultOpen: true })
  expect(present(placed(open))).toBe(true)
  expect(present(open.part("viewport", {}))).toBe(false)
})

test("a placed viewport says whether the dialog is open and how it presents, and hides while it's closed", () => {
  expect(attrs(placed(dialog({ id: "d", defaultOpen: true })))).toMatchObject({
    "data-slot": "dialog-viewport",
    "data-open": "",
    "data-presentation": "dialog",
  })
  expect(attrs(placed(dialog({ id: "d" }), true))).toMatchObject({
    hidden: "",
    "data-closed": "",
  })
})

function open(markup: string) {
  const root = mount(dialog, { defaultOpen: true }, markup)
  unmounts.push(root.unmount)
  const slot = (name: string) =>
    document.querySelector<HTMLElement>(`[data-slot="dialog-${name}"]`)!
  return { viewport: slot("viewport"), content: slot("content") }
}

test("a placed viewport goes into the top layer in the content's place", () => {
  const { viewport, content } = open(
    `<div><trigger>Open</trigger><viewport placed><content><button>Inside</button></content></viewport></div>`
  )
  expect(viewport.getAttribute("popover")).toBe("manual")
  expect(content.hasAttribute("popover")).toBe(false)
})

test("an element between the viewport and the content changes nothing", () => {
  const { viewport, content } = open(
    `<div><trigger>Open</trigger><viewport placed><div><content><button>Inside</button></content></div></viewport></div>`
  )
  expect(viewport.getAttribute("popover")).toBe("manual")
  expect(content.hasAttribute("popover")).toBe(false)
})

test("a dialog that renders no viewport never takes one it sits in, like another dialog's", () => {
  const { viewport, content } = open(
    `<div><trigger>Open</trigger><div data-slot="dialog-viewport"><content><button>Inside</button></content></div></div>`
  )
  expect(viewport.hasAttribute("popover")).toBe(false)
  expect(content.getAttribute("popover")).toBe("manual")
})

test("content with no viewport around it goes into the top layer itself", () => {
  const { content } = open(
    `<div><trigger>Open</trigger><content><button>Inside</button></content></div>`
  )
  expect(content.getAttribute("popover")).toBe("manual")
})
