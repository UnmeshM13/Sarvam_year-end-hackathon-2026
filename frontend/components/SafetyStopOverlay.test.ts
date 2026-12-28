import { describe, it, expect, vi } from "vitest";
import { trapFocusOnTab } from "./focusTrap";

describe("SafetyStopOverlay focus trap", () => {
  it("wraps Tab from last element to first and Shift+Tab from first to last", () => {
    const first = { focus: vi.fn() };
    const middle = { focus: vi.fn() };
    const last = { focus: vi.fn() };
    const focusables = [first, middle, last];

    const prevent1 = vi.fn();
    const res1 = trapFocusOnTab(
      { key: "Tab", shiftKey: false, preventDefault: prevent1 },
      focusables,
      last
    );
    expect(res1).toBe("wrapped_to_first");
    expect(prevent1).toHaveBeenCalledTimes(1);
    expect(first.focus).toHaveBeenCalledTimes(1);

    const prevent2 = vi.fn();
    const res2 = trapFocusOnTab(
      { key: "Tab", shiftKey: true, preventDefault: prevent2 },
      focusables,
      first
    );
    expect(res2).toBe("wrapped_to_last");
    expect(prevent2).toHaveBeenCalledTimes(1);
    expect(last.focus).toHaveBeenCalledTimes(1);

    const prevent3 = vi.fn();
    const res3 = trapFocusOnTab(
      { key: "Tab", shiftKey: false, preventDefault: prevent3 },
      focusables,
      middle
    );
    expect(res3).toBe("noop");
    expect(prevent3).not.toHaveBeenCalled();
  });
});
