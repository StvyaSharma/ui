// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { createToaster } from "../src/components/toast/toaster"
import { attrs, bind, present } from "../src/foundation/kernel/part"
import { createOverlays } from "../src/page/overlays/overlays"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
Element.prototype.getAnimations ??= () => []

let cleanups: (() => void)[] = []
beforeEach(() =>
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] })
)
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
  vi.useRealTimers()
})

function mountRegion() {
  const toaster = createToaster({ overlays: createOverlays() })
  const region = toastRegion({ id: "r", toaster })
  cleanups.push(region.api.internal.connect(), () => region.destroy())
  // A toast with a bar whose CSS animation and transition are 1.5s in.
  const show = (id: string) => {
    const root = document.body.appendChild(document.createElement("li"))
    const bar = root.appendChild(document.createElement("div"))
    const animation = { animationName: "toast-progress", currentTime: 1500 }
    const transition = { transitionProperty: "opacity", currentTime: 1500 }
    bar.getAnimations = () => [animation, transition] as unknown as Animation[]
    const progress = region.part("progress", { id })
    cleanups.push(bind(region.part("root", { id }), root), bind(progress, bar))
    return { progress, animation, transition }
  }
  return { toaster, region, show }
}

test("a toast's progress shows only while a timer runs it out", () => {
  const { toaster, show } = mountRegion()
  const timed = show(toaster("Saved", { duration: 4000 }))
  const kept = show(toaster("Session", { duration: Infinity }))
  expect(present(timed.progress)).toBe(true)
  expect(present(kept.progress)).toBe(false)
  expect(attrs(timed.progress)["aria-hidden"]).toBe("true")
})

test("a toast's progress is paused with its timer", () => {
  const { toaster, region, show } = mountRegion()
  const { progress } = show(toaster("Saved", { duration: 4000 }))
  expect(attrs(progress)["data-paused"]).toBeUndefined()
  region.api.pause("reading")
  expect(attrs(progress)["data-paused"]).toBe("")
  region.api.resume("reading")
  expect(attrs(progress)["data-paused"]).toBeUndefined()
})

test("an update takes the progress back to its start, and leaves a transition alone", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Saving", { duration: 4000 })
  const { animation, transition } = show(id)
  vi.advanceTimersByTime(1500)
  toaster.update(id, { title: "Saved" })
  expect(animation.currentTime).toBe(0)
  expect(transition.currentTime).toBe(1500)
})

test("a timeout that onDismiss cancels takes the progress back to its start", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Uploading", {
    duration: 4000,
    onDismiss: (details) => details.cancel(),
  })
  const { animation } = show(id)
  vi.advanceTimersByTime(4000)
  expect(animation.currentTime).toBe(0)
})

test("a pause leaves the progress where it is", () => {
  const { toaster, region, show } = mountRegion()
  const { animation } = show(toaster("Saved", { duration: 4000 }))
  vi.advanceTimersByTime(1500)
  region.api.pause("reading")
  region.api.resume("reading")
  expect(animation.currentTime).toBe(1500)
})
