import type { PropsOf } from "@ui-sdk/core"
import {
  fieldGroup,
  field as fieldPrimitive,
  fieldSet,
  type FieldDescriptionState,
  type FieldErrorProps,
  type FieldErrorState,
  type FieldOptions,
  type FieldSetOptions,
  type FieldSetState,
  type FieldState,
} from "@ui-sdk/core/field"
import * as React from "react"
import { createContext } from "./contexts"
import { FieldContext } from "./field-context"
import { Input, type InputProps } from "./input"
import { useAnnouncement } from "./announce"
import {
  extendHandle,
  renderElement,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

type FieldHandle = PrimitiveHandle<typeof fieldPrimitive>
type FieldSetHandle = PrimitiveHandle<typeof fieldSet>

// What a FieldDescription describes: the nearest Field, or a FieldSet when no Field is closer.
const DescribedContext = createContext<FieldHandle | FieldSetHandle | null>(
  null
)

// Whether the field was on screen before, so an error that mounts later is announced.
const ShownContext = createContext({ current: false })

// A part tells its field its id, so the control can take its text.
function useRegister(register: () => (() => void) | undefined, id: string) {
  React.useEffect(register, [id])
}

/**
 * A control with its label, description and errors.
 * @experimental
 */
function Field({
  name,
  disabled,
  invalid,
  debug,
  ...props
}: FieldOptions & PartProps<"view", FieldState>) {
  const field = usePrimitive(fieldPrimitive, { name, disabled, invalid, debug })
  const context = React.useMemo(
    () => extendHandle(field, { name, disabled }),
    [field, name, disabled]
  )
  React.useLayoutEffect(() => field.api.internal.wire({}), [field.api])
  const shown = React.useRef(false)
  React.useEffect(() => {
    shown.current = true
    return () => {
      shown.current = false
    }
  }, [])
  return (
    <FieldContext.Provider value={context}>
      <ShownContext.Provider value={shown}>
        <DescribedContext.Provider value={field}>
          {usePart(field, "root", {}, props, "view")}
        </DescribedContext.Provider>
      </ShownContext.Provider>
    </FieldContext.Provider>
  )
}

function useField(part: string) {
  const field = React.useContext(FieldContext)
  if (!field) {
    throw new Error(`${part} must be used inside <Field>.`)
  }
  return field
}

/**
 * Names the field's control. A screen reader reads it with the control.
 * @experimental
 */
function FieldLabel(props: PartProps<"text", FieldState>) {
  const field = useField("FieldLabel")
  const id = props.id ?? `${field.api.id}-label`
  useRegister(() => field.api.internal.register("labels", id), id)
  const { render, onPress } = props
  return usePart(
    field,
    "label",
    { id },
    {
      ...props,
      // Core's press looks for the control on the page.
      render: (own: Record<string, any>, state: FieldState) =>
        renderElement("text", { ...own, onPress }, render, state),
    },
    "text"
  )
}

/**
 * Help text for the field's control, or for a `FieldSet`. A screen reader reads it after the control's name.
 * @experimental
 */
function FieldDescription(props: PartProps<"text", FieldDescriptionState>) {
  const described = React.useContext(DescribedContext)
  const value = React.useId()
  if (!described) {
    throw new Error(
      "FieldDescription must be used inside <Field> or <FieldSet>."
    )
  }
  // A field set's description slot takes the same props.
  const owner = described as FieldHandle
  const id = props.id ?? `${owner.instance.id}-description-${value}`
  const { api } = described
  useRegister(
    () =>
      "register" in api
        ? api.register("descriptions", id)
        : api.internal.register("descriptions", id),
    id
  )
  return usePart(
    owner,
    "description",
    { id, value } as PropsOf<typeof fieldPrimitive, "description">,
    props,
    "text"
  )
}

/**
 * Says what's wrong, while the field is invalid. A screen reader reads it with the control, and announces it as it appears.
 * @experimental
 */
function FieldError({
  match,
  ...props
}: PartProps<"text", FieldErrorState> & FieldErrorProps) {
  const field = useField("FieldError")
  const value = React.useId()
  const id = props.id ?? `${field.api.id}-error-${value}`
  const error = usePart(
    field,
    "error",
    { id, value, match } as PropsOf<typeof fieldPrimitive, "error">,
    props,
    "text"
  )
  const isShown = error !== null && !!error
  useRegister(
    () => (isShown ? field.api.internal.register("errors", id) : undefined),
    `${id} ${isShown}`
  )
  const shown = React.useContext(ShownContext)
  useAnnouncement(isShown ? props.children : undefined, shown)
  return error
}

/**
 * The field's text input. Other controls, like `Select`, join the field themselves.
 * @experimental
 */
const FieldControl = Input

/**
 * Groups related fields under a legend.
 * @experimental
 */
function FieldSet({
  disabled,
  debug,
  ...props
}: FieldSetOptions & PartProps<"view", FieldSetState>) {
  const set = usePrimitive(fieldSet, { disabled, debug })
  return (
    <DescribedContext.Provider value={set}>
      {usePart(set, "set", {}, props, "view")}
    </DescribedContext.Provider>
  )
}

/**
 * Names a `FieldSet`.
 * @experimental
 */
function FieldLegend(props: PartProps<"text", FieldSetState>) {
  const set = React.useContext(DescribedContext) as FieldSetHandle | null
  const made = React.useId()
  const id = props.id ?? made
  useRegister(() => set?.api.register("legends", id), id)
  return usePart(fieldSet, "legend", { id }, props, "text")
}

/**
 * Lays out several fields.
 * @experimental
 */
function FieldGroup(props: PartProps<"view">) {
  return usePart(usePrimitive(fieldGroup, {}), "group", {}, props, "view")
}

export type {
  FieldApi,
  FieldDescriptionState,
  FieldErrorProps,
  FieldErrorState,
  FieldOptions,
  FieldPrimitive,
  FieldSetOptions,
  FieldSetPrimitive,
  FieldSetState,
  FieldState,
} from "@ui-sdk/core/field"
export { useFieldControl } from "./field-context"

export {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  type InputProps as FieldControlProps,
}
