import { fireEvent, type screen } from "@testing-library/react-native"
import { Component } from "react"

type Element = ReturnType<typeof screen.getByTestId>
type Box = { x: number; y: number; width: number; height: number }

const touch = (x: number, y: number, identifier = 0) => ({
  pageX: x,
  pageY: y,
  identifier,
  timestamp: 0,
})

/** A responder event with these fingers down. */
function touchEvent(points: { x: number; y: number }[]) {
  const touches = points.map(({ x, y }, index) => touch(x, y, index))
  const [first = touch(0, 0)] = touches
  return {
    nativeEvent: { ...first, touches, changedTouches: touches },
  }
}

/** Presses at the first point, moves through the rest and lifts. */
async function drag(el: Element, ...points: [number, number][]) {
  const events = points.map(([x, y]) => touchEvent([{ x, y }]))
  await fireEvent(el, "responderGrant", events[0])
  for (const event of events.slice(1)) {
    await fireEvent(el, "responderMove", event)
  }
  await fireEvent(el, "responderRelease", events.at(-1))
}

/** Gives elements a place, by test ID, since a test lays nothing out. */
function placeElements(boxes: Record<string, Box>) {
  Object.assign(Component.prototype, {
    clientLeft: 0,
    clientTop: 0,
    getBoundingClientRect(this: Component<{ testID?: string }>) {
      const box = boxes[this.props.testID ?? ""]
      const { x, y, width, height } = box ?? { x: 0, y: 0, width: 0, height: 0 }
      return {
        ...{ x, y, width, height, left: x, top: y },
        right: x + width,
        bottom: y + height,
      }
    },
  })
}

export { drag, placeElements, touchEvent }
