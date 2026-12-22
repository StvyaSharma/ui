import { StyleSheet } from "react-native"

const slider = StyleSheet.create({
  control: { height: 44, justifyContent: "center" },
  indicator: { backgroundColor: "#18181b", borderRadius: 3, height: 6 },
  thumb: {
    backgroundColor: "#fff",
    borderColor: "#18181b",
    borderRadius: 12,
    borderWidth: 2,
    height: 24,
    width: 24,
  },
  track: { backgroundColor: "#d4d4d8", borderRadius: 3, height: 6 },
})

export { slider }
