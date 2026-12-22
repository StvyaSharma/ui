import type { PartProps } from "./use-primitive"
import { renderElement } from "./use-primitive"

/**
 * Text that names a control. Give it an `id`, and give the control that id as
 * `aria-labelledby`. Inside a `Field`, use `FieldLabel`, which needs neither.
 * @experimental
 */
function Label({ render, ...props }: PartProps<"text">) {
  return renderElement("text", props, render)
}

export { Label }
