import * as React from "react"
import { AccessibilityInfo } from "react-native"
import { textOf } from "./names"

/** Has the screen reader say `message`, without moving its focus. */
function announce(message: string) {
  AccessibilityInfo.announceForAccessibility(message)
}

/** Announces content that appears or changes after the first render. Pass whether the field was there before, to say an error that mounts with its words. */
function useAnnouncement(content: unknown, field = { current: false }) {
  const text =
    typeof content === "function" ? "" : textOf(content as React.ReactNode)
  const said = React.useRef<string | null>(null)
  React.useEffect(() => {
    // Children's effects run before the field's, so a first render reads false.
    said.current ??= field.current ? "" : text
    if (text && text !== said.current) {
      announce(text)
    }
    said.current = text
  }, [text, field])
}

export { announce, useAnnouncement }
