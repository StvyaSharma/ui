import * as React from "react"

const listeners = new Set<() => void>()
let line = ""

function log(name: string, value: unknown, details?: { reason?: string }) {
  line = [name, JSON.stringify(value)?.replaceAll('"', ""), details?.reason]
    .filter(Boolean)
    .join(" · ")
  listeners.forEach((listener) => listener())
}

const logger = (name: string) => (value: unknown, details?: object) =>
  log(name, value, details)

function useLog() {
  return React.useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => line
  )
}

export { log, logger, useLog }
