import { createStore, sameValue } from "./store"

/** Describes a cancellable change without depending on a browser event. @experimental */
type InteractionDetails = {
  /** The interaction that requested the change. */
  reason:
    "press" | "input" | "increment" | "decrement" | "dismiss" | "programmatic"
  /** Whether assistive technology, a person, or code requested it. */
  source: "user" | "accessibility" | "programmatic"
  /** The host's original event, when available. */
  event?: unknown
  /** Prevents an uncontrolled state write. */
  cancel: () => void
  /** Whether a callback has canceled the change. */
  readonly canceled: boolean
}

/** Controlled and uncontrolled state shared by native behaviors. @experimental */
type InteractionOptions<Value> = {
  /** A controlled value; undefined lets the behavior own its state. */
  value?: Value
  /** The initial uncontrolled value. Later changes are ignored. */
  defaultValue?: Value
  /** Runs before a change commits and can cancel it. */
  onValueChange?: (value: Value, details: InteractionDetails) => void
  /** Prevents user and accessibility changes. */
  disabled?: boolean
  /** Exposes the current value while preventing edits. */
  readOnly?: boolean
}

/**
 * Owns one value without elements, events, or framework dependencies.
 * Updating options never calls the change callback.
 * @experimental
 */
function createInteraction<Value>(
  initial: InteractionOptions<Value>,
  fallback: Value
) {
  let options = initial
  const store = createStore(
    {
      value:
        initial.value !== undefined
          ? initial.value
          : initial.defaultValue !== undefined
            ? initial.defaultValue
            : fallback,
    },
    []
  )
  let request = 0
  let pending: { value: Value } | undefined
  const read = () =>
    options.value === undefined ? store.get().value : options.value
  return {
    getValue: read,
    subscribe: (listener: () => void) => store.subscribe(listener),
    update(next: InteractionOptions<Value>) {
      const previous = read()
      options = next
      if (next.value !== undefined) {
        store.set({ value: next.value })
      } else if (!sameValue(previous, read())) {
        store.set({ value: previous })
      }
    },
    change(
      value: Value,
      details: Pick<InteractionDetails, "reason"> &
        Partial<Pick<InteractionDetails, "source" | "event">>
    ) {
      if (
        options.disabled ||
        options.readOnly ||
        sameValue(read(), value) ||
        (pending && sameValue(pending.value, value))
      ) {
        return false
      }
      const currentRequest = ++request
      let canceled = false
      const change: InteractionDetails = {
        ...details,
        source:
          details.source ??
          (details.reason === "programmatic" ? "programmatic" : "user"),
        cancel() {
          canceled = true
        },
        get canceled() {
          return canceled
        },
      }
      const outer = pending
      pending = { value }
      try {
        options.onValueChange?.(value, change)
      } finally {
        pending = outer
      }
      if (canceled || request !== currentRequest) {
        return false
      }
      if (options.value === undefined) {
        store.set({ value })
      }
      return true
    },
  }
}

export { createInteraction, type InteractionDetails, type InteractionOptions }
