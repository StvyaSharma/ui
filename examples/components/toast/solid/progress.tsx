import {
  Toast,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/solid/toast"
import { onCleanup } from "solid-js"

function Example() {
  const toast = createToaster()
  onCleanup(() => {
    toast.dismiss()
  })

  return (
    <>
      <button onClick={() => toast("Changes saved")}>Save Changes</button>
      <ToastRegion toaster={toast}>
        {() => (
          <Toast>
            <ToastTitle />
            <div data-slot="toast-timer" />
          </Toast>
        )}
      </ToastRegion>
    </>
  )
}

export { Example }
