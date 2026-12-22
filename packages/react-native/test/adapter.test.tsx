import { act, fireEvent, render, screen } from "@testing-library/react-native"
import * as React from "react"
import {
  AccessibilityInfo,
  Pressable,
  Text,
  TextInput,
  type HostInstance,
} from "react-native"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselViewport,
} from "../src/carousel"
import { Combobox, ComboboxContent, ComboboxInput } from "../src/combobox"
import { Dialog, DialogContent, DialogTrigger } from "../src/dialog"
import { Field, FieldControl, FieldError, FieldLabel } from "../src/field"
import { Input } from "../src/input"
import {
  NumberInput,
  NumberInputControl,
  NumberInputIncrement,
} from "../src/number-input"
import { OTPInput } from "../src/otp-input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "../src/slider"
import { placeElements } from "./drag"

const Words = ({ text }: { text: string }) => <Text>{text}</Text>

test("a control follows its disabled prop both ways", async () => {
  const controls = (disabled: boolean) => (
    <>
      <NumberInput disabled={disabled}>
        <NumberInputControl testID="number" />
      </NumberInput>
      <PasswordInput disabled={disabled}>
        <PasswordInputControl testID="password" />
      </PasswordInput>
      <OTPInput aria-label="Code" disabled={disabled} maxLength={4}>
        {null}
      </OTPInput>
      <Carousel aria-label="Photos" disabled={disabled}>
        <CarouselViewport testID="carousel">
          <CarouselContent>
            <CarouselItem />
          </CarouselContent>
        </CarouselViewport>
      </Carousel>
    </>
  )
  const { rerender } = await render(controls(false))
  for (const disabled of [true, false]) {
    await rerender(controls(disabled))
    for (const field of [
      screen.getByTestId("number"),
      screen.getByTestId("password"),
      screen.getByLabelText("Code"),
    ]) {
      expect(field.props.editable).toBe(!disabled)
    }
    expect(screen.getByTestId("carousel").props.scrollEnabled).toBe(!disabled)
  }
})

test("a label whose words are in a component is named by its aria-label", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {})
  await render(
    <>
      <Field>
        <FieldLabel aria-label="Name">
          <Words text="Name" />
        </FieldLabel>
        <FieldControl testID="named" />
      </Field>
      <Field>
        <FieldLabel>
          <Words text="Email" />
        </FieldLabel>
        <FieldControl testID="unnamed" />
      </Field>
    </>
  )
  expect(screen.getByTestId("named").props["aria-label"]).toBe("Name")
  expect(screen.getByTestId("unnamed").props["aria-label"]).toBeUndefined()
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0][0]).toContain("aria-label")
  warn.mockRestore()
})

test("an element of the app's own gets the resolved name, role and disabled state", async () => {
  const onPress = jest.fn()
  await render(
    <>
      <Field>
        <FieldLabel>Phone</FieldLabel>
        <FieldControl render={<TextInput testID="phone" />} />
      </Field>
      <Dialog>
        <DialogTrigger disabled onPress={onPress} render={<Pressable />}>
          <Text>Open</Text>
        </DialogTrigger>
      </Dialog>
    </>
  )
  expect(screen.getByTestId("phone").props["aria-label"]).toBe("Phone")
  const trigger = screen.getByRole("button", { name: "Open" })
  expect(trigger).toBeDisabled()
  await fireEvent.press(trigger)
  expect(onPress).not.toHaveBeenCalled()
})

test("accessibilityLabel names a part like aria-label does", async () => {
  await render(
    <>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input testID="input" accessibilityLabel="Full name" />
      </Field>
      <Slider defaultValue={20}>
        <SliderThumb accessibilityLabel="Volume" />
      </Slider>
    </>
  )
  expect(screen.getByTestId("input").props["aria-label"]).toBe("Full name")
  expect(screen.getByRole("slider", { name: "Volume" })).toBeTruthy()
})

test("a combobox gives an app's ref back to the field, and reports no blur as it opens", async () => {
  const ref = React.createRef<HostInstance>()
  await render(
    <Combobox items={["Apple"]}>
      <ComboboxInput ref={ref} testID="field" onBlur={jest.fn()} />
      <ComboboxContent testID="popup" />
    </Combobox>
  )
  const resting = ref.current
  expect(resting).toBeTruthy()
  await fireEvent(screen.getByTestId("field"), "focus")
  const fields = screen.getAllByTestId("field", { includeHiddenElements: true })
  const behind = fields.find(({ props }) => props.caretHidden)
  expect(behind?.props.onBlur).toBeUndefined()
  expect(ref.current).toBeTruthy()
  expect(ref.current).not.toBe(resting)
  await fireEvent.press(
    screen.getByTestId("ui-sdk-outside", { includeHiddenElements: true })
  )
  expect(ref.current).toBe(resting)
})

test("a second finger leaves a drag alone, and the app's responder props still run", async () => {
  placeElements({})
  const onValueChange = jest.fn()
  const onResponderMove = jest.fn()
  await render(
    <Slider defaultValue={50} onValueChange={onValueChange}>
      <SliderControl testID="control" onResponderMove={onResponderMove}>
        <SliderTrack>
          <SliderThumb aria-label="Volume" />
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
  const control = screen.getByTestId("control")
  const at = (pageX: number, identifier: number) => ({
    nativeEvent: { pageX, pageY: 0, identifier, touches: [] },
  })
  await fireEvent(control, "responderGrant", at(50, 0))
  onValueChange.mockClear()
  await fireEvent(control, "responderMove", at(95, 1))
  expect(onValueChange).not.toHaveBeenCalled()
  expect(onResponderMove).toHaveBeenCalledTimes(1)
})

test("a disabled slider leaves the touch to what's around it", async () => {
  await render(
    <Slider disabled>
      <SliderControl testID="control" />
    </Slider>
  )
  const { onStartShouldSetResponder } = screen.getByTestId("control").props
  expect(onStartShouldSetResponder()).toBe(false)
})

test("a step button whose press is prevented doesn't step", async () => {
  await render(
    <NumberInput defaultValue={2}>
      <NumberInputControl testID="number" />
      <NumberInputIncrement
        testID="more"
        onPress={(event) => event.preventDefault()}
      />
    </NumberInput>
  )
  let isPrevented = false
  await fireEvent.press(screen.getByTestId("more"), {
    preventDefault: () => (isPrevented = true),
    isDefaultPrevented: () => isPrevented,
  })
  expect(screen.getByTestId("number").props.value).toBe("2")
})

test("an error that mounts later is announced, and one there from the start isn't", async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {})
  const form = (error?: string) => (
    <>
      <Field invalid>
        <FieldError>There already</FieldError>
      </Field>
      <Field invalid={!!error}>
        <FieldControl />
        {error && <FieldError>{error}</FieldError>}
      </Field>
    </>
  )
  const { rerender } = await render(form())
  expect(announce).not.toHaveBeenCalled()
  await rerender(form("Enter a name"))
  expect(announce.mock.calls).toEqual([["Enter a name"]])
  announce.mockRestore()
})

test("an open popup keeps its name when its title is a component", async () => {
  await render(
    <Dialog defaultOpen>
      <DialogContent testID="content" aria-label="Rename">
        <Words text="Rename" />
      </DialogContent>
    </Dialog>
  )
  await act(async () => {})
  expect(screen.getByTestId("content").props["aria-label"]).toBe("Rename")
})
