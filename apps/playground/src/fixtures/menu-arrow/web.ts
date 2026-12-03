import {
  menuArrowContentOptions,
  menuArrowFixture,
  menuArrowOptions,
} from "tests/fixtures/menu-arrow.ts"

async function mount(root: HTMLElement) {
  const { side } = menuArrowContentOptions()
  const { presentation } = menuArrowOptions()
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <ui-menu${presentation ? ` presentation="${presentation}"` : ""}>
        <ui-menu-trigger><button>${menuArrowFixture.trigger}</button></ui-menu-trigger>
        <ui-menu-content class="popup"${side ? ` side="${side}"` : ""}>
          <ui-menu-arrow class="arrow"></ui-menu-arrow>
          ${menuArrowFixture.items
            .map(
              (item) =>
                `<ui-menu-item class="item" value="${item}">${item}</ui-menu-item>`
            )
            .join("")}
        </ui-menu-content>
      </ui-menu>
      <button>After</button>
    </div>
  `
  await import("@ui-sdk/web/menu")
}

export { mount }
