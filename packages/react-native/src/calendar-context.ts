// Copied from packages/react/src/calendar-context.ts by scripts/sync-react-native.mjs. Edit it there.
import type {
  calendar as calendarPrimitive,
  CalendarGridState,
} from "@ui-sdk/core/calendar"
import { createContext } from "./contexts"
import type { PrimitiveHandle } from "./use-primitive"

// The calendar the parts render: a Calendar, or the one inside a Date Picker,
// whose primitive has the same parts.
type CalendarHandle = PrimitiveHandle<typeof calendarPrimitive>

const CalendarContext = createContext<CalendarHandle | null>(null)
const GridContext = createContext<{
  offset: number
  state: CalendarGridState
} | null>(null)

export { CalendarContext, type CalendarHandle, GridContext }
