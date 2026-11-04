# Limitations

What the current build cannot do, and why. This is a snapshot of the code as it stands, not a roadmap — the
README's [Roadmap](../README.md#roadmap) covers what is planned. Every hard cap names the constant that enforces
it, so a claim here can be checked against the source. Where a limitation is the cost of a deliberate choice, the
choice is recorded in [DECISIONS.md](DECISIONS.md) or an [ADR](adr/).

The short version: SyntaxScalpel **reads** a project. It does not run it, type-check it, build it, or edit it, and
its answers are only as complete as what its parsers and resolvers can prove from source text.

## Scope and the project model

- **One root at a time.** The app opens a folder; it has no workspace, no solution file, no multi-root, and no
  tabs. Recents switch roots rather than opening a second one.
- **Read-only.** Nothing in the project is created, edited, renamed, or deleted. The single writer is
  `<root>/.scalpel/ai/`, the Summary Cache ([ADR-0007](adr/0007-ai-summaries-and-caching.md)); layout is never
  written ([ADR-0002](adr/0002-no-layout-persistence.md)).
- **Hidden directories are invisible.** Both the explorer (`fs_cmds.rs`) and the project walk (`project.rs`) skip
  any directory whose name starts with `.`, so `.github/`, `.config/`, and any project whose source lives under a
  dot-directory are not listed and not graphed.
- **Fixed skip list.** `node_modules`, `target`, `dist`, `.scalpel`, `__pycache__`, `.venv`, `venv`, `.git` are
  skipped by name. A project that keeps real source in `dist/` or `target/` loses it silently.
- **Hard caps.** `MAX_FILES = 2000` and `MAX_DEPTH = 12` in `parser/project.rs`; the same depth applies to the
  explorer listing. Exceeding them sets `truncated` on the payload, which the dashboard reports — the tree is a
  prefix, not a summary of the rest.
- **Symbolic links are skipped.** Neither walk follows them, so a monorepo joined by symlinks shows the link target
  nowhere.
- **The explorer lists more file types than the graph understands.** `fs_cmds.rs` admits 15 extensions (including
  `c`, `cpp`, `java`, `cs`, `go`) but only `py`, `js`, `jsx`, `ts`, `tsx`, and `rs` are parsed
  (`project.rs::CODE_EXTENSIONS`). A C or Go file opens as plain text and has no Function Graph, no imports, and no
  node in the folder graph.
- **Windows is the only platform this has been run on.** The release workflow builds macOS and Linux bundles, but
  nothing has exercised them. Installers are unsigned and unnotarised, and there is no auto-update.
- **Dark theme only**, English only, no localisation and no theme switch.
- **No CI on pull requests.** The only workflow runs on `v*` tags, so nothing checks a branch until it is tagged
  for release.

## Parsing and the Function Graph

### Languages

Python, JavaScript/TypeScript (one shared module), and Rust. Go, C, C++, Java, and C# are not parsed; the README
roadmap names them. Adding one means a new language module plus four frontend touchpoints, not a data-model change
([ADR-0001](adr/0001-single-file-function-graphs.md), [ADR-0005](adr/0005-rust-function-graph-mapping.md)).

### What becomes a Definition

The walk is deliberately shallow: `collect_defs` iterates the file's **direct children** and, for a class, the
methods in its body.

- **Nested declarations are not Definitions.** A function defined inside a function, a class inside a function, or a
  nested class inside a class produces no node in any of the three languages.
- **Locals are not Definitions.** A closure or arrow assigned inside a function body does not appear; only
  module-level `const`/`let`/`var` (JS/TS), module-level assignments (Python), and `const`/`static` (Rust) do.
- **One container level.** `ClassName.method`, `modName.item`, and `path::ClassName.method` are as deep as ids go,
  because that is all the renderer attaches. Rust pays for this twice: a type declared inside an inline `mod` has no
  container of its own, and its methods group under the module
  ([ADR-0005](adr/0005-rust-function-graph-mapping.md)).
- **JS/TS `export default <expression>` declares nothing** and is not parsed; `export default function f` is.
- **Rust macro arguments are invisible.** The grammar leaves them as token trees, so a call written inside
  `println!(...)`/`vec![...]` arguments produces no Call Edge — in-file or cross-file.
- **Python decorators are not modelled.** A decorated definition is unwrapped so the function is a Definition and
  its line range includes the decorator lines, but `@app.route` is not read as metadata (only `@openapi` comments
  are, for Endpoints).
