import * as React from "react"
import { AccessibilityInfo } from "react-native"
import { textOf } from "./names"

/** Has the screen reader say `message`, without moving its focus. */
function announce(message: string) {
  AccessibilityInfo.announceForAccessibility(message)
}

/** Announces content that appears or changes after the first render. */
function useAnnouncement(content: unknown) {
  const text =
    typeof content === "function" ? "" : textOf(content as React.ReactNode)
  const said = React.useRef(text)
  React.useEffect(() => {
    if (text && text !== said.current) {
      announce(text)
    }
    said.current = text
  }, [text])
}

export { announce, useAnnouncement }
