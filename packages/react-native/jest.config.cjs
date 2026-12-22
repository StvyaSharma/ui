const base = {
  preset: "@react-native/jest-preset",
  testEnvironmentOptions: {
    customExportConditions: ["react-native", "require", "default"],
  },
  // The repo's other packages hoist React 19.2, which React Native 0.88 can't use.
  moduleNameMapper: {
    "^react($|/.*)": "<rootDir>/node_modules/react$1",
    "^(react-native-(worklets|reanimated|gesture-handler))$":
      "<rootDir>/test/fakes/$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!((@)?react-native|@react-native|@ui-sdk)/)",
  ],
}

const dragged = "{sliders,color-picker,resizable,media,gestures}"

module.exports = {
  projects: [
    {
      ...base,
      displayName: "native",
      testMatch: ["<rootDir>/test/**/!(gestures).test.tsx"],
    },
    // Every component a finger drags, again inside `GestureRoot`.
    {
      ...base,
      displayName: "gestures",
      globals: { hasGestures: true },
      testMatch: [`<rootDir>/test/${dragged}.test.tsx`],
    },
  ],
}
