import type { ReactNode } from "react";

import logo from "../../assets/SyntaxScalpel-darkTheme.png";

interface Props {
  recents: string[];
  onOpenFolder: () => void;
  onOpenFile: () => void;
  onOpenRecent: (path: string) => void;
  onClearRecents: () => void;
}

function baseName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

function parentPath(path: string): string {
  return path.replace(/[\\/][^\\/]+$/, "") || path;
}

function FolderIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h7A1.5 1.5 0 0 1 19 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 17.5Z" />
    </svg>
  );
}

function FileIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

function Feature({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-accent/25 bg-accent/[0.07] text-accent">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-white/90">{title}</div>
        <div className="mt-1 text-[11px] leading-snug text-dimmed">{detail}</div>
      </div>
    </div>
  );
}

function GraphPreview() {
  const chip = "fill-[#1B2127] stroke-white/10";
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-panel/70 shadow-[0_18px_60px_-20px_rgba(0,0,0,0.8)]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="text-[10px] uppercase tracking-[0.14em] text-dimmed">Project graph</span>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-white/50">
          <span className="h-1.5 w-1.5 rounded-full bg-mint" />
          parsed locally
        </span>
      </div>
      <svg viewBox="0 0 360 288" className="block w-full" aria-hidden="true">
        <defs>
          <marker
            id="welcome-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0.8 7 4 0 7.2Z" fill="#00F0FF" fillOpacity="0.75" />
          </marker>
        </defs>

        <rect x="12" y="24" width="150" height="118" rx="8" className="fill-white/[0.025] stroke-white/10" />
        <text x="24" y="41" className="fill-[#8A93A0] font-mono text-[9px]">
          src/parser
        </text>
        <rect x="24" y="50" width="126" height="24" rx="5" className={chip} />
        <text x="34" y="65" className="fill-[#C9D1D9] font-mono text-[9px]">
          python.rs
        </text>
        <rect x="24" y="80" width="126" height="24" rx="5" className={chip} />
        <text x="34" y="95" className="fill-[#C9D1D9] font-mono text-[9px]">
          jsts.rs
        </text>
        <rect x="24" y="110" width="126" height="24" rx="5" className={chip} />
        <text x="34" y="125" className="fill-[#C9D1D9] font-mono text-[9px]">
          rust.rs
        </text>

        <rect x="216" y="24" width="132" height="86" rx="8" className="fill-white/[0.025] stroke-white/10" />
        <text x="228" y="41" className="fill-[#8A93A0] font-mono text-[9px]">
          src/shell
        </text>
        <rect x="228" y="50" width="108" height="24" rx="5" className={chip} />
        <text x="238" y="65" className="fill-[#C9D1D9] font-mono text-[9px]">
          App.tsx
        </text>
        <rect x="228" y="80" width="108" height="20" rx="5" className="fill-accent/10 stroke-accent/40" />
        <text x="238" y="94" className="fill-[#00F0FF] font-mono text-[9px]">
          Welcome.tsx
        </text>

        <path
          d="M216 72 C196 72 196 74 162 74"
          fill="none"
          stroke="#00F0FF"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          markerEnd="url(#welcome-arrow)"
        />
        <path
          d="M87 142 C87 168 70 164 70 190"
          fill="none"
          stroke="#00F0FF"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          markerEnd="url(#welcome-arrow)"
        />

        <rect x="24" y="190" width="132" height="30" rx="6" className="fill-panel stroke-white/15" />
        <text x="36" y="209" className="fill-[#E6EDF3] font-mono text-[9px]">
          function_graph
        </text>
        <rect x="188" y="190" width="132" height="30" rx="6" className="fill-panel stroke-mint/40" />
        <text x="200" y="209" className="fill-[#3DF0A8] font-mono text-[9px]">
          digest.rs
        </text>

        <path
          d="M108 220 C108 246 150 244 176 236"
          fill="none"
          stroke="#3DF0A8"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          markerEnd="url(#welcome-arrow)"
        />

        <rect x="216" y="256" width="132" height="20" rx="5" className="fill-none stroke-white/20" strokeDasharray="4 4" />
        <text x="226" y="270" className="fill-[#8A93A0] font-mono text-[8px]">
          ai/prompts.rs
        </text>
        <path
          d="M254 220 C254 236 262 240 272 254"
          fill="none"
          stroke="#3DF0A8"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="3 4"
        />
      </svg>
      <div className="flex items-center gap-3 border-t border-white/10 px-3 py-1.5 font-mono text-[9px] text-dimmed">
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-4 rounded-full bg-accent/70" /> imports
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-4 rounded-full bg-mint/70" /> calls
        </span>
        <span className="flex items-center gap-1">
          <span className="h-px w-4 border-t border-dashed border-white/40" /> cross-file
        </span>
      </div>
    </div>
  );
}

