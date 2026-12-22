// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/select"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []

test("a closed select shows its item's label after the label changes", async () => {
  let bump = () => {}
  function Demo() {
    const [count, setCount] = React.useState(0)
    bump = () => setCount((n) => n + 1)
    return (
      <Select defaultValue="a">
        <SelectTrigger aria-label="Pick">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Unknown · {count}</SelectItem>
        </SelectContent>
      </Select>
    )
  }
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  await act(async () => root.render(<Demo />))
  const value = () =>
    container.querySelector('[data-slot="select-value"]')?.textContent
  expect(value()).toBe("Unknown · 0")
  await act(async () => bump())
  expect(value()).toBe("Unknown · 1")
  await act(async () => root.unmount())
  container.remove()
})

test("a closed select shows a label itemToLabel gives after the value", async () => {
  function Role({ names }: { names: Record<string, string> }) {
    return (
      <Select
        multiple
        value={["/roles/35"]}
        items={[]}
        itemToLabel={(value: string) => names[value] ?? value}
      >
        <SelectTrigger aria-label="Role">
          <SelectValue />
        </SelectTrigger>
      </Select>
    )
  }
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  await act(async () => root.render(<Role names={{}} />))
  const value = () =>
    container.querySelector('[data-slot="select-value"]')?.textContent
  expect(value()).toBe("/roles/35")
  await act(async () =>
    root.render(<Role names={{ "/roles/35": "Pharmacist" }} />)
  )
  expect(value()).toBe("Pharmacist")
  await act(async () => root.unmount())
  container.remove()
})

test("a controlled select whose value and labels change together labels only the new value with the new names", async () => {
  const viewers = { b: "viewer" }
  const stale: string[] = []
  function Role({
    value,
    names,
  }: {
    value: string
    names: Record<string, string>
  }) {
    return (
      <Select
        value={value}
        items={[]}
        itemToLabel={(item: string) => {
          if (names === viewers && !(item in names)) {
            stale.push(item)
          }
          return names[item]?.toUpperCase() ?? item
        }}
      >
        <SelectTrigger aria-label="Role">
          <SelectValue />
        </SelectTrigger>
      </Select>
    )
  }
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  await act(async () => root.render(<Role value="a" names={{ a: "admin" }} />))
  const value = () =>
    container.querySelector('[data-slot="select-value"]')?.textContent
  expect(value()).toBe("ADMIN")
  await act(async () => root.render(<Role value="b" names={viewers} />))
  expect(value()).toBe("VIEWER")
  expect(stale).toEqual([])
  await act(async () => root.unmount())
  container.remove()
})
