<script lang="ts">
  import {
    Toast,
    ToastProgress,
    ToastRegion,
    ToastTitle,
    createToaster,
  } from "@ui-sdk/svelte/toast"
  import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

  const toast = createToaster()
</script>

<div class="fixture">
  <button>Before</button>
  <button onclick={() => toast(f.title, { id: f.id, duration: f.duration })}>
    {f.show}
  </button>
  <button onclick={() => toast(f.kept, { duration: Infinity })}>
    {f.keep}
  </button>
  <button onclick={() => toast.update(f.id, { title: f.updated })}>
    {f.update}
  </button>
  <ToastRegion toaster={toast} class="toast-region">
    <Toast class="toast">
      <ToastTitle />
      <ToastProgress class="toast-progress" />
    </Toast>
  </ToastRegion>
</div>
