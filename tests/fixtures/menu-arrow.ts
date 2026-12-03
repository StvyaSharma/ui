// The contract of the menu-arrow fixtures. Page: Before, the menu's trigger,
// After. Menu: an arrow, then two items. ?side=top opens it above the trigger.
const menuArrowFixture = {
  trigger: "Share",
  items: ["Copy link", "Send by email"],
}

function menuArrowContentOptions() {
  const side = new URLSearchParams(location.search).get("side")
  return side ? { side: side as "top" | "bottom" } : {}
}

export { menuArrowContentOptions, menuArrowFixture }
