# Design decisions

The calls that shaped the program, each with the problem it solved and what it cost. The seven
[ADRs](adr/) carry the long-form argument for the decisions big enough to need one; this file is the map, and it
also records the decisions that were made in code without an ADR. [LIMITATIONS.md](LIMITATIONS.md) is the other
half: what those calls make impossible today.

Format: **Problem** — why something had to be decided. **Decision** — what the code does. **Cost** — what the
decision gives up, stated plainly so it is not discovered later as a surprise.

## The shape of the program

### One seam: Rust parses, React renders

**Problem.** A graph tool can either parse in the frontend (where the syntax highlighters already live) or in the
backend (where file access and the parsers live). Splitting the work invites two half-parsers and two notions of a
node id.

**Decision.** Rust owns the project, the parsers, the resolver, and the AI pipeline; the React side owns only
presentation and navigation. IPC payloads are complete graphs, never instructions to parse. The UI never reads a
file to build a node and the backend never knows about the DOM.

**Cost.** Every new interaction that needs structure — a search, a preview, a different grouping — is a Rust change
plus a payload change, not a client-side computation. The seam is narrow on purpose, which makes it slow to widen.

### A language-agnostic graph with structural ids

**Problem.** Python, JS/TS, and Rust disagree about nearly everything (classes, methods, modules, traits, `impl`
blocks). Three languages could have produced three payload shapes and three renderers.

**Decision.** Every language projects onto one vocabulary — `function`, `class`, `method`, `variable` — with ids
built from position: `name`, `ClassName`, `ClassName.method`, `varName.method`, `modName.item`, and
`path::ClassName.method` for a Definition shown from another file. Every `parent` must name a container in the same
payload, because the renderer attaches children to parents and drops orphans.

**Cost.** Rust pays most: a `struct`, `enum`, `union`, `trait`, each `impl` target, and each inline `mod` all become
"class" containers ([ADR-0005](adr/0005-rust-function-graph-mapping.md)). The vocabulary also caps depth at one
container level, so a type inside an inline module has no container of its own. A language whose structure does not
fit (a trait system with associated types, say) will be flattened rather than modelled.

### The app reads and never writes

**Problem.** A local-first tool that touches a user's repository is one bug away from being a destructive tool, and
"where did this file come from?" is the first question a reviewer asks of a cache.

**Decision.** Nothing in the project is created, edited, or deleted. The single writer is
`<root>/.scalpel/ai/`, one Markdown document per summary ([ADR-0007](adr/0007-ai-summaries-and-caching.md)).
Layout is not written ([ADR-0002](adr/0002-no-layout-persistence.md)); the `metadata.json` machinery is gone.
Preferences and recents live in `localStorage`, the key lives in the OS keyring.

**Cost.** There is no scratch space for analysis that wants a file, no project-specific settings file, and no way
to remember an arrangement of nodes. Any future feature that wants to persist something inside a project has to
justify the second writer.

### Recompute instead of keeping a parse index

**Problem.** A parse index would make repeated views fast, but it needs invalidation, a schema, and a migration
story; a stale index is worse than a slow scan because the graph looks authoritative while being wrong.

**Decision.** No index. `project_graph`, `function_graph`, `analyze_api`, and every Digest walk the tree and parse
again. The only cache is the frontend's last project payload, keyed by root and scope, shared by the dashboard and
the canvas.

**Cost.** Opening a second view of the same project is free, but asking a new question is not: a scope's first
Function Graph, an endpoints scan, and each AI request all re-walk. Marks in the AI panel cost a scan too, because
they are answered by recomputing a key. An index is the obvious follow-up; the decision not to have one is what
keeps every answer provably current.

### Root-anchored, relational paths

**Problem.** Windows paths, project-relative paths, and URLs disagree about separators, and a path arriving over IPC
is an unchecked write target if it is ever joined naively.

**Decision.** Every path is joined to the root (`Path::new(root).join(path)`) and every id sent to the frontend is
project-relative with `/`. The root is the only absolute path the IPC surface accepts.

