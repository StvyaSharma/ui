import * as React from "react"

const carried = new Set<React.Context<any>>()

/** Makes a context that content shown in an overlay keeps, though it renders elsewhere in the tree. */
function createContext<T>(value: T) {
  const context = React.createContext(value)
  carried.add(context)
  return context
}

/** Wraps nodes in the contexts of the component that calls it. */
function useCarried() {
  // Kept from its mount, since another provider around the content would mount it again.
  const [contexts] = React.useState(() => [...carried])
  const values: unknown[] = []
  for (const context of contexts) {
    values.push(React.use(context))
  }
  return (node: React.ReactNode) =>
    contexts.reduce(
      (children, Context, index) => (
        <Context.Provider value={values[index]}>{children}</Context.Provider>
      ),
      node
    )
}

export { createContext, useCarried }
