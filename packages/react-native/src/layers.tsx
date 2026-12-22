// The layers over a screen: popups that leave the page usable, and toasts.
// The app's root view holds one stack of them, and each `Modal` its own.
import * as React from "react"
import {
  AccessibilityInfo,
  BackHandler,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from "react-native"
import { useCarried } from "./contexts"
import { pressEvent } from "./press-event"

type DismissReason = "back" | "escape-key" | "outside-press"

type Layer = {
  /** Whether a place is on what opened it, whose own press closes it. */
  owns: (x: number, y: number) => boolean
  dismiss: (reason: DismissReason, event: Event) => void
}

type Kind = "popup" | "toast"
type Entry = { key: string; kind: Kind; node: React.ReactNode }

function createHost() {
  let entries: Entry[] = []
  const listeners = new Set<() => void>()
  const layers: Layer[] = []
  let back: { remove: () => void } | undefined
  let took = false
  let reads = false
  const update = (next: Entry[]) => {
    entries = next
    listeners.forEach((listener) => listener())
  }
  const host = {
    /** Whether a screen reader runs, which a layer over a page can't contain. */
    reads: () => reads,
    setReads(next: boolean) {
      reads = next
      listeners.forEach((listener) => listener())
    },
    get: () => entries,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    show(key: string, kind: Kind, node: React.ReactNode) {
      const entry = { key, kind, node }
      const at = entries.findIndex((other) => other.key === key)
      update(
        at < 0
          ? [...entries, entry]
          : entries.map((other, index) => (index === at ? entry : other))
      )
    },
    hide(key: string) {
      update(entries.filter((entry) => entry.key !== key))
    },
    open(layer: Layer) {
      layers.push(layer)
      // Added as a layer opens, so it hears back before a navigator does.
      back ??= BackHandler.addEventListener("hardwareBackPress", () =>
        host.back()
      )
      return () => {
        layers.splice(layers.indexOf(layer), 1)
        if (!layers.length) {
          back?.remove()
          back = undefined
        }
      }
    },
    /** Closes the top layer, and returns whether there was one. */
    back() {
      const top = layers.at(-1)
      top?.dismiss("back", pressEvent())
      return !!top
    },
    /** Hears a touch before what it lands on, and closes the layers above that. */
    touched(native: GestureResponderEvent, inside?: Layer) {
      const { pageX, pageY } = native.nativeEvent
      const above = layers.slice(inside ? layers.indexOf(inside) + 1 : 0)
      took = above.length > 0
      for (const layer of above.reverse()) {
        if (!layer.owns(pageX, pageY)) {
          layer.dismiss("outside-press", pressEvent(native))
        }
      }
    },
    /** Whether the touch there is now was for a layer, so a dialog under it stays. */
    took: () => took,
  }
  return host
}

type Host = ReturnType<typeof createHost>
const HostContext = React.createContext<Host | null>(null)

// The hosts of open modals, the last on top.
const modals: Host[] = []
const watchers = new Set<() => void>()
const topModal = () => modals.at(-1) ?? null

function watchModals(listener: () => void) {
  watchers.add(listener)
  return () => void watchers.delete(listener)
}

/** Makes a modal's host the one toasts show in while it's open. */
function useOnTop(host: Host, open: boolean) {
  React.useEffect(() => {
    if (!open) {
      return
    }
    modals.push(host)
    watchers.forEach((watcher) => watcher())
    return () => {
      modals.splice(modals.indexOf(host), 1)
      watchers.forEach((watcher) => watcher())
    }
  }, [host, open])
}

/** The host over everything else: the top modal's, or the app's own, if it has one. */
function useTopHost() {
  const root = React.useContext(HostContext)
  return React.useSyncExternalStore(watchModals, topModal) ?? root
}

/** The host a popup that leaves the page usable opens in, or null when it needs a modal. */
function useLayerHost() {
  const host = React.useContext(HostContext)
  const reads = React.useSyncExternalStore(
    host?.subscribe ?? watchModals,
    () => !!host?.reads()
  )
  return reads ? null : host
}

/** Shows its children in a host, with the contexts they have here. */
function Portal({
  host,
  kind,
  children,
}: {
  host: Host
  kind: Kind
  children: React.ReactNode
}) {
  const key = React.useId()
  const carry = useCarried()
  React.useLayoutEffect(() => host.show(key, kind, carry(children)))
  React.useLayoutEffect(() => () => host.hide(key), [host, key])
  return null
}

function Entries({ host }: { host: Host }) {
  const entries = React.useSyncExternalStore(host.subscribe, host.get)
  const of = (kind: Kind) =>
    entries
      .filter((entry) => entry.kind === kind)
      .map(({ key, node }) => (
        <View
          key={key}
          pointerEvents="box-none"
          style={StyleSheet.absoluteFill}
        >
          {node}
        </View>
      ))
  return (
    <>
      {of("popup")}
      {of("toast")}
    </>
  )
}

/** A page, or a modal's content, with its layers over it. */
function Hosted({ host, children }: { host: Host; children: React.ReactNode }) {
  React.useEffect(() => {
    let mounted = true
    AccessibilityInfo.isScreenReaderEnabled().then((reads) => {
      if (mounted) {
        host.setReads(reads)
      }
    })
    const listener = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      host.setReads
    )
    return () => {
      mounted = false
      listener.remove()
    }
  }, [host])
  return (
    <HostContext.Provider value={host}>
      <View style={styles.fill}>
        <View
          collapsable={false}
          style={styles.fill}
          onStartShouldSetResponderCapture={(event) => {
            host.touched(event)
            return false
          }}
        >
          {children}
        </View>
        <Entries host={host} />
      </View>
    </HostContext.Provider>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })

export {
  createHost,
  type DismissReason,
  Hosted,
  type Layer,
  Portal,
  useLayerHost,
  useOnTop,
  useTopHost,
}
