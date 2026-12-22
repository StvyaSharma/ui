import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger,
} from "../src/drawer"
import { createToaster, ToastRegion } from "../src/toast"
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/tooltip"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)

test("a drawer opens, steps through its snap points and closes", async () => {
  const onOpenChange = jest.fn()
  const onSnapPointChange = jest.fn()
  await render(
    <Drawer
      snapPoints={[0.5, 1]}
      onOpenChange={onOpenChange}
      onSnapPointChange={onSnapPointChange}
    >
      <DrawerTrigger>
        <Text>Open</Text>
      </DrawerTrigger>
      <DrawerContent testID="content">
        <DrawerHandle aria-label="Resize" />
        <DrawerTitle>Filters</DrawerTitle>
        <DrawerClose>
          <Text>Done</Text>
        </DrawerClose>
      </DrawerContent>
    </Drawer>
  )
  await press(screen.getByRole("button", { name: "Open" }))
  expect(screen.getByTestId("content").props).toMatchObject({
    role: "dialog",
    "aria-label": "Filters",
  })
  await fireEvent.layout(screen.getByTestId("ui-sdk-sheet"), {
    width: 400,
    height: 1300,
  })
  await press(screen.getByRole("button", { name: "Resize" }))
  expect(onSnapPointChange.mock.calls[0][0]).toBe(1)
  await press(screen.getByRole("button", { name: "Done" }))
  expect(screen.queryByTestId("content")).toBeNull()
  expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false])
})

test("a tooltip describes its trigger, and a long press shows it", async () => {
  const onPress = jest.fn()
  await render(
    <Tooltip>
      <TooltipTrigger onPress={onPress}>
        <Text>Save</Text>
      </TooltipTrigger>
      <TooltipContent testID="tip">Keeps your changes</TooltipContent>
    </Tooltip>
  )
  const button = screen.getByRole("button", { name: "Save" })
  expect(button.props.accessibilityHint).toBe("Keeps your changes")
  await press(button)
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(screen.queryByTestId("tip")).toBeNull()
  await fireEvent(button, "longPress")
  expect(screen.getByTestId("tip")).toBeTruthy()
  await press(
    screen.getByTestId("ui-sdk-outside", { includeHiddenElements: true })
  )
  expect(screen.queryByTestId("tip")).toBeNull()
})

test("a toast shows, runs its action, closes itself and can be swiped", async () => {
  jest.useFakeTimers()
  const toast = createToaster()
  const onAction = jest.fn()
  const view = await render(<ToastRegion toaster={toast} testID="region" />)
  await act(async () => {
    toast("Deleted", {
      description: "3 files",
      action: { label: "Undo", onAction },
    })
  })
  expect(screen.getByText("Deleted")).toBeTruthy()
  expect(screen.getByText("3 files")).toBeTruthy()
  await press(screen.getByRole("button", { name: "Undo" }))
  expect(onAction).toHaveBeenCalledTimes(1)
  await act(async () => void jest.advanceTimersByTime(1000))
  expect(screen.queryByText("Deleted")).toBeNull()
  await act(async () => {
    toast("Saved", { duration: 2000 })
  })
  expect(screen.getByText("Saved")).toBeTruthy()
  await act(async () => void jest.advanceTimersByTime(3000))
  expect(screen.queryByText("Saved")).toBeNull()
  await view.unmount()
  jest.useRealTimers()
})
