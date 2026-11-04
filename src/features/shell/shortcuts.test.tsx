import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";

import { comboFor, comboKeys, isTypingTarget, useShortcuts } from "./shortcuts";

afterEach(cleanup);

function combo(init: KeyboardEventInit): string {
  return comboFor(new KeyboardEvent("keydown", init));
}

describe("comboFor", () => {
  it("reads the modifiers and the key as one token", () => {
    expect(combo({ key: "o", ctrlKey: true })).toBe("ctrl+o");
    expect(combo({ key: "o", metaKey: true })).toBe("ctrl+o");
    expect(combo({ key: "O", ctrlKey: true, shiftKey: true })).toBe("ctrl+shift+o");
    expect(combo({ key: "1", altKey: true })).toBe("alt+1");
  });

  it("folds Shift into the characters it produces", () => {
    expect(combo({ key: "?", shiftKey: true })).toBe("?");
    expect(combo({ key: "+", ctrlKey: true, shiftKey: true })).toBe("ctrl+=");
    expect(combo({ key: "=", ctrlKey: true })).toBe("ctrl+=");
  });
});

describe("comboKeys", () => {
  it("spells a combo the way the sheet shows it", () => {
    expect(comboKeys("ctrl+=")).toEqual(["Ctrl", "="]);
    expect(comboKeys("alt+1")).toEqual(["Alt", "1"]);
    expect(comboKeys("?")).toEqual(["?"]);
    expect(comboKeys("escape")).toEqual(["Esc"]);
  });
});

describe("isTypingTarget", () => {
  it("knows the fields a shortcut must not steal", () => {
    render(
      <div>
        <input aria-label="text" />
        <textarea aria-label="area" />
        <select aria-label="pick" />
        <button type="button">go</button>
      </div>
    );

    expect(isTypingTarget(screen.getByLabelText("text"))).toBe(true);
    expect(isTypingTarget(screen.getByLabelText("area"))).toBe(true);
    expect(isTypingTarget(screen.getByLabelText("pick"))).toBe(true);
    expect(isTypingTarget(screen.getByRole("button"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe("useShortcuts", () => {
  it("runs the action bound to a combo", () => {
    const open = vi.fn();
    renderHook(() => useShortcuts({ "ctrl+o": open }));

    fireEvent.keyDown(window, { key: "o", ctrlKey: true });

    expect(open).toHaveBeenCalledTimes(1);
  });

  it("stays quiet while a text field has focus", () => {
    const open = vi.fn();
    renderHook(() => useShortcuts({ "ctrl+o": open }));
    render(<input aria-label="prompt" />);

    fireEvent.keyDown(screen.getByLabelText("prompt"), { key: "o", ctrlKey: true });

    expect(open).not.toHaveBeenCalled();
  });

  it("does nothing when disabled or when no combo matches", () => {
    const open = vi.fn();
    const { unmount } = renderHook(() => useShortcuts({ "ctrl+o": open }, false));
    fireEvent.keyDown(window, { key: "o", ctrlKey: true });
    unmount();

    renderHook(() => useShortcuts({ "ctrl+o": open }));
    fireEvent.keyDown(window, { key: "p", ctrlKey: true });

    expect(open).not.toHaveBeenCalled();
  });
});
