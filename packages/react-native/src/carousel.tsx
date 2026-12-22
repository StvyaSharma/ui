import {
  carousel,
  type CarouselContentState,
  type CarouselControlProps,
  type CarouselIndicatorGroupState,
  type CarouselIndicatorProps,
  type CarouselIndicatorState,
  type CarouselItemState,
  type CarouselOptions,
  type CarouselPlayToggleState,
  type CarouselState,
  type CarouselStepState,
  type CarouselViewportState,
} from "@ui-sdk/core/carousel"
import * as React from "react"
import { AppState, I18nManager, Platform, type ViewStyle } from "react-native"
import { createContext } from "./contexts"
import { useRead } from "./follow"
import { useControllerEntry } from "./controller-target"
import { useReducedMotion } from "./motion"
import { Connected, useListed } from "./popup"
import { mergeRefs } from "./render-element"
import { inputEvent } from "./text-control"
import { under } from "./track"
import {
  createParts,
  extendHandle,
  renderElement,
  useHandle,
  useNearest,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

const parts = createParts(carousel, {
  previous: "button",
  next: "button",
  "indicator-group": "view",
  "play-toggle": "button",
})

// Measured from the left or the top.
type Slide = { at: number; size: number }

// The slides' places, which the web reads from the page, and the viewport's size.
type Track = {
  slides: Map<string, Slide>
  /** The viewport's size along the axis, once it has laid out. */
  size: number
  setSize: (size: number) => void
  measure: () => void
}

const CarouselContext = createContext<
  (PrimitiveHandle<typeof carousel> & { track: Track }) | null
>(null)

function useCarousel(part: string) {
  const context = React.useContext(CarouselContext)
  if (!context) {
    throw new Error(`${part} must be used inside <Carousel>.`)
  }
  return context
}

const endOf = (slides: Map<string, Slide>) =>
  Math.max(0, ...[...slides.values()].map(({ at, size }) => at + size))

const isVertical = ({ orientation }: { orientation: string }) =>
  orientation === "vertical"

type Scroller = {
  scrollTo: (to: { x: number; y: number; animated: boolean }) => void
}

/**
 * The props of `Carousel`.
 * @experimental
 */
type CarouselProps = CarouselOptions & PartProps<"view", CarouselState>

/**
 * A region of slides that scroll a page at a time. Name it with `aria-label`. With `loop`, Next on the last
 * page scrolls back to the first.
 * @experimental
 */
function Carousel({
  page,
  defaultPage,
  onPageChange,
  onPageChangeComplete,
  playing,
  defaultPlaying,
  onPlayingChange,
  interval,
  orientation,
  align,
  slidesPerPage,
  loop,
  skipSnaps,
  dragFree,
  drag,
  disabled,
  controller,
  debug,
  ...props
}: CarouselProps) {
  const handle = usePrimitive(carousel, {
    page,
    defaultPage,
    onPageChange,
    onPageChangeComplete,
    playing,
    defaultPlaying,
    onPlayingChange,
    interval,
    orientation,
    align,
    slidesPerPage,
    loop,
    skipSnaps,
    dragFree,
    drag,
    disabled,
    controller,
    debug,
  })
  useControllerEntry(controller, handle)
  const { native } = handle.api.internal
  const isReduced = useReducedMotion()
  React.useEffect(() => native.rotate(isReduced), [native, isReduced])
  React.useEffect(() => {
    const listener = AppState.addEventListener("change", (state) =>
      native.setPaused("hidden", state !== "active")
    )
    return () => listener.remove()
  }, [native])

  const [size, setSize] = React.useState(0)
  const [slides] = React.useState(() => new Map<string, Slide>())
  const context = React.useMemo(() => {
    let queued = false
    const track: Track = {
      slides,
      size,
      setSize,
      measure() {
        if (queued || !size) {
          return
        }
        queued = true
        queueMicrotask(() => {
          queued = false
          const end = endOf(slides)
          const flips = I18nManager.isRTL && !isVertical(handle.instance.get())
          const placed = [...slides]
            .map(([key, { at, size }]) => ({
              key,
              box: { start: flips ? end - at - size : at, size },
            }))
            .sort((a, b) => a.box.start - b.box.start)
          native.layout({
            slides: placed,
            viewportSize: size,
            maxScroll: Math.max(0, end - size),
          })
        })
      },
    }
    return extendHandle(handle, { track })
  }, [handle, native, size, slides])
  React.useLayoutEffect(
    () => context.track.measure(),
    [context, align, slidesPerPage, orientation]
  )
  return (
    <CarouselContext.Provider value={context}>
      {usePart(handle, "root", {}, props)}
    </CarouselContext.Provider>
  )
}

// How long without a scroll counts as rest, for a scroll that reports no end.
const restTimeout = 120

/**
 * The scrolling window onto the slides, a `ScrollView`.
 * @experimental
 */
function CarouselViewport({
  ref,
  onLayout,
  onScroll,
  onScrollBeginDrag,
  onScrollEndDrag,
  onMomentumScrollEnd,
  ...props
}: PartProps<"scroll", CarouselViewportState>) {
  const context = useCarousel("CarouselViewport")
  const { api, instance, track } = context
  const { native, store } = api.internal
  const dragFree = useRead(instance, (state) => state.dragFree)
  const skipSnaps = useRead(instance, (state) => state.skipSnaps)
  const disabled = useRead(instance, (state) => state.disabled)
  const canDrag = useRead(instance, (state) => state.drag && !state.disabled)
  const horizontal = !useRead(instance, isVertical)
  const isReduced = useReducedMotion()
  const el = React.useRef<Scroller>(null)
  const reduced = React.useRef(isReduced)
  React.useLayoutEffect(() => {
    reduced.current = isReduced
  })
  // Android counts the offset from the left in right to left, and iOS from the first slide.
  const flips = horizontal && I18nManager.isRTL && Platform.OS === "android"
  const [scroll] = React.useState(() => {
    let position = 0
    let held = false
    let touched = false
    let moving = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const rest = () => {
      clearTimeout(timer)
      if (held) {
        return
      }
      const touch = touched
      moving = touched = false
      native.rested(position, { touch, event: inputEvent() })
    }
    return {
      motion: {
        position: () => position,
        isHeld: () => held,
        isMoving: () => moving,
        moveTo(index: number, { animate = true } = {}) {
          const to = native.positions()[index]
          if (to === undefined) {
            return
          }
          const animated = animate && !reduced.current
          moving = animated
          if (!animated) {
            position = to
          }
          const at = latest.current.toOffset(to)
          el.current?.scrollTo(
            latest.current.horizontal
              ? { x: at, y: 0, animated }
              : { x: 0, y: at, animated }
          )
          native.scrolled()
        },
      },
      moved(to: number) {
        position = to
        native.scrolled()
        clearTimeout(timer)
        timer = setTimeout(rest, restTimeout)
      },
      hold(isHeld: boolean) {
        held = isHeld
        touched ||= isHeld
        store.set({ dragging: isHeld })
        native.setPaused("touch", isHeld)
        if (!isHeld) {
          clearTimeout(timer)
          timer = setTimeout(rest, restTimeout)
        }
      },
      rest,
      stop: () => clearTimeout(timer),
    }
  })
  const toOffset = (position: number) =>
    flips ? endOf(track.slides) - track.size - position : position
  const latest = React.useRef({ horizontal, toOffset })
  React.useLayoutEffect(() => {
    latest.current = { horizontal, toOffset }
  })
  React.useLayoutEffect(() => {
    const disconnect = native.connect(scroll.motion)
    return () => {
      disconnect()
      scroll.stop()
    }
  }, [native, scroll])
  const pages = useRead(instance, (state) => state.pages)
  const offsets = React.useMemo(() => [...native.positions()], [native, pages])
  return usePart(
    context,
    "viewport",
    {},
    {
      showsHorizontalScrollIndicator: false,
      showsVerticalScrollIndicator: false,
      scrollEventThrottle: 16,
      decelerationRate: "fast",
      ...props,
      ref: ref
        ? mergeRefs(ref as React.Ref<unknown>, el)
        : (el as React.Ref<never>),
      horizontal: horizontal && !disabled,
      scrollEnabled: canDrag,
      snapToOffsets: dragFree || offsets.length < 2 ? undefined : offsets,
      disableIntervalMomentum: !skipSnaps,
      onLayout(event) {
        onLayout?.(event)
        const { width, height } = event.nativeEvent.layout
        track.setSize(horizontal ? width : height)
      },
      onScroll(event) {
        onScroll?.(event)
        const { x, y } = event.nativeEvent.contentOffset
        // `toOffset` turns an offset back into a position too.
        scroll.moved(toOffset(horizontal ? x : y))
      },
      onScrollBeginDrag(event) {
        onScrollBeginDrag?.(event)
        scroll.hold(true)
      },
      onScrollEndDrag(event) {
        onScrollEndDrag?.(event)
        scroll.hold(false)
      },
      onMomentumScrollEnd(event) {
        onMomentumScrollEnd?.(event)
        scroll.rest()
      },
    } as PartProps<"scroll", CarouselViewportState>,
    "scroll"
  )
}

/**
 * The row, or column, of slides inside the viewport.
 * @experimental
 */
function CarouselContent({
  style,
  ...props
}: PartProps<"view", CarouselContentState>) {
  return usePart(
    carousel,
    "content",
    {},
    {
      ...props,
      style: under(
        (state) => ({ flexDirection: isVertical(state) ? "column" : "row" }),
        style
      ),
    }
  )
}

/**
 * One slide, as large as the viewport unless `slidesPerPage` or its style says otherwise. It's labelled
 * "1 of 5" unless it has an `aria-label`, and hidden from screen readers while out of view.
 * @experimental
 */
function CarouselItem({
  id: ownId,
  style,
  onLayout,
  ...props
}: PartProps<"view", CarouselItemState>) {
  const context = useCarousel("CarouselItem")
  const { instance, track } = context
  const madeId = React.useId()
  const id = ownId ?? madeId
  const { slides, size, measure } = track
  const latest = React.useRef(measure)
  React.useLayoutEffect(() => {
    latest.current = measure
  })
  React.useLayoutEffect(
    () => () => {
      slides.delete(id)
      latest.current()
    },
    [id, slides]
  )
  const slidesPerPage = useRead(instance, (state) => state.slidesPerPage)
  const disabled = useRead(instance, (state) => state.disabled)
  const vertical = useRead(instance, isVertical)
  const share =
    size && !disabled
      ? size / (slidesPerPage === "auto" ? 1 : slidesPerPage)
      : undefined
  const read = () => {
    const { inView, order, pageCount } = instance.get()
    const index = order.indexOf(id)
    const hidden = pageCount !== null && !inView.includes(id)
    return `${index < 0 ? "" : `${index + 1} of ${order.length}`}|${hidden}`
  }
  const [label, hidden] = React.useSyncExternalStore(
    instance.subscribe,
    read
  ).split("|")
  return usePart(
    context,
    "item",
    { id },
    {
      "aria-label": label || undefined,
      "aria-hidden": !disabled && hidden === "true",
      ...props,
      style: under(
        { flexShrink: 0, [vertical ? "height" : "width"]: share } as ViewStyle,
        style
      ),
      onLayout(event) {
        onLayout?.(event)
        const { x, y, width, height } = event.nativeEvent.layout
        slides.set(id, {
          at: vertical ? y : x,
          size: vertical ? height : width,
        })
        measure()
      },
    }
  )
}

// Parts that can sit outside their carousel, driven through `controller`,
// render as plain elements until it mounts.

type StepProps = PartProps<"button", CarouselStepState> & CarouselControlProps

// What a part outside its carousel renders with until that mounts.
const unconnected: CarouselStepState = { disabled: true }

// Previous and Next, which can sit outside their carousel.
function connectedStep(Step: typeof parts.Previous | typeof parts.Next) {
  return function CarouselStep({ controller, ...props }: StepProps) {
    const { render, ...rest } = props
    return (
      <Connected
        primitive={carousel}
        controller={controller}
        fallback={() => renderElement("button", rest, render, unconnected)}
      >
        <Step {...props} />
      </Connected>
    )
  }
}

/**
 * Goes to the previous page. Disabled on the first page without `loop`.
 * @experimental
 */
const CarouselPrevious = connectedStep(parts.Previous)

/**
 * Goes to the next page. Disabled on the last page without `loop`.
 * @experimental
 */
const CarouselNext = connectedStep(parts.Next)

/**
 * The indicators, as a list of tabs. Its children can be a function of the state.
 * @experimental
 */
function CarouselIndicatorGroup({
  controller,
  ...props
}: PartProps<"view", CarouselIndicatorGroupState> & CarouselControlProps) {
  const { render, ...rest } = props
  return (
    <Connected
      primitive={carousel}
      controller={controller}
      fallback={() =>
        renderElement("view", rest, render, { page: 1, pageCount: null })
      }
    >
      <parts.IndicatorGroup {...props} />
    </Connected>
  )
}

type IndicatorProps = PartProps<"button", CarouselIndicatorState> &
  CarouselIndicatorProps

/**
 * Shows a page and goes to it. Indicators past the page count hide themselves.
 * @experimental
 */
function CarouselIndicator(props: IndicatorProps) {
  // In a group outside its carousel, before that mounts, it's a plain button.
  if (!useNearest(carousel)) {
    const { page, render, ...rest } = props
    return renderElement("button", rest, render, {
      page: page ?? 0,
      selected: false,
    })
  }
  return <IndicatorPart {...props} />
}

function IndicatorPart({ page, ...props }: IndicatorProps) {
  const id = React.useId()
  // An indicator without a `page` takes its place among the others.
  useListed(useHandle(carousel), "indicators", id)
  return usePart(
    carousel,
    "indicator",
    { page, id } as CarouselIndicatorProps,
    props,
    "button"
  )
}

/**
 * Starts and stops rotation. Label it from `playing` in its state, as the carousel pattern asks.
 * @experimental
 */
function CarouselPlayToggle({
  controller,
  ...props
}: PartProps<"button", CarouselPlayToggleState> & CarouselControlProps) {
  const { render, ...rest } = props
  const unconnectedState = { playing: false, paused: false }
  return (
    <Connected
      primitive={carousel}
      controller={controller}
      fallback={() => renderElement("button", rest, render, unconnectedState)}
    >
      <parts.PlayToggle {...props} />
    </Connected>
  )
}

export { createCarouselController } from "@ui-sdk/core/carousel"
export type {
  CarouselAlign,
  CarouselApi,
  CarouselContentState,
  CarouselControlProps,
  CarouselController,
  CarouselIndicatorGroupState,
  CarouselIndicatorProps,
  CarouselIndicatorState,
  CarouselItemState,
  CarouselNextState,
  CarouselOptions,
  CarouselOrientation,
  CarouselPageChangeReason,
  CarouselPageOptions,
  CarouselPlayToggleState,
  CarouselPlayingChangeReason,
  CarouselPlayingOptions,
  CarouselPreviousState,
  CarouselPrimitive,
  CarouselSlidesPerPage,
  CarouselState,
  CarouselStepState,
  CarouselViewportState,
} from "@ui-sdk/core/carousel"

export {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  type CarouselProps,
  CarouselViewport,
}