/** Start screen shown when no folder is open (VS Code style). */
export function Welcome({
  recents,
  onOpenFolder,
  onOpenFile,
  onOpenRecent,
  onClearRecents,
}: Props) {
  return (
    <div className="relative h-full overflow-auto bg-bg">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.09) 1px, transparent 0)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(ellipse 85% 75% at 30% 22%, black, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 75% at 30% 22%, black, transparent 72%)",
          }}
        />
        <div className="absolute -left-48 -top-56 h-[560px] w-[560px] rounded-full bg-accent/[0.10] blur-[130px]" />
        <div className="absolute -right-40 top-24 h-[460px] w-[460px] rounded-full bg-mint/[0.05] blur-[110px]" />
        <div className="absolute -bottom-56 left-1/3 h-[420px] w-[520px] rounded-full bg-accent/[0.05] blur-[130px]" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[640px] flex-col justify-center gap-6 px-8 py-8 lg:max-w-5xl lg:gap-8 lg:px-10 lg:py-10">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_390px]">
          <div className="min-w-0">
            <img
              src={logo}
              alt="SyntaxScalpel"
              className="-ml-8 h-[112px] w-[340px] max-w-full object-cover mix-blend-lighten"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0, black 9%, black 91%, transparent 100%), linear-gradient(to bottom, transparent 0, black 17%, black 90%, transparent 100%)",
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
                maskRepeat: "no-repeat",
              }}
            />
            <h1 className="mt-2 text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] text-white">
              See the shape of any codebase.
            </h1>
            <p className="mt-3 max-w-[470px] text-sm leading-relaxed text-dimmed">
              Map a project into folder and function graphs, then click through to the source behind
              every block.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenFolder}
                className="group inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-[#041A1D] shadow-[0_0_28px_-6px_rgba(0,240,255,0.55)] transition hover:bg-[#5CF5FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <FolderIcon className="h-4 w-4" />
                Open Folder…
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onOpenFile}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.02] px-4 py-2.5 text-sm text-white/85 transition hover:border-white/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                <FileIcon className="h-4 w-4" />
                Open File…
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 text-[11px] text-dimmed">
              <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_rgba(61,240,168,0.8)]" />
              Local-first — nothing leaves your machine unless you ask for a summary.
            </div>
          </div>

          <div className="hidden lg:block">
            <GraphPreview />
          </div>
        </div>

        <div className="grid gap-2 lg:grid-cols-3">
          <Feature
            icon={
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="7" height="6" rx="1.4" />
                <rect x="14" y="14" width="7" height="6" rx="1.4" />
                <path d="M10 7h4a3 3 0 0 1 3 3v4" />
              </svg>
            }
            title="Project + function graphs"
            detail="Imports, call edges, cross-file hops."
          />
          <Feature
            icon={
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
              </svg>
            }
            title="Read the code behind it"
            detail="Click a definition to open its source."
          />
          <Feature
            icon={
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3.5 13.9 9.6 20 11.5l-6.1 1.9L12 19.5l-1.9-6.1L4 11.5l6.1-1.9Z" />
              </svg>
            }
            title="Optional AI summaries"
            detail="Keyed to the code, cached until it changes."
          />
        </div>

        {recents.length > 0 && (
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] uppercase tracking-[0.14em] text-dimmed">Recent folders</span>
              <button
                type="button"
                onClick={onClearRecents}
                className="rounded px-1 text-[10px] uppercase tracking-[0.14em] text-dimmed transition hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
              >
                Clear
              </button>
            </div>
            <ul className="m-0 mt-2 grid list-none gap-1.5 p-0 sm:grid-cols-2">
              {recents.map((path) => (
                <li key={path}>
                  <button
                    type="button"
                    title={path}
                    onClick={() => onOpenRecent(path)}
                    className="group flex w-full items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-1.5 text-left transition hover:border-accent/35 hover:bg-accent/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-panel text-accent/80 group-hover:text-accent">
                      <FolderIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-white/90">{baseName(path)}</span>
                      <span className="block truncate text-[10px] text-dimmed">{parentPath(path)}</span>
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5 shrink-0 text-dimmed opacity-0 transition group-hover:opacity-100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
