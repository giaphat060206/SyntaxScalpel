import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { ShortcutsSheet } from "./ShortcutsSheet";

afterEach(cleanup);

describe("ShortcutsSheet", () => {
  it("lists every shortcut group", () => {
    render(<ShortcutsSheet onClose={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "General" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Views" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Graph" })).toBeTruthy();
    expect(screen.getByText("Zoom in")).toBeTruthy();
    expect(screen.getAllByText("Ctrl").length).toBeGreaterThan(0);
  });

  it("closes on Escape, on the button, and on the backdrop", () => {
    const onClose = vi.fn();
    render(<ShortcutsSheet onClose={onClose} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("dialog", { name: "Keyboard shortcuts" }).parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("does not close when the panel itself is clicked", () => {
    const onClose = vi.fn();
    render(<ShortcutsSheet onClose={onClose} />);

    fireEvent.click(screen.getByRole("dialog", { name: "Keyboard shortcuts" }));

    expect(onClose).not.toHaveBeenCalled();
  });
});
