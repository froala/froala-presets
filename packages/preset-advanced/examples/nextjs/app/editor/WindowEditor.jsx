'use client';
import { useEffect, useRef } from 'react';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { mount } from '@froala/preset-advanced';

export default function WindowEditor({ view = 'advanced' }) {
  const el = useRef(null);
  useEffect(() => {
    // stickyUnder: the site's fixed header, if it has one, so the window's bars stay under it
    const app = mount(el.current, { FroalaEditor, key: process.env.NEXT_PUBLIC_FROALA_KEY, view, stickyUnder: document.querySelector('header') });
    return () => app.destroy();
  }, [view]);
  return <div ref={el} />;
}
