import { fireEvent, screen } from "@testing-library/react-native"
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  type ColorPickerProps,
} from "../src/color-picker"
import { drag, placeElements, render } from "./drag"

function Picker({ canvas, ...props }: ColorPickerProps & { canvas?: boolean }) {
  return (
    <ColorPicker {...props}>
      <ColorPickerArea testID="area">
        {canvas && <ColorPickerAreaCanvas testID="canvas" />}
        <ColorPickerAreaThumb testID="area-thumb" />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue" testID="hue">
        <ColorPickerSliderThumb testID="hue-thumb" />
      </ColorPickerSlider>
      <ColorPickerInput aria-label="Color" />
      <ColorPickerChannelInput channel="alpha" />
      <ColorPickerSwatch testID="swatch" />
      <ColorPickerSwatches>
        <ColorPickerSwatchItem value="#00ff00" />
      </ColorPickerSwatches>
    </ColorPicker>
  )
}

const boxes = {
  area: { x: 0, y: 0, width: 100, height: 100 },
  hue: { x: 0, y: 0, width: 360, height: 10 },
}

test("the area and the slider follow a finger and commit", async () => {
  placeElements(boxes)
  const onValueChange = jest.fn()
  const onValueCommit = jest.fn()
  await render(
    <Picker defaultValue="#ff0000" {...{ onValueChange, onValueCommit }} />
  )
  await drag(screen.getByTestId("area"), [100, 50], [0, 0])
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
    "#800000",
    "#ffffff",
  ])
  expect(onValueCommit).toHaveBeenCalledTimes(1)
  await drag(screen.getByTestId("area"), [100, 0])
  await drag(screen.getByTestId("hue"), [120, 0])
  expect(onValueCommit).toHaveBeenLastCalledWith("#00ff00", expect.anything())
  expect(screen.getByTestId("swatch")).toHaveStyle({
    backgroundColor: "#00ff00",
  })
  expect(screen.getByTestId("hue-thumb")).toHaveStyle({
    start: expect.stringMatching(/^33\.33\d*%$/),
  })
})

test("a screen reader steps the thumbs", async () => {
  const onValueCommit = jest.fn()
  await render(<Picker defaultValue="#ff0000" onValueCommit={onValueCommit} />)
  const act = (id: string, actionName: string) =>
    fireEvent(screen.getByTestId(id), "accessibilityAction", {
      nativeEvent: { actionName },
    })
  await act("hue-thumb", "increment")
  expect(screen.getByTestId("hue-thumb")).toHaveAccessibilityValue({
    text: "1 degrees",
  })
  await act("area-thumb", "decrement")
  await act("area-thumb", "less")
  expect(screen.getByTestId("area-thumb")).toHaveAccessibilityValue({
    text: "Saturation 99%, Brightness 99%",
  })
  expect(onValueCommit).toHaveBeenCalledTimes(3)
})

test("text, a channel and a swatch set the color", async () => {
  const onValueCommit = jest.fn()
  await render(<Picker defaultValue="#ff0000" onValueCommit={onValueCommit} />)
  const input = screen.getByLabelText("Color")
  await fireEvent.changeText(input, "blue")
  await fireEvent(input, "submitEditing")
  expect(onValueCommit).toHaveBeenLastCalledWith("#0000ff", expect.anything())
  await fireEvent.changeText(input, "nonsense")
  await fireEvent(input, "blur")
  expect(input.props.value).toBe("#0000ff")
  const alpha = screen.getByLabelText("Alpha")
  await fireEvent.changeText(alpha, "50")
  await fireEvent(alpha, "blur")
  expect(onValueCommit).toHaveBeenLastCalledWith("#0000ff80", expect.anything())
  await fireEvent.press(screen.getByRole("option"))
  expect(onValueCommit).toHaveBeenLastCalledWith("#00ff00", expect.anything())
  expect(screen.getByRole("option")).toBeSelected()
})

test("the canvas draws OKLCH in colors React Native reads", async () => {
  await render(
    <Picker canvas space="oklch" defaultValue="oklch(0.6 0.1 250)" />
  )
  const rows = screen.getByTestId("canvas", {
    includeHiddenElements: true,
  }).children
  expect(rows).toHaveLength(24)
  const [row] = rows as any[]
  expect(row).toHaveStyle({
    backgroundImage: expect.stringMatching(
      /^linear-gradient\(to right, #[\da-f]{6}/
    ),
  })
})
