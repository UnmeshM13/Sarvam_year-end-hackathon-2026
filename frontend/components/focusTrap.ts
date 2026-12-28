export function trapFocusOnTab(
  e: { key: string; shiftKey: boolean; preventDefault: () => void },
  focusables: Array<{ focus: () => void }>,
  activeElement: unknown
): "wrapped_to_last" | "wrapped_to_first" | "noop" {
  if (e.key !== "Tab" || focusables.length === 0) return "noop";
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && activeElement === first) {
    e.preventDefault();
    last.focus();
    return "wrapped_to_last";
  }
  if (!e.shiftKey && activeElement === last) {
    e.preventDefault();
    first.focus();
    return "wrapped_to_first";
  }
  return "noop";
}
