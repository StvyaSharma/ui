// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test } from "vitest"
import { Field, FieldLabel } from "../src/field"
import { Input } from "../src/input"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  document.body.innerHTML = ""
})

function Email() {
  return (
    <Field>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" />
    </Field>
  )
}

test("a label keeps the control its author points it at, on the server too", async () => {
  expect(renderToString(<Email />)).toContain('for="email"')
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  await React.act(async () => root!.render(<Email />))
  const label = container.querySelector("label")!
  expect(label.htmlFor).toBe("email")
  expect(label.control).toBe(container.querySelector("input"))
})
