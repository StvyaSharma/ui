import type {
  InteractionDetails,
  InteractionOptions,
} from "../kernel/interaction"
import { createInteraction } from "../kernel/interaction"

/** Numeric bounds and stepping for host-independent controls. @experimental */
type NativeRangeOptions = InteractionOptions<number> & {
  /** The lowest accepted value; defaults to zero. */
  min?: number
  /** The highest accepted value; defaults to one hundred. */
  max?: number
  /** The distance between values; defaults to one. */
  step?: number
}

/** Clamps and snaps a value to a finite range, avoiding decimal drift. @experimental */
function normalizeRange(
  value: number,
  options: Pick<NativeRangeOptions, "min" | "max" | "step">
) {
  const min = options.min ?? 0
  const max = options.max ?? 100
  const step = options.step ?? 1
  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    max < min ||
    !Number.isFinite(step) ||
    step <= 0
  ) {
    throw new RangeError(
      "A range requires finite min <= max and a positive step."
    )
  }
  const finite = Number.isFinite(value) ? value : min
  const clamped = Math.max(min, Math.min(max, finite))
  const snapped = Number(
    (min + Math.round((clamped - min) / step) * step).toPrecision(15)
  )
  return Math.max(min, Math.min(max, snapped))
}

/** Creates range behavior for sliders, ratings, and number inputs. @experimental */
function createNativeRange(initial: NativeRangeOptions) {
  let options = initial
  const normalized = (next: NativeRangeOptions) => ({
    ...next,
    value:
      next.value === undefined ? undefined : normalizeRange(next.value, next),
    defaultValue: normalizeRange(next.defaultValue ?? next.min ?? 0, next),
  })
  const interaction = createInteraction(normalized(initial), initial.min ?? 0)
  const getValue = () => normalizeRange(interaction.getValue(), options)
  const setValue = (
    value: number,
    details: Parameters<typeof interaction.change>[1] = {
      reason: "programmatic",
    }
  ) => {
    const next = normalizeRange(value, options)
    return next === getValue() ? false : interaction.change(next, details)
  }
  return {
    getValue,
    subscribe: interaction.subscribe,
    update(next: NativeRangeOptions) {
      options = next
      interaction.update(normalized(next))
    },
    setValue,
    increment(details?: Partial<Pick<InteractionDetails, "source" | "event">>) {
      return setValue(getValue() + (options.step ?? 1), {
        ...details,
        reason: "increment",
      })
    },
    decrement(details?: Partial<Pick<InteractionDetails, "source" | "event">>) {
      return setValue(getValue() - (options.step ?? 1), {
        ...details,
        reason: "decrement",
      })
    },
  }
}

export { createNativeRange, normalizeRange, type NativeRangeOptions }
