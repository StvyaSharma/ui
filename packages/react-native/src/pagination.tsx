import {
  pagination,
  type PaginationLinkProps,
  type PaginationLinkState,
  type PaginationOptions,
  type PaginationState,
  type PaginationStepState,
} from "@ui-sdk/core/pagination"
import type * as React from "react"
import { createParts, usePart, type PartProps } from "./use-primitive"

const parts = createParts(pagination, {
  root: "view",
  list: "view",
  item: "view",
  ellipsis: "text",
})

/**
 * The props of `Pagination`.
 * @experimental
 */
type PaginationProps = Omit<PaginationOptions, "getHref"> &
  PartProps<"view", PaginationState>

/**
 * A navigation landmark around the page links. Name it with `aria-label`.
 * @experimental
 */
const Pagination = parts.Root as React.FC<PaginationProps>

/**
 * The list of pages and steps. Its children can be a function of the state,
 * whose `items` are the pages to show.
 * @experimental
 */
const PaginationList = parts.List

/**
 * One entry in the list, around a link, a step or an ellipsis.
 * @experimental
 */
const PaginationItem = parts.Item

/**
 * A page. Screen readers say the current one is selected. Shows its number unless it has children.
 * @experimental
 */
function PaginationLink({
  page,
  children = page,
  ...props
}: PartProps<"button", PaginationLinkState> & PaginationLinkProps) {
  // Links are told apart by their page.
  return usePart(
    pagination,
    "link",
    { page, id: String(page) },
    { ...props, children },
    "button"
  )
}

type StepProps = PartProps<"button", PaginationStepState>

function useStep(
  name: "previous" | "next" | "first" | "last",
  props: StepProps
) {
  return usePart(pagination, name, {}, props, "button")
}

/**
 * Goes to the previous page. Disabled on the first page.
 * @experimental
 */
function PaginationPrevious(props: StepProps) {
  return useStep("previous", props)
}

/**
 * Goes to the next page. Disabled on the last page.
 * @experimental
 */
function PaginationNext(props: StepProps) {
  return useStep("next", props)
}

/**
 * Goes to the first page. Disabled there.
 * @experimental
 */
function PaginationFirst(props: StepProps) {
  return useStep("first", props)
}

/**
 * Goes to the last page. Disabled there.
 * @experimental
 */
function PaginationLast(props: StepProps) {
  return useStep("last", props)
}

/**
 * A gap in the range. Hidden from screen readers, since the links around it
 * say which pages there are. Shows "…" unless it has children.
 * @experimental
 */
function PaginationEllipsis({ children = "…", ...props }: PartProps<"text">) {
  return <parts.Ellipsis {...props}>{children}</parts.Ellipsis>
}

export {
  createPaginationController,
  paginationRange,
} from "@ui-sdk/core/pagination"
export type {
  PaginationChangeOptions,
  PaginationController,
  PaginationLinkProps,
  PaginationLinkState,
  PaginationOptions,
  PaginationPageChangeReason,
  PaginationPrimitive,
  PaginationRangeItem,
  PaginationRangeOptions,
  PaginationState,
  PaginationStepState,
} from "@ui-sdk/core/pagination"

export {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  type PaginationProps,
}
