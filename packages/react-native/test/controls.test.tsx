import { definePrimitive } from "@ui-sdk/core"
import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "../src/accordion"
import { Avatar, AvatarFallback, AvatarImage } from "../src/avatar"
import { Button } from "../src/button"
import { Checkbox, CheckboxGroup, CheckboxIndicator } from "../src/checkbox"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "../src/collapsible"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../src/field"
import { createInputController, Input } from "../src/input"
import { Meter, MeterIndicator, MeterLabel, MeterValue } from "../src/meter"
import { createParts } from "../src/primitive"
import { Progress, ProgressIndicator, ProgressLabel } from "../src/progress"
import { Radio, RadioGroup, RadioIndicator } from "../src/radio"
import { Rating, RatingItem } from "../src/rating"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "../src/segmented-control"
import { Separator } from "../src/separator"
import {
  Stepper,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperTrigger,
} from "../src/stepper"
import { createSwitchController, Switch, SwitchThumb } from "../src/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"
import { Textarea } from "../src/textarea"
import { Toggle, ToggleGroup } from "../src/toggle"
import { Toolbar, ToolbarButton } from "../src/toolbar"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)

test("a switch turns on, reports a touch and follows its controller", async () => {
  const onCheckedChange = jest.fn()
  const controller = createSwitchController()
  await render(
    <Switch
      aria-label="Wi-Fi"
      onCheckedChange={onCheckedChange}
      controller={controller}
    >
      <SwitchThumb
        testID="thumb"
        style={(state) => ({ left: state.checked ? 20 : 0 })}
      />
    </Switch>
  )
  const control = screen.getByRole("switch", { name: "Wi-Fi" })
  expect(control).not.toBeChecked()
  await press(control)
  expect(control).toBeChecked()
  expect(onCheckedChange).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ reason: "press", source: "touch" })
  )
  expect(screen.getByTestId("thumb")).toHaveStyle({ left: 20 })
  await act(() => void controller.setChecked(false))
  expect(control).not.toBeChecked()
})

test("a disabled switch ignores presses, and a controlled one waits for its prop", async () => {
  const onCheckedChange = jest.fn()
  await render(
    <>
      <Switch aria-label="Off" disabled onCheckedChange={onCheckedChange} />
      <Switch aria-label="Held" checked={false} />
    </>
  )
  await press(screen.getByRole("switch", { name: "Off" }))
  expect(onCheckedChange).not.toHaveBeenCalled()
  expect(screen.getByRole("switch", { name: "Off" })).toBeDisabled()
  await press(screen.getByRole("switch", { name: "Held" }))
  expect(screen.getByRole("switch", { name: "Held" })).not.toBeChecked()
})

test("an onPress that prevents the default skips the built-in press", async () => {
  await render(
    <Switch aria-label="Wi-Fi" onPress={(event) => event.preventDefault()} />
  )
  let prevented = false
  await fireEvent.press(screen.getByRole("switch"), {
    preventDefault: () => (prevented = true),
    isDefaultPrevented: () => prevented,
  })
  expect(screen.getByRole("switch")).not.toBeChecked()
})

test("a checkbox group checks all, some and none", async () => {
  await render(
    <CheckboxGroup allValues={["a", "b"]} defaultValue={["a"]}>
      <Checkbox parent aria-label="All">
        <CheckboxIndicator testID="mark" />
      </Checkbox>
      <Checkbox value="a" aria-label="A" />
      <Checkbox value="b" aria-label="B" />
    </CheckboxGroup>
  )
  const all = screen.getByRole("checkbox", { name: "All" })
  expect(all).toBePartiallyChecked()
  await press(all)
  expect(screen.getByRole("checkbox", { name: "B" })).toBeChecked()
  await press(all)
  expect(screen.getByRole("checkbox", { name: "A" })).not.toBeChecked()
})

test("a radio group keeps one choice", async () => {
  const onValueChange = jest.fn()
  await render(
    <RadioGroup defaultValue="a" onValueChange={onValueChange}>
      <Radio value="a" aria-label="A">
        <RadioIndicator testID="a" />
      </Radio>
      <Radio value="b" aria-label="B">
        <RadioIndicator testID="b" />
      </Radio>
    </RadioGroup>
  )
  expect(screen.queryByTestId("b")).toBeNull()
  await press(screen.getByRole("radio", { name: "B" }))
  expect(screen.getByRole("radio", { name: "B" })).toBeChecked()
  expect(screen.getByRole("radio", { name: "A" })).not.toBeChecked()
  expect(screen.getByTestId("b")).toBeTruthy()
  expect(screen.queryByTestId("a")).toBeNull()
  expect(onValueChange).toHaveBeenCalledTimes(1)
})

