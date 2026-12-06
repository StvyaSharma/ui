function pressHandler<Event extends { isDefaultPrevented: () => boolean }>(
  user: ((event: Event) => void) | null | undefined,
  internal: (event: Event) => void
) {
  return (event: Event) => {
    user?.(event)
    if (!event.isDefaultPrevented()) {
      internal(event)
    }
  }
}

export { pressHandler }
