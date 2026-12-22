import {
  segmentedControl,
  type SegmentedControlController,
  type SegmentedControlItemProps,
  type SegmentedControlItemState,
  type SegmentedControlOptions,
  type SegmentedControlState,
} from "@ui-sdk/core/segmented-control"
import * as React from "react"
import { controlRender, FieldContext, useJoinField } from "./field-context"
import { useToolbarScope } from "./toolbar-context"
import { usePart, usePrimitive, type PartProps } from "./use-primitive"

/**
 * A row of options where exactly one is on, like a radio group drawn as
 * buttons, with an indicator that slides to the checked item.
 * `T` is inferred from `value`, `defaultValue` or `onValueChange`.
 * @experimental
 */
function SegmentedControl<T extends string = string>({
  value,
  defaultValue,
  onValueChange,
  disabled,
  readOnly,
  required,
  name,
  form,
  loop,
  orientation,
  controller,
  debug,
  render,
  ...props
}: SegmentedControlOptions<T> & PartProps<"view", SegmentedControlState>) {
  const field = useJoinField(React.useContext(FieldContext))
  const toolbar = useToolbarScope()
  const control = usePrimitive(segmentedControl, {
    value,
    defaultValue,
    onValueChange: onValueChange as SegmentedControlOptions["onValueChange"],
    disabled: disabled || field?.disabled,
    readOnly,
    required,
    name: name ?? field?.name,
    form,
    loop,
    orientation,
    controller: controller as SegmentedControlController | undefined,
    debug,
    toolbar,
  })
  return usePart(
    control,
    "root",
    {},
    { ...props, render: controlRender(field, "view", render) }
  )
}

/**
 * One option, and the hidden native radio that takes part in the form.
 * @experimental
 */
function SegmentedControlItem({
  value,
  disabled,
  render,
  ...props
}: Omit<PartProps<"button", SegmentedControlItemState>, "value" | "onSelect"> &
  SegmentedControlItemProps) {
  return usePart(
    segmentedControl,
    "item",
    { value, disabled },
    { ...props, render: render },
    "button"
  )
}

export { createSegmentedControlController } from "@ui-sdk/core/segmented-control"
export type {
  SegmentedControlApi,
  SegmentedControlChangeOptions,
  SegmentedControlController,
  SegmentedControlDirection,
  SegmentedControlIndicatorProps,
  SegmentedControlIndicatorState,
  SegmentedControlItemProps,
  SegmentedControlItemState,
  SegmentedControlOptions,
  SegmentedControlOrientation,
  SegmentedControlPrimitive,
  SegmentedControlState,
  SegmentedControlValueChangeReason,
} from "@ui-sdk/core/segmented-control"

export { SegmentedControl, SegmentedControlItem }
