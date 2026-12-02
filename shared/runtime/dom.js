/* ===== dom.js. Small helpers every shell module uses: finding elements, escaping text, numbers, motion and the platform. ===== */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Text for HTML. It leaves quotes, so text for a double quoted attribute goes through escAttr. */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => esc(String(s)).replace(/"/g, '&quot;');
const fmt = n => n.toLocaleString('en-US');
const smooth = () => (reduceMotion ? 'auto' : 'smooth');
const MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent);
/* Moves a list so its chosen row shows, without scrolling the page as scrollIntoView can (the template picker, menu search). */
const inView = (list, row) => {
  const l = list.getBoundingClientRect(), r = row.getBoundingClientRect();
  if (r.top < l.top) list.scrollTop -= l.top - r.top; else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom;
};
