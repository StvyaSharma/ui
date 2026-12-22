import { StyleSheet, Text, View } from "react-native"
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from "@ui-sdk/react-native/color-picker"
import { Rating, RatingItem } from "@ui-sdk/react-native/rating"
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react-native/resizable"
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react-native/slider"
import { logger } from "./log"
import { slider } from "./slider-styles"
import { theme } from "./theme"

function Drags() {
  return (
    <>
      <Slider
        aria-label="Price"
        defaultValue={[20, 60]}
        onValueCommit={logger("price")}
      >
        <SliderValue style={theme.text} />
        <SliderControl testID="price" style={slider.control}>
          <SliderTrack style={slider.track}>
            <SliderIndicator style={slider.indicator} />
            <SliderThumb index={0} aria-label="Lowest" style={slider.thumb} />
            <SliderThumb index={1} aria-label="Highest" style={slider.thumb} />
          </SliderTrack>
        </SliderControl>
      </Slider>

      <ColorPicker
        defaultValue="#ff0000"
        onValueCommit={logger("color")}
        style={theme.stack}
      >
        <ColorPickerArea testID="area" style={styles.area}>
          <ColorPickerAreaCanvas />
          <ColorPickerAreaThumb style={styles.thumb} />
        </ColorPickerArea>
        <ColorPickerSlider channel="hue" testID="hue" style={styles.hue}>
          <ColorPickerSliderThumb style={styles.thumb} />
        </ColorPickerSlider>
        <View style={theme.row}>
          <ColorPickerSwatch style={styles.swatch} />
          <ColorPickerInput
            aria-label="Color"
            testID="hex"
            style={[theme.field, styles.hex]}
          />
        </View>
      </ColorPicker>

      <Resizable style={styles.panels} onLayoutCommit={logger("panels")}>
        <ResizablePanel id="list" defaultSize={40} minSize={20}>
          <Text>List</Text>
        </ResizablePanel>
        <ResizableHandle
          aria-label="Resize"
          testID="divider"
          style={styles.divider}
        />
        <ResizablePanel id="detail" minSize={20}>
          <Text>Detail</Text>
        </ResizablePanel>
      </Resizable>

      <Rating
        aria-label="Rating"
        testID="rating"
        onValueChange={logger("rating")}
        style={theme.row}
      >
        <RatingItem>
          {(state) => (
            <Text aria-hidden style={styles.star}>
              {state.fill ? "★" : "☆"}
            </Text>
          )}
        </RatingItem>
      </Rating>
    </>
  )
}

const styles = StyleSheet.create({
  area: { borderRadius: 8, height: 160 },
  divider: { backgroundColor: "#a1a1aa", width: 8 },
  hex: { flex: 1 },
  hue: { borderRadius: 12, height: 24 },
  panels: { borderWidth: 1, height: 100 },
  star: { fontSize: 32 },
  swatch: { borderRadius: 8, height: 44, width: 44 },
  thumb: {
    borderColor: "#fff",
    borderRadius: 12,
    borderWidth: 3,
    boxShadow: "0 0 3px #0008",
    height: 24,
    width: 24,
  },
})

export { Drags }
