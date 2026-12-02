/* An app's use of @froala/preset-advanced, checked with tsc --noEmit against the built types (tsconfig.json here). Nothing runs
   it; each line is a way an app calls the package, and each @ts-expect-error a mistake the types must catch. */
import FroalaEditor from 'froala-editor';
import { register, options, mount, version, windowHtml } from '@froala/preset-advanced';
import type { EditorOptions, MountOptions, PresetInstance, PresetOptions, View, Adapters, AiRequestHandler } from '@froala/preset-advanced';

const key: string | undefined = undefined;
const v: string = version;
const html: string = windowHtml;

/* The official wrappers: register once, then options() for the editor alone. */
register(FroalaEditor);
register(FroalaEditor, { libs: { getPDF: ['/vendor/html2pdf.bundle.min.js'], export_to_word: false, codeSnippet: () => import('./prism-loader') } });
const view: View = 'all';
const config: EditorOptions = options({ view, key, placeholderText: 'Write here', heightMin: 300, events: { contentChanged() { this.html.get(); } } });
const simple: PresetOptions = { view: 'simple', autoformat: false, mentionPeople: () => [['Ada Lovelace', 'Engineering']] };
options(simple);
options();
// @ts-expect-error: the views are simple, advanced and all
options({ view: 'everything' });
// @ts-expect-error: register takes the FroalaEditor class, not an editor's element
register(document.body);

/* The whole window. */
const ask: AiRequestHandler = async (request, signal) => ({ answer: `You asked: ${request.prompt ?? ''}`, webSearchUsed: false });
const adapters: Adapters = {
  user: { id: 'u1', name: 'Ada Lovelace', role: 'editor' },
  people: { list: () => [['u2', 'Grace Hopper', 'Engineering', 'Editor']] },
  ai: { request: ask },
  document: '<h1>Hello</h1>',
  variables: [['first_name', 'First name', 'Ada']]
};
const mountOptions: MountOptions = {
  FroalaEditor, key, view: 'advanced', adapters, googleFonts: false, stickyUnder: document.querySelector<HTMLElement>('header'),
  editor: FE => ({ heightMin: 400, events: { initialized() { this.events.focus(); } } }),
  libs: { imageTUI: false }
};
const app: PresetInstance = mount(document.querySelector<HTMLElement>('#editor')!, mountOptions);
app.on('built', (ed, { sample }) => { if (sample) ed.html.set('<p>Ready</p>'); });
app.on('view', name => { const n: View = name; return n; });
app.on('theme', theme => app.setTheme(theme === 'dark' ? 'light' : 'dark'));
app.setView('simple');
app.setMode('suggesting');
app.say('Saved', 3000);
const state = app.state();
const full: boolean = state.full;
app.ready().then(ed => { if (ed) ed.html.get(); });
app.newDocument().then(() => app.calm());
app.destroy();
mount(document.createElement('div'), { cdn: true, googleFonts: true });
register(FroalaEditor, { cdn: true });
// @ts-expect-error: mount needs the element to build the window in
mount();
// @ts-expect-error: the theme is light or dark
app.setTheme('blue');
// @ts-expect-error: the events are built, theme, view and destroyed
app.on('saved', () => {});

export { v, html, config, full };
