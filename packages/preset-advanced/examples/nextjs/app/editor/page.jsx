'use client';
// Froala needs the browser, so both editors load on the client only (ssr: false, allowed in a client component).
// The package itself is safe to import on the server: it runs nothing until register or mount.
import dynamic from 'next/dynamic';

const WrapperEditor = dynamic(() => import('./WrapperEditor'), { ssr: false });
const WindowEditor = dynamic(() => import('./WindowEditor'), { ssr: false });

export default function EditorPage() {
  return (
    <main>
      <WrapperEditor />
      <WindowEditor />
    </main>
  );
}