**Cost.** Anything outside the root is invisible by construction — that is what "external" means here — and a
symlinked or mounted subdirectory cannot be followed. The resolver must also normalise separators itself, which is
why two forms of the same folder are canonicalised in the recents list.

## Graph semantics

### In-file edges first, then exactly one hop across files

**Problem.** A newcomer's most common question is "what calls this, and what does it call?" — and a file's Function
Graph answered only the in-file half. A full project-wide call graph needs receiver tracking and type information,
which would have to be written three times, once per language.

**Decision.** In-file Call Edges stay in-file. A Function Graph also resolves the calls that leave or enter its file
— one hop, only from declared imports — and materialises the far side's Definitions in one dashed block per file
([ADR-0001](adr/0001-single-file-function-graphs.md), [ADR-0006](adr/0006-cross-file-call-edges.md)). The
neighbourhood is computed from what the Project Graph already knows, so no language module gained cross-file rules.

**Cost.** Following a chain means opening the next file in turn. Construction is treated asymmetrically on purpose:
`Thing()` draws an arrow across a file boundary where an in-file `Thing()` draws none, because a cross-file
construction is a real dependency and an in-file one is noise. The arrow's meaning therefore depends on where it
crosses, and only the target's kind label distinguishes a call from a construction.

### Caps with a visible residual, never silent truncation

**Problem.** An import-heavy file can reach hundreds of Definitions; unbounded, it would push ELK onto its fallback
and produce a hairball, and no reader could tell a cut graph from a complete one.

**Decision.** Blocks are capped at 12 files and 40 Definitions; relationship listings at 160 rows; tours at 12
steps; projects at 2,000 files and 12 directories. Every cap sets a flag (`truncated`, `dropped`, a residual block)
that the UI reports.

**Cost.** A large project is approximated, and the reader is told so rather than shown the rest. The residual
Imports/Imported-By blocks exist to hold what could not be drawn; they deliberately cannot participate in hover
emphasis, because the counterpart they name is exactly the thing with no node.

### Follow a barrel to the declaring file, at the cost of two labels

**Problem.** A TS `index.ts`, a Python `__init__.py`, or a Rust `mod.rs` often only re-exports. Stopping at the
barrel would put the arrow on a file that declares nothing, and the reader would click it to find an empty graph.

**Decision.** A name imported from a re-exporting file is followed to the file that declares it, up to three hops,
with a visited set so a cycle terminates. The dashed block is labelled with the declaring file.

**Cost.** The Function Graph can name a different file from the one the Project Graph draws its Import Edge to,
because the latter resolves the specifier that was written. That disagreement is by design and is documented in
the README's known limits; it is also the kind of thing a reader has to be told once.

### ELK owns placement and routing; layout is never persisted

**Problem.** The graphs are compound (folders containing files, files containing Definitions) and the edges need
orthogonal routing. React Flow's built-in placement and dagre do not handle compound containers; and letting a user
drag while ELK re-runs produced a visible stutter and stale positions that survived a layout change.

**Decision.** ELK computes placement and edge routing in a worker, with a bundled fallback and a timeout. Above
1,500 visible nodes or on any error, the grid layout takes over. Dragging is temporary: ELK re-runs on the next
measure, and nothing is saved. A manual pan or zoom is reported by `noteManualMove`, so a late layout cannot yank
the viewport the user chose ([ADR-0003](adr/0003-elk-owns-layout-and-routing.md),
[ADR-0002](adr/0002-no-layout-persistence.md)).

**Cost.** The app carries a worker, a fallback, a custom edge renderer, and a 15-second worst case. A user cannot
arrange a graph the way they like and keep it, and a re-measure can move blocks they were reading. Two different
fit rules (whole-graph versus targeted) had to be written and pinned by tests because fitting the seeded grid
before ELK lands frames the wrong bounds.

## Endpoints

### Static extraction from declared contracts

**Problem.** Listing a backend's HTTP surface normally means running it or querying it. That would make the app
networked, non-deterministic, and language- and framework-specific at runtime.

