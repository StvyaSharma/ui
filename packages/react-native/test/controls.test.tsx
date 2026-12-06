import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionPanel,
} from "../src/accordion"
import * as React from "react"
import { AccessibilityInfo, Modal, Text, View } from "react-native"
import { act, fireEvent, render, screen } from "@testing-library/react-native"
import {
  Button,
  Checkbox,
  CheckboxIndicator,
  Switch,
  Toggle,
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
  Tabs,
  TabsList,
  TabsTab,
  TabsPanel,
  RadioGroup,
  Radio,
  Slider,
  Progress,
  Input,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  useAccessibilityPreferences,
} from "../src/index"

test("a checkbox exposes mixed state, toggles, and hides decorative children", () => {
  render(
    <Checkbox accessibilityLabel="Select all" defaultChecked="indeterminate">
      <CheckboxIndicator>
        <Text>Check mark</Text>
      </CheckboxIndicator>
    </Checkbox>
  )
  const checkbox = screen.getByRole("checkbox", { name: "Select all" })
  expect(checkbox).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: "mixed" })
  )
  expect(screen.queryByText("Check mark")).toBeNull()
  press(checkbox)
  expect(checkbox).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: true })
  )
  press(checkbox)
  expect(checkbox).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: false })
  )
})

test("a controlled checkbox follows its owner and reports the original event", () => {
  const onCheckedChange = jest.fn()
  const view = render(
    <Checkbox
      accessibilityLabel="Terms"
      checked={false}
      onCheckedChange={onCheckedChange}
    />
  )
  press(screen.getByRole("checkbox"))
  expect(onCheckedChange).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ reason: "press", source: "user" })
  )
  expect(screen.getByRole("checkbox")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: false })
  )
  view.rerender(
    <Checkbox
      accessibilityLabel="Terms"
      checked
      onCheckedChange={onCheckedChange}
    />
  )
  expect(screen.getByRole("checkbox")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: true })
  )
})

test("a user handler can prevent the internal action", () => {
  const onCheckedChange = jest.fn()
  render(
    <Checkbox
      accessibilityLabel="Terms"
      onPress={(event) => event.preventDefault()}
      onCheckedChange={onCheckedChange}
    />
  )
  const event = { preventDefault: jest.fn(), isDefaultPrevented: () => true }
  fireEvent.press(screen.getByRole("checkbox"), event)
  expect(event.preventDefault).toHaveBeenCalled()
  expect(onCheckedChange).not.toHaveBeenCalled()
})

test.each([{ disabled: true }, { readOnly: true }])(
  "a checkbox prevents changes while %j",
  (props) => {
    const onCheckedChange = jest.fn()
    render(
      <Checkbox
        accessibilityLabel="Terms"
        {...props}
        onCheckedChange={onCheckedChange}
      />
    )
    press(screen.getByRole("checkbox"))
    expect(onCheckedChange).not.toHaveBeenCalled()
  }
)

test("a canceled checkbox request leaves it unchecked", () => {
  render(
    <Checkbox
      accessibilityLabel="Terms"
      onCheckedChange={(_value, details) => details.cancel()}
    />
  )
  press(screen.getByRole("checkbox"))
  expect(screen.getByRole("checkbox")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: false })
  )
})

test("a platform switch follows the same checked contract", () => {
  render(<Switch accessibilityLabel="Notifications" />)
  fireEvent(screen.getByRole("switch"), "valueChange", true)
  expect(screen.getByRole("switch")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: true })
  )
})

test("a toggle exposes selection and a pending button cannot activate", () => {
  const onPress = jest.fn()
  render(
    <View>
      <Toggle accessibilityLabel="Bold" />
      <Button accessibilityLabel="Save" pending onPress={onPress} />
    </View>
  )
  press(screen.getByRole("button", { name: "Bold" }))
  expect(screen.getByRole("button", { name: "Bold" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ selected: true })
  )
  press(screen.getByRole("button", { name: "Save" }))
  expect(onPress).not.toHaveBeenCalled()
  expect(screen.getByRole("button", { name: "Save" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ busy: true, disabled: true })
  )
})

test("a mounted collapsed panel is absent from accessibility traversal", () => {
  render(
    <Collapsible>
      <CollapsibleTrigger>
        <Text>Details</Text>
      </CollapsibleTrigger>
      <CollapsiblePanel keepMounted>
        <Button accessibilityLabel="Nested action" />
      </CollapsiblePanel>
    </Collapsible>
  )
  expect(screen.queryByRole("button", { name: "Nested action" })).toBeNull()
  press(screen.getByRole("button", { name: "Details" }))
  expect(screen.getByRole("button", { name: "Details" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ expanded: true })
  )
  expect(screen.getByRole("button", { name: "Nested action" })).toBeTruthy()
})

