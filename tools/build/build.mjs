#!/usr/bin/env node
/* Builds one preset package: writes packages/preset-<slug>/dist/ from the package's own sources and the shared ones.

     npm run build                              in a package folder (its script runs this file)
     node tools/build/build.mjs <package dir>   from anywhere

   A preset package holds only what is its own, in src/:

     src/preset.json   the manifest (below): which shared extensions and shell modules this preset loads, in which order
     src/preset.js     the preset's config, FroalaShell.preset(slug, needs, ctx => config)
     src/window.html   the window's markup, plus styles/, data/ and any other files the manifest names
     src/index.d.ts    the package's types, copied to dist/index.d.ts
     src/entry.js      optional: the package's own entry, instead of shared/entry/entry.js

   Everything presets share lives once, in shared/ at the repository root, and a package's build takes only what its manifest
   names from it:

     shared/runtime/              always: DOM helpers, the CDN loader, Markdown, state
     shared/compat.js             always: Froala fixes for the whole page
     shared/extensions/           kit.js and icons.js first, install.js last, and between them the manifest's extensions
     shared/shell/                shell.js (the registry) and the manifest's shell modules, core first, with their .css
     shared/entry/entry.js        the package entry: register, options, mount; __PACKAGE__ becomes the package's name
     shared/blocks/toolbar.js     froalaToolbar(), filled with shared/toolbar-order.json
     shared/site/home.css         the froala.com home page styles the window takes its look from (siteCss below)
     shared/versions.json         the Froala version every preset runs; each package's peerDependency is checked against it
     shared/integrity.json        the sha384 checksum of every CDN file a preset's loader can ask for (npm run integrity at
                                  the root); each build takes only its preset's share and stops when one is missing

   The manifest's keys (shared/PRESETS.md explains them):

     slug        the preset's slug; the package folder is preset-<slug>
     name        the product's name
     window      the window's markup, an HTML file in src/
     styles      the window's style sheets in cascade order, paths from src/
     extensions  shared extensions to install, file names in shared/extensions without .js, in load order
     shell       shared shell modules, file names in shared/shell without .js, in start order (core first)
     config      the preset's config, usually preset.js
     app         the preset's own modules, paths from src/, which start after the shell's, in this order
     fills       placeholders in the window ({{NAME}}) and the file each one is filled from; an SVG becomes a data: address

   dist/ gets:

     index.js     the entry with the four scripts (runtime, compat, extensions, shell) inside make(), each in a scope of its
                  own, so importing the module runs nothing; the names they share move from window to scope, and each move is
                  counted, so a source that changes them fails here and says which
     index.d.ts   src/index.d.ts
     styles.css   what the window takes from the home page styles, then the preset's styles, then the extensions' CSS (read
                  from each define() call, so register() leaves it out of the page)
     window.html  the window's markup

   A port of tools/build_preset.py --package from the froala-redesign-2026 repository: given the same sources it writes the
   same bytes, apart from the header comments. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SHARED = join(REPO, 'shared');
export const PACKAGES = join(REPO, 'packages');
export const VERSIONS = join(SHARED, 'versions.json');
export const INTEGRITY = join(SHARED, 'integrity.json');
const ORDER_FILE = join(SHARED, 'toolbar-order.json');
const TOOLBAR_JS = join(SHARED, 'blocks', 'toolbar.js');
const HOME_CSS = join(SHARED, 'site', 'home.css');
const SHARED_ENTRY = join(SHARED, 'entry', 'entry.js');

const KEYS = new Set(['slug', 'name', 'window', 'styles', 'extensions', 'shell', 'config', 'app', 'fills']);
const RUNTIME = ['dom', 'loader', 'markdown', 'state', 'runtime'];
const EXT_FIRST = ['kit', 'icons'], EXT_LAST = ['install'];

export const rel = p => relative(REPO, p);
export const read = p => readFileSync(p, 'utf8');
const fail = msg => { const e = new Error(msg); e.build = true; throw e; };
const assert = (ok, msg) => { if (!ok) fail(msg); };
/* Plain string replacement, every occurrence, with no $ patterns (String.prototype.replace would read $& in the values). */
const count = (text, s) => text.split(s).length - 1;
const replaceAll = (text, s, v) => text.split(s).join(v);
const rstripNl = s => s.replace(/\n+$/, '');
const unique = list => [...new Set(list)];

