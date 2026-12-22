type Run = (...args: any[]) => void

let held: (() => void)[] | null = null

const later = (run: Run, ...args: any[]) => queueMicrotask(() => run(...args))

// The UI thread takes no class instances, like a `DOMRect`.
const checkPlain = (value: unknown): void => {
  if (typeof value === "object" && value) {
    const kind = Object.getPrototypeOf(value)
    if (kind !== Object.prototype && kind !== Array.prototype) {
      throw new Error(
        `Cannot copy a ${kind.constructor.name} to the UI thread.`
      )
    }
    Object.values(value).forEach(checkPlain)
  }
}

const scheduleOnUI = (run: Run, ...args: any[]) => {
  checkPlain(args)
  later(run, ...args)
}

const scheduleOnRN: typeof later = (run, ...args) =>
  held ? void held.push(() => run(...args)) : later(run, ...args)

/** Keeps JavaScript busy, so what the UI thread tells it waits until the returned function runs. */
function keepBusy() {
  held = []
  return () => {
    const waiting = held ?? []
    held = null
    waiting.forEach((run) => run())
  }
}

export { keepBusy, scheduleOnRN, scheduleOnUI }
