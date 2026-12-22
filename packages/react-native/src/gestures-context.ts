// What drags ask of `GestureRoot`, without naming the libraries it needs. An
// app with no `GestureRoot` follows fingers from JavaScript instead.
import * as React from "react"
import type { DrawerSheetProps } from "./drawer-sheet"
import type { Motion, Place, Point } from "./motions"
import type { ToastSwipeProps } from "./toast-swipe"

/** The numbers a component draws on the UI thread, ahead of its state while a finger moves them. */
type Live = {
  shown: { get: () => number[]; set: (shown: number[]) => void }
  read: () => number[]
  /** Whether a finger moves them, so state waits. */
  held: boolean
}

/** What a part renders with to draw them. */
type LivePart = {
  hosts: Record<string, React.ElementType>
  style: object
}

type Finger = Point & { id: number }

type TouchOptions = {
  /** The fingers on the element now, in the page. None once the last lifts. */
  follow: (fingers: Finger[], canceled: boolean) => void
  /** Follows the first finger, and leaves the others. */
  single?: boolean
  disabled?: boolean
  /** How far outside the element a finger still counts. */
  hitSlop?: number
  live?: Live | null
  /** What the fingers move now, or null while they move nothing. */
  motion?: (fingers: Finger[]) => Motion | null
}

type Gestures = {
  isOn: boolean
  Root: React.ComponentType<{ children?: React.ReactNode }>
  Sheet?: React.ComponentType<DrawerSheetProps>
  Swipe?: React.ComponentType<ToastSwipeProps>
  /** Draws what `read` gives, as it changes. */
  useLive: (
    subscribe: (listener: () => void) => () => void,
    read: () => number[]
  ) => Live | null
  useLivePart: (live: Live | null, place: Place) => LivePart | undefined
  /** Hears the fingers on the element `ref` holds, and returns what goes around it. */
  useTouches: (
    ref: React.RefObject<unknown>,
    options: TouchOptions
  ) => (element: React.ReactNode) => React.ReactNode
}

const asIs = (element: React.ReactNode) => element

const GesturesContext = React.createContext<Gestures>({
  isOn: false,
  Root: ({ children }) => children,
  useLive: () => null,
  useLivePart: () => undefined,
  useTouches: () => asIs,
})

const useGestures = () => React.useContext(GesturesContext)

export {
  type Finger,
  type Gestures,
  GesturesContext,
  type Live,
  type LivePart,
  type TouchOptions,
  useGestures,
}
