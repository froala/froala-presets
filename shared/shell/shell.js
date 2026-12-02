/* ===== shell.js. The shell's registry: modules and preset configs register here, mount starts them. Reached as window.FroalaShell.

   A module is one job of the app around the editor (the menu bar, the outline, pages and print). It registers its name, the
   names it needs and an init function:

     FroalaShell.module('outline', ['core', 'runtime'], ({ core, runtime }) => { ...; return { paintOutline, toView }; });

   A preset registers its config the same way, as a function of what it needs (src/presets/<slug>/preset.js):

     FroalaShell.preset('advanced', ['runtime', 'adapters'], ({ runtime, adapters }) => ({ toolbar: {...}, menus: [...] }));

   mount(slug, options) runs the preset's config first, then every module in the order they registered, which is the order
   of the preset's manifest (tools/build_preset.py). Each init gets only what its needs name: other modules, and three
   built-ins, runtime (window.FroalaRuntime), adapters (the host's data and services) and options (what mount was given).
   What an init returns is what the others may use. A module may use, as it starts, only modules that started before it; the
   rest are there once mount has finished. Using a name a module does not return, or a module before it started, throws with
   both names, so a preset that leaves a module out fails at once and says what is missing. A need that ends in a question
   mark ('menus?') is optional: the module gets it if the preset has it, and null if not. When every module has started,
   mount calls the started function each one returned, in the same order, and returns the core's instance (core.js) for the
   host to drive.

   The build ends the shell's script with uses(slug, names), the modules the preset's manifest lists (tools/build_preset.py):
   mount starts only those, so a page that holds the modules of two presets starts each one's own, and an optional need of a
   module the manifest leaves out is null. A page that never calls uses starts every module registered.

   headless(slug, names, stand) makes the config and starts only the named modules, with stand-ins for the modules they need
   (stand), for a host that runs Froala itself without the window: the package's register and options
   (packages/preset-advanced/src/entry.js). It returns the config as preset and what each named module returned. ===== */
window.FroalaShell = (() => {
  const modules = [], presets = {}, BUILTINS = ['runtime', 'adapters', 'options'];
  const guard = (name, target, started) => new Proxy(target, {
    get(t, key) {
      if (key in t || typeof key === 'symbol' || key === 'then' || key === 'toJSON') return t[key];
      throw new Error(`${name}.${key}: ${started.has(name) ? `the ${name} module does not return ${key}` : `the ${name} module has not started yet`}`);
    }
  });
  const module = (name, needs, init) => {
    if (modules.some(m => m.name === name) || BUILTINS.includes(name) || name === 'preset') throw new Error(`FroalaShell: a second module called ${name}`);
    modules.push({ name, needs, init });
  };
  const preset = (slug, needs, config) => { presets[slug] = Object.assign(presets[slug] || {}, { needs, config }); };
  const uses = (slug, names) => { (presets[slug] = presets[slug] || {}).uses = names; };
  /* The config, then the modules (only those named, when only is given), each given its needs; stand holds stand-ins. */
  const start = (slug, options, only, stand = {}) => {
    const started = new Set(), parts = {}, views = {};
    const builtins = { runtime: window.FroalaRuntime, adapters: options.adapters || {}, options };
    /* The config is plain data, where a key a preset leaves out reads as undefined; the modules are guarded. */
    parts.preset = {}; views.preset = parts.preset;
    modules.forEach(m => { parts[m.name] = {}; views[m.name] = stand[m.name] || guard(m.name, parts[m.name], started); });
    const p = presets[slug] || {};
    const list = modules.filter(m => (only ? only.includes(m.name) : !p.uses || p.uses.includes(m.name)));
    const has = n => n in stand || list.some(m => m.name === n);
    const give = (who, needs) => Object.fromEntries(needs.map(need => {
      const n = need.replace(/\?$/, '');
      if (BUILTINS.includes(n)) return [n, builtins[n]];
      if (!has(n) && need.endsWith('?')) return [n, null];
      if (!views[n]) throw new Error(`FroalaShell: ${who} needs ${n}, and the ${slug} preset has no module of that name. Add it to src/presets/${slug}/preset.json.`);
      return [n, views[n]];
    }));
    if (p.config) { Object.defineProperties(parts.preset, Object.getOwnPropertyDescriptors(p.config(give('the preset config', p.needs)))); }
    started.add('preset');
    list.forEach(m => {
      const out = m.init(give(m.name, m.needs)) || {};
      Object.defineProperties(parts[m.name], Object.getOwnPropertyDescriptors(out));
      started.add(m.name);
    });
    return { parts, views, list };
  };
  const mount = (slug, options = {}) => {
    const { parts, views, list } = start(slug, options);
    list.forEach(m => { if (typeof parts[m.name].started === 'function') parts[m.name].started(); });
    return parts.core && parts.core.instance ? Object.freeze(parts.core.instance) : views;
  };
  const headless = (slug, names, stand = {}, options = {}) => {
    const { parts } = start(slug, options, names, stand);
    return Object.freeze(Object.assign({ preset: parts.preset }, ...names.map(n => ({ [n]: parts[n] }))));
  };
  return Object.freeze({ module, preset, uses, mount, headless });
})();
