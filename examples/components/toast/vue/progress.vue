<script setup lang="ts">
import {
  Toast,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/vue/toast"
import { onUnmounted } from "vue"

const toast = createToaster()
onUnmounted(() => {
  toast.dismiss()
})
</script>

<template>
  <button @click="toast('Changes saved')">Save Changes</button>
  <ToastRegion :toaster="toast">
    <Toast>
      <ToastTitle />
      <div data-slot="toast-timer" />
    </Toast>
  </ToastRegion>
</template>
