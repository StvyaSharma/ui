import { act, fireEvent, screen } from "@testing-library/react-native"
import { useState } from "react"
import { Text, View } from "react-native"
import { Drawer, DrawerContent, type DrawerProps } from "../src/drawer"
import {
  ImageCropper,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "../src/image-cropper"
import { follow } from "../src/motions"
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
  type SliderProps,
} from "../src/slider"
import { createToaster, ToastRegion } from "../src/toast"
import { fingersOn, placeElements, render } from "./drag"
import { keepBusy } from "./fakes/react-native-worklets"

/** Moves a finger while JavaScript is busy, checks what shows, and lets JavaScript catch up. */
async function whileBusy(
  fingers: ReturnType<typeof fingersOn>,
  xs: number[],
  check: () => void,
  y = 0
) {
  const free = keepBusy()
  for (const x of xs) {
    await fingers([x, y])
  }
  check()
  await act(async () => free())
}

const frames = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 100)))

const track = { x: 0, y: 0, width: 200, height: 4 }

async function openSlider(props: SliderProps<number>) {
  placeElements({ track, thumb: { x: 90, y: -8, width: 20, height: 20 } })
  await render(<Volume {...props} />)
  return fingersOn(screen.getByTestId("control"))
}

const Volume = (props: SliderProps<number>) => (
  <Slider {...props}>
    <SliderControl testID="control">
      <SliderTrack testID="track">
        <SliderThumb aria-label="Volume" testID="thumb" />
      </SliderTrack>
    </SliderControl>
  </Slider>
)

const expectThumbAt = (start: string) =>
  expect(screen.getByTestId("thumb")).toHaveStyle({ start })

test("a thumb follows the finger before JavaScript hears of it", async () => {
  const onValueChange = jest.fn()
  const fingers = await openSlider({ defaultValue: 50, onValueChange })
  await fingers([100, 0])
  await whileBusy(fingers, [140, 150, 160], () => {
    expectThumbAt("80%")
    expect(onValueChange).not.toHaveBeenCalled()
  })
  await frames()
  // What came between was skipped, and the last one never is.
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([70, 80])
  await fingers()
  await frames()
  expectThumbAt("80%")
})

test("a value the app refuses puts the thumb back, for the rest of the drag", async () => {
  const fingers = await openSlider({ value: 50 })
  await fingers([100, 0])
  await whileBusy(fingers, [140], () => expectThumbAt("70%"))
  await frames()
  expectThumbAt("50%")
  await fingers([160, 0])
  await frames()
  expectThumbAt("50%")
  await fingers()
  await fingers([100, 0])
  await whileBusy(fingers, [120], () => expectThumbAt("60%"))
  await fingers()
  await frames()
  expectThumbAt("50%")
})

test("a value the app holds or changes is what shows", async () => {
  function Halved() {
    const [value, setValue] = useState(50)
    return (
      <Volume
        value={value}
        onValueChange={(to) => setValue(Math.min(to, 60))}
      />
    )
  }
  placeElements({ track, thumb: { x: 90, y: -8, width: 20, height: 20 } })
  await render(<Halved />)
  const fingers = fingersOn(screen.getByTestId("control"))
  await fingers([100, 0])
  await fingers([110, 0])
  await frames()
  expectThumbAt("55%")
  await fingers([180, 0])
  await frames()
  expectThumbAt("60%")
  await fingers([104, 0])
  expectThumbAt("52%")
})

test("a second finger neither joins a drag nor takes it over", async () => {
  const onValueCommit = jest.fn()
  const fingers = await openSlider({ defaultValue: 50, onValueCommit })
  const { gesture } = fingers
  const at = (id: number, x: number) => ({
    ...{ id, x, y: 0, absoluteX: x, absoluteY: 0 },
  })
  await act(async () => {
    const [one, two] = [at(0, 100), at(1, 20)]
    gesture.onTouchesDown({ allTouches: [one], changedTouches: [one] })
    gesture.onTouchesDown({ allTouches: [one, two], changedTouches: [two] })
  })
  await act(async () => {
    const [one, two] = [at(0, 120), at(1, 0)]
    gesture.onTouchesMove({ allTouches: [one, two], changedTouches: [two] })
    gesture.onTouchesUp({ allTouches: [one, two], changedTouches: [one] })
  })
  expect(onValueCommit).toHaveBeenCalledWith(60, expect.anything())
  await act(async () => {
    const two = at(1, 10)
    gesture.onTouchesMove({ allTouches: [two], changedTouches: [two] })
    gesture.onTouchesUp({ allTouches: [two], changedTouches: [two] })
  })
  await frames()
  expect(onValueCommit).toHaveBeenCalledTimes(1)
  expectThumbAt("60%")
})

