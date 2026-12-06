/** Computes accordion selection without host or framework dependencies. @experimental */
function toggleNativeDisclosure(
  values: readonly string[],
  value: string,
  multiple: boolean
) {
  if (values.includes(value)) {
    return values.filter((entry) => entry !== value)
  }
  return multiple ? [...values, value] : [value]
}

export { toggleNativeDisclosure }