/* A source file's opening comment says what the file is; the build output does not need it. */
const leadCommentOff = text => text.replace(/^\s*(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/)\n/, '');

function fill(text, values) {
  for (const [key, value] of Object.entries(values)) {
    const token = `{{${key}}}`;
    assert(count(text, token) === 1, `${token} should appear once`);
    text = replaceAll(text, token, value);
  }
  return text;
}

/* Every preset package in the repository: packages/preset-<slug> with a src/preset.json. */
export const presetPackages = () => existsSync(PACKAGES)
  ? readdirSync(PACKAGES).filter(d => d.startsWith('preset-') && existsSync(join(PACKAGES, d, 'src', 'preset.json'))).sort().map(d => join(PACKAGES, d))
  : [];

/* ----- The manifest ----- */

export function manifest(pkg) {
  const folder = join(pkg, 'src'), path = join(folder, 'preset.json');
  if (!existsSync(path)) fail(`${rel(pkg)} has no src/preset.json, the preset's manifest.`);
  const m = JSON.parse(read(path));
  const unknown = Object.keys(m).filter(k => !KEYS.has(k) && k !== 'comment');
  if (unknown.length) fail(`${rel(path)}: unknown keys ${unknown.sort()}. The keys are ${[...KEYS].sort()}.`);
  if (`preset-${m.slug}` !== basename(pkg)) fail(`${rel(path)}: slug is '${m.slug}', the package folder is '${basename(pkg)}' (preset-<slug>).`);
  for (const key of ['window', 'config']) {
    if (!m[key] || !existsSync(join(folder, m[key]))) fail(`${rel(path)}: ${key} ${m[key]} does not exist.`);
  }
  if ((m.shell || [])[0] !== 'core') fail(`${rel(path)}: shell starts with core, the module every other one plugs into.`);
  for (const key of ['styles', 'app']) {
    for (const f of m[key] || []) if (!existsSync(join(folder, f))) fail(`${rel(path)}: ${key} lists ${f}, which does not exist.`);
  }
  for (const n of m.extensions || []) {
    if (!existsSync(join(SHARED, 'extensions', `${n}.js`))) fail(`${rel(path)}: extension ${n} is not in shared/extensions.`);
  }
  for (const n of m.shell) {
    if (!existsSync(join(SHARED, 'shell', `${n}.js`))) fail(`${rel(path)}: shell module ${n} is not in shared/shell.`);
  }
  m.folder = folder;
  return m;
}

/* The extension files in load order: the kit and the icons first, the entry point last. */
const extFiles = m => [...EXT_FIRST, ...(m.extensions || []).filter(n => !EXT_FIRST.includes(n) && !EXT_LAST.includes(n)), ...EXT_LAST];

/* The names the manifest's shell modules and the preset's own register with, in start order, for FroalaShell.uses. */
function moduleNames(m) {
  const files = [...m.shell.map(n => join(SHARED, 'shell', `${n}.js`)), ...(m.app || []).map(f => join(m.folder, f))];
  return files.map(f => {
    const found = /^FroalaShell\.module\('([^']+)'/m.exec(read(f));
    assert(found, `${rel(f)} does not register a module with FroalaShell.module`);
    return found[1];
  });
}

/* Python's urllib.parse.quote(text, safe=" =:/,'()-."): letters, digits and _.-~ stay, as do the safe characters; every other
   UTF-8 byte becomes %XX. */