- **A class body's code is not a Definition.** A module-level `if`, a `try`, or a Rust `impl` for an undeclared type
  opens no container beyond the rules above; anything declared inside a module-level block is skipped.

### What the graph does not model

- **No types, scopes, or receivers.** Calls are matched by name against Definitions and declared imports. There is
  no type inference, no virtual dispatch, no field access modelling, and no distinction between two same-named
  symbols beyond the id rules. A call to an aliased import, a re-exported name under a different local name, or a
  method reached through a variable whose type is not visible is missed or attributed by name.
- **No control flow, data flow, or side effects.** "Uses" and "returns" are name lists, not dataflow. There is no
  branch, loop, exception, or async analysis.
- **No comments, TODOs, or test-to-code links.** Tests are ordinary files unless their names happen to say
  otherwise.
- **Generated code is only seen if it is on disk and uses a supported extension.** Generated artefacts checked into
  the tree are graphed as if written by hand.

### Reading and parsing are not incremental

- **There is no persistent parse index.** `project_graph`, `function_graph`, `analyze_api`, and every Digest walk
  and re-parse the project. The Digest alone calls both `project_graph` and `build_tree`. The only cache is the
  frontend's last project payload, keyed by root and scope.
- **tree-sitter's incremental mode is not used.** Each scan parses from scratch; a one-line edit costs a full
  re-parse of every file a command touches.
- **File reads are unbounded.** `read_file`/`read_markdown` read the whole file into memory and send it over IPC.
  A very large file therefore stalls the reader and the payload; there is no size guard and no virtualised code
  view — the highlighter sees the whole document.
- **Marks cost a scan.** `ai_cached` answers "is this already generated?" by recomputing the key through the same
  `resolve` as a real request, which reparses the target; a panel showing marks is not free.

## Imports, call edges, and cross-file blocks

- **Declared imports only.** Resolution starts from the Import Edges the resolver could produce. A call reached
  through a dynamically constructed name, a global, a framework registry, or dependency injection produces no edge.
- **One hop, never transitive.** A Function Graph shows the calls leaving or entering the file it shows. Following a
  chain means opening the next file in turn ([ADR-0006](adr/0006-cross-file-call-edges.md)).
- **Namespace-qualified calls are missed.** `import file2` then `file2.func2()` and `import * as f2` produce no
  Cross-file Call Edge, because receivers are not tracked. The same is true of a callee reached only through a type
  annotation (`from file2 import Thing` used purely as a hint) — the import exists but no call names it.
- **A variable is never a cross-file target**, and an in-file class id is never an in-file edge target.
- **Cross-file is asymmetric with in-file on purpose.** `Thing()` draws an arrow across a file boundary but not
  within one; only the target's kind label tells a construction from a call.
- **A member edge subsumes its container.** A caller that both constructs a class and calls a method on it keeps
  only the member edge. That is deliberate, but it means the construction is not separately visible.
- **Caps.** 12 files and 40 Definitions per neighbourhood (`MAX_EXTERNAL_FILES`, `MAX_EXTERNAL_DEFS`); overflow
  sets `truncated` and the un-drawn imports fall back to the residual Import/Imported-By Blocks.
- **Re-export chains stop after three hops** (`MAX_REEXPORT_HOPS`). Beyond that the import stays text. Because the
  Function Graph follows a barrel to the declaring file while the Project Graph resolves the specifier written, one
  import line can name two different files in the two views.
- **Specifier resolution is heuristic.** Leading dots count directories; a file name containing a dot prefers
  appending an extension before replacing it; `tsconfig.json`/`jsconfig.json` contribute only `baseUrl` and `paths`
  (no `extends`, no nested configs, no `package.json` `exports`/`imports`, no `node_modules` resolution); no
  webpack/Vite aliases are read. A path that resolves outside the scope becomes an external node and is never
  parsed.
- **Rust module paths are derived without `Cargo.toml`.** `crate`/`self`/`super`, `::` item paths, and `mod.rs`
  are handled by layout convention, so a workspace member or an unusual module layout can resolve to the wrong
  file.

## Project graph, search, and docs

- **The folder graph draws Import Edges, not call edges.** "What calls what" is a Function Graph question; the
  project level answers "what depends on what".
- **External nodes are leaves.** An import that leaves the scope is a node with no contents; its own imports are
  never read, so nothing outside the root is parsed.
