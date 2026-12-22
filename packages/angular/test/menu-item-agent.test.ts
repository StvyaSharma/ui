// @vitest-environment jsdom
import { Component } from "@angular/core"
import { createAgent } from "@ui-sdk/core/agent"
import { expect, test } from "vitest"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Menu, MenuContent, MenuItem, MenuTrigger],
  template: `
    <ng-container uiMenu defaultOpen>
      <button uiMenuTrigger>File</button>
      <div *uiMenuContent>
        <div uiMenuItem>New file</div>
        <div uiMenuItem>Open file</div>
        <div uiMenuItem value="share">Share</div>
      </div>
    </ng-container>
  `,
})
class Items {}

test("an agent lists every menu item, the first without a value too", async () => {
  const { settle } = await mount(Items)
  await settle()
  const [found] = (await createAgent().query({ within: "File" })) as {
    items?: { label: string }[]
  }[]
  expect(found.items?.map((item) => item.label)).toEqual([
    "New file",
    "Open file",
    "Share",
  ])
})
