// Hermes ships part of `Intl`: no `Locale` or `Segmenter`, and on iOS no
// `formatToParts` for numbers. What an engine does have is used.

import { deviceLocale } from "./env"

const invisible = /[؜‎‏‪-‮⁦-⁩]/u
const digits = /\p{Nd}/u
const minus = /[-−]/u

const decimals = new Map<string, string>()

// The mark between 1 and 5 in "1.5".
function decimalOf(locale: string) {
  let mark = decimals.get(locale)
  if (mark === undefined) {
    const text = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
    }).format(1.5)
    mark = [...text].find(
      (char) => !digits.test(char) && !invisible.test(char)
    )!
    decimals.set(locale, mark)
  }
  return mark
}

function readParts(formatter: Intl.NumberFormat, value: number) {
  const { locale, style } = formatter.resolvedOptions()
  const decimal = decimalOf(locale)
  const chars = [...formatter.format(value)]
  const first = chars.findIndex((char) => digits.test(char))
  const last = chars.map((char) => digits.test(char)).lastIndexOf(true)
  const symbol =
    style === "currency" ? "currency" : style === "unit" ? "unit" : "literal"
  const parts: Intl.NumberFormatPart[] = []
  let fraction = false
  chars.forEach((char, index) => {
    let type: string
    if (index >= first && index <= last) {
      if (digits.test(char)) {
        type = fraction ? "fraction" : "integer"
      } else {
        fraction ||= char === decimal
        type = char === decimal ? "decimal" : "group"
      }
    } else if (minus.test(char)) {
      type = "minusSign"
    } else if (/[%٪]/u.test(char)) {
      type = "percentSign"
    } else {
      type = invisible.test(char) || !char.trim() ? "literal" : symbol
    }
    const before = parts.at(-1)
    if (before?.type === type) {
      before.value += char
    } else {
      parts.push({ type: type as Intl.NumberFormatPart["type"], value: char })
    }
  })
  return parts
}

const numberParts = (formatter: Intl.NumberFormat, value: number) =>
  typeof formatter.formatToParts === "function"
    ? formatter.formatToParts(value)
    : readParts(formatter, value)

// A letter with its marks, which is what a weekday's name is made of.
const graphemes = (text: string) => text.match(/\P{M}\p{M}*/gu) ?? []

// A locale with the Gregorian calendar, and Latin digits, in its tag. Hermes
// ignores the options that ask for them on iOS.
function gregorian(locale: string | undefined, latin = false) {
  const [tag, extension = ""] = (locale ?? deviceLocale()).split("-u-")
  const kept = extension.replace(
    latin
      ? /\b(?:ca|nu)(?:-[a-z0-9]{3,8})+-?/gi
      : /\bca(?:-[a-z0-9]{3,8})+-?/gi,
    ""
  )
  const asked = latin ? "ca-gregory-nu-latn" : "ca-gregory"
  return [`${tag}-u-${asked}`, kept.replace(/-$/, "")].filter(Boolean).join("-")
}

// Where a tag that names no region is most likely from, when its week doesn't start on Monday.
const likely: Record<string, string> = {
  am: "ET",
  ar: "EG",
  bn: "BD",
  en: "US",
  fa: "IR",
  gu: "IN",
  he: "IL",
  hi: "IN",
  id: "ID",
  ja: "JP",
  km: "KH",
  kn: "IN",
  ko: "KR",
  lo: "LA",
  ml: "IN",
  mr: "IN",
  my: "MM",
  ne: "NP",
  pa: "IN",
  pt: "BR",
  sw: "TZ",
  ta: "IN",
  te: "IN",
  th: "TH",
  ur: "PK",
  vi: "VN",
}

const named = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2}|\d{3})\b/i

// What `Intl.Locale` says of a tag, as far as the first day of a week needs it.
const localeTag = (tag: string) =>
  ({
    toString: () => tag,
    maximize: () => ({
      region:
        named.exec(tag)?.[1]?.toUpperCase() ??
        likely[tag.split("-")[0]!.toLowerCase()],
    }),
  }) as Intl.Locale

export { graphemes, gregorian, localeTag, numberParts }
