/* Types for @froala/preset-advanced, planned and not published (packages/preset-advanced/README.md). tools/build_preset.py
   --package copies this file to dist/index.d.ts; packages/preset-advanced/test/consumer.ts is checked against it with
   tsc --noEmit. Froala's own types come from the app's froala-editor, the peer dependency. */
import type FroalaEditor from 'froala-editor';
import type { FroalaOptions } from 'froala-editor';

/** The FroalaEditor class from froala-editor, which the app installs and passes in. */
export type FroalaEditorClass = typeof FroalaEditor;
/** An editor Froala made. */
export type FroalaEditorInstance = FroalaEditor;

/** The preset's three views: a basic toolbar, the word processor (the start), and every tool. */
export type View = 'simple' | 'advanced' | 'all';

/** Froala's AI hook, as froala-editor types it: the request, an AbortSignal and onChunk for an answer that streams; it answers
    with the text or with { answer, session_id?, webSearchUsed? }. */
export type AiRequestHandler = NonNullable<FroalaOptions['aiAssistRequest']>;

/** [id, name, title, role]: a person on the document. */
export type Person = [id: string, name: string, title: string, role?: string];

/** What the app owns and hands the window; every one is optional. Without them the window opens its sample document, with a
    user called You, no people and no AI model. */
export interface Adapters {
  /** The signed-in user, on comments and versions. */
  user?: { id: string; name: string; role?: string };
  /** The people @ mentions offer. */
  people?: { list(): Person[] };
  /** The AI model: request answers AI Assist and the AI chat; actions are the chat's quick actions. */
  ai?: { request?: AiRequestHandler; actions?: unknown[] };
  /** The HTML the window opens with, in place of the preset's sample document. */
  document?: string;
  /** The document's variables: [key, name, value]. */
  variables?: [key: string, name: string, value: string][];
}

/** Our extensions' options (src/presets/shared/extensions/options.d.ts). */
export interface ExtensionOptions {
  /** Markdown habits while typing. */
  autoformat?: boolean;
  /** "/" on an empty line opens the block menu. */
  slashCommands?: boolean;
  /** "@" suggests people. */
  mentions?: boolean;
  /** The people "@" suggests: [name, detail], or a function that returns them. */
  mentionPeople?: [name: string, detail: string][] | (() => [name: string, detail: string][]);
  /** The document's variables: [key, name, value?]. */
  variables?: [key: string, name: string, value?: string][];
  /** Opens the app's own list of variables in place of the extension's Manage variables window. */
  variablesManage?: ((editor: FroalaEditorInstance, key: string | null) => void) | null;
  /** Opens the app's template picker; the window brings its own. */
  templateOpen?: ((editor: FroalaEditorInstance) => void) | null;
  /** Opens the app's custom spacing dialog; the window brings its own. */
  spacingCustom?: ((editor: FroalaEditorInstance) => void) | null;
  /** Zoom of the page, 1 is 100%, or 'fit'. */
  zoom?: number | 'fit';
  /** The zoom at which the page fills the window's width, for Fit. */
  zoomFit?: ((editor: FroalaEditorInstance) => number) | null;
}

/** A Froala event handler, run with the editor as this. */
export type EditorEventHandler = (this: FroalaEditorInstance, ...args: any[]) => unknown;

/** Froala's options and our extensions' options. */
export type EditorOptions = Partial<Omit<FroalaOptions, 'events'>> & ExtensionOptions & {
  /** Froala events, by name; the preset's own run first, and a handler that returns false cancels the event. */
  events?: Record<string, EditorEventHandler>;
};

/** options(): the view, the license key, and Froala options over the preset's. */
export type PresetOptions = EditorOptions & {
  /** advanced by default. */
  view?: View;
  /** Your Froala license key, read from your environment. */
  key?: string;
};

/** Where a helper library comes from: its addresses (scripts, a .css style sheet, TOAST UI's .svg icons), a function that loads
    it and leaves it where Froala reads it (window.html2pdf and the rest), or false, which leaves the command as Froala ships it. */
export type LibSource = string[] | (() => Promise<unknown>) | false;
/** The helper libraries, by the Froala command that needs them. */
export interface Libs {
  export_to_word?: LibSource;
  import_from_word?: LibSource;
  getPDF?: LibSource;
  html?: LibSource;
  codeSnippet?: LibSource;
  imageTUI?: LibSource;
}

