import { useEffect, useRef } from "react";

import { SHORTCUT_GROUPS, comboKeys } from "./shortcuts";

export function ShortcutsSheet({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-lg border border-white/10 bg-panel p-5 shadow-2xl"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="m-0 text-sm font-semibold text-white">Keyboard shortcuts</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded px-1 text-xs text-dimmed hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
          >
            Close
          </button>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="m-0 text-[10px] uppercase tracking-[0.14em] text-dimmed">
                {group.title}
              </h3>
              <ul className="m-0 mt-2 list-none p-0">
                {group.items.map((item) => (
                  <li
                    key={`${group.title}-${item.combo}`}
                    className="flex items-center justify-between gap-3 py-0.5 text-xs"
                  >
                    <span className="text-white/80">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {comboKeys(item.combo).map((key, index) => (
                        <kbd
                          key={`${item.combo}-${index}`}
                          className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-accent"
                        >
                          {key}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="m-0 mt-5 text-[11px] leading-snug text-dimmed">
          Single-letter shortcuts work while a graph is open and no text field has focus. The
          graph's own shortcuts only apply to the graph, not to the rest of the window.
        </p>
      </div>
    </div>
  );
}
