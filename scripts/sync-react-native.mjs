// Copies the modules `@ui-sdk/react-native` shares with `@ui-sdk/react`, which hold no DOM code.
// Each imports its platform's own modules beside it, so neither package needs the other.
// With `--check`, fails when a copy is out of date.
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const shared = [
  "calendar-context.ts",
  "children.tsx",
  "controller-target.ts",
  "field-context.ts",
  "list-items.tsx",
  "toolbar-context.ts",
  "use-primitive.tsx",
]

const packages = path.resolve(import.meta.dirname, "../packages")
const check = process.argv.includes("--check")
let outdated = 0
for (const file of shared) {
  const source = readFileSync(path.join(packages, "react/src", file), "utf8")
  const target = path.join(packages, "react-native/src", file)
  const copy = `// Copied from packages/react/src/${file} by scripts/sync-react-native.mjs. Edit it there.\n${source}`
  if (!check) {
    writeFileSync(target, copy)
  } else if (readFileSync(target, "utf8") !== copy) {
    outdated++
    console.error(
      `packages/react-native/src/${file} is out of date. Run \`node scripts/sync-react-native.mjs\`.`
    )
  }
}
process.exitCode = outdated ? 1 : 0
