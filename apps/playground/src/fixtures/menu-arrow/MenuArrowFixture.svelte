<script lang="ts">
  import {
    Menu,
    MenuArrow,
    MenuContent,
    MenuItem,
    MenuTrigger,
  } from "@ui-sdk/svelte/menu"
  import {
    menuArrowContentOptions,
    menuArrowFixture,
  } from "tests/fixtures/menu-arrow.ts"
</script>

<div class="fixture">
  <button>Before</button>
  <Menu>
    <MenuTrigger>{menuArrowFixture.trigger}</MenuTrigger>
    <MenuContent class="popup" {...menuArrowContentOptions()}>
      <MenuArrow class="arrow" />
      {#each menuArrowFixture.items as item (item)}
        <MenuItem class="item" value={item}>{item}</MenuItem>
      {/each}
    </MenuContent>
  </Menu>
  <button>After</button>
</div>
