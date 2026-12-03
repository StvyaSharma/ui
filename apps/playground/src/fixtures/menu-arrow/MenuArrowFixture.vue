<script setup lang="ts">
import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/vue/menu"
import {
  menuArrowContentOptions,
  menuArrowFixture,
} from "tests/fixtures/menu-arrow.ts"

const content = menuArrowContentOptions()
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Menu>
      <MenuTrigger>{{ menuArrowFixture.trigger }}</MenuTrigger>
      <MenuContent class="popup" v-bind="content">
        <MenuArrow class="arrow" />
        <MenuItem
          v-for="item in menuArrowFixture.items"
          :key="item"
          class="item"
          :value="item"
        >
          {{ item }}
        </MenuItem>
      </MenuContent>
    </Menu>
    <button>After</button>
  </div>
</template>