test("tabs update selection and hide inactive mounted panels", () => {
  render(
    <Tabs defaultValue="one">
      <TabsList>
        <TabsTab value="one">
          <Text>One</Text>
        </TabsTab>
        <TabsTab value="two">
          <Text>Two</Text>
        </TabsTab>
      </TabsList>
      <TabsPanel value="one" keepMounted>
        <Text>First panel</Text>
      </TabsPanel>
      <TabsPanel value="two" keepMounted>
        <Text>Second panel</Text>
      </TabsPanel>
    </Tabs>
  )
  expect(screen.getByRole("tab", { name: "One" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ selected: true })
  )
  expect(screen.queryByText("Second panel")).toBeNull()
  press(screen.getByRole("tab", { name: "Two" }))
  expect(screen.queryByText("First panel")).toBeNull()
  expect(screen.getByText("Second panel")).toBeTruthy()
})

test("radio groups expose only one checked value and respect disabled items", () => {
  render(
    <RadioGroup defaultValue="a">
      <Radio value="a" accessibilityLabel="A" />
      <Radio value="b" accessibilityLabel="B" />
      <Radio value="c" accessibilityLabel="C" disabled />
    </RadioGroup>
  )
  press(screen.getByRole("radio", { name: "B" }))
  press(screen.getByRole("radio", { name: "C" }))
  expect(screen.getByRole("radio", { name: "A" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: false })
  )
  expect(screen.getByRole("radio", { name: "B" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: true })
  )
})

test("a slider supports bounded screen reader actions with accessibility attribution", () => {
  const onValueChange = jest.fn()
  render(
    <Slider
      accessibilityLabel="Volume"
      defaultValue={0.2}
      min={0}
      max={1}
      step={0.1}
      onValueChange={onValueChange}
    />
  )
  const slider = screen.getByRole("adjustable", { name: "Volume" })
  fireEvent(slider, "accessibilityAction", {
    nativeEvent: { actionName: "increment" },
    isDefaultPrevented: () => false,
  })
  expect(slider).toHaveAccessibilityValue({ min: 0, max: 1, now: 0.3 })
  expect(onValueChange).toHaveBeenCalledWith(
    0.3,
    expect.objectContaining({ reason: "increment", source: "accessibility" })
  )
})

test("a slider maps touch position to the same value contract", () => {
  render(<Slider accessibilityLabel="Volume" min={0} max={10} />)
  const slider = screen.getByRole("adjustable")
  fireEvent(slider, "layout", { nativeEvent: { layout: { width: 200 } } })
  fireEvent(slider, "responderGrant", {
    nativeEvent: { locationX: 100 },
    isDefaultPrevented: () => false,
  })
  expect(slider).toHaveAccessibilityValue({ now: 5 })
})

test("progress reports clamped numeric state and indeterminate busy state", () => {
  const view = render(<Progress accessibilityLabel="Upload" value={200} />)
  expect(screen.getByRole("progressbar")).toHaveAccessibilityValue({ now: 100 })
  view.rerender(<Progress accessibilityLabel="Upload" />)
  expect(screen.getByRole("progressbar")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ busy: true })
  )
  expect(
    screen.getByRole("progressbar").props.accessibilityValue.now
  ).toBeUndefined()
})

test("text input accepts native edits and supports canceled changes", () => {
  const view = render(<Input accessibilityLabel="Name" defaultValue="Ada" />)
  fireEvent.changeText(screen.getByLabelText("Name"), "Grace")
  expect(screen.getByDisplayValue("Grace")).toBeTruthy()
  view.rerender(
    <Input
      accessibilityLabel="Name"
      onValueChange={(_value, details) => details.cancel()}
    />
  )
  fireEvent.changeText(screen.getByLabelText("Name"), "Lin")
  expect(screen.getByDisplayValue("Grace")).toBeTruthy()
})

