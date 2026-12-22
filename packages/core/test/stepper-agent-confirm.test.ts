// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { stepper } from "../src/components/stepper/stepper"
import { attrs, bind } from "../src/foundation/kernel/part"
import { createAgent } from "../src/page/agent/agent"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

// A stepper on its first step by default, which is marked.
function checkout(value?: string) {
  const onValueChange = vi.fn()
  const instance = stepper({ id: "checkout", value, onValueChange })
  const root = document.body.appendChild(document.createElement("div"))
  root.setAttribute("aria-label", "Checkout")
  cleanups.push(bind(instance.part("root"), root), () => instance.destroy())
  const unbinds = new Map<string, () => void>()
  for (const value of ["review", "ship", "pay"]) {
    const part = instance.part("item", { value })
    const el = root.appendChild(document.createElement("div"))
    const button = el.appendChild(document.createElement("button"))
    button.textContent = value
    if (value === "review") {
      el.setAttribute("data-agent-confirm", "Leaves the order review")
    }
    const trigger = instance.part("trigger", { value })
    for (const [target, from] of [
      [el, part],
      [button, trigger],
    ] as const) {
      for (const [name, attr] of Object.entries(attrs(from))) {
        if (attr !== undefined) {
          target.setAttribute(name, String(attr))
        }
      }
    }
    const unbind = [bind(part, el), bind(trigger, button)]
    unbinds.set(value, () => {
      unbind.forEach((fn) => fn())
      el.remove()
    })
    cleanups.push(() => unbind.forEach((fn) => fn()))
  }
  return {
    instance,
    onValueChange,
    remove: (value: string) => unbinds.get(value)?.(),
  }
}

test("leaving a marked first step that's current by default needs a person", async () => {
  const { instance, onValueChange } = checkout()
  const outcome = await createAgent().act({
    steps: [{ ref: "Checkout", action: "setValue", args: ["ship"] }],
  })
  expect(outcome.error?.message).toMatch(
    /^Needs a person: "Leaves the order review"/
  )
  expect(onValueChange).not.toHaveBeenCalled()
  expect(instance.get().value).toBeNull()
})

test("allow sees the marked first step a change leaves", async () => {
  const { onValueChange } = checkout()
  const allow = vi.fn(() => false)
  const outcome = await createAgent({ allow }).act({
    steps: [{ ref: "Checkout", action: "setValue", args: ["ship"] }],
  })
  expect(outcome.ok).toBe(false)
  expect(JSON.stringify(allow.mock.calls[0])).toContain(
    "Leaves the order review"
  )
  expect(onValueChange).not.toHaveBeenCalled()
})

test("leaving a marked step that stands in for a controlled one that left needs a person", async () => {
  const { instance, onValueChange, remove } = checkout("ship")
  remove("ship")
  await Promise.resolve()
  expect(instance.api.internal.current()).toBe("review")
  const outcome = await createAgent().act({
    steps: [{ ref: "Checkout", action: "setValue", args: ["pay"] }],
  })
  expect(outcome.error?.message).toMatch(
    /^Needs a person: "Leaves the order review"/
  )
  expect(onValueChange).not.toHaveBeenCalled()
})
