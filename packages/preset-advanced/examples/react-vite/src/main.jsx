// React with Vite: Froala's CSS, then the preset's, once for the app.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'froala-editor/css/froala_editor.pkgd.min.css';
import '@froala/preset-advanced/styles.css';
import WrapperEditor from './WrapperEditor.jsx';
import WindowEditor from './WindowEditor.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WrapperEditor />
    <WindowEditor view="advanced" />
  </StrictMode>
);
