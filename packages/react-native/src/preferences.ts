import * as React from "react"

/**
 * A preference's state, like `{ value: "dark" }`, from `createPreference`. The
 * component renders again when the value changes.
 * @experimental
 */
function usePreference<State>(preference: {
  get: () => State
  subscribe: (listener: () => void) => () => void
}) {
  return React.useSyncExternalStore(preference.subscribe, preference.get)
}

export { usePreference }
