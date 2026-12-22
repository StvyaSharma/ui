import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Image, Text } from "react-native"
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
  createCarouselController,
  type CarouselProps,
} from "../src/carousel"
import {
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
  type ImageCropperProps,
} from "../src/image-cropper"
import {
  Waterfall,
  WaterfallAxis,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
  WaterfallBar,
} from "../src/waterfall"
import { drag, placeElements, touchEvent } from "./drag"

const layout = (id: string, box: object) =>
  fireEvent(screen.getByTestId(id, { includeHiddenElements: true }), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 0, height: 0, ...box } },
  })

async function openCarousel(props: CarouselProps = {}) {
  await render(
    <Carousel aria-label="Photos" {...props}>
      <CarouselViewport testID="viewport">
        <CarouselContent>
          {["a", "b", "c"].map((name) => (
            <CarouselItem key={name} testID={name}>
              <Text>{name}</Text>
            </CarouselItem>
          ))}
        </CarouselContent>
      </CarouselViewport>
      <CarouselPrevious aria-label="Previous" />
      <CarouselNext aria-label="Next" />
      <CarouselIndicatorGroup>
        {[1, 2, 3].map((page) => (
          <CarouselIndicator key={page} aria-label={`Page ${page}`} />
        ))}
      </CarouselIndicatorGroup>
    </Carousel>
  )
  await layout("viewport", { width: 300, height: 100 })
  for (const [index, name] of ["a", "b", "c"].entries()) {
    await layout(name, { x: index * 300, width: 300, height: 100 })
  }
  await act(async () => {})
}

test("a carousel pages with its buttons, its indicators and a swipe", async () => {
  jest.useFakeTimers({ doNotFake: ["queueMicrotask"] })
  const onPageChange = jest.fn()
  await openCarousel({ onPageChange })
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()
  expect(screen.getByLabelText("1 of 3")).toBeOnTheScreen()
  expect(screen.queryByLabelText("2 of 3")).toBeNull()
  expect(screen.getByTestId("viewport").props.snapToOffsets).toEqual([
    0, 300, 600,
  ])
  await fireEvent.press(screen.getByRole("button", { name: "Next" }))
  expect(onPageChange).toHaveBeenLastCalledWith(
    2,
    expect.objectContaining({ reason: "next-press" })
  )
  await fireEvent.press(screen.getByRole("tab", { name: "Page 1" }))
  expect(onPageChange).toHaveBeenLastCalledWith(
    1,
    expect.objectContaining({ reason: "item-press" })
  )
  const viewport = screen.getByTestId("viewport")
  const at = (x: number) => ({
    nativeEvent: { contentOffset: { x, y: 0 } },
  })
  await fireEvent(viewport, "scrollBeginDrag", at(0))
  await fireEvent(viewport, "scroll", at(590))
  await fireEvent(viewport, "scrollEndDrag", at(590))
  await fireEvent(viewport, "scroll", at(600))
  await act(async () => jest.advanceTimersByTime(200))
  expect(onPageChange).toHaveBeenLastCalledWith(
    3,
    expect.objectContaining({ reason: "swipe" })
  )
  expect(screen.getByRole("tab", { name: "Page 3" })).toBeSelected()
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
  jest.useRealTimers()
})

test("a carousel rotates, and a controller pages it from outside", async () => {
  jest.useFakeTimers({ doNotFake: ["queueMicrotask"] })
  const controller = createCarouselController()
  const onPageChange = jest.fn()
  await openCarousel({
    controller,
    defaultPlaying: true,
    interval: 1000,
    onPageChange,
  })
  await act(async () => jest.advanceTimersByTime(1100))
  expect(onPageChange).toHaveBeenLastCalledWith(
    2,
    expect.objectContaining({ reason: "timeout" })
  )
  await act(async () => void controller.pause())
  await act(async () => void controller.setPage(3))
  expect(screen.getByRole("tab", { name: "Page 3" })).toBeSelected()
  jest.useRealTimers()
})

async function openCropper(props: ImageCropperProps = {}) {
  // iOS says the size it decoded, so the image's own is asked for.
  jest
    .spyOn(Image, "getSize")
    .mockImplementation((_, done) => void done?.(400, 200) as never)
  placeElements({ viewport: { x: 0, y: 0, width: 200, height: 100 } })
  await render(
    <ImageCropper src="https://example.com/a.png" {...props}>
      <ImageCropperViewport testID="viewport">
        <ImageCropperImage testID="image" alt="A boat" />
        <ImageCropperSelection testID="selection">
          <ImageCropperGrid />
        </ImageCropperSelection>
        <ImageCropperHandle position="se" testID="se" />
      </ImageCropperViewport>
      <ImageCropperZoom />
      <ImageCropperRotate>Rotate</ImageCropperRotate>
      <ImageCropperFlip>Flip</ImageCropperFlip>
    </ImageCropper>
  )
  await layout("viewport", { width: 200, height: 100 })
  await fireEvent(
    screen.getByTestId("image", { includeHiddenElements: true }),
    "load",
    { nativeEvent: { source: { width: 3, height: 3 } } }
  )
}

