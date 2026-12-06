import type { NativeViewProps as ViewProps } from "./native-props"
import * as React from "react"
import { I18nManager, View } from "react-native"
import {
  createNativeRange,
  normalizeRange,
  type NativeRangeOptions,
} from "@ui-sdk/core/native"

/**
 * A horizontal slider supporting touch, RTL, and screen reader adjustment.
 * Supply an accessibilityLabel and draw its track and thumb as children.
 * @experimental
 */
function Slider({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  readOnly,
  onLayout,
  onResponderGrant,
  onResponderMove,
  onAccessibilityAction,
  accessibilityValue,
  children,
  ...props
}: Omit<ViewProps, "children"> &
  NativeRangeOptions & {
    /** Receives the current value for drawing a track and thumb. */
    children?:
      | React.ReactNode
      | ((state: { value: number; fraction: number }) => React.ReactNode)
  }) {
  const options = {
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    step,
    disabled,
    readOnly,
  }
  const [range] = React.useState(() => createNativeRange(options))
  const [, refresh] = React.useReducer((version: number) => version + 1, 0)
  const width = React.useRef(0)
  React.useLayoutEffect(() => range.subscribe(refresh), [range])
  React.useLayoutEffect(() => {
    range.update(options)
  })
  const current = normalizeRange(value ?? range.getValue(), options)
  const fraction = max === min ? 0 : (current - min) / (max - min)
  const move = (location: number, event: unknown) => {
    if (width.current > 0) {
      const progress = location / width.current
      range.setValue(
        min + (I18nManager.isRTL ? 1 - progress : progress) * (max - min),
        { reason: "input", event }
      )
    }
  }
  return (
    <View
      {...props}
      accessible
      accessibilityRole="adjustable"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityValue={{ ...accessibilityValue, min, max, now: current }}
      accessibilityActions={
        disabled || readOnly
          ? []
          : [{ name: "increment" }, { name: "decrement" }]
      }
      onAccessibilityAction={(event) => {
        onAccessibilityAction?.(event)
        if (event.isDefaultPrevented()) {
          return
        }
        if (event.nativeEvent.actionName === "increment") {
          range.increment({ source: "accessibility", event })
        } else if (event.nativeEvent.actionName === "decrement") {
          range.decrement({ source: "accessibility", event })
        }
      }}
      onLayout={(event) => {
        width.current = event.nativeEvent.layout.width
        onLayout?.(event)
      }}
      onStartShouldSetResponder={() => !disabled && !readOnly}
      onResponderGrant={(event) => {
        onResponderGrant?.(event)
        if (!event.isDefaultPrevented()) {
          move(event.nativeEvent.locationX, event)
        }
      }}
      onResponderMove={(event) => {
        onResponderMove?.(event)
        if (!event.isDefaultPrevented()) {
          move(event.nativeEvent.locationX, event)
        }
      }}
    >
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {typeof children === "function"
          ? children({ value: current, fraction })
          : children}
      </View>
    </View>
  )
}

export { Slider }
export type { NativeRangeOptions as SliderOptions } from "@ui-sdk/core/native"
