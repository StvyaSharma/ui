import * as React from "react"
import { createHost, Hosted } from "./layers"

/**
 * Goes around the app, inside its providers. Tooltips, popovers and searches then open over the page without
 * blocking it, and toasts show from anywhere. Without it, those popups open in a `Modal`.
 * @experimental
 */
function OverlayRoot({ children }: { children?: React.ReactNode }) {
  const [host] = React.useState(createHost)
  return <Hosted host={host}>{children}</Hosted>
}

export { OverlayRoot }
