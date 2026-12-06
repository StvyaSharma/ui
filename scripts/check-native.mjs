import { build } from "esbuild"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const bundle = await build({
  entryPoints: [path.join(root, "packages/react-native/src/index.tsx")],
  bundle: true,
  write: false,
  format: "esm",
  platform: "neutral",
  conditions: ["react-native"],
  external: ["react", "react/jsx-runtime", "react-native"],
  metafile: true,
})
const source = bundle.outputFiles[0].text
const browserGlobal =
  /\b(document|window|HTMLElement|HTMLInputElement|EventTarget)\b/.exec(source)
const browserAdapter = Object.keys(bundle.metafile.inputs).find((file) =>
  /packages\/(react|vue|solid|svelte|web|angular)\//.test(file)
)
if (browserGlobal || browserAdapter) {
  throw new Error(
    `Native imports browser code: ${browserGlobal?.[0] ?? browserAdapter}`
  )
}
console.log("Native bundle contains no browser globals or web adapters.")
