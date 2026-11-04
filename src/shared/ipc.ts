import { Channel, invoke } from "@tauri-apps/api/core";
import type {
  ApiInventory,
  FunctionGraph,
  ImportAnalysis,
  ParseResult,
  ProjectGraph,
} from "./types";

/** One tick of a scan, matching `progress::ProgressEvent` in Rust. */
export interface ScanProgress {
  phase: string;
  label: string;
  done?: number;
  total?: number;
}

export type ProgressHandler = (event: ScanProgress) => void;

function progressChannel(onProgress?: ProgressHandler): Channel<ScanProgress> {
  const channel = new Channel<ScanProgress>();
  if (onProgress) {
    channel.onmessage = onProgress;
  }
  return channel;
}

export interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  children: FileEntry[];
}

export function listDirectory(root: string, relPath: string): Promise<FileEntry[]> {
  return invoke<FileEntry[]>("list_directory", { root, relPath });
}

export function readMarkdown(path: string, root: string): Promise<string> {
  return invoke<string>("read_markdown", { path, root });
}

export function readFile(path: string, root: string): Promise<string> {
  return invoke<string>("read_file", { path, root });
}

export function parsePython(path: string, root: string): Promise<ParseResult> {
  return invoke<ParseResult>("parse_python", { path, root });
}

export function parseJsTs(path: string, root: string): Promise<ParseResult> {
  return invoke<ParseResult>("parse_js_ts", { path, root });
}

export function parseRust(path: string, root: string): Promise<ParseResult> {
  return invoke<ParseResult>("parse_rust", { path, root });
}

/** One file's Function Graph plus the cross-file Definitions it reaches, and the
 *  Import Analysis, from a single project scan. */
export function functionGraph(
  path: string,
  root: string,
  onProgress?: ProgressHandler
): Promise<FunctionGraph> {
  return invoke<FunctionGraph>("function_graph", {
    path,
    root,
    onProgress: progressChannel(onProgress),
  });
}

export function analyzeImports(path: string, root: string): Promise<ImportAnalysis> {
  return invoke<ImportAnalysis>("analyze_imports", { path, root });
}

export function projectGraph(
  root: string,
  scope: string,
  onProgress?: ProgressHandler
): Promise<ProjectGraph> {
  return invoke<ProjectGraph>("project_graph", {
    root,
    scope,
    onProgress: progressChannel(onProgress),
  });
}

export function analyzeApi(root: string, onProgress?: ProgressHandler): Promise<ApiInventory> {
  return invoke<ApiInventory>("analyze_api", { root, onProgress: progressChannel(onProgress) });
}

export interface AiSettings {
  provider: string;
  hasKey: boolean;
}

export interface AiSummary {
  /** Content-addressed key, so an export reads the stored document. */
  key: string;
  text: string;
  task: string;
  provider: string;
  model: string;
  cached: boolean;
  truncated: boolean;
  createdAtMs: number;
  inputTokens: number;
  outputTokens: number;
}

export type AiTarget =
  | { kind: "scope"; scope: string }
  | { kind: "files"; scope: string; files: string[] }
  | { kind: "definitions"; file: string; ids: string[] }
  /** One relationship, caller first, each end qualified by its own file. */
  | { kind: "connection"; source: string; target: string };

export interface AiRequest {
  root: string;
  target: AiTarget;
  task: string;
  provider: string;
  model: string;
  force?: boolean;
}

/** Whether a Provider Key is held for this provider. The key itself never
 *  crosses back: only Rust reads it, and only to build an authorization header. */
export function aiSettings(provider: string): Promise<AiSettings> {
  return invoke<AiSettings>("ai_settings", { provider });
}

/** One entry in a provider's model catalogue, as the picker needs it. */
export interface ModelChoice {
  id: string;
  name: string;
  contextLength: number;
}

/** What a provider serves, so a model can be chosen rather than remembered. Needs no
 *  Provider Key: the catalogue is public, and a model is picked before a key exists. */
export function aiModels(provider: string): Promise<ModelChoice[]> {
  return invoke<ModelChoice[]>("ai_models", { provider });
}

export function setAiKey(provider: string, key: string): Promise<AiSettings> {
  return invoke<AiSettings>("set_ai_key", { provider, key });
}

export function clearAiKey(provider: string): Promise<AiSettings> {
  return invoke<AiSettings>("clear_ai_key", { provider });
}

/** Which Digest layers a task pays for is decided in Rust, so `options` is left
 *  null here rather than restated in TypeScript. */
export function aiSummary(request: AiRequest): Promise<AiSummary> {
  return invoke<AiSummary>("ai_summary", {
    options: null,
    force: false,
    ...request,
  });
}

/** Which of these requests the store can already answer. Marks are derived from
 *  the Summary Cache, so they survive a restart with nothing saved to keep them. */
export function aiCached(root: string, requests: AiRequest[]): Promise<boolean[]> {
  return invoke<boolean[]>("ai_cached", { root, requests });
}

/** Writes one stored summary to a path the user picked, header and all. */
export function exportSummary(root: string, key: string, path: string): Promise<void> {
  return invoke<void>("export_summary", { root, key, path });
}
