<script setup lang="ts">
import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/vue/toast"
import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

const toast = createToaster()
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <button @click="toast(f.title, { id: f.id, duration: f.duration })">
      {{ f.show }}
    </button>
    <button @click="toast(f.kept, { duration: Infinity })">
      {{ f.keep }}
    </button>
    <button @click="toast.update(f.id, { title: f.updated })">
      {{ f.update }}
    </button>
    <ToastRegion :toaster="toast" class="toast-region">
      <Toast class="toast">
        <ToastTitle />
        <ToastProgress class="toast-progress" />
      </Toast>
    </ToastRegion>
  </div>
</template>
