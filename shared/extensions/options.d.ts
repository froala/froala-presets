/* What the Demo's extensions take from a host, as Froala editor options, and what they give back on the editor. This is
   the adapter contract of plans/presets-platform-plan.md (layer 5): the seed of @froala/preset-core's types. The demo
   fills it from the Advanced preset's config (src/presets/advanced/preset.js, its variables), the people and the AI it hands
   FroalaShell.mount (src/overview/sample-people.js, src/overview/demo-ai.js) and the shell's dialogs; a product fills it from
   its own directory, data and model. No build reads this file; the package's types (packages/preset-advanced/src/index.d.ts)
   carry the same options, and its consumer check (packages/preset-advanced/test/consumer.ts) holds them to froala-editor's own. */

/** A value or a function that returns it, read each time it is needed, so the host can hand over data that changes. */
type Live<T> = T | (() => T);

/** What Froala hands aiAssistRequest: the prompt and the text around it, and what the AI chat adds when it is set. */
type AiRequest = { prompt?: string; context?: string; question?: string; session_id?: string; question_order_number?: number; autoComplete?: boolean; regenerate?: boolean;
  webSearchEnabled?: boolean; model?: string; reasoningEnabled?: boolean; files?: unknown[]; referenceUrls?: string[]; speechToText?: boolean; audio?: Blob; audioType?: string; lang?: string };

/** [id, name, title, role]: a person on the document. */
type Person = [id: string, name: string, title: string, role: 'Owner' | 'Editor' | 'Commenter' | 'Viewer' | string];

export interface ExtensionOptions {
  /** Markdown habits while typing (autoformat.js). */
  autoformat?: boolean;
  /** "/" on an empty line opens the block menu (slash-mentions.js). */
  slashCommands?: boolean;
  /** "@" suggests people (slash-mentions.js). */
  mentions?: boolean;
  /** The people "@" suggests: [name, detail]. */
  mentionPeople?: Live<[name: string, detail: string][]>;

  /** The document's variables (merge-fields.js): [key, name, value?]. Manage variables and the API edit this list in place. */
  variables?: [key: string, name: string, value?: string][];
  /** Opens the host's own list of variables, on the variable given, in place of the extension's Manage variables window (merge-fields.js). */
  variablesManage?: ((editor: FroalaEditorInstance, key: string | null) => void) | null;

  /** Opens the host's template picker (templates.js). */
  templateOpen?: ((editor: FroalaEditorInstance) => void) | null;

  /** Line heights for the spacing list, Froala's own option: { label: value }. */
  lineHeights?: Record<string, string>;
  /** Opens the host's custom spacing dialog (spacing.js); the dialog calls editor.spacing.set(). */
  spacingCustom?: ((editor: FroalaEditorInstance) => void) | null;

  /** Froala's own AI hook: AI Assist and the AI chat send every request here (demo-ai.js in the demo, the core's "no model"
      answer without one). Froala 5.5 hands it the request, an AbortSignal and, for an answer that streams, onChunk; it takes the
      answer as text or as { answer, session_id?, webSearchUsed? } (FroalaOptions.aiAssistRequest in froala-editor's index.d.ts). */
  aiAssistRequest?: (request: AiRequest, signal: AbortSignal, onChunk?: (chunk: string) => void) => Promise<string | { answer: string; session_id?: string; webSearchUsed?: boolean }>;

  /** Zoom of the page, 1 is 100%, or 'fit' to fill the window's width (stepper-zoom.js). */
  zoom?: number | 'fit';
  /** The zoom at which the page fills the window's width, for Fit; without it Fit is 100% (stepper-zoom.js). */
  zoomFit?: ((editor: FroalaEditorInstance) => number) | null;
}

/** What the extensions add to an editor instance. */
export interface ExtensionApi {
  slashAndMentions: { start(kind: 'at' | 'slash'): void };
  mergeFields: { open(atCaret?: boolean): void; insert(key: string): void; close(): void; hideCard(): void; manage(key?: string): void; has(key: string): boolean; list(): [key: string, name: string, value: string][]; add(name: string, value?: string): string; rename(key: string, name: string): string; value(key: string, text: string): void; uses(key: string): number; remove(key: string): void; unremove(key: string): boolean };
  /** footnotes.js: a numbered reference at the caret and its note at the end of the document; renumber() follows the text's order. */
  footnotes: { insert(): void; renumber(): void };
  /** stepper-zoom.js: set a zoom (a number or 'fit'); fits() says whether Fit is on; label() is what the toolbar shows. */
  pageZoom: { set(zoom: number | 'fit'): void; fits(): boolean; label(): string };
  spacing: { apply(value: string): void; isOn(value: string): boolean; label(value: string): string; current(): { line: number | string; before: number; after: number } | null; set(v: { line: number; before: number; after: number }): void };
}

/** Events the extensions trigger on the editor. */
export interface ExtensionEvents {
  /** A sentence saying what changed, for the host to show. */
  'spacing.changed': (message: string) => void;
  /** A sentence on a variable added, renamed or removed. */
  'variables.changed': (message: string) => void;
  /** After any change to the variables or to where the text uses them, for a host's own list to follow. */
  'variables.updated': () => void;
  /** The zoom the reader picked, and whether it is Fit, which follows the window's width. */
  'zoom.changed': (zoom: number, fit: boolean) => void;
  /** footnotes.js: a footnote was inserted; its note at the end of the text, for the host to bring into view. */
  'footnotes.inserted': (note: HTMLLIElement) => void;
}

/** window.FroalaExtensions, the only way into the extensions' scope. */
export interface FroalaExtensionsGlobal {
  /** Registers the extensions once: every one in the script, or only those named (their define() names), the line icons always.
      { css: false } leaves their CSS out of the page, for one that has it from a style sheet (the package's styles.css). */
  install(FroalaEditor: unknown, names?: string[], options?: { css?: boolean }): void;
  names(): string[];
  initials(name: string): string;
  spacingItems(lineHeights: Record<string, string>): ({ v: string; t: string; kind: 'line' | 'space' | 'custom' | 'flow' } | '-')[];
}

type FroalaEditorInstance = { opts: ExtensionOptions; el: HTMLElement } & ExtensionApi;
