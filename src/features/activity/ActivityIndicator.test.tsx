import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";

import { beginActivity } from "./activity";
import { ActivityIndicator } from "./ActivityIndicator";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.localStorage.clear();
});

describe("ActivityIndicator", () => {
  it("stays out of the way when nothing is running", () => {
    render(<ActivityIndicator />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("names the task, its phase, the percentage, the elapsed time and the estimate", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const activity = beginActivity("Reading the project");
    activity.report({ phase: "imports", label: "Resolving imports", done: 3, total: 4 });

    render(<ActivityIndicator />);

    expect(screen.getByRole("status").getAttribute("aria-label")).toBe(
      "Reading the project · Resolving imports · 75% · 0:00 · ~0:00 left"
    );
    expect(screen.getByText("Reading the project")).toBeTruthy();
    expect(screen.getByText("Resolving imports")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("status").getAttribute("aria-label")).toContain("0:01");
    expect(screen.getByRole("status").getAttribute("aria-label")).toContain("~0:00 left");

    const bar = screen.getByRole("status").querySelector("[style]") as HTMLElement;
    expect(bar.style.width).toBe("75%");

    activity.end();
  });

  it("shows the newest activity and counts the rest", () => {
    const first = beginActivity("Reading the project");
    const second = beginActivity("Explain selection");

    render(<ActivityIndicator />);

    expect(screen.getByText("Explain selection")).toBeTruthy();
    expect(screen.getByText("+1")).toBeTruthy();

    second.end();
    first.end();
  });

  it("shows an ellipsis instead of a percentage when the size is unknown", () => {
    const activity = beginActivity("Explain selection");

    render(<ActivityIndicator />);

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-label")).toContain("estimating");
    expect(status.querySelector("[style]")).toBeNull();

    activity.end();
  });
});