test("a part's own element follows from state", async () => {
  placeElements({ track })
  await render(
    <Slider defaultValue={50}>
      <SliderControl testID="control">
        <SliderTrack testID="track">
          <SliderThumb testID="thumb" render={<View />} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
  const fingers = fingersOn(screen.getByTestId("control"))
  await fingers([100, 0])
  await whileBusy(fingers, [140], () => expectThumbAt("50%"))
  await frames()
  expectThumbAt("70%")
})

test("a drag the system cuts short puts a crop back", async () => {
  placeElements({ viewport: { x: 0, y: 0, width: 200, height: 100 } })
  const onCropCommit = jest.fn()
  await render(
    <ImageCropper
      src="https://example.com/a.png"
      defaultCrop={{ x: 100, y: 50, width: 200, height: 100 }}
      onCropCommit={onCropCommit}
    >
      <ImageCropperViewport testID="viewport">
        <ImageCropperImage testID="image" alt="A boat" />
        <ImageCropperSelection testID="selection" />
      </ImageCropperViewport>
    </ImageCropper>
  )
  const { Image } = jest.requireActual("react-native")
  jest
    .spyOn(Image, "getSize")
    .mockImplementation((_, done: any) => void done(400, 200))
  await fireEvent(screen.getByTestId("viewport"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 100 } },
  })
  await fireEvent(
    screen.getByTestId("image", { includeHiddenElements: true }),
    "load",
    { nativeEvent: { source: { width: 400, height: 200 } } }
  )
  const selection = screen.getByTestId("selection")
  const fingers = fingersOn(selection)
  await fingers([100, 50])
  await fingers([106, 50])
  await whileBusy(
    fingers,
    [120],
    () => expect(selection).toHaveStyle({ left: 70 }),
    50
  )
  await act(async () => fingers.gesture.onFinalize())
  await frames()
  expect(selection).toHaveStyle({ left: 50 })
  expect(onCropCommit).not.toHaveBeenCalled()
})

async function openDrawer(props: DrawerProps) {
  placeElements({})
  await render(
    <Drawer defaultOpen {...props}>
      <DrawerContent>
        <Text>Filters</Text>
      </DrawerContent>
    </Drawer>
  )
  const sheet = screen.getByTestId("ui-sdk-sheet")
  await fireEvent(sheet, "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } },
  })
  const { gesture } = fingersOn(sheet)
  const event = (y: number, velocityY = 0) => ({
    ...{ translationX: 0, translationY: y, velocityX: 0, velocityY },
  })
  const swipe = async (y: number, velocityY: number) => {
    await act(async () => gesture.onActivate(event(15)))
    await act(async () => gesture.onUpdate(event(y)))
    expect(sheet).toHaveStyle({ transform: [{ translateY: y - 15 }] })
    await act(async () => gesture.onDeactivate(event(y, velocityY)))
  }
  return { sheet, swipe }
}

test("a drawer is thrown closed, and returns when it isn't far enough", async () => {
  const onOpenChange = jest.fn()
  const { sheet, swipe } = await openDrawer({ onOpenChange })
  expect(sheet).toHaveStyle({ transform: [{ translateY: 0 }] })
  await swipe(60, 0)
  expect(sheet).toHaveStyle({ transform: [{ translateY: 0 }] })
  expect(onOpenChange).not.toHaveBeenCalled()
  await swipe(100, 1500)
  expect(onOpenChange).toHaveBeenCalledWith(
    false,
    expect.objectContaining({ reason: "swipe" })
  )
})

test("a drawer the app keeps open comes back", async () => {
  const { sheet, swipe } = await openDrawer({ open: true })
  await swipe(300, 1500)
  await frames()
  expect(sheet).toHaveStyle({ transform: [{ translateY: 0 }] })
})

test("a toast is swiped away, toward its side only", async () => {
  const toaster = createToaster()
  await render(<ToastRegion toaster={toaster} side="bottom" />)
  await act(async () => void toaster("Saved"))
  const { gesture } = fingersOn(screen.getByText("Saved"))
  const swipe = async (y: number) => {
    const event = { translationX: 0, translationY: y, velocityX: 0 }
    await act(async () => gesture.onActivate(event))
    await act(async () => gesture.onUpdate(event))
    await act(async () =>
      gesture.onDeactivate({ ...event, velocityY: 0, canceled: false })
    )
  }
  await swipe(-80)
  expect(screen.getByText("Saved")).toBeOnTheScreen()
  await swipe(80)
  expect(screen.queryByText("Saved")).toBeNull()
})

test("a slider's motion reads its track in every direction", () => {
  const motion = {
    kind: "slider",
    values: [20, 60],
    index: 0,
    offset: 0,
    range: {
      ...{ min: 0, max: 100, step: 5 },
      ...{ largeStep: 10, minStepsBetweenThumbs: 2 },
    },
    track: { left: 0, top: 0, width: 200, height: 100 },
    rtl: false,
    vertical: false,
  } as const
  const at = [{ x: 50, y: 60 }]
  expect(follow(motion, at)).toEqual([25, 60])
  expect(follow({ ...motion, rtl: true }, at)).toEqual([50, 60])
  expect(follow({ ...motion, vertical: true }, at)).toEqual([40, 60])
})
