import { useEffect, useState } from "react";

import {
  formatDuration,
  progressPercent,
  remainingMs,
  useActivities,
} from "./activity";

function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3 w-3 shrink-0 animate-spin text-accent"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  );
}

/** The one line that says what is running, how far along it is, and how long left. */
export function ActivityIndicator() {
  const activities = useActivities();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (activities.length === 0) {
      return;
    }
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [activities.length]);

  const activity = activities[activities.length - 1];
  if (!activity) {
    return null;
  }

  const percent = progressPercent(activity);
  const elapsed = now - activity.startedAt;
  const remaining = remainingMs(activity, now);
  const extra = activities.length > 1 ? `+${activities.length - 1}` : "";
  const status = [
    activity.label,
    activity.detail,
    percent === null ? "estimating" : `${percent}%`,
    formatDuration(elapsed),
    remaining === null ? null : `~${formatDuration(remaining)} left`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={status}
      title={status}
      className="relative flex min-w-0 max-w-[min(26rem,45vw)] items-center gap-2 overflow-hidden rounded border border-white/10 bg-panel px-2 py-[3px] text-[10px] text-white/75"
    >
      <Spinner />
      <span className="min-w-0 truncate text-white/90">{activity.label}</span>
      {activity.detail && (
        <span className="hidden min-w-0 truncate text-dimmed md:inline">{activity.detail}</span>
      )}
      <span className="shrink-0 font-mono text-accent">
        {percent === null ? "…" : `${percent}%`}
      </span>
      <span className="shrink-0 font-mono text-dimmed">{formatDuration(elapsed)}</span>
      {remaining !== null && (
        <span className="hidden shrink-0 font-mono text-dimmed sm:inline">
          ~{formatDuration(remaining)} left
        </span>
      )}
      {extra && <span className="shrink-0 text-dimmed">{extra}</span>}
      {percent !== null && (
        <span className="absolute inset-x-0 bottom-0 h-px bg-white/10">
          <span
            className="block h-full bg-accent transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </span>
      )}
    </div>
  );
}