- **Entry points are heuristics.** Folder `index.html` script, a Python `__main__` guard, conventional names per
  folder (`main.rs`, then `lib.rs`), `package.json` (`main`/`module`/`scripts.start`), then graph roots. A project
  with an unusual start command shows the fallback, and the tour begins there.
- **Search is per active graph.** It filters the nodes already on the canvas plus recent folders; there is no
  project-wide symbol search, no regex, no fuzzy file finder.
- **Docs are read-only and Markdown only.** `MarkdownView` renders GFM and highlighted fences; it does not render
  Mermaid diagrams (a README's mermaid blocks appear as code), and nothing can be edited from the app.
- **The dashboard is descriptive, not analytical.** Counts and ratios come from the scanned payload, exclude
  external files, and fall back to a file-count ratio when a project measures no bytes. Charts are hand-rolled SVG
  with no interaction.
- **The tour is capped at 12 steps** (`MAX_TOUR_STEPS`) and reports what it dropped. Steps come from the scope's
  folder, the entry point, then import hops and in-degree; docs and external files are left out.

## Endpoints

- **Static extraction only.** Endpoints come from three declared sources and the backend is never run or queried
  ([ADR-0004](adr/0004-endpoints-static-extraction.md)).
- **OpenAPI/Swagger documents** must be `.json`, `.yaml`, or `.yml` inside the scanned tree and carry a top-level
  `openapi`/`swagger` key. `$ref` resolves only inside the same document (`#/...`); an external or circular ref
  becomes a `{ "ref": name }` placeholder, and a spec split across files is only partly readable.
- **swagger-jsdoc** reads `@openapi` comment blocks only (not `@swagger`), and the block must parse as YAML.
- **Next.js App Router only.** A file is treated as a route handler when its name is `route.ts` or `route.js` and
  its path contains an `api` segment. Pages Router (`pages/api/*.ts` exporting a default handler), route
  `middleware.ts`, `.tsx`/`.jsx`/`.mts` route files, and Server Actions are not read. Because the check is
  filename-based, a non-Next project that happens to contain `api/**/route.ts` is read as if it were Next.
- **Fidelity varies.** Published contracts yield field-level schemas; framework conventions yield reliable methods
  and paths but heuristic request/response shapes. The UI labels the difference.
- **No runtime facts.** Auth requirements, rate limits, status codes decided in code, database calls, and middleware
  behaviour are not extracted. Only the seven HTTP methods are recognised
  (`get`, `post`, `put`, `patch`, `delete`, `head`, `options`).
- **No other backend paradigms.** Express without swagger comments, FastAPI, Flask, Django, Rails, tRPC, GraphQL,
  and gRPC have no adapter until one is written.

## AI summaries

- **Cloud only, two providers.** OpenRouter and DeepSeek, both through the OpenAI-compatible chat-completions wire
  format. Ollama is not implemented (a test asserts its absence), and providers with their own wire format
  (Anthropic, Google) have no adapter. The base URL is not user-editable, and there is no proxy setting.
- **Code leaves the machine.** A Digest of the selected code is sent to the chosen provider. AI is off until a key
  exists, and the first summary for a project stops at an egress notice that is remembered per root — but there is
  **no secret scanning or redaction**: a key pasted into a function body is summarised like anything else.
- **Fixed tasks, fixed prompts.** Seven tasks (`ExplainSelection`, `ExplainArchitecture`, `ProjectOverview`,
  `Impact`, `DocDrift`, `Relationship`, `TourStop`) with templates in `ai/prompts.rs`. There is no custom prompt, no
  conversation, no follow-up question, no project instruction file, and no way to edit the house rules.
- **No streaming, no retry, no timeout.** Requests are whole-response (`"stream": false`); the HTTP client sets no
  timeout, a failed attempt is not retried, and the error arrives as a string.
- **The model sees only the Digest.** It cannot read the repository, browse files, or verify a claim. A Digest is
  layered and budgeted in characters — 24 KB structure, 64 KB signatures, 96 KB bodies, 8 KB docs, 1,200 chars per
  doc file — so a large target is truncated, and `truncated` says so rather than pretending completeness. Anything
  the layers do not include (a config file, a schema, generated code) is invisible to the answer.
- **Character budgets, not tokens.** A model's own token limit and cost are not computed; recorded token counts
  come back from the provider for display only, and a request can be rejected by the provider for length.
- **The cache is per project root.** `<root>/.scalpel/ai/<sha256>.md`; the same code in two checkouts is summarised
  and paid for twice. Eviction at 200 entries or 4 MiB silently drops the oldest, so a dropped answer needs a key
  and a new request. Editing a task template without bumping `PROMPT_VERSION` keeps serving answers from the old
  template.
- **Stored answers are plain Markdown that quotes code.** Hand edits are served verbatim (the file is the
  document); breaking the YAML front matter turns the entry into a miss. The store must be gitignored in the target
  project.
- **One key per provider.** Keys live in the OS keyring and are write-only across IPC; there is no per-project key,
  no key rotation, and no way to see which key is stored. Provider and model are app-wide preferences in
  `localStorage`.
- **Marks are exact.** A `✓` means the store holds an answer for the exact prompt a click would send. Any edit that
  changes a Digest layer the task reads removes the mark, including edits to code the reader did not select.
- **Relationships are bounded by the graph.** The listing is capped at 160 rows (`MAX_SCOPE_ROWS`) and can only show
  what produced an edge; namespace-qualified calls and type-annotation-only imports therefore have no relationship
  row, and a Scope cannot list inbound edges from outside the root because that code was never parsed.
- **The tour needs no key, but its prose does.** The step order and the stops are computed from the payload; an
  explanation is a model call like any other, and its answer is JSON, so a malformed reply is dropped per id.

## UI and canvas

- **ELK caps and falls back.** Above 1,500 visible nodes, or on any error, or after a 15-second timeout, the canvas
  uses the grid layout with `smoothstep` edges instead of compound orthogonal routing
  ([ADR-0003](adr/0003-elk-owns-layout-and-routing.md)). The graph is still readable, but containers stop being
  laid out as containers.
- **Layout is session-only.** Dragging is temporary and a re-measure or reload re-runs ELK
  ([ADR-0002](adr/0002-no-layout-persistence.md)). There is no saved arrangement, no pinned node, and no way to
  share a view.
- **One Function Graph at a time.** Opening a definition from a dashed block reads that file's source into the pane;
  it does not open a second canvas or a tab.
- **The minimap is capped at 900 nodes** (`MINIMAP_MAX_NODES`), because React Flow draws one rectangle per node; above
  that it is absent rather than slow. It also stays blank until React Flow has measured the nodes, which is the first
  frame after a graph mounts.
- **Shortcuts are fixed.** There is no remapping and no keyboard-only way to reach every panel; the bindings assume
  `Ctrl` and `Alt` (everything is tested on Windows).
- **Progress covers the scans, not the model.** `project_graph`, `function_graph` and `analyze_api` report counted
  stages over files; an AI request has no server-side progress without streaming, so it shows elapsed time and a
  median of earlier runs of the same task. A first run has no estimate, the ETA is extrapolated from the rate so far
  (and moves when a stage changes), and nothing can be cancelled once it starts.
- **Recents are capped at 12** and stored in `localStorage`, so they are per machine and per browser profile, not
  per project. Clearing them cannot be undone.
- **No light theme and no print/export of a graph.** The only export in the app is a single summary, through a save
  dialog.

## Testing and release

- **Unit and DOM tests only.** Rust units cover the parsers, resolver, neighbourhood, Digest budgets, cache keys and
  pipeline (against a fake `Transport`); Vitest covers component behaviour in jsdom. There are no end-to-end tests,
  no test that opens a real WebView window, and no test that performs network I/O.
- **Nothing verifies a real provider.** A wire-format mistake would be caught only by a user.
- **Windows is the tested target.** macOS and Linux are built but unexercised; signing, notarisation, and
  auto-update are not configured.
- **The crate is still named `scalpel-scaffold`** internally, while the app, window, and installers say
  SyntaxScalpel.
- **Some commands are dead.** `parse_python`, `parse_js_ts`, `parse_rust`, and `analyze_imports` are registered but
  no longer called by the frontend (`function_graph` supersedes them); retiring them means rerouting `parse_file`
  first.

## Failure modes to expect

These are not bugs to file so much as predictions, each following from a decision above:

- Two functions with the same name in one file, or a name shadowed by a local, can pull an edge onto the wrong
  Definition.
- A codebase that leans on dependency injection, decorators, framework registries, or reflection will look sparser
  than it is.
- A monorepo with several `tsconfig`s, path aliases per package, or symlinked packages will resolve imports
  incorrectly or not at all.
- A Next.js project using the Pages Router shows no endpoints; a non-Next project with `api/**/route.ts` shows
  invented ones.
- A repository larger than 2,000 files or 12 directories deep is graphed only in part.
- A summary of a large or unusual target is plausible and incomplete, and the only signal is the truncation flag.
