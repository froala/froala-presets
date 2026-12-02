  /* Show blocks. Outlines every block and names its tag, handy for checking pasted content. */
  function showBlocks(FroalaEditor) {
    FroalaEditor.DefineIcon('showBlocks', { NAME: 'blocks', template: 'line', PATH: 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z' });
    FroalaEditor.RegisterCommand('showBlocks', {
      title: 'Show blocks', focus: false, undo: false, refreshAfterCallback: true,
      callback() { this.el.classList.toggle('frx-show-blocks'); },
      refresh($btn) { $btn.toggleClass('fr-active', this.el.classList.contains('frx-show-blocks')); }
    });
  }
  define('showBlocks', showBlocks, `.frx-show-blocks>*:not(.fr-marker){outline:1px dashed rgb(0 152 247/.45);outline-offset:3px;position:relative}
.frx-show-blocks>*::before{position:absolute;top:-10px;left:-2px;padding:0 4px;border-radius:3px;background:#0098F7;color:#fff;font:700 10px/14px ui-monospace,monospace;pointer-events:none}
.frx-show-blocks>p::before{content:"P"}.frx-show-blocks>h1::before{content:"H1"}.frx-show-blocks>h2::before{content:"H2"}.frx-show-blocks>h3::before{content:"H3"}
.frx-show-blocks>ul::before{content:"UL"}.frx-show-blocks>ol::before{content:"OL"}.frx-show-blocks>blockquote::before{content:"QUOTE"}
.frx-show-blocks>table::before{content:"TABLE"}.frx-show-blocks>pre::before{content:"PRE"}.frx-show-blocks>div::before{content:"DIV"}.frx-show-blocks>hr::before{content:"HR"}`);
