/* ===== runtime.js. The runtime, reached as window.FroalaRuntime and handed to every shell module as runtime. It runs in its
   own script scope, before compat, the extensions and the shell (tools/build_preset.py). ===== */
window.FroalaRuntime = Object.freeze({
  version: VERSION, V, load, missing: () => missingExtras.slice(), prefetch, lib,
  $, $$, esc, escAttr, fmt, reduceMotion, smooth, MAC, inView,
  htmlToMd, showMarkdown, is
});
