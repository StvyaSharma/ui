import { expect, test } from "vitest"
import * as native from "../src/host/native/intl"

// A formatter as Hermes has it on iOS.
function hermes(locale: string, options?: Intl.NumberFormatOptions) {
  const formatter = new Intl.NumberFormat(locale, options)
  return {
    format: (value: number) => formatter.format(value),
    resolvedOptions: () => formatter.resolvedOptions(),
  } as Intl.NumberFormat
}

const joined = (parts: Intl.NumberFormatPart[], type: string) =>
  parts
    .filter((part) => part.type === type)
    .map((part) => part.value)
    .join("")

test.each([
  ["en-US", undefined],
  ["de-DE", undefined],
  ["fr-FR", undefined],
  ["de-CH", undefined],
  ["ar-EG", undefined],
  ["en-IN", undefined],
  ["en-US", { style: "currency", currency: "USD" }],
  ["de-DE", { style: "currency", currency: "EUR" }],
  ["ja-JP", { style: "currency", currency: "JPY" }],
  ["tr-TR", { style: "percent" }],
  ["en-US", { style: "unit", unit: "kilobyte" }],
  ["en-DE", { style: "currency", currency: "EUR" }],
  ["en-FR", { style: "currency", currency: "EUR" }],
  ["en-SE", { style: "currency", currency: "EUR" }],
] satisfies [string, Intl.NumberFormatOptions | undefined][])(
  "reads the parts of a %s number with %o",
  (locale, options) => {
    for (const value of [1234567.5, -1234.5, 0, 7]) {
      const formatter = hermes(locale, options)
      const parts = native.numberParts(formatter, value)
      const real = new Intl.NumberFormat(locale, options).formatToParts(value)
      expect(parts.map((part) => part.value).join("")).toBe(
        formatter.format(value)
      )
      for (const type of ["integer", "decimal", "fraction", "group"]) {
        expect(joined(parts, type)).toBe(joined(real, type))
      }
      const symbol = options?.style === "currency" ? "currency" : "unit"
      expect(joined(parts, symbol)).toBe(joined(real, symbol))
    }
  }
)

test("finds where a language's weeks come from without Intl.Locale", () => {
  const region = (tag: string) => native.localeTag(tag).maximize().region
  for (const tag of [
    "en",
    "en-US",
    "en-GB",
    "zh-Hant-TW",
    "zh-Hant",
    "pt",
    "ar",
    "he",
    "fil",
    "zu",
    "ckb",
  ]) {
    expect(region(tag)).toBe(new Intl.Locale(tag).maximize().region)
  }
  expect(region("fr")).toBeUndefined()
})

test("splits names into letters with their marks", () => {
  expect(native.graphemes("Mié")).toEqual(["M", "i", "é"])
  expect(native.graphemes("จันทร์").slice(0, 2)).toEqual(["จั", "น"])
  expect(native.graphemes("शुक्र")).toEqual(["शु", "क्र"])
})

test("asks for the Gregorian calendar in the tag", () => {
  expect(native.gregorian("fa-IR")).toBe("fa-IR-u-ca-gregory")
  expect(native.gregorian("ar-EG", true)).toBe("ar-EG-u-ca-gregory-nu-latn")
  expect(native.gregorian("fa-IR-u-ca-persian-nu-arab")).toBe(
    "fa-IR-u-ca-gregory-nu-arab"
  )
  expect(native.gregorian("ar-u-nu-arab-fw-sun", true)).toBe(
    "ar-u-ca-gregory-nu-latn-fw-sun"
  )
})