**Decision.** Read only what the project declares: an OpenAPI/Swagger document, swagger-jsdoc `@openapi` comment
blocks, and Next.js App Router route files, behind one `analyze_api` seam. Never execute or query the backend.
Fidelity is labelled `full` for published contracts and `heuristic` for framework conventions
([ADR-0004](adr/0004-endpoints-static-extraction.md)).

**Cost.** Each backend paradigm needs an adapter; a framework without a declared contract is invisible until one is
written. Runtime-assembled routes are missed, and the Next.js adapter recognises a route by file name and an `api`
path segment, so it can also fire on a non-Next project that happens to look the same.

## AI summaries

### Ground the model in a Digest, never the repository or the payload

**Problem.** The obvious inputs are both wrong. Letting a model read the repository costs unbounded round trips and
re-derives a graph the app already computed. Sending the graph payload costs more than pasting the source: the
payloads run 1.12×–3.58× the size of the code they describe, while a whole-project structure Digest was 9,211 bytes
for a 33-file project — about 25× cheaper than its 231 KB of source.

**Decision.** A Digest is a purpose-built text projection of the parse, layered structure → signatures → bodies →
docs, budgeted in characters (24 KB / 64 KB / 96 KB / 8 KB), and it is never an IPC payload. The model sees only
what the layers include, and a spent budget sets `truncated`.

**Cost.** The answer can only be as good as the projection: a config file, a schema, or an unusual file type the
layers do not carry is invisible. Character budgets mean the app cannot promise a model's token limit is respected.
The Digest is recomputed per request because there is no parse index.

### One OpenAI-compatible client, keyring, Rust-only requests

**Problem.** The first two providers wanted (OpenRouter, DeepSeek) and the deferred local one (Ollama) all speak
the same wire format. Writing a client per provider would have tripled the surface before the first one worked.

**Decision.** One client with a per-provider base URL and model table, behind a `Transport` seam that tests replace
with a fake. Requests are issued from Rust; the key is read from the OS keyring only to build an authorization
header and never crosses IPC ([ADR-0007](adr/0007-ai-summaries-and-caching.md)).

**Cost.** Providers with their own wire format (Anthropic, Google) need an adapter. There is no streaming, no retry,
no timeout, and no user-editable base URL or proxy. The key is write-only — `ai_settings` can say whether one
exists, never show it.

### The cache key is the exact prompt, and the store is a document

**Problem.** A summary cache has to invalidate itself when the code changes, and a cache nobody can read is a cache
nobody trusts. mtime checks are wrong across checkouts; a JSON blob needs the app to be read and a second renderer
to export.

**Decision.** Key = `sha256(rendered prompt)` — task text, `PROMPT_VERSION`, provider, model, and Digest. One
Markdown file per key with a YAML front-matter header, under `<root>/.scalpel/ai/`, written and exported through the
same renderer. A stale summary is structurally impossible because the key contains the text that was sent.

**Cost.** Changing a task's wording without bumping `PROMPT_VERSION` keeps serving answers from the old template —
the one invalidation duty the design puts on a human. The store is per project root, so the same code in two
checkouts is paid for twice. Eviction (200 entries / 4 MiB) can drop an expensive answer, and a hand-edited body is
served as-is.

### A relationship is a pair, caller first

**Problem.** A relationship summary asked from the caller's side and from the callee's side would be two entries
for one fact — and a duplicate bill — unless identity is defined independently of the screen.

**Decision.** The target of a Relationship Task is both ends, written caller first and each qualified by its own
file (`a.py::caller` → `b.py::callee`), so both sides render an identical Digest and share one cache entry.
Direction is identity: mutual recursion is two summaries, each true.

**Cost.** The pair must be canonicalised in one place or the same relationship is cached twice. A viewer has to
accept that the answer belongs to the edge, not to the arrowhead they clicked.

### Marks are derived, never saved