test("a segmented control, a toggle, a toggle group and a rating change on press", async () => {
  await render(
    <>
      <SegmentedControl defaultValue="day">
        <SegmentedControlItem value="day" aria-label="Day" />
        <SegmentedControlItem value="week" aria-label="Week" />
      </SegmentedControl>
      <Toggle aria-label="Bold" />
      <ToggleGroup defaultValue={["left"]}>
        <Toggle value="left" aria-label="Left" />
        <Toggle value="right" aria-label="Right" />
      </ToggleGroup>
      <Rating defaultValue={2}>
        <RatingItem style={(state) => ({ opacity: state.fill })} />
      </Rating>
    </>
  )
  await press(screen.getByRole("radio", { name: "Week" }))
  expect(screen.getByRole("radio", { name: "Week" })).toBeChecked()
  await press(screen.getByRole("button", { name: "Bold" }))
  expect(screen.getByRole("button", { name: "Bold" })).toBeSelected()
  await press(screen.getByRole("button", { name: "Right" }))
  expect(screen.getByRole("button", { name: "Right" })).toBeSelected()
  expect(screen.getByRole("button", { name: "Left" })).not.toBeSelected()
  const four = screen.getByRole("radio", { name: /4/ })
  await press(four)
  expect(four).toBeChecked()
})

test("tabs show one panel", async () => {
  await render(
    <Tabs defaultValue="one">
      <TabsList>
        <TabsTab value="one">
          <Text>One</Text>
        </TabsTab>
        <TabsTab value="two">
          <Text>Two</Text>
        </TabsTab>
      </TabsList>
      <TabsPanel value="one">
        <Text>First</Text>
      </TabsPanel>
      <TabsPanel value="two">
        <Text>Second</Text>
      </TabsPanel>
    </Tabs>
  )
  expect(screen.getByRole("tab", { name: "One" })).toBeSelected()
  await press(screen.getByRole("tab", { name: "Two" }))
  expect(screen.getByText("Second")).toBeTruthy()
  expect(screen.queryByText("First")).toBeNull()
})

