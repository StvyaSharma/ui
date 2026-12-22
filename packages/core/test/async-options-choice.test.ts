import { expect, test, vi } from "vitest"
import { createAsyncOptions } from "../src/foundation/lists/async-options"

test("a chosen label loads the full list instead of searching for it", async () => {
  vi.useFakeTimers()
  const asked: string[] = []
  const options = createAsyncOptions(
    (query: string) => {
      asked.push(query)
      return Promise.resolve([query])
    },
    { debounce: 0 }
  )
  options.setQuery("Ro", { reason: "input-change" })
  await vi.advanceTimersByTimeAsync(10)
  options.setQuery("Rome", { reason: "item-press" })
  await vi.advanceTimersByTimeAsync(10)
  options.setQuery("Mi", { reason: "imperative" })
  await vi.advanceTimersByTimeAsync(10)
  expect(asked).toEqual(["Ro", "", "Mi"])
  vi.useRealTimers()
})