test("a crop is dragged, resized and stepped in a box", async () => {
  const onCropCommit = jest.fn()
  await openCropper({
    onCropCommit,
    defaultCrop: { x: 100, y: 50, width: 200, height: 100 },
  })
  const selection = screen.getByTestId("selection")
  expect(selection).toHaveStyle({ left: 50, top: 25, width: 100, height: 50 })
  await drag(selection, [100, 50], [110, 50])
  expect(onCropCommit.mock.lastCall![0]).toMatchObject({ x: 120, y: 50 })
  await drag(screen.getByTestId("se"), [160, 75], [170, 85])
  expect(onCropCommit.mock.lastCall![0]).toMatchObject({
    width: 220,
    height: 120,
  })
  await fireEvent(selection, "accessibilityAction", {
    nativeEvent: { actionName: "left" },
  })
  expect(onCropCommit.mock.lastCall![0]).toMatchObject({ x: 118 })
  await fireEvent.press(screen.getByText("Rotate"))
  expect(onCropCommit.mock.lastCall![0]).toMatchObject({ rotation: 90 })
  await fireEvent.press(screen.getByText("Flip"))
  expect(
    onCropCommit.mock.lastCall![0].flipX || onCropCommit.mock.lastCall![0].flipY
  ).toBe(true)
})

test("two fingers zoom a frame, one pans it, and the slider zooms too", async () => {
  const onCropCommit = jest.fn()
  await openCropper({ mode: "frame", aspectRatio: 1, onCropCommit })
  const viewport = screen.getByTestId("viewport")
  const near = touchEvent([
    { x: 90, y: 50 },
    { x: 110, y: 50 },
  ])
  const apart = touchEvent([
    { x: 80, y: 50 },
    { x: 120, y: 50 },
  ])
  await fireEvent(viewport, "responderGrant", touchEvent([{ x: 90, y: 50 }]))
  await fireEvent(viewport, "responderStart", near)
  await fireEvent(viewport, "responderMove", apart)
  await fireEvent(viewport, "responderEnd", touchEvent([{ x: 80, y: 50 }]))
  await fireEvent(viewport, "responderEnd", touchEvent([]))
  expect(onCropCommit).toHaveBeenLastCalledWith(
    expect.objectContaining({ width: 100, height: 100 }),
    expect.objectContaining({ reason: "pinch" })
  )
  const { x } = onCropCommit.mock.lastCall![0]
  await fireEvent(viewport, "responderGrant", touchEvent([{ x: 100, y: 50 }]))
  await fireEvent(viewport, "responderMove", touchEvent([{ x: 90, y: 50 }]))
  await fireEvent(viewport, "responderEnd", touchEvent([]))
  expect(onCropCommit.mock.lastCall![0].x).toBeGreaterThan(x)
  const zoom = screen.getByRole("slider", { name: "Zoom" })
  await fireEvent(zoom, "accessibilityAction", {
    nativeEvent: { actionName: "increment" },
  })
  expect(onCropCommit.mock.lastCall![1].reason).toBe("zoom-input")
})

const spans = [
  {
    value: "page",
    label: "Page",
    start: 0,
    duration: 100,
    children: [{ value: "api", label: "API", start: 20, duration: 50 }],
  },
]

test("a waterfall expands a span, selects it and places its bar", async () => {
  const onValueChange = jest.fn()
  await render(
    <Waterfall items={spans} onValueChange={onValueChange} testID="trace" />
  )
  expect(screen.queryByText("API")).toBeNull()
  const page = screen.getByText("Page")
  await fireEvent(screen.getAllByRole("row")[0]!, "accessibilityAction", {
    nativeEvent: { actionName: "expand" },
  })
  expect(screen.getByText("API")).toBeVisible()
  await fireEvent.press(page)
  expect(onValueChange).toHaveBeenCalledWith("page", expect.anything())
  expect(
    screen.getByLabelText(/Starts at 20\sms, lasts 50\sms/)
  ).toBeOnTheScreen()
})

test("a waterfall's ticks, marks and bars sit at their times", async () => {
  await render(
    <Waterfall items={spans} defaultExpanded={["page"]}>
      <WaterfallAxis testID="axis" maxTicks={4} />
      <WaterfallMark time={50} testID="mark" />
      <WaterfallRow value="api">
        <WaterfallRowHeader>
          <Text>API</Text>
        </WaterfallRowHeader>
        <WaterfallBar testID="bar" />
      </WaterfallRow>
    </Waterfall>
  )
  expect(screen.getByTestId("mark")).toHaveStyle({ start: "50%" })
  const [bar] = screen.getByTestId("bar").children as any[]
  expect(bar).toHaveStyle({ start: "20%", width: "50%" })
  expect(
    screen.getByText("20 ms", { includeHiddenElements: true })
  ).toHaveStyle({ start: "20%" })
})
