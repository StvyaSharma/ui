import { act, fireEvent, render, screen } from "@testing-library/react-native"
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableProps,
} from "../src/resizable"
import { drag, placeElements } from "./drag"

async function open(props: ResizableProps) {
  placeElements({})
  await render(
    <Resizable testID="group" {...props}>
      <ResizablePanel id="list" testID="list" defaultSize={30} minSize={20} />
      <ResizableHandle aria-label="Resize" testID="handle" />
      <ResizablePanel id="detail" testID="detail" collapsible minSize={25} />
    </Resizable>
  )
  await fireEvent(screen.getByTestId("list"), "layout", {
    nativeEvent: { layout: { width: 120, height: 400 } },
  })
  await fireEvent(screen.getByTestId("detail"), "layout", {
    nativeEvent: { layout: { width: 280, height: 400 } },
  })
  await act(async () => {})
}

test("a drag moves the handle, stops at a minimum and commits", async () => {
  const onLayoutChange = jest.fn()
  const onLayoutCommit = jest.fn()
  await open({ onLayoutChange, onLayoutCommit })
  expect(screen.getByTestId("list")).toHaveStyle({ flexBasis: "30%" })
  expect(screen.getByTestId("handle")).toHaveAccessibilityValue({
    min: 20,
    max: 100,
    now: 30,
  })
  await drag(screen.getByTestId("handle"), [120, 0], [160, 0])
  expect(onLayoutChange).toHaveBeenLastCalledWith(
    [40, 60],
    expect.objectContaining({ reason: "drag" })
  )
  expect(onLayoutCommit).toHaveBeenCalledTimes(1)
  expect(screen.getByTestId("detail")).toHaveStyle({ flexBasis: "60%" })
  await drag(screen.getByTestId("handle"), [160, 0], [0, 0])
  expect(screen.getByTestId("list")).toHaveStyle({ flexBasis: "20%" })
})

test("a screen reader steps the handle and collapses a panel", async () => {
  const onLayoutCommit = jest.fn()
  await open({ step: 5, onLayoutCommit })
  const act = (actionName: string) =>
    fireEvent(screen.getByLabelText("Resize"), "accessibilityAction", {
      nativeEvent: { actionName },
    })
  await act("increment")
  expect(onLayoutCommit).toHaveBeenLastCalledWith([35, 65], expect.anything())
  await act("toggle")
  expect(onLayoutCommit).toHaveBeenLastCalledWith([100, 0], expect.anything())
  await act("toggle")
  expect(onLayoutCommit).toHaveBeenLastCalledWith([35, 65], expect.anything())
})

test("a layout is saved where the app keeps it", async () => {
  const saved = new Map<string, string>()
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  }
  await open({ autoSaveId: "mail", storage })
  await drag(screen.getByTestId("handle"), [120, 0], [200, 0])
  await screen.unmount()
  await open({ autoSaveId: "mail", storage })
  expect(screen.getByTestId("list")).toHaveStyle({ flexBasis: "50%" })
})
