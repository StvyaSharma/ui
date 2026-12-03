<script setup lang="ts">
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
} from "@ui-sdk/vue/dialog"
import {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportOptions,
} from "tests/fixtures/dialog-viewport.ts"
import { recordOpenChange } from "../dialog/shared"

const options = dialogViewportOptions()
const content = dialogViewportContentOptions()
type Details = { reason: string }
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Dialog
      v-bind="options"
      @open-change="
        (open: boolean, details: Details) =>
          recordOpenChange('dialog', open, details)
      "
    >
      <DialogTrigger>{{ dialogViewportFixture.trigger }}</DialogTrigger>
      <DialogBackdrop class="dialog-backdrop" />
      <DialogViewport class="dialog-viewport" v-bind="content">
        <DialogContent class="dialog-page" v-bind="content">
          <DialogTitle class="title">{{
            dialogViewportFixture.title
          }}</DialogTitle>
          <p class="long">{{ dialogViewportFixture.long }}</p>
          <Dialog
            @open-change="
              (open: boolean, details: Details) =>
                recordOpenChange('nested', open, details)
            "
          >
            <DialogTrigger>{{
              dialogViewportFixture.nested.trigger
            }}</DialogTrigger>
            <DialogContent class="dialog">
              <DialogTitle class="title">{{
                dialogViewportFixture.nested.title
              }}</DialogTitle>
              <DialogClose>{{
                dialogViewportFixture.nested.close
              }}</DialogClose>
            </DialogContent>
          </Dialog>
          <DialogClose>{{ dialogViewportFixture.close }}</DialogClose>
        </DialogContent>
      </DialogViewport>
    </Dialog>
    <button>After</button>
  </div>
</template>
