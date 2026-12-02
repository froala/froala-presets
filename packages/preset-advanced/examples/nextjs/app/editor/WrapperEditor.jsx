'use client';
import { useMemo, useState } from 'react';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import FroalaEditorModule from 'react-froala-wysiwyg';
import { register, options } from '@froala/preset-advanced';

// a CommonJS package, which some bundlers hand over as a whole module
const FroalaEditorComponent = FroalaEditorModule.default ?? FroalaEditorModule;
register(FroalaEditor);

export default function WrapperEditor({ view = 'advanced' }) {
  const config = useMemo(() => options({ view, key: process.env.NEXT_PUBLIC_FROALA_KEY }), [view]);
  const [model, setModel] = useState('<p>Start writing</p>');
  return <FroalaEditorComponent tag="textarea" config={config} model={model} onModelChange={setModel} />;
}
