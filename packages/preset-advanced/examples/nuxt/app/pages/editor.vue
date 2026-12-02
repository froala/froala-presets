<!-- Froala needs the browser: ClientOnly keeps both editors out of the server render, and the Lazy prefix keeps their code,
     and Froala's, out of the server bundle. The package itself is safe to import on the server. -->
<template>
  <ClientOnly>
    <LazyWrapperEditor />
    <LazyWindowEditor />
  </ClientOnly>
</template>
