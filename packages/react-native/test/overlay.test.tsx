import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { AccessibilityInfo, BackHandler, Text } from "react-native"
import { Combobox, ComboboxInput } from "../src/combobox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../src/dialog"
import { OverlayRoot } from "../src/overlay"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../src/popover"
import { createToaster, ToastRegion } from "../src/toast"
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/tooltip"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)
const button = (name: string) =>
  screen.getByRole("button", { name, includeHiddenElements: true })
const blocker = () =>
  screen.queryByTestId("ui-sdk-outside", { includeHiddenElements: true })
const settle = () => act(async () => void jest.advanceTimersByTime(1000))

type Event = { nativeEvent: { pageX: number; pageY: number } }

/** Starts a touch on an element, which its ancestors hear on the way down. */
async function touch(el: ReturnType<typeof screen.getByTestId>) {
  await act(async () => {
    const path = []
    for (let at: typeof el | null = el; at; at = at.parent) {
      path.unshift(at)
    }
    const event = { nativeEvent: { pageX: 0, pageY: 0 } }
    for (const { props } of path) {
      ;(props.onStartShouldSetResponderCapture as (event: Event) => void)?.(
        event
      )
    }
  })
}

beforeEach(() => void jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const popover = (props: object = {}) => (
  <Popover {...props}>
    <PopoverTrigger>
      <Text>Info</Text>
    </PopoverTrigger>
    <PopoverContent testID="popover">
      <PopoverTitle testID="inside">About</PopoverTitle>
      <PopoverClose>
        <Text>OK</Text>
      </PopoverClose>
    </PopoverContent>
  </Popover>
)

test("a popover leaves the page usable, and closes with the next touch on it", async () => {
  const onOpenChange = jest.fn()
  const onPress = jest.fn()
  await render(
    <OverlayRoot>
      <Text testID="page" onPress={onPress}>
        Page
      </Text>
      {popover({ onOpenChange })}
    </OverlayRoot>
  )
  await press(button("Info"))
  expect(screen.getByTestId("popover").props["aria-label"]).toBe("About")
  expect(blocker()).toBeNull()
  await touch(screen.getByTestId("inside"))
  expect(screen.getByTestId("popover")).toBeTruthy()
  await touch(screen.getByTestId("page"))
  await press(screen.getByTestId("page"))
  await settle()
  expect(screen.queryByTestId("popover")).toBeNull()
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(
    onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])
  ).toEqual([
    [true, "trigger-press"],
    [false, "outside-press"],
  ])
})

test("a modal popover, or one with a screen reader on, blocks the page", async () => {
  const view = await render(
    <OverlayRoot>{popover({ modal: true })}</OverlayRoot>
  )
  await press(button("Info"))
  expect(blocker()).toBeTruthy()
  await view.unmount()

  jest
    .spyOn(AccessibilityInfo, "isScreenReaderEnabled")
    .mockResolvedValueOnce(true)
  await render(<OverlayRoot>{popover()}</OverlayRoot>)
  await settle()
  await press(button("Info"))
  expect(blocker()).toBeTruthy()
})

test("back closes the top layer first", async () => {
  const heard: Parameters<typeof BackHandler.addEventListener>[1][] = []
  jest
    .spyOn(BackHandler, "addEventListener")
    .mockImplementation((_, listener) => {
      heard.push(listener)
      return { remove: () => void heard.splice(heard.indexOf(listener), 1) }
    })
  await render(
    <OverlayRoot>
      <Popover defaultOpen>
        <PopoverContent testID="outer">
          <Tooltip defaultOpen>
            <TooltipTrigger>
              <Text>Tip</Text>
            </TooltipTrigger>
            <TooltipContent testID="tip">Help</TooltipContent>
          </Tooltip>
        </PopoverContent>
      </Popover>
    </OverlayRoot>
  )
  await settle()
  expect(heard).toHaveLength(1)
  await act(async () => void heard[0]({} as never))
  await settle()
  expect(screen.queryByTestId("tip")).toBeNull()
  expect(screen.getByTestId("outer")).toBeTruthy()
  await act(async () => void heard[0]({} as never))
  await settle()
  expect(screen.queryByTestId("outer")).toBeNull()
  expect(heard).toHaveLength(0)
})

test("content over the page keeps the parts around its trigger", async () => {
  await render(
    <OverlayRoot>
      <Dialog>
        <DialogTrigger>
          <Text>Open</Text>
        </DialogTrigger>
        <DialogContent testID="dialog">
          <DialogTitle>Edit</DialogTitle>
          <Popover>
            <PopoverTrigger>
              <Text>More</Text>
            </PopoverTrigger>
            <PopoverContent testID="popover">
              <DialogClose>
                <Text>Close both</Text>
              </DialogClose>
            </PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>
    </OverlayRoot>
  )
  await press(button("Open"))
  await press(button("More"))
  expect(screen.getByTestId("popover")).toBeTruthy()
  await press(button("Close both"))
  await settle()
  expect(screen.queryByTestId("dialog")).toBeNull()
})

test("a press outside a dialog closes only the popover in it", async () => {
  await render(
    <Dialog defaultOpen>
      <DialogContent testID="dialog">{popover()}</DialogContent>
    </Dialog>
  )
  await press(button("Info"))
  await touch(blocker()!)
  await press(blocker()!)
  await settle()
  expect(screen.queryByTestId("popover")).toBeNull()
  expect(screen.getByTestId("dialog")).toBeTruthy()
  await touch(blocker()!)
  await press(blocker()!)
  expect(screen.queryByTestId("dialog")).toBeNull()
})

test("a toast shows over an open dialog, and outlives it", async () => {
  const toast = createToaster()
  await render(
    <>
      <Dialog>
        <DialogTrigger>
          <Text>Open</Text>
        </DialogTrigger>
        <DialogContent testID="dialog">
          <DialogClose>
            <Text>Done</Text>
          </DialogClose>
        </DialogContent>
      </Dialog>
      <ToastRegion toaster={toast} />
    </>
  )
  await press(button("Open"))
  await act(async () => void toast("Saved", { duration: 60_000 }))
  const isInModal = () => {
    let at: ReturnType<typeof screen.getByText> | null =
      screen.getByText("Saved")
    while (at && !("onRequestClose" in at.props)) {
      at = at.parent
    }
    return !!at
  }
  expect(isInModal()).toBe(true)
  await press(button("Done"))
  expect(isInModal()).toBe(false)
})

test("a combobox is typed into in the page, with its list beside it", async () => {
  const onValueChange = jest.fn()
  await render(
    <OverlayRoot>
      <Combobox
        items={["Apple", "Apricot", "Pear"]}
        onValueChange={onValueChange}
      >
        <ComboboxInput aria-label="Fruit" />
      </Combobox>
    </OverlayRoot>
  )
  const field = () => screen.getByRole("combobox")
  await fireEvent(field(), "focus")
  expect(screen.getAllByRole("option")).toHaveLength(3)
  expect(blocker()).toBeNull()
  await fireEvent.changeText(field(), "ap")
  expect(screen.getAllByRole("option")).toHaveLength(2)
  await press(screen.getByRole("option", { name: "Apricot" }))
  await settle()
  expect(onValueChange.mock.calls[0][0]).toBe("Apricot")
  expect(field().props.value).toBe("Apricot")
  expect(screen.queryByRole("option")).toBeNull()
})