test("an accordion opens one item, and a collapsible toggles", async () => {
  await render(
    <>
      <Accordion defaultValue={["a"]}>
        {["a", "b"].map((value) => (
          <AccordionItem key={value} value={value}>
            <AccordionHeader>
              <AccordionTrigger aria-label={value} />
            </AccordionHeader>
            <AccordionPanel>
              <Text>{`panel ${value}`}</Text>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
      <Collapsible>
        <CollapsibleTrigger aria-label="more" />
        <CollapsiblePanel>
          <Text>details</Text>
        </CollapsiblePanel>
      </Collapsible>
    </>
  )
  await press(screen.getByRole("button", { name: "b" }))
  expect(screen.getByText("panel b")).toBeTruthy()
  expect(screen.queryByText("panel a")).toBeNull()
  const more = screen.getByRole("button", { name: "more" })
  expect(more).toBeCollapsed()
  await press(more)
  expect(more).toBeExpanded()
  expect(screen.getByText("details")).toBeTruthy()
})

test("progress and meter report their value, name and width", async () => {
  await render(
    <>
      <Progress value={40}>
        <ProgressLabel>Upload</ProgressLabel>
        <ProgressIndicator testID="bar" />
      </Progress>
      <Meter value={50}>
        <MeterLabel>Disk</MeterLabel>
        <MeterIndicator />
        <MeterValue />
      </Meter>
      <Separator testID="line" />
    </>
  )
  const bar = screen.getByRole("progressbar", { name: "Upload" })
  expect(bar).toHaveAccessibilityValue({ now: 40, min: 0, max: 100 })
  expect(screen.getByTestId("bar")).toHaveStyle({ width: "40%" })
  expect(screen.getByText("50%", { includeHiddenElements: true })).toBeTruthy()
})

test("a button waits for its Promise and ignores presses meanwhile", async () => {
  let finish = () => {}
  const onPress = jest.fn(
    () => new Promise<void>((resolve) => (finish = resolve))
  )
  await render(<Button onPress={onPress} aria-label="Save" />)
  const button = screen.getByRole("button", { name: "Save" })
  await press(button)
  await press(button)
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(button).toBeBusy()
  await act(async () => finish())
  expect(button).not.toBeBusy()
})

test("an avatar shows its fallback until the image loads", async () => {
  await render(
    <Avatar>
      <AvatarImage
        source={{ uri: "https://example.com/a.png" }}
        alt="Ada"
        testID="image"
      />
      <AvatarFallback>
        <Text>AL</Text>
      </AvatarFallback>
    </Avatar>
  )
  expect(screen.getByText("AL")).toBeTruthy()
  await fireEvent(
    screen.getByTestId("image", { includeHiddenElements: true }),
    "load"
  )
  expect(screen.queryByText("AL")).toBeNull()
})

test("a field names, describes and reports errors on its input", async () => {
  const onValueChange = jest.fn()
  const field = (invalid: boolean) => (
    <Field invalid={invalid}>
      <FieldLabel>Email</FieldLabel>
      <FieldControl onValueChange={onValueChange} testID="input" />
      <FieldDescription>We never share it.</FieldDescription>
      <FieldError>Enter an email.</FieldError>
    </Field>
  )
  const { rerender } = await render(field(false))
  const input = screen.getByTestId("input")
  expect(input).toHaveAccessibleName("Email")
  expect(input.props.accessibilityHint).toBe("We never share it.")
  expect(screen.queryByText("Enter an email.")).toBeNull()
  await fireEvent.changeText(input, "ada")
  expect(onValueChange).toHaveBeenCalledWith(
    "ada",
    expect.objectContaining({ reason: "input-change", source: "touch" })
  )
  await rerender(field(true))
  expect(screen.getByText("Enter an email.")).toBeTruthy()
  expect(input.props.accessibilityHint).toContain("Enter an email.")
})

test("an input follows its controller, and a canceled change keeps the text", async () => {
  const controller = createInputController()
  await render(
    <>
      <Input defaultValue="a" controller={controller} testID="input" />
      <Textarea
        defaultValue="kept"
        onValueChange={(_, details) => details.cancel()}
        testID="area"
      />
    </>
  )
  await act(() => void controller.setValue("b"))
  expect(screen.getByTestId("input").props.value).toBe("b")
  await fireEvent.changeText(screen.getByTestId("area"), "lost")
  expect(screen.getByTestId("area").props.value).toBe("kept")
})

test("a stepper moves on, and a toolbar disables its buttons", async () => {
  await render(
    <>
      <Stepper defaultValue="a">
        <StepperList>
          {["a", "b"].map((value) => (
            <StepperItem key={value} value={value}>
              <StepperTrigger aria-label={value} />
            </StepperItem>
          ))}
        </StepperList>
        <StepperPanel value="a">
          <Text>step a</Text>
        </StepperPanel>
        <StepperPanel value="b">
          <Text>step b</Text>
        </StepperPanel>
        <StepperNext aria-label="Next" />
      </Stepper>
      <Toolbar disabled>
        <ToolbarButton aria-label="Cut" />
      </Toolbar>
    </>
  )
  await press(screen.getByRole("button", { name: "Next" }))
  expect(screen.getByText("step b")).toBeTruthy()
  expect(screen.getByRole("button", { name: "Cut" })).toBeDisabled()
})

test("a primitive of your own renders through createParts", async () => {
  const like = definePrimitive({
    name: "like",
    options: { defaultLiked: "boolean" },
    state: (options: { defaultLiked?: boolean }) => ({
      liked: !!options.defaultLiked,
    }),
    api: ({ store }) => ({
      toggle: () => store.set({ liked: !store.get().liked }),
    }),
    slots: (slot) => ({
      root: slot<{}, { liked: boolean }>({
        role: "button",
        focus: "native",
        state: (state) => ({ liked: state.liked }),
        attrs: (state) => ({ "aria-pressed": String(state.liked) }),
        press: ({ api }) => api.toggle(),
      }),
    }),
  })
  const { Root: Like } = createParts(like, { root: "button" })
  await render(
    <Like aria-label="Like">
      {(state) => <Text>{state.liked ? "liked" : "not yet"}</Text>}
    </Like>
  )
  await press(screen.getByRole("button", { name: "Like" }))
  expect(screen.getByText("liked")).toBeTruthy()
})
