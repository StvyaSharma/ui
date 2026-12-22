import { StyleSheet, Text, useWindowDimensions } from "react-native"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react-native/dialog"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react-native/drawer"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react-native/popover"
import { Button } from "@ui-sdk/react-native/button"
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react-native/select"
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react-native/slider"
import { toast } from "@ui-sdk/react-native/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ui-sdk/react-native/tooltip"
import { logger } from "./log"
import { slider } from "./slider-styles"
import { theme } from "./theme"

function Popups() {
  const { height } = useWindowDimensions()
  return (
    <>
      <FileMenu name="Menu" />

      <Dialog onOpenChange={logger("dialog")}>
        <DialogTrigger style={theme.button}>
          <Text style={theme.buttonText}>Dialog</Text>
        </DialogTrigger>
        <DialogBackdrop style={theme.backdrop} />
        <DialogContent style={[theme.popup, theme.stack, styles.dialog]}>
          <DialogTitle style={theme.title}>Rename file</DialogTitle>
          <DialogDescription>Drag, or open a menu from here.</DialogDescription>
          <Slider defaultValue={20} onValueChange={logger("volume")}>
            <SliderControl testID="dialog-slider" style={slider.control}>
              <SliderTrack style={slider.track}>
                <SliderIndicator style={slider.indicator} />
                <SliderThumb aria-label="Volume" style={slider.thumb} />
              </SliderTrack>
            </SliderControl>
          </Slider>
          <FileMenu name="Inner menu" />
          <Button style={theme.button} onPress={() => toast("Saved")}>
            <Text style={theme.buttonText}>Toast from here</Text>
          </Button>
          <DialogClose style={theme.button}>
            <Text style={theme.buttonText}>Close dialog</Text>
          </DialogClose>
        </DialogContent>
      </Dialog>

      <Drawer
        snapPoints={[0.5, 0.9]}
        onOpenChange={logger("drawer")}
        onSnapPointChange={logger("snap")}
      >
        <DrawerTrigger style={theme.button}>
          <Text style={theme.buttonText}>Drawer</Text>
        </DrawerTrigger>
        <DrawerBackdrop style={theme.backdrop} />
        <DrawerContent
          style={[theme.popup, theme.stack, { height: height * 0.9 }]}
        >
          <DrawerHandle
            aria-label="Resize"
            testID="drawer-handle"
            style={styles.handle}
          />
          <DrawerTitle style={theme.title}>Filters</DrawerTitle>
          <DrawerClose style={theme.button}>
            <Text style={theme.buttonText}>Close drawer</Text>
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      <Popover onOpenChange={logger("popover")}>
        <PopoverTrigger style={theme.button}>
          <Text style={theme.buttonText}>Popover</Text>
        </PopoverTrigger>
        <PopoverContent style={[theme.popup, theme.stack]}>
          <PopoverTitle>Share</PopoverTitle>
          <PopoverClose style={theme.item}>
            <Text>Close popover</Text>
          </PopoverClose>
        </PopoverContent>
      </Popover>

      <Select
        items={["Small", "Medium", "Large"]}
        onValueChange={logger("size")}
      >
        <SelectTrigger aria-label="Size" testID="size" style={theme.field}>
          <SelectValue placeholder="Size" />
        </SelectTrigger>
        <SelectContent style={theme.popup} />
      </Select>

      <Tooltip onOpenChange={logger("tooltip")}>
        <TooltipTrigger testID="tip" style={theme.field}>
          <Text>Hold for a tip</Text>
        </TooltipTrigger>
        <TooltipContent style={theme.popup}>
          <Text>A tip</Text>
        </TooltipContent>
      </Tooltip>

      <Button
        style={theme.button}
        onPress={() =>
          toast("Archived", {
            action: { label: "Undo", onAction: () => logger("undo")(true) },
          })
        }
      >
        <Text style={theme.buttonText}>Toast</Text>
      </Button>
    </>
  )
}

function FileMenu({ name }: { name: string }) {
  return (
    <Menu onAction={logger("action")} onOpenChange={logger(name)}>
      <MenuTrigger style={theme.button}>
        <Text style={theme.buttonText}>{name}</Text>
      </MenuTrigger>
      <MenuContent style={theme.popup}>
        <MenuItem value="rename" style={theme.item}>
          <Text>Rename</Text>
        </MenuItem>
        <MenuItem value="locked" disabled style={[theme.item, theme.disabled]}>
          <Text>Locked</Text>
        </MenuItem>
        <MenuSub>
          <MenuSubTrigger style={theme.item}>
            <Text>Share</Text>
          </MenuSubTrigger>
          <MenuSubContent style={theme.popup}>
            <MenuItem value="email" style={theme.item}>
              <Text>Email</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  )
}

const styles = StyleSheet.create({
  dialog: { padding: 20, width: 320 },
  handle: {
    alignSelf: "center",
    backgroundColor: "#a1a1aa",
    borderRadius: 3,
    height: 6,
    width: 48,
  },
})

export { Popups }