**Problem.** Showing which tasks already have answers tempts a saved manifest of generated requests — a second
source of truth that has to be invalidated alongside the cache and can disagree with it.

**Decision.** `ai_cached` recomputes the key a click would use and asks the store, through the same `resolve` the
real path uses. There is one record. An edit the task's Digest layers do not read leaves the answer and its mark
valid; an edit they do read removes the mark by itself.

**Cost.** Answering "what is already generated?" costs the same recomputation as asking, including a project scan,
and it is done in a batch to avoid one scan per task. A mark is exact: there is no "close enough" answer.

### Character budgets with an explicit truncation flag

**Problem.** A Digest has to be bounded or a large target silently becomes an expensive request, and a bounded
Digest that does not say it was cut is a lie.

**Decision.** Each layer has a character budget; spending it sets `truncated` on the Digest and on the summary, and
the UI reports it. Token counts from the provider are recorded for display only, never used for keying.

**Cost.** A long function's body is cut mid-way rather than summarised, and the model is not told what it is missing
beyond the flag. Token accounting is coarse: the app does not predict a request's size in tokens before sending it.

## Frontend behaviour

### One project scan, shared by both views

**Problem.** The dashboard and the canvas both need the project payload. Scanning on every view switch would make
the toggle feel like a reload.

**Decision.** `useProjectGraph(root, scope)` runs once in `App` and hands the same payload to the dashboard and the
canvas. Its key is the root and the scope together; the canvas keeps only the view state a new scope resets.

**Cost.** Changing which view is showing is free, but changing scope rescans. A payload that is large enough to hurt
is held in memory for both views whether or not one of them needs it.

### The viewport wins over a late layout, and the two fits differ

**Problem.** ELK re-runs ~160 ms after a re-measure. Fitting before placement frames the seeded grid and leaves the
graph off to one side; fitting after a manual pan yanks the viewport away from the user.

**Decision.** A whole-graph fit happens once per token and only after `layoutVersion > 0`. A targeted fit retries
until the target is measurable and is redone after a layout lands. Every programmatic move is distinguished from a
manual one, and `noteManualMove` stops the next fit from overriding it.

**Cost.** Two fit paths, two sets of tests, and a canvas whose framing rules are subtle enough that removing one
branch is invisible until someone pans during a layout.

### The tour's order is computed; the model only writes prose

**Problem.** Asking a model to choose a reading order produces a different tour on every run and an order that
cannot be trusted to start at the entry point.

**Decision.** `features/tour/plan.ts` computes the steps: the scope's folder, the detected entry point, then
outward by import hops and in-degree, ties broken by path. The model writes each stop's prose and never chooses the
order. The TourStop answer is JSON, and `prose.ts` drops any id that is not in the payload, counting it.

**Cost.** The tour is only as good as the entry-point heuristic and the import graph. A project whose real starting
point is not detected gets a tour that starts somewhere defensible but wrong, and the model cannot fix it.

### Charts are hand-rolled SVG

**Problem.** The dashboard needs a donut and a couple of bars. A charting dependency would add weight to a bundle
already past the chunk warning and produce charts no DOM test can assert.

**Decision.** `features/dashboard/Charts.tsx` draws them with SVG strokes and paths, with `aria-label`s that repeat
the numbers they encode.

**Cost.** No tooltips, no zoom, no animation, and every visual change is written by hand. In exchange the numbers are
assertable and the bundle does not grow.

### The minimap is React Flow's own, hidden above 900 nodes

**Problem.** A graph larger than the window needs an orientation cue, but a second miniature renderer would have to
know about ELK positions, compound blocks and the palette, and would drift from the canvas.

**Decision.** Both canvases render `GraphMinimap`, a thin wrapper over the `MiniMap` that ships with
`@xyflow/react`: node colours come from the same `data.color`, the viewport is the built-in mask hole, and the map is
pannable and zoomable. It is hidden above 900 nodes, where one SVG rect per node costs more than the cue is worth.

**Cost.** The minimap is only as good as React Flow's measurement — it is blank until nodes have dimensions — and its
dark styling lives in props rather than the theme. The 900-node threshold is a judgement call, not a measurement.

