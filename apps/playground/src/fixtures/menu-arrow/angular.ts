import { Component } from "@angular/core"
import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/angular/menu"
import {
  menuArrowContentOptions,
  menuArrowFixture,
} from "../../../../../tests/fixtures/menu-arrow"
import { mountAngular } from "../../angular-mount"

@Component({
  imports: [Menu, MenuArrow, MenuContent, MenuItem, MenuTrigger],
  template: `
    <div class="fixture">
      <button>Before</button>
      <ng-container uiMenu>
        <button uiMenuTrigger>{{ f.trigger }}</button>
        <div *uiMenuContent="content" class="popup">
          <div uiMenuArrow class="arrow"></div>
          @for (item of f.items; track item) {
            <div uiMenuItem class="item" [value]="item">{{ item }}</div>
          }
        </div>
      </ng-container>
      <button>After</button>
    </div>
  `,
})
class Fixture {
  readonly f = menuArrowFixture
  readonly content = menuArrowContentOptions()
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