test("a native modal handles platform dismissal without grouping its controls", () => {
  render(
    <Dialog>
      <DialogTrigger>
        <Text>Open</Text>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
        <DialogClose>
          <Text>Close</Text>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
  expect(screen.queryByRole("header", { name: "Settings" })).toBeNull()
  press(screen.getByRole("button", { name: "Open" }))
  expect(screen.getByRole("header", { name: "Settings" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Close" })).toBeTruthy()
  fireEvent(screen.UNSAFE_getByType(Modal), "requestClose")
  expect(screen.queryByRole("header", { name: "Settings" })).toBeNull()
})

test("preference subscriptions update and are removed after unmount", async () => {
  const listeners = new Map<string, (enabled: boolean) => void>()
  const remove = jest.fn()
  const booleanEvents: {
    addEventListener: (
      name: "screenReaderChanged" | "reduceMotionChanged",
      listener: (enabled: boolean) => void
    ) => { remove: () => void }
  } = AccessibilityInfo
  const listenerSpy = jest
    .spyOn(booleanEvents, "addEventListener")
    .mockImplementation((name, listener) => {
      listeners.set(name, listener)
      return { remove }
    })
  jest
    .spyOn(AccessibilityInfo, "isScreenReaderEnabled")
    .mockResolvedValue(false)
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true)
  function Preferences() {
    const preferences = useAccessibilityPreferences()
    return (
      <Text>
        {String(preferences.screenReaderEnabled)}:
        {String(preferences.reduceMotionEnabled)}
      </Text>
    )
  }
  const view = render(<Preferences />)
  await act(async () => {})
  act(() => listeners.get("screenReaderChanged")?.(true))
  expect(screen.getByText("true:true")).toBeTruthy()
  view.unmount()
  expect(remove).toHaveBeenCalledTimes(2)
  listenerSpy.mockRestore()
  jest.restoreAllMocks()
})

function press(element: Parameters<typeof fireEvent.press>[0]) {
  fireEvent.press(element, { nativeEvent: {}, isDefaultPrevented: () => false })
}

test("StrictMode replay neither requests a change nor loses uncontrolled state", () => {
  const onCheckedChange = jest.fn()
  render(
    <React.StrictMode>
      <Checkbox
        accessibilityLabel="Terms"
        defaultChecked
        onCheckedChange={onCheckedChange}
      />
    </React.StrictMode>
  )
  expect(onCheckedChange).not.toHaveBeenCalled()
  press(screen.getByRole("checkbox"))
  expect(screen.getByRole("checkbox")).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ checked: false })
  )
  expect(onCheckedChange).toHaveBeenCalledTimes(1)
})

test("modal initial and return focus use native accessibility events", () => {
  const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent")
  render(
    <Dialog>
      <DialogTrigger>
        <Text>Open</Text>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
        <DialogClose>
          <Text>Close</Text>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
  press(screen.getByRole("button", { name: "Open" }))
  fireEvent(screen.UNSAFE_getByType(Modal), "show", { nativeEvent: {} })
  expect(focus).toHaveBeenCalledWith(expect.anything(), "focus")
  focus.mockClear()
  press(screen.getByRole("button", { name: "Close" }))
  fireEvent(screen.UNSAFE_getByType(Modal), "dismiss")
  expect(focus).toHaveBeenCalledWith(expect.anything(), "focus")
  focus.mockRestore()
})

test("dialog supporting text is explicitly exposed to native accessibility", () => {
  render(
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription>Changes apply to this device.</DialogDescription>
      </DialogContent>
    </Dialog>
  )
  expect(screen.getByText("Changes apply to this device.")).toHaveProp(
    "accessible",
    true
  )
})

function Sections({
  multiple = false,
  cancel = false,
}: {
  multiple?: boolean
  cancel?: boolean
}) {
  return (
    <Accordion
      multiple={multiple}
      onValueChange={(_value, details) => {
        if (cancel) {
          details.cancel()
        }
      }}
    >
      <AccordionItem value="one">
        <AccordionTrigger>
          <Text>First section</Text>
        </AccordionTrigger>
        <AccordionPanel keepMounted>
          <Text>First content</Text>
        </AccordionPanel>
      </AccordionItem>
      <AccordionItem value="two">
        <AccordionTrigger>
          <Text>Second section</Text>
        </AccordionTrigger>
        <AccordionPanel keepMounted>
          <Text>Second content</Text>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

test("a single accordion closes the previous panel and isolates hidden content", () => {
  render(<Sections />)
  press(screen.getByRole("button", { name: "First section" }))
  expect(screen.getByText("First content")).toBeTruthy()
  press(screen.getByRole("button", { name: "Second section" }))
  expect(screen.queryByText("First content")).toBeNull()
  expect(screen.getByText("Second content")).toBeTruthy()
  expect(screen.getByRole("button", { name: "Second section" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ expanded: true })
  )
})

test("a multiple accordion preserves expanded siblings and allows collapse", () => {
  render(<Sections multiple />)
  press(screen.getByRole("button", { name: "First section" }))
  press(screen.getByRole("button", { name: "Second section" }))
  expect(screen.getByText("First content")).toBeTruthy()
  expect(screen.getByText("Second content")).toBeTruthy()
  press(screen.getByRole("button", { name: "First section" }))
  expect(screen.queryByText("First content")).toBeNull()
  expect(screen.getByText("Second content")).toBeTruthy()
})

test("an accordion owner can cancel expansion", () => {
  render(<Sections cancel />)
  press(screen.getByRole("button", { name: "First section" }))
  expect(screen.queryByText("First content")).toBeNull()
  expect(screen.getByRole("button", { name: "First section" })).toHaveProp(
    "accessibilityState",
    expect.objectContaining({ expanded: false })
  )
})
