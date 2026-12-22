module.exports = {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  testEnvironmentOptions: {
    customExportConditions: ["react-native", "require", "default"],
  },
  // The repo's other packages hoist React 19.2, which React Native 0.88 can't use.
  moduleNameMapper: { "^react($|/.*)": "<rootDir>/node_modules/react$1" },
  transformIgnorePatterns: [
    "node_modules/(?!((@)?react-native|@react-native|@ui-sdk)/)",
  ],
}
