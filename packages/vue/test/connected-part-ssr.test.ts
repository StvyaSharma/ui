// @vitest-environment node
import { renderToString } from "@vue/server-renderer"
import { expect, test } from "vitest"
import { createSSRApp, defineComponent, h, withAsyncContext } from "vue"
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/tooltip"

const hops = (n: number) => {
  let promise = Promise.resolve()
  for (let i = 0; i < n; i++) {
    promise = promise.then(() => {})
  }
  return promise
}

// An async setup leaves its instance current for a microtask after it resumes,
// so a sibling that renders in that window sees it from `getCurrentInstance`.
const AsyncSetup = (depth: number) =>
  defineComponent({
    async setup() {
      let [task, restore] = withAsyncContext(() => hops(depth))
      await task
      restore()
      return () => h("p", "Async")
    },
  })

const Trigger = defineComponent({
  async setup() {
    await Promise.resolve()
    return () =>
      h(Tooltip, null, () => [
        h(TooltipTrigger, { class: "trigger" }, () => "Save"),
        h(TooltipContent, null, () => "Saves the file"),
      ])
  },
})

test("a trigger inside its tooltip renders its own attrs and slot next to an async setup", async () => {
  for (let depth = 0; depth < 12; depth++) {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h("div", [h(AsyncSetup(depth), { class: "async" }), h(Trigger)]),
      })
    )
    expect(html, `depth ${depth}`).toMatch(
      /<button[^>]*class="trigger"[^>]*>Save<\/button>/
    )
    expect(html, `depth ${depth}`).not.toMatch(/<button[^>]*class="async"/)
  }
})
