import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/solid/toast"
import { render } from "@solidjs/web"
import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

function Fixture() {
  const toast = createToaster()
  return (
    <div class="fixture">
      <button>Before</button>
      <button
        onClick={() => toast(f.title, { id: f.id, duration: f.duration })}
      >
        {f.show}
      </button>
      <button onClick={() => toast(f.kept, { duration: Infinity })}>
        {f.keep}
      </button>
      <button onClick={() => toast.update(f.id, { title: f.updated })}>
        {f.update}
      </button>
      <ToastRegion toaster={toast} class="toast-region">
        {() => (
          <Toast class="toast">
            <ToastTitle />
            <ToastProgress class="toast-progress" />
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { mount }