### Progress is reported, not simulated

**Problem.** A spinner with an invented percentage is worse than no number. The work is split between a Rust scan,
which knows how many files it has and how many are left, and a provider request, which knows nothing until it
answers; one UI has to be honest about both.

**Decision.** Scans report `ProgressEvent`s through a Tauri `Channel`: a `Progress` trait threads into the walkers,
`ChannelProgress` throttles counted ticks to about one percent, and the top bar derives the percentage and an ETA
from the rate so far. The commands that report became async and run on `spawn_blocking`, because a synchronous
command occupies the thread that would paint its own progress. AI waits carry elapsed time plus a median of earlier
runs of the same label, and their accessible text says "estimating" rather than showing a bar.

**Cost.** Three parser entry points grew a progress parameter, three commands changed shape, and every scan now has a
second path (with and without progress) to keep working. The ETA is an extrapolation, so it moves when a stage
changes; the estimate is absent until a label has been seen twice, and nothing can be cancelled.

## Process

### Errors are strings; commands never panic

**Problem.** A panic in a parser on an odd file would take down the whole window, and a Tauri command that unwraps
turns a bad path into a crash.

**Decision.** Commands return `Result<T, String>`, the frontend renders the string in the relevant pane, and an error
boundary catches what escapes. A corrupt cache entry, a missing key, and an unwritable directory are non-fatal by
design: an answer still arrives or the request is reported.

**Cost.** Errors carry no type, so the UI cannot distinguish "no key" from "bad path" except by reading the text.
Diagnostics are only as good as the string.

### Invariants are pinned by tests, including the invisible ones

**Problem.** Some of the rules that matter most are invisible to a unit test — CSS-generated content, a viewport
that is only framed in a real browser, a hook ordering violation that blanks the app.

**Decision.** Every such rule gets a test on the thing that would regress it, with a comment saying why. The Rust
suite covers parsers, the resolver, neighbourhood rules, Digest budgets, cache keys, and the AI pipeline against a
fake transport; Vitest covers component behaviour. Nothing in either suite performs network I/O.

**Cost.** Tests are sometimes about a proxy rather than the behaviour (a class name instead of a rendered
backdrop), and the suite is not a substitute for opening the app. There is no end-to-end test and no test of a real
provider.

### Tag-only CI, unsigned artefacts, Windows-first

**Problem.** Signing and notarisation need paid certificates and an Apple developer account; a full CI matrix on
every push was not worth it for a single-developer desktop app.

**Decision.** One release workflow runs on a `v*` tag: both test suites, then bundles for Windows, macOS, and Linux,
attached to a draft release. Nothing is published until a human presses Publish. Windows is the tested platform.

**Cost.** Nothing checks a branch until it is tagged, macOS and Linux are built but unexercised, and every installer
warns on first launch. Auto-update is not configured because it would need its own signing key.

## Where the long form lives

| Topic | Record |
|---|---|
| Function Graphs, one file, in-file edges only (superseded) | [ADR-0001](adr/0001-single-file-function-graphs.md) |
| Layout is not persisted | [ADR-0002](adr/0002-no-layout-persistence.md) |
| ELK owns placement and routing | [ADR-0003](adr/0003-elk-owns-layout-and-routing.md) |
| Endpoints are extracted statically | [ADR-0004](adr/0004-endpoints-static-extraction.md) |
| Rust items projected onto the Function Graph vocabulary | [ADR-0005](adr/0005-rust-function-graph-mapping.md) |
| One-hop Cross-file Call Edges, dashed blocks, caps | [ADR-0006](adr/0006-cross-file-call-edges.md) |
| Digest grounding, prompt-hash cache, provider seam, marks | [ADR-0007](adr/0007-ai-summaries-and-caching.md) |
| The rules code is written to, and the traps | [AGENTS.md](../AGENTS.md) |
| Domain vocabulary | [GLOSSARY.md](../GLOSSARY.md) |
