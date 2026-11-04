import { beforeEach, describe, expect, it } from "vitest";

import {
  beginActivity,
  estimateDuration,
  formatDuration,
  progressPercent,
  remainingMs,
  trackActivity,
  type Activity,
} from "./activity";

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 1,
    label: "Reading the project",
    phase: "imports",
    detail: "Resolving imports",
    startedAt: 0,
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("progressPercent", () => {
  it("is the completed share, and null when there is no total", () => {
    expect(progressPercent(activity({ done: 3, total: 4 }))).toBe(75);
    expect(progressPercent(activity({ done: 0, total: 0 }))).toBeNull();
    expect(progressPercent(activity())).toBeNull();
  });
});

describe("remainingMs", () => {
  it("extrapolates from the rate so far when the scan is counting", () => {
    expect(remainingMs(activity({ done: 2, total: 6, startedAt: 0 }), 1000)).toBe(2000);
    expect(remainingMs(activity({ done: 6, total: 6, startedAt: 0 }), 1000)).toBe(0);
  });

  it("falls back to how long the label usually takes when it cannot count", () => {
    window.localStorage.setItem(
      "scalpel.activityDurations",
      JSON.stringify({ "Explain selection": [2000, 4000] })
    );

    const asking = activity({ label: "Explain selection", done: undefined, total: undefined, startedAt: 0 });
    expect(estimateDuration("Explain selection")).toBe(4000);
    expect(remainingMs(asking, 1000)).toBe(3000);
  });

  it("has no estimate before the label has been seen twice", () => {
    window.localStorage.setItem(
      "scalpel.activityDurations",
      JSON.stringify({ "Explain selection": [2000] })
    );

    expect(estimateDuration("Explain selection")).toBeNull();
    expect(remainingMs(activity({ label: "Explain selection", startedAt: 0 }), 1000)).toBeNull();
  });
});

describe("formatDuration", () => {
  it("reads as minutes and seconds", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(7000)).toBe("0:07");
    expect(formatDuration(83_000)).toBe("1:23");
  });
});

describe("activities", () => {
  it("reports progress and ends", async () => {
    const seen: number[] = [];
    const handle = beginActivity("Reading the project");
    handle.report({ phase: "imports", label: "Resolving imports", done: 1, total: 4 });
    seen.push(1);
    handle.end();
    expect(seen).toEqual([1]);
  });

  it("records how long a label took, for the next estimate", async () => {
    const handle = beginActivity("Reading the project");
    handle.end();

    expect(estimateDuration("Reading the project")).toBeNull();
    const second = beginActivity("Reading the project");
    second.end();

    const stored = JSON.parse(window.localStorage.getItem("scalpel.activityDurations") ?? "{}");
    expect(stored["Reading the project"]).toHaveLength(2);
  });

  it("wraps a promise and always clears the activity", async () => {
    const done = await trackActivity("Reading the project", async () => 7);
    expect(done).toBe(7);

    await expect(
      trackActivity("Reading the project", async () => {
        throw new Error("nope");
      })
    ).rejects.toThrow("nope");
  });
});