/** register()'s options. */
export interface RegisterOptions {
  /** Where the helper libraries come from, each loaded on first use. A library not named here stays off unless cdn is true, and
      its command runs as Froala ships it. Read once, by the first register or mount. */
  libs?: Libs;
  /** true takes from jsDelivr and cdnjs what you do not pass: Froala itself (mount without FroalaEditor) and the helper
      libraries libs does not name, each file with its checksum (Subresource Integrity). false by default: nothing loads from a
      CDN. */
  cdn?: boolean;
}

/** mount(): what the window gets. */
export interface MountOptions extends RegisterOptions {
  /** Your FroalaEditor, with the plugins you imported. Required unless cdn is true, which loads Froala from jsDelivr, as on
      the site's Demo. */
  FroalaEditor?: FroalaEditorClass;
  /** Your Froala license key, read from your environment. */
  key?: string;
  /** Froala options over the preset's, or a function of FroalaEditor that returns them; their events run after the preset's,
      and collabConfig adds to the preset's. */
  editor?: EditorOptions | ((FroalaEditor: FroalaEditorClass) => EditorOptions);
  /** The view the window opens in; advanced by default. */
  view?: View;
  adapters?: Adapters;
  /** true loads the font list's five Google fonts from Google; false by default, so they show in a fallback face unless your
      page loads them. */
  googleFonts?: boolean;
  /** A fixed header of your page that the window's bars stay under; without one they stay at the top. */
  stickyUnder?: HTMLElement | null;
  /** What else counts as the reader's first touch, for the undo floor; the window by default. */
  activity?: HTMLElement | null;
}

/** The events the instance sends. */
export interface PresetEvents {
  /** The editor is up: on mount, and after New document or Make a copy; sample says it holds the opening document. */
  built: (editor: FroalaEditorInstance, info: { sample: boolean }) => void;
  theme: (theme: 'light' | 'dark') => void;
  view: (view: View) => void;
  /** The window was destroyed. */
  destroyed: () => void;
}

/** What state() reports. */
export interface PresetState {
  theme: 'light' | 'dark';
  view: View;
  full: boolean;
  [key: string]: unknown;
}

/** The window mount returns. */
export interface PresetInstance {
  /** The editor, built on first use; null once the window is destroyed. */
  ready(): Promise<FroalaEditorInstance | null>;
  /** The editor there is now, or null. */
  editor(): FroalaEditorInstance | null;
  on<E extends keyof PresetEvents>(event: E, listener: PresetEvents[E]): void;
  state(): PresetState;
  setView(view: View, picked?: boolean): void;
  setTheme(theme: 'light' | 'dark'): void;
  setMode(mode: 'editing' | 'suggesting' | 'viewing'): void;
  /** Back to a clean window: every popup, menu, layer and side view put away. */
  calm(): void;
  /** Selects an element in the text, or puts the caret at its end. */
  select(element: Element, collapse?: boolean): void;
  /** A line in the window's status bar, for ms milliseconds. */
  say(text: string, ms?: number): void;
  /** Opens a top menu by its name and returns it. */
  openMenu(name: string): HTMLElement | null;
  /** Opens version history. */
  openHistory(): Promise<void>;
  /** A new, empty document; the editor is built again. */
  newDocument(): Promise<FroalaEditorInstance | null>;
  /** Scrolls the text to an element in it. */
  view(element: Element): void;
  /** The preset's toolbar rows and the Froala version, as an install guide shows them. */
  preset(): { rows: { main: string[][]; extra: string[][] }; froala: string; [key: string]: unknown };
  /** Takes away the window's listeners and observers, destroys the editor and empties the element; mount can run again. */
  destroy(): void;
}

/** The package's version. */
export const version: string;
/** The window's markup, as mount puts it into the element (also dist/window.html). */
export const windowHtml: string;

/** Installs the preset's extensions, its language and its keys on your FroalaEditor, once, before any editor is made. */
export function register(FroalaEditor: FroalaEditorClass, options?: RegisterOptions): void;
/** Froala options for the editor alone, for Froala's official wrappers or new FroalaEditor(el, options()); call register first. */
export function options(options?: PresetOptions): EditorOptions;
/** Builds the whole window inside el and returns its instance. */
export function mount(el: HTMLElement, options?: MountOptions): PresetInstance;
