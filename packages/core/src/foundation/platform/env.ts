import { isRTL as readRTL } from "#host/env"

/**
 * Whether `el` lays out right to left, from its computed direction. False on the server.
 * @stable
 */
const isRTL = readRTL as (el: Element | null | undefined) => boolean

export {
  cssSupports,
  deviceLocale,
  isAndroid,
  isBrowser,
  isIOS,
} from "#host/env"
export { isRTL }
