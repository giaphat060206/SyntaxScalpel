import { useEffect, useRef } from "react";

export interface ShortcutItem {
  combo: string;
  label: string;
}

export interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "General",
    items: [
      { combo: "ctrl+o", label: "Open a folder" },
      { combo: "?", label: "Show this list" },
      { combo: "escape", label: "Close a panel, menu or this list" },
    ],
  },
  {
    title: "Views",
    items: [
      { combo: "alt+1", label: "Dashboard" },
      { combo: "alt+2", label: "Graph" },
      { combo: "alt+3", label: "API endpoints" },
      { combo: "alt+4", label: "Toggle the AI panel" },
    ],
  },
  {
    title: "Graph",
    items: [
      { combo: "ctrl+=", label: "Zoom in" },
      { combo: "ctrl+-", label: "Zoom out" },
      { combo: "ctrl+0", label: "Fit the whole graph" },
      { combo: "f", label: "Fit the graph (letter key)" },
      { combo: "l", label: "Show or hide edges" },
      { combo: "ctrl+f", label: "Search the graph" },
    ],
  },
];

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select";
}

export function comboFor(event: KeyboardEvent): string {
  const key = event.key.toLowerCase();
  const parts: string[] = [];
  if (event.ctrlKey || event.metaKey) {
    parts.push("ctrl");
  }
  if (event.altKey) {
    parts.push("alt");
  }
  if (event.shiftKey && key !== "?" && key !== "+") {
    parts.push("shift");
  }
  parts.push(key === "+" ? "=" : key);
  return parts.join("+");
}

export function comboKeys(combo: string): string[] {
  return combo.split("+").map((part) => {
    if (part === "ctrl") return "Ctrl";
    if (part === "alt") return "Alt";
    if (part === "shift") return "Shift";
    if (part === "escape") return "Esc";
    return part.toUpperCase();
  });
}

/**
 * One window listener for a map of combos to actions. It stays quiet while a
 * text field has focus, so typing a bracket into a prompt never moves the graph.
 * The map is read through a ref, so a caller can build it inline and still keep
 * one subscription for the life of the component.
 */
export function useShortcuts(bindings: Record<string, () => void>, enabled = true): void {
  const current = useRef(bindings);
  current.current = bindings;

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        return;
      }
      const run = current.current[comboFor(event)];
      if (!run) {
        return;
      }
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}
