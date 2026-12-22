// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

afterEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

function Controlled() {
  const [open, setOpen] = React.useState(true)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent>
        <button>Inside</button>
      </PopoverContent>
    </Popover>
  )
}

test("closing a controlled popover moves focus to the trigger before the content leaves", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  await React.act(async () => root!.render(<Controlled />))
  const inside = [...host.querySelectorAll("button")].find(
    (button) => button.textContent === "Inside"
  )!
  // jsdom hides the popover, which a browser would show.
  host.querySelector<HTMLElement>(
    '[data-slot="popover-content"]'
  )!.style.display = "block"
  inside.focus()
  expect(document.activeElement).toBe(inside)
  const leftFor: (EventTarget | null)[] = []
  host.addEventListener("focusout", (event) =>
    leftFor.push(event.relatedTarget)
  )
  // React's own scheduling renders the close before a microtask runs.
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
  inside.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  await new Promise((resolve) => setTimeout(resolve, 20))
  const trigger = host.querySelector("button[aria-haspopup]")
  expect(leftFor).toEqual([trigger])
  expect(document.activeElement).toBe(trigger)
  await vi.waitFor(() => expect(inside.isConnected).toBe(false))
})
