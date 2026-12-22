// @vitest-environment jsdom
// A menu item's key is the id its framework made, like Vue's `v-3`, even when
// it has a value. An agent reads its value, or its label when it has none.
import { afterEach, expect, test } from "vitest"
import { menu } from "../src/components/menu/menu"
import { createAgent } from "../src/page/agent/agent"
import { bind } from "../src/foundation/kernel/part"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
})

test("a menu's items read their value, or their label, never a made id", async () => {
  const agent = createAgent()
  const instance = menu({ id: "file", defaultOpen: true })
  const place = (
    tag: string,
    part: Parameters<typeof bind>[0],
    parent: HTMLElement = document.body
  ) => {
    const el = parent.appendChild(document.createElement(tag))
    cleanups.push(bind(part, el))
    return el
  }
  place("button", instance.part("trigger")).textContent = "File"
  const content = place("div", instance.part("content"))
  place("div", instance.part("item", { id: "v-3" }), content).textContent =
    "New file"
  place(
    "div",
    instance.part("item", { id: "v-4", value: "share" }),
    content
  ).textContent = "Share"
  cleanups.push(() => instance.destroy())
  await new Promise((resolve) => setTimeout(resolve))
  const [found] = (await agent.query({ within: "File" })) as {
    items?: { value: string; label: string }[]
  }[]
  expect(found.items).toEqual([
    { value: "New file", label: "New file" },
    { value: "share", label: "Share" },
  ])
})
