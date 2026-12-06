module.exports = {
  preset: "react-native",
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  moduleNameMapper: {
    "^@ui-sdk/core/native$": "<rootDir>/../core/src/native.ts",
  },
  transformIgnorePatterns: [
    "node_modules/(?!((@)?react-native|@react-native(-community)?)/)",
  ],
}