function quote(text) {
  const keep = /[A-Za-z0-9_.\-~ =:/,'()]/;
  let out = '';
  for (const ch of text) {
    if (keep.test(ch)) { out += ch; continue; }
    for (const b of Buffer.from(ch, 'utf8')) out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
  }
  return out;
}

function asFill(path) {
  const text = read(path);
  if (path.endsWith('.svg')) return 'data:image/svg+xml,' + quote(replaceAll(text.trim(), '"', "'"));
  return rstripNl(text);
}

function noScriptEnd(name, code) {
  assert(!code.toLowerCase().includes('</script'), `${name}: a closing script tag inside the script would end it early`);
  return code;
}

/* ----- Subresource Integrity: the CDN addresses a preset's loader can ask for (tools/build/integrity.mjs writes the table) ----- */

const CDN_URL = /'(https:\/\/(?:cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\/[^'\s$`]+)'/g;
const BASE_FILE = /'((?:css|js)\/[\w./-]+\.min\.(?:css|js))'/g;
const LIST = /\b(core|coreCss|extras|extrasCss|thirdParty|thirdPartyCss)\s*:\s*\[([^\]]*)\]/g;
const PATHS = {
  core: 'js/plugins/{}.min.js', extras: 'js/plugins/{}.min.js', thirdParty: 'js/third_party/{}.min.js',
  coreCss: 'css/plugins/{}.min.css', extrasCss: 'css/plugins/{}.min.css', thirdPartyCss: 'css/third_party/{}.min.css'
};
const groups = (re, text, i = 1) => [...text.matchAll(re)].map(x => x[i]);

export const froalaVersion = () => JSON.parse(read(VERSIONS)).froala;

/* The froala object of a preset's config ({ core: [...], coreCss: [...], ... }), read from its source. */
function froalaLists(m) {
  const code = read(join(m.folder, m.config));
  const starts = [...code.matchAll(/\bfroala\s*[:=]\s*\{/g)].map(x => x.index + x[0].length);
  assert(starts.length === 1, `${rel(join(m.folder, m.config))}: ${starts.length} froala objects, the loader takes one`);
  let depth = 1, i = starts[0];
  while (depth) { depth += { '{': 1, '}': -1 }[code[i]] || 0; i += 1; }
  const block = code.slice(starts[0], i - 1);
  assert(!block.replace(/\/\*[\s\S]*?\*\//g, '').includes('styles'), `${m.slug}: froala.styles names addresses the integrity table does not read yet`);
  const lists = {};
  for (const [, k, v] of block.matchAll(LIST)) lists[k] = groups(/'([^']+)'/g, v);
  return lists;
}

export const froalaUrl = (path, version) => `https://cdn.jsdelivr.net/npm/froala-editor@${version || froalaVersion()}/${path}`;

/* Every CDN address the loader can ask for in this preset, in a stable order. */
export function needed(m) {
  const loader = read(join(SHARED, 'runtime', 'loader.js'));
  const paths = [...groups(BASE_FILE, loader),
    ...Object.entries(froalaLists(m)).flatMap(([k, names]) => names.map(n => PATHS[k].replace('{}', n)))];
  return unique([...paths.map(p => froalaUrl(p)), ...groups(CDN_URL, loader)]);
}

function checksumsFor(m) {
  const have = existsSync(INTEGRITY) ? JSON.parse(read(INTEGRITY)).files : {};
  const missing = needed(m).filter(u => !(u in have));
  assert(!missing.length, `${missing.length} CDN addresses have no checksum in shared/integrity.json, the first ${missing[0]}. Run npm run integrity at the repository root.`);
  return Object.fromEntries(needed(m).map(u => [u, have[u]]));
}

/* ----- The toolbar order (froalaToolbar() in shared/blocks/toolbar.js) ----- */

const OWN_CMDS = new Set(['zoom', 'fontSizeDown', 'fontSizeUp', 'todoList', 'mergeField', 'insertToc', 'showBlocks', 'insertTemplate']);
const FROALA_CMD = { spacing: 'lineHeight' };
const COLLAB_CMDS = new Set(['collabAddComment', 'collabMode', 'collabPanel', 'collabPresence', 'versionControl', 'autoSaveStatus']);

/* A constant from the preset's config when it has one: a plain literal (arrays of strings), read as data. */
function jsConst(src, name, where) {
  const m = new RegExp(`const ${name} = ([\\s\\S]*?);\\n`).exec(src);
  if (!m) return null;
  assert(/^[\s\w'",[\]|-]*$/.test(m[1]), `${name} in ${where} is no longer a plain list of names`);
  return JSON.parse(m[1].replace(/'/g, '"').replace(/,(\s*\])/g, '$1'));
}

const onFroala = (rows, collab = true) => rows
  .map(g => g.filter(c => !OWN_CMDS.has(c) && (collab || !COLLAB_CMDS.has(c))).map(c => FROALA_CMD[c] || c))
  .filter(g => g.length);

/* The order and its phone groups, and the defaults froalaToolbar() gives with no buttons: the preset's main toolbar on Froala's
   own buttons (DOCS_ROW) and its Simple toolbar (SIMPLE_ROW), when its config defines them. */
function toolbarClient(m) {
  const data = JSON.parse(read(ORDER_FILE)), where = rel(join(m.folder, m.config)), src = read(join(m.folder, m.config));
  return { order: data.order, phone: data.phone, standard: onFroala(jsConst(src, 'DOCS_ROW', where) || [], false), simple: jsConst(src, 'SIMPLE_ROW', where) || [] };
}

/* ----- The preset's parts ----- */

function build(m) {
  const own = r => read(join(m.folder, r));
  const fills = Object.fromEntries(Object.entries(m.fills || {}).map(([k, v]) => [k, asFill(join(m.folder, v))]));
  /* Fills fill one another first (the cover goes into the sample document), then the window. */
  for (const k of Object.keys(fills)) {
    for (const [other, value] of Object.entries(fills)) {
      if (other !== k && fills[k].includes(`{{${other}}}`)) fills[k] = fill(fills[k], { [other]: value });
    }
  }
  let window = rstripNl(leadCommentOff(own(m.window)));
  window = fill(window, Object.fromEntries(Object.entries(fills).filter(([k]) => window.includes(`{{${k}}}`))));
  const runtime = RUNTIME.map(n => leadCommentOff(read(join(SHARED, 'runtime', `${n}.js`)))).join('');
  const shellCss = n => join(SHARED, 'shell', `${n}.css`);
  return {
    window,
    styles: ['shell', ...m.shell].filter(n => existsSync(shellCss(n))).map(n => leadCommentOff(read(shellCss(n)))).join('')
      + (m.styles || []).map(f => leadCommentOff(own(f))).join(''),
    runtime: noScriptEnd('runtime', fill(runtime, { FROALA_VERSION: froalaVersion(), INTEGRITY: JSON.stringify(checksumsFor(m)) })),
    compat: noScriptEnd('compat.js', read(join(SHARED, 'compat.js'))),
    extensions: noScriptEnd('extensions', extFiles(m).map(n => read(join(SHARED, 'extensions', `${n}.js`))).join('')),
    shell: noScriptEnd('shell', ['shell', ...m.shell].map(n => leadCommentOff(read(join(SHARED, 'shell', `${n}.js`)))).join('')
      + leadCommentOff(own(m.config)) + (m.app || []).map(f => leadCommentOff(own(f))).join('')
      + `FroalaShell.uses(${JSON.stringify(m.slug)}, [${moduleNames(m).map(n => JSON.stringify(n)).join(', ')}]);\n`)
  };
}

/* The names the scripts share, as window.FroalaRuntime and the rest on a page, and on scope in the package: [part, from, to,
   how many times]. The loader alone keeps window.FroalaEditor, where Froala from the CDN puts itself. */
const SCOPE_MOVES = [
  ['runtime', 'window.FroalaRuntime = ', 'scope.FroalaRuntime = ', 1],
  ['compat', 'window.FroalaCompat = ', 'scope.FroalaCompat = ', 1],
  ['compat', 'window.FroalaEditor', 'scope.FroalaEditor', 2],
  ['extensions', 'window.FroalaExtensions = ', 'scope.FroalaExtensions = ', 1],
  ['shell', 'window.FroalaShell = ', 'const FroalaShell = scope.FroalaShell = ', 1],
  ['shell', 'window.FroalaRuntime', 'scope.FroalaRuntime', 1]
];
const SCOPE_HEADS = { shell: 'const { FroalaCompat, FroalaExtensions } = scope;\n' };

/* ----- styles.css: what the window takes from the home page styles -----
   The rules for Froala's classes and the window's own (a class the window's markup or the preset's styles name), the element
   defaults scoped to the window (:where(.studio)), the body's type on the window, the keyframes those rules run, and every
   token they read, on :where(:root), so an app's own tokens win. The site's fonts stay out. */

const DEPTH = { '(': 1, '[': 1, ')': -1, ']': -1 };

function splitSelectors(prelude) {
  const parts = [];
  let depth = 0, cur = '';
  for (const ch of prelude) {
    depth += DEPTH[ch] || 0;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  return [...parts, cur.trim()];
}

/* A style sheet's statements, comments off: [prelude, body] per rule, and [at-rule prelude, [rules]] per block of rules. */
function cssRules(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let depth = 0, start = 0, at = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '{') { if (depth === 0) at = i; depth += 1; }
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const prelude = css.slice(start, at).trim(), body = css.slice(at + 1, i);
        out.push([prelude, /^@(media|supports|container)/.test(prelude) ? cssRules(body) : body]);
        start = i + 1;
      }
    }
  }
  return out;
}

const classes = sel => groups(/\.([a-zA-Z_][\w-]*)/g, sel);
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function siteCss(window, ownCss) {
  const rules = cssRules(read(HOME_CSS));
  const own = ownCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const known = new Set([...classes(own), ...groups(/class="([^"]+)"/g, window).flatMap(cl => cl.split(/\s+/).filter(Boolean))]);
  const ids = new Set(groups(/id="([^"]+)"/g, window));
  const ours = sel => {
    const cls = classes(sel), hid = groups(/#([a-zA-Z_][\w-]*)/g, sel);
    return (cls.length > 0 || hid.length > 0) && cls.every(c => c.startsWith('fr-') || c.startsWith('frx-') || known.has(c)) && hid.every(i => ids.has(i));
  };
  const plain = sel => !/[.#[]/.test(sel) && !/^(:root|html|@)/.test(sel);
  /* A rule that starts at one of the window's inner parts (.btn, .doc, .sr-only) keeps to the window, so an app's own .btn is
     left alone; one that starts at the window itself (.app-main, .studio) or at Froala's classes stays as it is. */
  const first = sel => {
    let depth = 0;
    for (let i = 0; i < sel.length; i++) {
      depth += DEPTH[sel[i]] || 0;
      if (depth === 0 && ' >+~'.includes(sel[i])) return sel.slice(0, i);
    }
    return sel;
  };
  const OUTER = new Set(['studio', 'app-main', 'theme-dark', 'dark-theme']);
  const inner = sel => {
    const cls = classes(first(sel));
    return cls.length > 0 && cls.every(c => !c.startsWith('fr-') && !c.startsWith('frx-') && !OUTER.has(c));
  };
  const keep = items => {
    const out = [];
    for (const [prelude, body] of items) {
      if (Array.isArray(body)) {
        const block = keep(body);
        if (block) out.push(`${prelude}{${block}}`);
      } else if (prelude === 'body') {
        const type = body.split(';').filter(d => /^(font|color|-webkit-font-smoothing)/.test(d.trim())).join(';');
        out.push(`:where(.studio){${type}}`);
      } else if (!prelude.startsWith('@')) {
        const sels = splitSelectors(prelude);
        let kept = sels.filter(ours).map(s => inner(s) ? `:where(.studio) ${s}` : s);
        if (!kept.length) kept = sels.every(plain) ? sels.map(s => `:where(.studio) ${s}`) : [];
        if (kept.length) out.push(`${kept.join(',')}{${body.trim()}}`);
      }
    }
    return out.join('');
  };
  const taken = keep(rules);
  const frames = rules
    .filter(([prelude]) => prelude.startsWith('@keyframes ') && new RegExp(`\\b${escapeRe(prelude.split(/\s+/)[1])}\\b`).test(taken))
    .map(([prelude, body]) => `${prelude}{${body}}`).join('');
  const root = rules.filter(([prelude, body]) => prelude === ':root' && typeof body === 'string').map(([, body]) => body).join('');
  const defined = {};
  for (const [, name, value] of root.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) defined[name] = value;
  const used = unique(groups(/var\((--[\w-]+)/g, taken + own)).sort();
  const tokens = used.filter(n => n in defined).map(n => `${n}:${defined[n].trim()}`);
  assert(tokens.some(t => t.startsWith('--font:')), 'shared/site/home.css no longer sets --font on :root');
  return `:where(:root){${tokens.join(';')}}\n${frames}${taken}\n`;
}

/* Each extension's CSS, as its define() call hands it to the kit: a template literal or a quoted string, with no placeholders.
   A call this cannot read fails the build, with the file. */
function extensionCss(m) {
  const out = [];
  for (const name of extFiles(m)) {
    const text = read(join(SHARED, 'extensions', `${name}.js`));
    const calls = count('\n' + text, '\n  define(');
    const found = [...text.matchAll(/^ {2}define\('(\w+)', \w+(?:,\s*(?:\/\*[\s\S]*?\*\/\s*)?(`[^`]*`|'[^'\\]*'))?\);/gm)];
    assert(found.length === calls, `shared/extensions/${name}.js: a define() call whose CSS the build cannot read`);
    for (const [, ext, quoted = ''] of found) {
      const css = quoted.slice(1, -1);
      assert(!css.includes('${') && !css.includes('\\'), `shared/extensions/${name}.js: ${ext} builds its CSS; the package needs it as plain text`);
      if (css) out.push(`/* ${ext} */\n${css}\n`);
    }
  }
  return out.join('');
}

/* ----- dist/ ----- */

export function buildPackage(pkg) {
  const meta = JSON.parse(read(join(pkg, 'package.json')));
  const m = manifest(pkg);
  const p = build(m);
  const version = /(\d+)\.(\d+)\.\d+/.exec(froalaVersion());
  const peer = (meta.peerDependencies || {})['froala-editor'];
  assert(peer === `${version[1]}.${version[2]}.x`, `${rel(join(pkg, 'package.json'))}: froala-editor ${peer}, the presets run ${version[0]} (shared/versions.json)`);
  const parts = ['runtime', 'compat', 'extensions', 'shell'].map(part => {
    let code = p[part];
    for (const [where, from, to, times] of SCOPE_MOVES) {
      if (where !== part) continue;
      assert(count(code, from) === times, `${part}: ${from.trim()} appears ${count(code, from)} times, the build moves ${times}`);
      code = replaceAll(code, from, to);
    }
    const left = /window\.Froala(?:Runtime|Compat|Extensions|Shell)\b/.exec(code);
    assert(!left, `${part}: ${left && left[0]} is still read from window; the package has no such global (SCOPE_MOVES)`);
    return "  (() => {\n  'use strict';\n  " + (SCOPE_HEADS[part] || '') + rstripNl(code) + '\n  })();\n';
  });
  const asJs = v => replaceAll(JSON.stringify(v), '<', '\\u003c');
  const toolbar = leadCommentOff(read(TOOLBAR_JS));
  const windowHtml = p.window.trim() + '\n';
  const extCss = extensionCss(m);
  const entryFile = existsSync(join(m.folder, 'entry.js')) ? join(m.folder, 'entry.js') : SHARED_ENTRY;
  const entry = replaceAll(leadCommentOff(read(entryFile)), '__PACKAGE__', meta.name);
  const head = `/* ${meta.name} ${meta.version}. Built by tools/build/build.mjs (npm run build) from ${rel(m.folder)} and shared/;\n`
    + '   edit the sources and build again, never this file. */\n';
  const index = head + fill(entry, {
    SLUG: JSON.stringify(m.slug), VERSION: JSON.stringify(meta.version), WINDOW: JSON.stringify(windowHtml),
    TOOLBAR: rstripNl(fill(toolbar, { TOOLBAR: asJs(toolbarClient(m)) })), PARTS: rstripNl(parts.join(''))
  });
  const styles = `/* ${meta.name} ${meta.version}: the window's styles and the extensions' CSS, built by tools/build/build.mjs.\n`
    + "   Import it once, after Froala's own CSS. What the window takes from the froala.com home page styles comes first. */\n"
    + siteCss(windowHtml, p.styles + extCss) + p.styles + extCss;
  const dist = join(pkg, 'dist');
  mkdirSync(dist, { recursive: true });
  const files = {
    'index.js': index,
    'index.d.ts': read(join(m.folder, 'index.d.ts')),
    'styles.css': styles,
    'window.html': `<!-- The window of ${meta.name} ${meta.version}, built by tools/build/build.mjs. -->\n` + windowHtml
  };
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dist, name), text, 'utf8');
  return { dist, sizes: Object.fromEntries(Object.entries(files).map(([n, t]) => [n, Buffer.byteLength(t, 'utf8')])) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const { dist, sizes } = buildPackage(resolve(process.argv[2] || process.cwd()));
    console.log(`${rel(dist)}: ` + Object.entries(sizes).map(([n, s]) => `${n} ${s.toLocaleString('en-US')} bytes`).join(', '));
  } catch (e) {
    console.error(e.build ? `build failed: ${e.message}` : e);
    process.exit(1);
  }
}
