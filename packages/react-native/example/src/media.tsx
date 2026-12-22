import { StyleSheet, Text, View } from "react-native"
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@ui-sdk/react-native/carousel"
import {
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@ui-sdk/react-native/image-cropper"
import {
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react-native/slider"
import { logger } from "./log"
import { slider } from "./slider-styles"
import { theme } from "./theme"

const photo = "https://reactnative.dev/img/tiny_logo.png"
const colors = ["#fecaca", "#bbf7d0", "#bfdbfe"]

function Media() {
  return (
    <>
      <Carousel
        aria-label="Colors"
        onPageChange={logger("page")}
        style={theme.stack}
      >
        <CarouselViewport testID="carousel">
          <CarouselContent>
            {colors.map((color, index) => (
              <CarouselItem
                key={color}
                style={[styles.slide, { backgroundColor: color }]}
              >
                <Text style={theme.title}>Slide {index + 1}</Text>
              </CarouselItem>
            ))}
          </CarouselContent>
        </CarouselViewport>
        <View style={theme.row}>
          <CarouselPrevious aria-label="Previous" style={theme.button}>
            <Text style={theme.buttonText}>‹</Text>
          </CarouselPrevious>
          <CarouselNext aria-label="Next" style={theme.button}>
            <Text style={theme.buttonText}>›</Text>
          </CarouselNext>
          <CarouselIndicatorGroup style={theme.row}>
            {colors.map((color, index) => (
              <CarouselIndicator
                key={color}
                aria-label={`Slide ${index + 1}`}
                hitSlop={8}
                style={(state) => [styles.dot, state.selected && styles.dotOn]}
              />
            ))}
          </CarouselIndicatorGroup>
        </View>
      </Carousel>

      <ImageCropper
        src={photo}
        onCropCommit={logger("crop")}
        style={theme.stack}
      >
        <ImageCropperViewport testID="cropper" style={styles.cropper}>
          <ImageCropperImage alt="The React logo" />
          <ImageCropperSelection testID="selection" style={styles.selection}>
            <ImageCropperGrid lineStyle={styles.line} />
          </ImageCropperSelection>
          {(["nw", "se"] as const).map((position) => (
            <ImageCropperHandle
              key={position}
              position={position}
              testID={position}
              style={styles.corner}
            />
          ))}
        </ImageCropperViewport>
        <View style={theme.row}>
          <ImageCropperRotate style={theme.button}>
            <Text style={theme.buttonText}>Rotate</Text>
          </ImageCropperRotate>
          <ImageCropperFlip style={theme.button}>
            <Text style={theme.buttonText}>Flip</Text>
          </ImageCropperFlip>
        </View>
      </ImageCropper>

      <ImageCropper
        src={photo}
        mode="frame"
        aspectRatio={1}
        onCropCommit={logger("frame")}
        style={theme.stack}
      >
        <ImageCropperViewport testID="frame" style={styles.cropper}>
          <ImageCropperImage alt="The React logo" />
          <ImageCropperSelection style={styles.selection} />
        </ImageCropperViewport>
        <ImageCropperZoom>
          <SliderControl testID="zoom" style={slider.control}>
            <SliderTrack style={slider.track}>
              <SliderIndicator style={slider.indicator} />
              <SliderThumb aria-label="Zoom" style={slider.thumb} />
            </SliderTrack>
          </SliderControl>
        </ImageCropperZoom>
      </ImageCropper>
    </>
  )
}

const styles = StyleSheet.create({
  corner: {
    backgroundColor: "#fff",
    borderColor: "#18181b",
    borderRadius: 8,
    borderWidth: 2,
    height: 16,
    width: 16,
  },
  cropper: { backgroundColor: "#27272a", height: 200, padding: 16 },
  dot: {
    backgroundColor: "#d4d4d8",
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  dotOn: { backgroundColor: "#18181b" },
  line: { backgroundColor: "#fff8" },
  selection: { borderColor: "#fff", borderWidth: 1 },
  slide: { alignItems: "center", height: 120, justifyContent: "center" },
})

export { Media }
