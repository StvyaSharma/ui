import { fireEvent, screen } from "@testing-library/react-native"
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
  type SliderProps,
} from "../src/slider"
import { drag, placeElements, render } from "./drag"

function Volume({
  thumbs = 1,
  ...props
}: SliderProps<any> & { thumbs?: number }) {
  return (
    <Slider {...props}>
      <SliderValue testID="value" />
      <SliderControl testID="control">
        <SliderTrack testID="track">
          <SliderIndicator testID="indicator" />
          {Array.from({ length: thumbs }, (_, index) => (
            <SliderThumb
              key={index}
              index={index}
              aria-label={`Volume ${index}`}
              testID={`thumb-${index}`}
            />
          ))}
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
}

const track = { x: 100, y: 0, width: 200, height: 4 }

test("a press moves the thumb, a drag follows and lifting commits", async () => {
  placeElements({ track, "thumb-0": { x: 90, y: -8, width: 20, height: 20 } })
  const onValueChange = jest.fn()
  const onValueCommit = jest.fn()
  await render(<Volume {...{ onValueChange, onValueCommit }} />)
  await drag(screen.getByTestId("control"), [200, 0], [240, 0], [400, 0])
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
    50, 70, 100,
  ])
  expect(onValueChange.mock.calls[0]![1]).toMatchObject({
    reason: "track-press",
    source: "touch",
  })
  expect(onValueChange.mock.calls[1]![1].reason).toBe("drag")
  expect(onValueCommit).toHaveBeenCalledTimes(1)
  expect(onValueCommit).toHaveBeenCalledWith(100, expect.anything())
  expect(screen.getByTestId("value")).toHaveTextContent("100")
  expect(screen.getByTestId("indicator")).toHaveStyle({ width: "100%" })
  expect(screen.getByTestId("thumb-0")).toHaveStyle({ start: "100%" })
})

test("a thumb keeps its place under the finger", async () => {
  placeElements({ track, "thumb-0": { x: 190, y: -8, width: 20, height: 20 } })
  const onValueChange = jest.fn()
  await render(<Volume defaultValue={50} onValueChange={onValueChange} />)
  await drag(screen.getByTestId("control"), [206, 0], [226, 0])
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([60])
})

test("a screen reader steps each thumb of a range", async () => {
  const onValueChange = jest.fn()
  await render(
    <Volume
      thumbs={2}
      step={5}
      defaultValue={[20, 80]}
      onValueChange={onValueChange}
    />
  )
  const second = screen.getByRole("slider", { name: "Volume 1" })
  expect(second).toHaveAccessibilityValue({ text: "80" })
  await fireEvent(second, "accessibilityAction", {
    nativeEvent: { actionName: "decrement" },
  })
  expect(onValueChange).toHaveBeenCalledWith([20, 75], expect.anything())
  expect(screen.getByTestId("value")).toHaveTextContent("20 – 75")
})

test("a disabled slider ignores presses", async () => {
  placeElements({ track })
  const onValueChange = jest.fn()
  await render(<Volume disabled onValueChange={onValueChange} />)
  await drag(screen.getByTestId("control"), [200, 0])
  expect(onValueChange).not.toHaveBeenCalled()
  expect(screen.getByRole("slider")).toBeDisabled()
})
