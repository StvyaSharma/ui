import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native"
import { Text } from "react-native"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
} from "../src/alert-dialog"
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../src/dialog"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "../src/menu"
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../src/popover"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)
const outside = () =>
  screen.getByTestId("ui-sdk-outside", { includeHiddenElements: true })

test("a dialog opens, is named by its title and closes every way", async () => {
  const onOpenChange = jest.fn()
  const onOpenChangeComplete = jest.fn()
  await render(
    <Dialog
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <DialogTrigger>
        <Text>Edit</Text>
      </DialogTrigger>
      <DialogBackdrop testID="dim" />
      <DialogContent testID="content">
        <DialogTitle>Profile</DialogTitle>
        <DialogDescription>Your public name.</DialogDescription>
        <DialogClose>
          <Text>Done</Text>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
  expect(screen.queryByText("Profile")).toBeNull()
  await press(screen.getByRole("button", { name: "Edit" }))
  expect(screen.getByTestId("content").props).toMatchObject({
    role: "dialog",
    "aria-label": "Profile",
    accessibilityHint: "Your public name.",
  })
  expect(
    screen.getByTestId("dim", { includeHiddenElements: true })
  ).toBeTruthy()
  await press(screen.getByRole("button", { name: "Done" }))
  expect(screen.queryByTestId("content")).toBeNull()
  await press(screen.getByRole("button", { name: "Edit" }))
  await press(outside())
  expect(screen.queryByTestId("content")).toBeNull()
  expect(
    onOpenChange.mock.calls.map(([open, { reason, source }]) => [
      open,
      reason,
      source,
    ])
  ).toEqual([
    [true, "trigger-press", "touch"],
    [false, "close-press", "touch"],
    [true, "trigger-press", "touch"],
    [false, "outside-press", "touch"],
  ])
  expect(onOpenChangeComplete.mock.calls).toEqual([
    [true],
    [false],
    [true],
    [false],
  ])
})

test("a dialog that isn't dismissible stays open, and its controller closes it", async () => {
  const controller = createDialogController<string>()
  const onDismissAttempt = jest.fn()
  await render(
    <>
      <DialogTrigger controller={controller} payload="Ada">
        <Text>Open</Text>
      </DialogTrigger>
      <Dialog
        controller={controller}
        dismissible={false}
        onDismissAttempt={onDismissAttempt}
      >
        <DialogContent<string> testID="content">
          {({ payload }) => <Text>Hello {payload}</Text>}
        </DialogContent>
      </Dialog>
    </>
  )
  await press(screen.getByRole("button", { name: "Open" }))
  expect(screen.getByText("Hello Ada")).toBeTruthy()
  await press(outside())
  expect(screen.getByTestId("content")).toBeTruthy()
  expect(onDismissAttempt).toHaveBeenCalledTimes(1)
  await act(async () => void controller.close())
  expect(screen.queryByTestId("content")).toBeNull()
})

test("an alert dialog waits for its action", async () => {
  let finish = () => {}
  await render(
    <AlertDialog defaultOpen>
      <AlertDialogContent testID="content">
        <AlertDialogTitle>Delete?</AlertDialogTitle>
        <AlertDialogClose
          action={() => new Promise<void>((done) => (finish = done))}
        >
          <Text>Delete</Text>
        </AlertDialogClose>
      </AlertDialogContent>
    </AlertDialog>
  )
  expect(screen.getByTestId("content").props.role).toBe("alertdialog")
  await press(outside())
  await press(screen.getByRole("button", { name: "Delete" }))
  expect(screen.getByTestId("content")).toBeTruthy()
  await act(async () => finish())
  expect(screen.queryByTestId("content")).toBeNull()
})

test("a popover opens beside its trigger and closes", async () => {
  await render(
    <Popover>
      <PopoverTrigger>
        <Text>Info</Text>
      </PopoverTrigger>
      <PopoverContent testID="content" side="top">
        <PopoverTitle>About</PopoverTitle>
        <PopoverArrow testID="arrow" />
        <PopoverClose>
          <Text>OK</Text>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  )
  await press(screen.getByRole("button", { name: "Info" }))
  expect(
    screen.getByRole("button", { name: "Info", includeHiddenElements: true })
  ).toBeExpanded()
  expect(screen.getByTestId("content").props["aria-label"]).toBe("About")
  expect(
    screen.getByTestId("arrow", { includeHiddenElements: true })
  ).toBeTruthy()
  await press(screen.getByRole("button", { name: "OK" }))
  expect(screen.queryByTestId("content")).toBeNull()
})

test("a menu runs an item, checks options and closes", async () => {
  const onSelect = jest.fn()
  const onCheckedChange = jest.fn()
  await render(
    <Menu>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent testID="content">
        <MenuItem onSelect={onSelect}>Rename</MenuItem>
        <MenuItem disabled>Delete</MenuItem>
        <MenuCheckboxItem value="grid" onCheckedChange={onCheckedChange}>
          Grid
          <MenuItemIndicator testID="check" />
        </MenuCheckboxItem>
        <MenuRadioGroup name="sort" defaultValue="name">
          <MenuGroupLabel>Sort by</MenuGroupLabel>
          <MenuRadioItem value="name">Name</MenuRadioItem>
          <MenuRadioItem value="date">Date</MenuRadioItem>
        </MenuRadioGroup>
        <MenuGroup testID="group">
          <MenuGroupLabel>More</MenuGroupLabel>
        </MenuGroup>
      </MenuContent>
    </Menu>
  )
  const open = () => press(screen.getByRole("button", { name: "Actions" }))
  await open()
  expect(screen.getByTestId("content").props).toMatchObject({
    role: "menu",
    "aria-label": "Actions",
  })
  expect(screen.getByTestId("group").props["aria-label"]).toBe("More")
  await press(screen.getByRole("menuitem", { name: "Delete" }))
  await press(screen.getByRole("checkbox", { name: "Grid" }))
  expect(onCheckedChange.mock.calls[0][0]).toBe(true)
  expect(
    screen.getByTestId("check", { includeHiddenElements: true })
  ).toBeTruthy()
  await press(screen.getByRole("radio", { name: "Date" }))
  expect(screen.getByRole("radio", { name: "Date" })).toBeChecked()
  expect(screen.getByRole("radio", { name: "Name" })).not.toBeChecked()
  await press(screen.getByRole("menuitem", { name: "Rename" }))
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(screen.queryByTestId("content")).toBeNull()
  await open()
  expect(screen.getByRole("radio", { name: "Date" })).toBeChecked()
})

test("a submenu opens from its item and an action closes both", async () => {
  const onAction = jest.fn()
  await render(
    <Menu onAction={onAction}>
      <MenuTrigger>File</MenuTrigger>
      <MenuContent testID="content">
        <MenuSub>
          <MenuSubTrigger>Share</MenuSubTrigger>
          <MenuSubContent testID="sub">
            <MenuItem value="mail">Mail</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  )
  await press(screen.getByRole("button", { name: "File" }))
  await press(screen.getByRole("menuitem", { name: "Share" }))
  expect(screen.getByTestId("sub")).toBeTruthy()
  await press(screen.getByRole("menuitem", { name: "Mail" }))
  expect(onAction.mock.calls[0][0]).toBe("mail")
  expect(screen.queryByTestId("sub")).toBeNull()
  // The menu goes once the submenu is gone, which iOS says and a test renderer doesn't.
  await waitFor(() => expect(screen.queryByTestId("content")).toBeNull())
})

test("a data menu renders its items, and a long press opens a context menu", async () => {
  await render(
    <Menu items={["Copy", { type: "separator" }, "Paste"]}>
      <MenuContextTrigger testID="area">Photo</MenuContextTrigger>
    </Menu>
  )
  await fireEvent(screen.getByTestId("area"), "longPress", {
    nativeEvent: { pageX: 40, pageY: 60 },
  })
  expect(screen.getAllByRole("menuitem")).toHaveLength(2)
  await press(screen.getByRole("menuitem", { name: "Paste" }))
  expect(screen.queryByRole("menuitem")).toBeNull()
})
