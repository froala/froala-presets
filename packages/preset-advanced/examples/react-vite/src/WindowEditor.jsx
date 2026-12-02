// The whole window (menus, toolbar, rail, pages, panels): mount when the element is there, destroy when it goes.
// StrictMode mounts, destroys and mounts again in development, and the window comes back whole.
import { useEffect, useRef } from 'react';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { mount } from '@froala/preset-advanced';

export default function WindowEditor({ view = 'advanced' }) {
  const el = useRef(null);
  useEffect(() => {
    const app = mount(el.current, { FroalaEditor, key: import.meta.env.VITE_FROALA_KEY, view });
    app.on('built', ed => console.log(`${ed.html.get().length} characters of HTML`));
    return () => app.destroy();
  }, [view]);
  return <div ref={el} />;
}
