// @vitest-environment jsdom
import { button } from "@ui-sdk/core/button"
import { tabs } from "@ui-sdk/core/tabs"
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test } from "vitest"
import { Button } from "../src/button"
import { PartAttributesProvider } from "../src/primitive"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

let root: Root | undefined
let host: HTMLElement | undefined

function mount(view: React.ReactNode) {
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(view))
  return host
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

const classOf = (slot: string) =>
  host!.querySelector(`[data-slot="${slot}"]`)!.getAttribute("class")

const view = (inside: React.ReactNode = "Panel") => (
  <Tabs defaultValue="one">
    <TabsList>
      <TabsTab value="one" className="mine">
        One
      </TabsTab>
    </TabsList>
    <TabsPanel value="one">{inside}</TabsPanel>
  </Tabs>
)

test("every part of the primitive gets the props of its slot, the root too", () => {
  mount(
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({ ...props, className: theme[slot] })}
    >
      {view()}
    </PartAttributesProvider>
  )
  expect(classOf("tabs")).toBe("tabs")
  expect(classOf("tabs-list")).toBe("tabs-list")
  expect(classOf("tabs-panel")).toBe("tabs-panel")
})

test("the function gets the props a part was given, to merge them", () => {
  mount(
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({
        ...props,
        className: `${theme[slot]} ${props.className}`,
      })}
    >
      {view()}
    </PartAttributesProvider>
  )
  expect(classOf("tabs-tab")).toBe("tabs-tab mine")
})

test("the parts of another primitive are left alone", () => {
  mount(
    <PartAttributesProvider
      primitive={tabs}
      attributes={(_slot, props) => ({ ...props, className: "themed" })}
    >
      {view(<Button>Save</Button>)}
    </PartAttributesProvider>
  )
  expect(classOf("button")).toBeNull()
})

test("the nearest provider wins", () => {
  mount(
    <PartAttributesProvider
      primitive={tabs}
      attributes={(_slot, props) => ({ ...props, className: "outer" })}
    >
      <PartAttributesProvider
        primitive={button}
        attributes={(_slot, props) => ({ ...props, className: "outer-button" })}
      >
        <PartAttributesProvider
          primitive={tabs}
          attributes={(_slot, props) => ({ ...props, className: "inner" })}
        >
          {view()}
        </PartAttributesProvider>
        <Button>Save</Button>
      </PartAttributesProvider>
    </PartAttributesProvider>
  )
  expect(classOf("tabs-list")).toBe("inner")
  expect(classOf("button")).toBe("outer-button")
})

test("a part renders again when the function changes", () => {
  function App({ size }: { size: string }) {
    return (
      <PartAttributesProvider
        primitive={tabs}
        attributes={(_slot, props) => ({ ...props, "data-size": size })}
      >
        {view()}
      </PartAttributesProvider>
    )
  }
  mount(<App size="sm" />)
  const list = host!.querySelector('[data-slot="tabs-list"]')!
  expect(list.getAttribute("data-size")).toBe("sm")
  act(() => root!.render(<App size="lg" />))
  expect(list.getAttribute("data-size")).toBe("lg")
})

test("the server renders the parts with their props", () => {
  const html = renderToString(
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({ ...props, className: theme[slot] })}
    >
      {view()}
    </PartAttributesProvider>
  )
  expect(html).toContain('class="tabs-list"')
})
