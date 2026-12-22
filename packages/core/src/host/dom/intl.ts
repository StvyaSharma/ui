const numberParts = (formatter: Intl.NumberFormat, value: number) =>
  formatter.formatToParts(value)

function graphemes(text: string) {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(segmenter.segment(text), (part) => part.segment)
}

// The `calendar` and `numberingSystem` options say it.
const gregorian = (locale: string | undefined, _latin?: boolean) => locale

const localeTag = (tag: string) => new Intl.Locale(tag)

export { graphemes, gregorian, localeTag, numberParts }
