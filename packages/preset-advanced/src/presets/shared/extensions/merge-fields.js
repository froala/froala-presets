  /* Variables, as Google Docs has them: named fields with a value, shown in the text as chips. A chip shows its variable's value,
     or, with none yet, its name, faint in a dashed outline, so a template still reads. One goes in from the toolbar button or by
     typing {{, a list at the caret, or from the host's menus with its key. Manage variables adds, renames, fills in and removes
     them; a host with a side panel of its own takes it over (variablesManage). Every chip of a variable follows its name and value,
     a removed variable leaves its chips as plain text, and unremove (or Undo, when Froala's history has the step) brings them back
     with the variable. A click on a chip shows its card: the name, the value, which use of how many, and the way to the list.
     Copied text keeps its chips as chips when pasted into an editor with the same variables, and reads {{key}} as plain text elsewhere,
     so a merge tool or an email template takes it as it is; pasted {{key}} text for a known variable becomes its chip.
     Options: variables, [[key, name, value], ...], the value optional; variablesManage, a function (editor, key) that opens the host's
     own list on a variable. Events: variables.changed, a sentence on what changed, for the host to show; variables.updated, after
     any change to the variables or to where the text uses them. */
  function mergeFields(FroalaEditor) {
    FroalaEditor.DEFAULTS.variables = [];
    FroalaEditor.DEFAULTS.variablesManage = null;
    FroalaEditor.PLUGINS.mergeFields = function (editor) {
      let pick = null, manage = null, card = null, at = 0;
      const removed = new Map();
      const list = () => editor.opts.variables;
      const row = key => list().find(([k]) => k === key);
      const name = key => (row(key) || [])[1];
      const valueOf = key => ((row(key) || [])[2] || '').trim();
      const chip = key => `<span class="frx-merge${valueOf(key) ? '' : ' frx-merge-empty'}" contenteditable="false" data-field="${esc(key)}">${esc(valueOf(key) || name(key))}</span>`;
      const told = msg => editor.events.trigger('variables.changed', [msg]);
      const updated = () => editor.events.trigger('variables.updated', []);
      const chips = key => editor.el.querySelectorAll(key ? `.frx-merge[data-field="${window.CSS.escape(key)}"]` : '.frx-merge[data-field]');
      /* Every chip of a known variable shows its value, or its name while it has none. */
      const paintChips = key => chips(key).forEach(c => {
        const k = c.dataset.field; if (!row(k)) return;
        const v = valueOf(k), text = v || name(k);
        if (c.textContent !== text) c.textContent = text;
        c.classList.toggle('frx-merge-empty', !v);
      });
      const close = (back = true) => { if (!pick || pick.hidden) return; pick.hidden = true; if (back) { editor.events.focus(); editor.selection.restore(); } };
      const insert = key => { close(); hideCard(); editor.html.insert(`${chip(key)}&nbsp;`); editor.undo.saveStep(); editor.events.trigger('contentChanged'); updated(); };
      /* The picker's rows: every variable, then Manage variables. */
      const rows = () => [...list().map(([k]) => k), ''];
      const paint = () => {
        const all = rows(); at = Math.min(at, all.length - 1);
        const box = pick.querySelector('.frx-merge-list');
        box.innerHTML = all.map((k, n) => `<div role="option" id="frx-mf-${editor.id}-${n}" class="frx-merge-opt${k ? '' : ' frx-merge-manage'}${n === at ? ' on' : ''}" aria-selected="${n === at}" data-n="${n}">${k ? `<b>${esc(name(k))}</b><span>{{${esc(k)}}}</span>` : '<b>Manage variables</b>'}</div>`).join('');
        box.setAttribute('aria-activedescendant', `frx-mf-${editor.id}-${at}`);
      };
      const choose = n => { const k = rows()[n]; if (k) insert(k); else { close(false); openManage(); } };
      /* A box under the toolbar button, or at the caret when a menu or {{ asked for it (atCaret), inside the window. */
      const place = (el, r) => {
        const top = Math.max(8, Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 8));
        el.style.left = `${Math.round(Math.max(12, Math.min(r.left, innerWidth - el.offsetWidth - 12)) + scrollX)}px`; el.style.top = `${Math.round(top + scrollY)}px`;
      };
      const open = atCaret => {
        editor.selection.save(); at = 0; hideCard();
        const btn = !atCaret && editor.$tb && [...editor.$tb[0].querySelectorAll('[data-cmd="mergeField"]')].find(b => b.offsetWidth);
        const sel = editor.selection.get(), caret = sel.rangeCount && editor.el.contains(sel.anchorNode) ? sel.getRangeAt(0).getBoundingClientRect() : null;
        const marker = editor.el.querySelector('.fr-marker');
        const r = btn ? btn.getBoundingClientRect() : caret && (caret.width || caret.height) ? caret : marker ? marker.parentElement.getBoundingClientRect() : editor.el.getBoundingClientRect();
        pick.classList.toggle('dark-theme', editor.opts.theme === 'dark'); pick.hidden = false; paint(); place(pick, r);
        pick.querySelector('.frx-merge-list').focus({ preventScroll: true });
      };

      /* A chip's card, as Google Docs shows one: the name, which use of how many, the value, and the way to the list. */
      const hideCard = () => { if (card && !card.hidden) card.hidden = true; };
      const showCard = c => {
        const k = c.dataset.field; if (!row(k)) return;
        const all = [...chips(k)], v = valueOf(k), host = typeof editor.opts.variablesManage === 'function';
        card.innerHTML = `<div class="frx-merge-card-top"><b>${esc(name(k))}</b><span>${all.indexOf(c) + 1}/${all.length}</span></div><p class="${v ? '' : 'frx-merge-none'}">${esc(v || 'No value')}</p><button type="button" class="frx-merge-card-open">${host ? 'Open in sidebar' : 'Manage variables'}</button>`;
        card.dataset.k = k; card.classList.toggle('dark-theme', editor.opts.theme === 'dark'); card.hidden = false; place(card, c.getBoundingClientRect());
      };

      /* Manage variables, for a host without a list of its own: a name field per variable, Remove beside it, Add variable under
         the list. Each change applies at once. A host's own list (variablesManage) opens instead, on the variable asked for. */
      const keyFor = label => { const base = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'variable'; let k = base, n = 2; while (name(k) !== undefined) k = `${base}_${n++}`; return k; };
      const api = {
        list: () => list().map(([k, n, v]) => [k, n, v || '']),
        add(label, value = '') {
          const n = String(label || '').trim() || 'New variable', key = keyFor(n); list().push([key, n, String(value || '').trim()]);
          told(`Added ${n}. Insert it from the variables list or by typing {{.`); updated(); return key;
        },
        /* Returns the variable's key, which a variable just added and not used yet takes from its first name. */
        rename(key, label) {
          const r = row(key), n = String(label || '').trim(); if (!r || !n || n === r[1]) return key;
          r[1] = n; if (/^(new_)?variable(_\d+)?$/.test(key) && !chips(key).length) r[0] = keyFor(n);
          if (chips(r[0]).length) editor.undo.saveStep();
          paintChips(r[0]); editor.undo.saveStep(); editor.events.trigger('contentChanged'); told(`Renamed to ${n}, in every place it is used.`); updated();
          return r[0];
        },
        /* The value every chip of the variable shows. It belongs to the document's variables, not to the text's history, so Undo
           in the text leaves it as it is. */
        value(key, text) {
          const r = row(key); if (!r) return; const v = String(text || '').trim(); if (v === (r[2] || '')) return;
          r[2] = v; paintChips(key); if (chips(key).length) editor.events.trigger('contentChanged'); updated();
        },
        uses: key => chips(key).length,
        /* The chips become plain text of the value, or of the name; the text keeps them for unremove, which puts the chips and
           the variable back where they were, as long as that text is unchanged. */
        remove(key) {
          const i = list().findIndex(([k]) => k === key); if (i < 0) return; const r = list()[i], text = valueOf(key) || r[1], used = [...chips(key)];
          if (used.length) editor.undo.saveStep();
          const nodes = used.map(c => { const t = document.createTextNode(text); c.replaceWith(t); return [t, c]; });
          list().splice(i, 1); removed.set(key, [r, i, nodes]);
          if (used.length) { editor.undo.saveStep(); editor.events.trigger('contentChanged'); }
          told(used.length ? `Removed ${r[1]}. Its ${used.length} ${used.length === 1 ? 'place in the text keeps' : 'places in the text keep'} ${valueOf(key) || r[2] ? 'the value' : 'the name'} as plain text.` : `Removed ${r[1]}.`);
          updated();
        },
        unremove(key) {
          const gone = removed.get(key); if (!gone || row(key)) return false; const [r, i, nodes] = gone;
          list().splice(Math.min(i, list().length), 0, r); removed.delete(key);
          const back = nodes.filter(([t]) => t.isConnected && t.data === ((r[2] || '').trim() || r[1]));
          if (back.length) { editor.undo.saveStep(); back.forEach(([t, c]) => t.replaceWith(c)); paintChips(key); editor.undo.saveStep(); editor.events.trigger('contentChanged'); }
          told(`${r[1]} is back${back.length ? `, in ${back.length} ${back.length === 1 ? 'place' : 'places'}` : ''}.`); updated(); return true;
        }
      };
      /* Undo can bring back the chips of a variable removed since, and the variable comes back with them. */
      const restore = () => {
        let back = 0; chips().forEach(c => { const k = c.dataset.field, gone = removed.get(k); if (gone && !row(k)) { const [r, i] = gone; list().splice(Math.min(i, list().length), 0, r); removed.delete(k); back++; told(`${r[1]} is back.`); } });
        paintChips(); if (back) updated();
      };
      const paintManage = (focusKey) => {
        manage.querySelector('.frx-var-rows').innerHTML = list().map(([k, n]) => `<div class="frx-var-row" data-k="${esc(k)}"><label><span class="frx-var-key">{{${esc(k)}}}</span><input type="text" value="${esc(n)}" aria-label="Name of {{${esc(k)}}}" maxlength="40" spellcheck="false"></label><button type="button" class="frx-var-remove" aria-label="Remove ${esc(n)}" title="Remove"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`).join('') || '<p class="frx-var-none">No variables yet. Add the first one.</p>';
        if (focusKey) { const i = manage.querySelector(`.frx-var-row[data-k="${window.CSS.escape(focusKey)}"] input`); if (i) { i.focus(); i.select(); } }
      };
      const openManage = key => {
        hideCard();
        if (typeof editor.opts.variablesManage === 'function') { editor.opts.variablesManage(editor, typeof key === 'string' ? key : null); return; }
        manage.classList.toggle('dark-theme', editor.opts.theme === 'dark'); manage.hidden = false; paintManage();
        (manage.querySelector('.frx-var-row input') || manage.querySelector('.frx-var-add')).focus();
      };
      const closeManage = () => { if (manage.hidden) return; manage.hidden = true; editor.events.focus(); editor.selection.restore(); };

      /* Copy keeps chips: as chips in HTML, as {{key}} in plain text. Cut does the same and removes the text. */
      const copy = e => {
        const sel = editor.selection.get(); if (!sel.rangeCount || sel.isCollapsed) return;
        const div = document.createElement('div'); div.appendChild(sel.getRangeAt(0).cloneContents()); if (!div.querySelector('.frx-merge')) return;
        const html = div.innerHTML; div.querySelectorAll('.frx-merge').forEach(c => c.replaceWith(`{{${c.dataset.field}}}`));
        e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', div.textContent); e.preventDefault();
        if (e.type === 'cut') { document.execCommand('delete'); editor.undo.saveStep(); }
      };
      /* Pasted chips go through Froala's cleanup as {{key}} text, which it keeps, and come out as chips of known variables. */
      const toTokens = html => typeof html === 'string' && /frx-merge|data-field/.test(html) ? html.replace(/<span[^>]*data-field="([^"]+)"[^>]*>[\s\S]*?<\/span>/g, '{{$1}}') : html;
      const toChips = html => typeof html === 'string' && html.includes('{{') ? html.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (m, k) => (name(k) !== undefined ? chip(k) : m)) : html;

      return {
        _init() {
          pick = document.createElement('div'); pick.className = 'frx-merge-pick'; pick.hidden = true; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', 'Insert a variable');
          pick.innerHTML = `<div class="frx-merge-list" role="listbox" tabindex="0" aria-label="Variables"></div>`;
          const box = pick.querySelector('.frx-merge-list');
          box.addEventListener('keydown', e => {
            const n = rows().length;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; paint(); }
            else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(at); }
            else if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'Tab') e.preventDefault();
          });
          pick.addEventListener('mousedown', e => { e.preventDefault(); const o = e.target.closest('[data-n]'); if (o) choose(+o.dataset.n); });
          pick.addEventListener('mousemove', e => { const o = e.target.closest('[data-n]'); if (o && +o.dataset.n !== at) { at = +o.dataset.n; paint(); } });
          card = document.createElement('div'); card.className = 'frx-merge-card'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Variable');
          card.addEventListener('mousedown', e => e.preventDefault());
          card.addEventListener('click', e => { if (e.target.closest('.frx-merge-card-open')) openManage(card.dataset.k); });
          const away = e => {
            if (pick && !pick.hidden && !pick.contains(e.target) && !(e.target.closest && e.target.closest('[data-cmd="mergeField"]'))) close(false);
            if (card && !card.hidden && !card.contains(e.target) && !(e.target.closest && e.target.closest('.frx-merge'))) hideCard();
          };
          document.addEventListener('mousedown', away, true);
          manage = document.createElement('div'); manage.className = 'frx-var-layer'; manage.hidden = true;
          manage.innerHTML = '<div class="frx-var-box" role="dialog" aria-modal="true" aria-labelledby="frx-var-title"><h2 id="frx-var-title">Variables</h2><p>Each variable fills in when the document is merged. Renaming one renames it everywhere in the text.</p><div class="frx-var-rows"></div><div class="frx-var-actions"><button type="button" class="frx-var-add">Add variable</button><button type="button" class="frx-var-done">Done</button></div></div>';
          manage.addEventListener('change', e => {
            const r = e.target.closest('.frx-var-row'); if (!r || !e.target.matches('input')) return;
            const k = api.rename(r.dataset.k, e.target.value);
            if (k !== r.dataset.k) { r.dataset.k = k; r.querySelector('.frx-var-key').textContent = `{{${k}}}`; e.target.setAttribute('aria-label', `Name of {{${k}}}`); }
          });
          manage.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.preventDefault(); closeManage(); return; }
            if (e.key === 'Enter' && e.target.matches('.frx-var-row input')) { e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true })); }
            if (e.key === 'Tab') { const f = [...manage.querySelectorAll('input, button')], i = f.indexOf(document.activeElement); if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
          });
          manage.addEventListener('click', e => {
            if (e.target === manage || e.target.closest('.frx-var-done')) closeManage();
            else if (e.target.closest('.frx-var-add')) paintManage(api.add('New variable'));
            else { const rm = e.target.closest('.frx-var-remove'); if (rm) { api.remove(rm.closest('.frx-var-row').dataset.k); paintManage(); (manage.querySelector('.frx-var-remove') || manage.querySelector('.frx-var-add')).focus(); } }
          });
          document.body.append(pick, card, manage);
          editor.events.on('paste.beforeCleanup', toTokens);
          editor.events.on('paste.afterCleanup', toChips);
          editor.events.$on(editor.$el, 'copy cut', e => copy(e.originalEvent || e));
          /* A click on a chip shows its card; a click elsewhere in the text, or a key, puts it away. */
          editor.events.on('click', e => { const c = e.target.closest && e.target.closest('.frx-merge[data-field]'); if (c) showCard(c); else hideCard(); });
          editor.events.on('keydown', hideCard);
          /* Chips follow their variable wherever they came from: a template, a paste, Undo, a document loaded whole. */
          ['initialized', 'html.set', 'paste.after', 'contentChanged'].forEach(ev => editor.events.on(ev, restore));
          /* Froala's undo by keys reports nothing, so the text is watched for chips of a removed variable coming back. */
          const back = new MutationObserver(ms => { if (removed.size && ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.frx-merge') || n.querySelector('.frx-merge'))))) restore(); });
          back.observe(editor.el, { childList: true, subtree: true });
          editor.events.on('destroy', () => back.disconnect());
          editor.events.on('commands.after', cmd => { if (cmd === 'undo' || cmd === 'redo') { restore(); updated(); } });
          /* {{ in the text opens the list where the caret is, the braces gone. */
          editor.events.on('keyup', e => {
            if (e.key !== '{') return;
            const sel = editor.selection.get(), r = sel.rangeCount && sel.getRangeAt(0), node = r && r.startContainer;
            if (!r || !r.collapsed || node.nodeType !== 3 || !node.data.slice(0, r.startOffset).endsWith('{{')) return;
            node.deleteData(r.startOffset - 2, 2); open(true);
          });
          editor.events.on('destroy', () => { pick.remove(); card.remove(); manage.remove(); document.removeEventListener('mousedown', away, true); });
        },
        open, insert, close, manage: openManage, hideCard,
        has(key) { return name(key) !== undefined; },
        ...api
      };
    };
    FroalaEditor.DefineIcon('mergeField', { NAME: 'merge', template: 'line', PATH: 'M8 4H6.5A1.5 1.5 0 0 0 5 5.5v4A2.5 2.5 0 0 1 2.5 12 2.5 2.5 0 0 1 5 14.5v4A1.5 1.5 0 0 0 6.5 20H8M16 4h1.5A1.5 1.5 0 0 1 19 5.5v4a2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0-2.5 2.5v4a1.5 1.5 0 0 1-1.5 1.5H16' });
    FroalaEditor.RegisterCommand('mergeField', {
      title: 'Insert variable', focus: true, undo: false, refreshAfterCallback: false,
      /* With a variable's key, as the menus pass, it goes straight in. */
      callback(cmd, key) { if (key && this.mergeFields.has(key)) this.mergeFields.insert(key); else this.mergeFields.open(); }
    });
  }
  define('mergeFields', mergeFields, `.frx-merge{padding:1px 7px;border-radius:6px;background:rgb(21 182 155/.13);color:#0B7F6B;font-weight:700;white-space:nowrap}
.frx-merge-empty::before{content:"{ ";opacity:.55}.frx-merge-empty::after{content:" }";opacity:.55}
/* A variable with no value yet shows its name, faint, in a dashed outline, as Google Docs shows an empty chip. */
.frx-merge-empty{background:none;outline:1px dashed currentColor;outline-offset:-1px;color:#5B6270;font-weight:600}
.frx-merge-card{position:absolute;z-index:9999;width:240px;padding:12px 14px;border-radius:10px;background:#fff;box-shadow:0 22px 48px -18px rgb(15 30 60/.35),0 0 0 1px #E3E7ED;color:#11161D;font:14px/1.35 Nunito,system-ui,sans-serif}
.frx-merge-card[hidden]{display:none}
.frx-merge-card-top{display:flex;justify-content:space-between;gap:12px}.frx-merge-card-top b{font-weight:800}.frx-merge-card-top span{color:#5B6270}
.frx-merge-card p{margin:4px 0 10px;overflow-wrap:anywhere}.frx-merge-card p.frx-merge-none{color:#5B6270}
.frx-merge-card-open{padding:0;border:0;background:none;font:700 14px/1.3 Nunito,system-ui,sans-serif;color:#0077C2;cursor:pointer}
.frx-merge-card-open:focus-visible{outline:2px solid #0098F7;outline-offset:2px}
.frx-merge-card.dark-theme{background:#23272F;color:#E6E9EF;box-shadow:0 22px 48px -18px rgb(0 0 0/.6),0 0 0 1px #323844}
.frx-merge-card.dark-theme :is(.frx-merge-card-top span, p.frx-merge-none){color:#A7AEBB}.frx-merge-card.dark-theme .frx-merge-card-open{color:#4DB8FF}
.frx-merge-pick{position:absolute;z-index:9999;width:260px;border-radius:10px;background:#fff;box-shadow:0 22px 48px -18px rgb(15 30 60/.35),0 0 0 1px #E3E7ED;color:#11161D;font:14px/1.35 Nunito,system-ui,sans-serif;overflow:hidden}
.frx-merge-pick[hidden],.frx-var-layer[hidden]{display:none}
.frx-merge-list{max-height:320px;overflow:auto;padding:6px;outline:0}
/* The list keeps the keyboard's focus; the highlighted row shows where it is. */
.frx-merge-list:focus-visible{box-shadow:none}
.frx-merge-opt{display:flex;align-items:baseline;justify-content:space-between;gap:12px;min-height:32px;padding:7px 10px;border-radius:6px;cursor:pointer}
.frx-merge-opt b{font-weight:600}.frx-merge-opt span{font:500 12px/1.3 ui-monospace,Menlo,monospace;color:#5B6270}
.frx-merge-opt.on{background:rgb(12 30 60/.07)}
.frx-merge-manage{margin-top:4px;border-top:1px solid #E3E7ED;border-radius:0 0 6px 6px;color:#0077C2}
.frx-var-layer{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:16px;background:rgb(7 9 13/.3)}
.frx-var-box{width:min(420px,100%);padding:20px 22px;border-radius:12px;background:#fff;box-shadow:0 24px 50px -18px rgb(12 30 60/.35);color:#11161D;font:14px/1.45 Nunito,system-ui,sans-serif}
.frx-var-box h2{margin:0 0 6px;font:800 17px/1.3 Nunito,system-ui,sans-serif}
.frx-var-box p{margin:0 0 14px;font-size:13.5px;color:#5B6270}
.frx-var-rows{display:grid;gap:8px;max-height:300px;overflow:auto;margin:-3px;padding:3px}
.frx-var-row{display:flex;align-items:center;gap:8px}
.frx-var-row label{flex:1;display:grid;gap:3px}
.frx-var-key{font:500 12px/1 ui-monospace,Menlo,monospace;color:#5B6270}
.frx-var-row input{height:34px;padding:0 10px;border:1px solid #D3DAE3;border-radius:6px;background:#fff;font:500 14px/1 Nunito,system-ui,sans-serif;color:inherit}
.frx-var-row input:focus-visible,.frx-var-box button:focus-visible{outline:2px solid #0098F7;outline-offset:1px}
.frx-var-remove{align-self:flex-end;display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:6px;background:none;color:#5B6270;cursor:pointer}
.frx-var-remove:hover{background:rgb(12 30 60/.07);color:#B42318}
.frx-var-remove svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.frx-var-actions{display:flex;justify-content:space-between;gap:8px;margin-top:16px}
.frx-var-add{padding:8px 12px;border:1px dashed #D3DAE3;border-radius:8px;background:none;font:700 14px/1 Nunito,system-ui,sans-serif;color:#0077C2;cursor:pointer}
.frx-var-done{padding:8px 16px;border:0;border-radius:8px;background:#0098F7;font:800 14px/1 Nunito,system-ui,sans-serif;color:#fff;cursor:pointer}
.frx-var-none{color:#5B6270}
@media (pointer:coarse),(max-width:640px){.frx-var-row input{font-size:16px}}
.frx-merge-pick.dark-theme,.frx-var-layer.dark-theme .frx-var-box{background:#23272F;color:#E6E9EF;box-shadow:0 22px 48px -18px rgb(0 0 0/.6),0 0 0 1px #323844}
.frx-merge-pick.dark-theme .frx-merge-opt span,.frx-var-layer.dark-theme :is(.frx-var-box p, .frx-var-key, .frx-var-none){color:#A7AEBB}
.frx-merge-pick.dark-theme .frx-merge-opt.on{background:rgb(255 255 255/.08)}
.frx-merge-pick.dark-theme .frx-merge-manage{border-color:#323844;color:#4DB8FF}
.frx-var-layer.dark-theme .frx-var-row input{border-color:#3A4150;background:#1B1F26}`);
