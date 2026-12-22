// Hermes ships part of `Intl`: no `Locale` or `Segmenter`, and on iOS no
// `formatToParts` for numbers. What an engine does have is used.

import { deviceLocale } from "./env"

const invisible = /[؜‎‏‪-‮⁦-⁩]/u
const digits = /\p{Nd}/u
const minus = /[-−]/u

const decimals = new Map<string, string>()

// The mark between 1 and 5 in "1.5", which some locales write differently in money.
function decimalOf(formatter: Intl.NumberFormat) {
  const { locale, style, currency, unit } = formatter.resolvedOptions()
  const key = `${locale} ${style} ${currency} ${unit}`
  let mark = decimals.get(key)
  if (mark === undefined) {
    const chars = [
      ...new Intl.NumberFormat(locale, {
        style,
        currency,
        unit,
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(style === "percent" ? 0.015 : 1.5),
    ]
    mark = chars
      .slice(chars.findIndex((char) => digits.test(char)))
      .find((char) => !digits.test(char) && !invisible.test(char))!
    decimals.set(key, mark)
  }
  return mark
}

function readParts(formatter: Intl.NumberFormat, value: number) {
  const { style } = formatter.resolvedOptions()
  const decimal = decimalOf(formatter)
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

// The marks that join a letter to the next in Indic scripts, Khmer and Burmese.
const cluster =
  /\P{M}[\p{M}\u200c\u200d]*(?:(?<=[\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2])\p{Lo}[\p{M}\u200c\u200d]*)*/gu

// A letter with its marks, which is what a weekday's name is made of.
const graphemes = (text: string) => text.match(cluster) ?? []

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
  af: "ZA",
  am: "ET",
  ar: "EG",
  ars: "SA",
  as: "IN",
  bgc: "IN",
  bho: "IN",
  bn: "BD",
  brx: "IN",
  ccp: "BD",
  ceb: "PH",
  chr: "US",
  ckb: "IQ",
  csw: "CA",
  dav: "KE",
  doi: "IN",
  dz: "BT",
  ebu: "KE",
  en: "US",
  fa: "IR",
  fil: "PH",
  gu: "IN",
  guz: "KE",
  haw: "US",
  he: "IL",
  hi: "IN",
  id: "ID",
  is: "IS",
  ja: "JP",
  jv: "ID",
  kab: "DZ",
  kam: "KE",
  kgp: "BR",
  ki: "KE",
  kln: "KE",
  km: "KH",
  kn: "IN",
  ko: "KR",
  kok: "IN",
  ks: "IN",
  kxv: "IN",
  lkt: "US",
  lo: "LA",
  lrc: "IR",
  luo: "KE",
  luy: "KE",
  mai: "IN",
  mas: "KE",
  mer: "KE",
  mgh: "MZ",
  ml: "IN",
  mni: "IN",
  mr: "IN",
  mt: "MT",
  my: "MM",
  mzn: "IR",
  nd: "ZW",
  ne: "NP",
  nso: "ZA",
  om: "ET",
  or: "IN",
  pa: "IN",
  ps: "AF",
  pt: "BR",
  qu: "PE",
  raj: "IN",
  sa: "IN",
  saq: "KE",
  sat: "IN",
  sd: "PK",
  seh: "MZ",
  shn: "MM",
  sn: "ZW",
  st: "ZA",
  su: "ID",
  syr: "IQ",
  ta: "IN",
  te: "IN",
  th: "TH",
  ti: "ET",
  tn: "ZA",
  ur: "PK",
  vmw: "MZ",
  xh: "ZA",
  xnr: "IN",
  yrl: "BR",
  yue: "HK",
  zu: "ZA",
}

const named = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2}|\d{3})\b/i

// What `Intl.Locale` says of a tag, as far as the first day of a week needs it.
const localeTag = (tag: string) =>
  ({
    toString: () => tag,
    maximize: () => ({
      region:
        named.exec(tag)?.[1]?.toUpperCase() ??
        (/^zh-hant\b/i.test(tag)
          ? "TW"
          : likely[tag.split("-")[0]!.toLowerCase()]),
    }),
  }) as Intl.Locale

export { graphemes, gregorian, localeTag, numberParts }
