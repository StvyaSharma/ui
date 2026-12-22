// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { accordion } from "../src/components/accordion/accordion"
import { bind } from "../src/foundation/kernel/part"
import { createAgent } from "../src/page/agent/agent"

let cleanups: (() => void)[] = []

afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

function mountQuestions() {
  const faq = accordion({ id: "faq" })
  const root = document.body.appendChild(document.createElement("div"))
  root.setAttribute("aria-label", "Questions")
  for (const [value, text] of [
    ["retry", "When does it retry?"],
    ["refund", "Can I get a refund?"],
  ]) {
    const item = root.appendChild(document.createElement("div"))
    const header = item.appendChild(document.createElement("h3"))
    const trigger = header.appendChild(document.createElement("button"))
    trigger.textContent = text
    cleanups.push(
      bind(faq.part("item", { value }), item),
      bind(faq.part("header", { value }), header),
      bind(faq.part("trigger", { value }), trigger)
    )
  }
  cleanups.push(bind(faq.part("root"), root), () => faq.destroy())
  return faq
}

test("a step on an accordion opens a section by the label the snapshot lists", async () => {
  const faq = mountQuestions()
  const agent = createAgent()
  const [entry] = agent.snapshot()
  expect(entry.items).toContainEqual({
    value: "retry",
    label: "When does it retry?",
  })
  const outcome = await agent.act({
    steps: [{ ref: entry.ref, action: "open", args: ["When does it retry?"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(faq.get().value).toEqual(["retry"])
})

test("an accordion's missing section names its sections by their labels", async () => {
  mountQuestions()
  const agent = createAgent()
  const [entry] = agent.snapshot()
  const outcome = await agent.act({
    steps: [{ ref: entry.ref, action: "open", args: ["Shipping"] }],
  })
  expect(outcome.error?.message).toMatch(
    /Its items: When does it retry\?, Can I get a refund\?/
  )
})
