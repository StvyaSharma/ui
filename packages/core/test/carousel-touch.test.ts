// @vitest-environment jsdom
// A finger that lands on a moving carousel stops it, and the browser can
// report the end of that scroll while the finger is still down.
import { afterEach, expect, test, vi } from "vitest"
import { createCarouselMotion } from "../src/components/carousel/carousel-motion"
import { sheetPhysics } from "../src/foundation/motion/physics"

Object.defineProperty(HTMLElement.prototype, "onscrollend", {
  value: null,
  configurable: true,
})

let destroy: (() => void) | undefined
afterEach(() => {
  destroy?.()
  document.body.replaceChildren()
  vi.useRealTimers()
})

function setup() {
  vi.useFakeTimers()
  const viewport = document.createElement("div")
  document.body.append(viewport)
  const rests: number[] = []
  const none = () => {}
  const motion = createCarouselMotion({
    viewport,
    content: () => undefined,
    axis: () => ({ vertical: false, rtl: false }),
    positions: () => [0, 500, 1000],
    maxScroll: () => 1000,
    viewportSize: () => 500,
    physics: () => sheetPhysics.ios,
    canDrag: () => true,
    dragFree: () => false,
    reducedMotion: () => false,
    setSnapping: none,
    onRelease: none,
    onScrollRest: (position) => rests.push(position),
    onDragChange: none,
    onSettle: none,
    onScroll: none,
  })
  destroy = motion.destroy
  return { viewport, rests }
}

function scrollEndsUnderFinger(viewport: HTMLElement) {
  viewport.dispatchEvent(new Event("touchstart"))
  viewport.scrollLeft = 300
  viewport.dispatchEvent(new Event("scroll"))
  viewport.dispatchEvent(new Event("scrollend"))
  viewport.dispatchEvent(new Event("touchend"))
}

test("a flick from a finger that caught the scroll rests where its fling ends", () => {
  const { viewport, rests } = setup()
  scrollEndsUnderFinger(viewport)
  expect(rests).toEqual([])
  vi.advanceTimersByTime(50)
  viewport.scrollLeft = 400
  viewport.dispatchEvent(new Event("scroll"))
  vi.advanceTimersByTime(200)
  expect(rests).toEqual([])
  viewport.scrollLeft = 500
  viewport.dispatchEvent(new Event("scrollend"))
  expect(rests).toEqual([500])
})

test("a scroll that ended under the finger rests soon after the lift when nothing moves", () => {
  const { viewport, rests } = setup()
  scrollEndsUnderFinger(viewport)
  expect(rests).toEqual([])
  vi.advanceTimersByTime(120)
  expect(rests).toEqual([300])
})
