import { StyleSheet } from "react-native"

const theme = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#18181b",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 16,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  backdrop: { backgroundColor: "#0008" },
  disabled: { opacity: 0.4 },
  field: {
    borderColor: "#d4d4d8",
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  item: {
    borderRadius: 6,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  panel: { backgroundColor: "#f4f4f5", borderRadius: 8, padding: 12 },
  popup: {
    backgroundColor: "#fff",
    borderColor: "#e4e4e7",
    borderRadius: 12,
    borderWidth: 1,
    boxShadow: "0 8px 24px #0003",
    minWidth: 200,
    padding: 6,
  },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  selected: { backgroundColor: "#e4e4e7" },
  stack: { gap: 12 },
  text: { color: "#18181b", fontSize: 16 },
  title: { color: "#18181b", fontSize: 20, fontWeight: "700" },
})

export { theme }
