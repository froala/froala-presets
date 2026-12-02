// Next.js (App Router): Froala's CSS and the preset's, once for the app.
import 'froala-editor/css/froala_editor.pkgd.min.css';
import '@froala/preset-advanced/styles.css';

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
