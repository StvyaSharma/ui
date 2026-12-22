const path = require("node:path")
const { getDefaultConfig } = require("expo/metro-config")

const packages = path.resolve(__dirname, "../..")
const linked = {
  "@ui-sdk/core": path.join(packages, "core"),
  "@ui-sdk/react-native": path.join(packages, "react-native"),
}
const config = getDefaultConfig(__dirname)

config.watchFolders = Object.values(linked)
config.resolver.extraNodeModules = linked
// The packages have their own copies of these for their tests, and no Babel runtime.
config.resolver.resolveRequest = (context, name, platform) =>
  context.resolveRequest(
    /^(react|react-native(-\w+)*|@babel\/runtime)(\/|$)/.test(name)
      ? { ...context, originModulePath: path.join(__dirname, "index.ts") }
      : context,
    name,
    platform
  )

module.exports = config
