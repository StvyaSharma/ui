// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import { Drawer, DrawerContent, DrawerTitle } from "../src/drawer"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let root: Root | undefined
let shown: string[] = []
const { showPopover, hidePopover } = HTMLElement.prototype
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  shown = []
  HTMLElement.prototype.showPopover = showPopover
  HTMLElement.prototype.hidePopover = hidePopover
  document.body.replaceChildren()
})

function ui(open: boolean) {
  return (
    <Drawer open={open} container={document.body}>
      <DrawerContent>
        <DrawerTitle>Outer</DrawerTitle>
        <Dialog open container={document.body}>
          <DialogContent>
            <DialogTitle>Inner</DialogTitle>
          </DialogContent>
        </Dialog>
      </DrawerContent>
    </Drawer>
  )
}

test("a dialog nested in a drawer and opened with it stacks above it when both render into a container", async () => {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    shown.push(this.textContent ?? "")
  }
  HTMLElement.prototype.hidePopover = function () {}
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(ui(false)))
  // The sheet's code is in by the time a drawer opens, so its content binds at once.
  await vi.dynamicImportSettled()
  await new Promise((done) => setTimeout(done))
  await React.act(async () => root!.render(ui(true)))
  expect(shown.at(-1)).toBe("Inner")
})
