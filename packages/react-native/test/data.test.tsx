import { createPreference } from "@ui-sdk/core"
import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "../src/pagination"
import { usePreference } from "../src/preferences"
import {
  Timeline,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "../src/timeline"
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "../src/tree"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)

test("a pagination moves between pages", async () => {
  const onPageChange = jest.fn()
  await render(
    <Pagination aria-label="Results" pageCount={9} onPageChange={onPageChange}>
      <PaginationPrevious>
        <Text>Back</Text>
      </PaginationPrevious>
      <PaginationList>
        {({ items }) =>
          items.map((item) => (
            <PaginationItem key={item}>
              {typeof item === "number" ? (
                <PaginationLink page={item} />
              ) : (
                <PaginationEllipsis />
              )}
            </PaginationItem>
          ))
        }
      </PaginationList>
      <PaginationNext>
        <Text>Next</Text>
      </PaginationNext>
    </Pagination>
  )
  expect(screen.getByRole("button", { name: "Back" })).toBeDisabled()
  await press(screen.getByRole("button", { name: "Next" }))
  expect(onPageChange.mock.calls[0]).toMatchObject([
    2,
    { reason: "next-press" },
  ])
  expect(screen.getByRole("button", { name: "2" })).toBeSelected()
  await press(screen.getByRole("button", { name: "9" }))
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
})

test("a timeline names its events", async () => {
  await render(
    <Timeline aria-label="Order">
      <TimelineItem testID="item" status="current">
        <TimelineMarker />
        <TimelineTitle>Shipped</TimelineTitle>
        <TimelineTime>Monday</TimelineTime>
        <TimelineDescription>From Oslo</TimelineDescription>
      </TimelineItem>
    </Timeline>
  )
  expect(screen.getByTestId("item").props["aria-label"]).toBe("Shipped")
})

const items = [
  { value: "src", label: "src", children: [{ value: "a", label: "a.ts" }] },
  { value: "readme", label: "README" },
]
const row = (name: string) => screen.getByRole("treeitem", { name })

test("a data tree expands, selects and checks", async () => {
  const onValueChange = jest.fn()
  const onCheckedChange = jest.fn()
  await render(
    <Tree
      aria-label="Files"
      items={items}
      checkable
      onValueChange={onValueChange}
      onCheckedChange={onCheckedChange}
    />
  )
  expect(row("src")).not.toBeExpanded()
  expect(screen.queryByText("a.ts")).toBeNull()
  await press(row("src"))
  expect(row("src")).toBeExpanded()
  await press(row("a.ts"))
  expect(onValueChange.mock.calls.at(-1)[0]).toBe("a")
  expect(row("a.ts")).toBeSelected()
  await fireEvent(row("src"), "accessibilityAction", {
    nativeEvent: { actionName: "toggle" },
  })
  expect(onCheckedChange.mock.calls[0][0]).toEqual(["a"])
  expect(row("src").props.accessibilityState).toMatchObject({ checked: true })
  await press(row("src"))
  expect(screen.queryByText("a.ts")).toBeNull()
})

test("a composed tree expands from its indicator", async () => {
  await render(
    <Tree aria-label="Files" expandOnPress={false}>
      <TreeItem value="src">
        <TreeItemIndicator testID="arrow" />
        <TreeItemLabel>src</TreeItemLabel>
        <TreeGroup>
          <TreeItem value="a">
            <TreeItemLabel>a.ts</TreeItemLabel>
          </TreeItem>
        </TreeGroup>
      </TreeItem>
    </Tree>
  )
  await press(row("src"))
  expect(screen.queryByText("a.ts")).toBeNull()
  await press(screen.getByTestId("arrow", { includeHiddenElements: true }))
  expect(row("a.ts")).toBeTruthy()
  await fireEvent(row("src"), "accessibilityAction", {
    nativeEvent: { actionName: "collapse" },
  })
  expect(screen.queryByText("a.ts")).toBeNull()
})

test("a preference renders again when it changes", async () => {
  const density = createPreference({
    values: ["comfortable", "compact"],
    defaultValue: "comfortable",
    attribute: "data-density",
  })
  function Density() {
    return <Text>{usePreference(density).value}</Text>
  }
  await render(<Density />)
  expect(screen.getByText("comfortable")).toBeTruthy()
  await act(() => void density.set("compact"))
  expect(screen.getByText("compact")).toBeTruthy()
})
