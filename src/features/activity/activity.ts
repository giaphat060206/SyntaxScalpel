import { useSyncExternalStore } from "react";

import type { ScanProgress } from "../../shared/ipc";

export interface Activity {
  id: number;
  label: string;
  phase: string;
  detail: string;
  done?: number;
  total?: number;
  startedAt: number;
}

export interface ActivityHandle {
  id: number;
  report: (progress: ScanProgress) => void;
  relabel: (label: string) => void;
  end: () => void;
}

const DURATIONS_KEY = "scalpel.activityDurations";
const MAX_SAMPLES = 8;

let nextId = 1;
let activities: Activity[] = [];
const listeners = new Set<() => void>();

function emit(): void {
  activities = [...activities];
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readDurations(): Record<string, number[]> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(DURATIONS_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDurations(samples: Record<string, number[]>): void {
  try {
    window.localStorage.setItem(DURATIONS_KEY, JSON.stringify(samples));
  } catch {
    // Storage unavailable: the estimate simply does not learn.
  }
}

/** How long this label has usually taken, or null before it has been seen twice. */
export function estimateDuration(label: string): number | null {
  const samples = readDurations()[label];
  if (!samples || samples.length < 2) {
    return null;
  }
  const sorted = [...samples].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

function recordDuration(label: string, ms: number): void {
  const samples = readDurations();
  const next = [...(samples[label] ?? []), ms].slice(-MAX_SAMPLES);
  writeDurations({ ...samples, [label]: next });
}

export function beginActivity(label: string): ActivityHandle {
  const id = nextId++;
  const startedAt = Date.now();
  activities = [
    ...activities,
    { id, label, phase: "", detail: "", startedAt },
  ];
  emit();

  const update = (next: Partial<Activity>) => {
    activities = activities.map((activity) =>
      activity.id === id ? { ...activity, ...next } : activity
    );
    emit();
  };

  return {
    id,
    report: (progress) =>
      update({
        phase: progress.phase,
        detail: progress.label,
        done: progress.done,
        total: progress.total,
      }),
    relabel: (nextLabel) => update({ label: nextLabel }),
    end: () => {
      recordDuration(label, Date.now() - startedAt);
      activities = activities.filter((activity) => activity.id !== id);
      emit();
    },
  };
}

/** One activity around a promise. The label names what the user is waiting for. */
export async function trackActivity<T>(
  label: string,
  run: (onProgress: (progress: ScanProgress) => void) => Promise<T>
): Promise<T> {
  const activity = beginActivity(label);
  try {
    return await run(activity.report);
  } finally {
    activity.end();
  }
}

export function useActivities(): Activity[] {
  return useSyncExternalStore(subscribe, () => activities, () => activities);
}

export function progressPercent(activity: Activity): number | null {
  if (activity.done === undefined || activity.total === undefined || activity.total === 0) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round((activity.done / activity.total) * 100)));
}

export function remainingMs(activity: Activity, now: number): number | null {
  const elapsed = now - activity.startedAt;
  if (activity.total !== undefined && activity.done !== undefined && activity.total > 0) {
    if (activity.done >= activity.total) {
      return 0;
    }
    if (activity.done > 0) {
      return Math.max(0, Math.round((elapsed / activity.done) * (activity.total - activity.done)));
    }
  }
  const estimate = estimateDuration(activity.label);
  return estimate === null ? null : Math.max(0, estimate - elapsed);
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
