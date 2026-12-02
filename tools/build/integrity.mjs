#!/usr/bin/env node
/* Refreshes shared/integrity.json: the sha384 checksum (Subresource Integrity) of every file a preset's loader can take from a
   CDN (shared/runtime/loader.js), for every preset package in packages/, so a browser refuses a file whose bytes are not the
   ones pinned. Each package's build takes only its own preset's share.

     npm run integrity        at the repository root (Node 18 or later: it uses fetch)

   Run it after the Froala version changes in shared/versions.json, after a preset names another Froala plugin, after the
   loader names another library file, or after adding a preset: npm run build stops while an address it needs has no checksum.

   Each file is hashed as the CDN serves it, and each hash rests on a second source: a jsDelivr file must equal the file in its
   npm package as published (registry.npmjs.org), so it is not one jsDelivr minified itself, and a cdnjs file must match the
   checksum cdnjs publishes (api.cdnjs.com). */
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { REPO, INTEGRITY, needed, manifest, presetPackages, froalaVersion } from './build.mjs';

const NOTE = 'The sha384 checksum (Subresource Integrity) of every file a preset\'s loader can take from a CDN '
  + '(shared/runtime/loader.js), by its address, for every preset package. Written by npm run integrity (tools/build/integrity.mjs), '
  + 'never by hand; each package\'s npm run build fills its preset\'s share into the loader and stops when an address has none.';
const HEADERS = { 'User-Agent': 'froala-presets integrity' };

const sri = (data, algo = 'sha384') => `${algo}-` + createHash(algo).update(data).digest('base64');

async function fetchBytes(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/* The files of an npm package as published, from the registry's tarball (a gzipped ustar archive), by path inside it. */
const tarballs = new Map();
async function npmFiles(pkg, version) {
  const key = `${pkg}@${version}`;
  if (!tarballs.has(key)) {
    const meta = JSON.parse((await fetchBytes(`https://registry.npmjs.org/${pkg}/${version}`)).toString('utf8'));
    const tar = gunzipSync(await fetchBytes(meta.dist.tarball));
    const files = new Map();
    let longName = null;
    for (let at = 0; at + 512 <= tar.length;) {
      const header = tar.subarray(at, at + 512);
      if (header.every(b => b === 0)) break;
      const str = (from, len) => header.subarray(from, from + len).toString('utf8').replace(/\0.*$/s, '');
      const size = parseInt(str(124, 12).trim() || '0', 8), type = str(156, 1);
      const prefix = str(345, 155), body = tar.subarray(at + 512, at + 512 + size);
      let name = longName || (prefix ? `${prefix}/${str(0, 100)}` : str(0, 100));
      longName = null;
      if (type === 'L') longName = body.toString('utf8').replace(/\0.*$/s, '');
      else if (type === '0' || type === '') files.set(name.split('/').slice(1).join('/'), Buffer.from(body));
      at += 512 + Math.ceil(size / 512) * 512;
    }
    tarballs.set(key, files);
  }
  return tarballs.get(key);
}

/* Checks a downloaded file against a second source and says which. */
async function secondSource(url, data) {
  let m = /^https:\/\/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/.exec(url);
  if (m) {
    const [, pkg, version, path] = m;
    const published = (await npmFiles(pkg, version)).get(path);
    if (!published) throw new Error(`${url} is not in ${pkg}@${version} as published, so jsDelivr made it and may change it`);
    if (!published.equals(data)) throw new Error(`${url} differs from ${pkg}@${version} on npm`);
    return 'npm registry';
  }
  m = /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/([^/]+)\/([^/]+)\/(.+)$/.exec(url);
  if (!m) throw new Error(`${url}: no second source for this host`);
  const [, name, version, path] = m;
  const listed = JSON.parse((await fetchBytes(`https://api.cdnjs.com/libraries/${name}/${version}?fields=sri`)).toString('utf8')).sri[path];
  if (!listed) throw new Error(`${url}: cdnjs publishes no checksum for it`);
  /* cdnjs publishes sha512; the table keeps sha384, the same file's. */
  if (listed !== sri(data, listed.split('-')[0])) throw new Error(`${url}: cdnjs publishes ${listed}, the download does not match it`);
  return 'cdnjs api';
}

async function main() {
  if (typeof fetch !== 'function') throw new Error('npm run integrity needs Node 18 or later (fetch).');
  const files = {};
  const urls = [...new Set(presetPackages().flatMap(pkg => needed(manifest(pkg))))];
  for (const url of urls) {
    const data = await fetchBytes(url);
    files[url] = sri(data);
    console.log(`${files[url].slice(0, 20)}…  ${(await secondSource(url, data)).padEnd(14)}  ${url}`);
  }
  const sorted = Object.fromEntries(Object.keys(files).sort().map(k => [k, files[k]]));
  writeFileSync(INTEGRITY, JSON.stringify({ note: NOTE, froala: froalaVersion(), files: sorted }, null, 2) + '\n', 'utf8');
  console.log(`${relative(REPO, INTEGRITY)}, ${Object.keys(files).length} files`);
}

main().catch(e => { console.error(e.message || e); process.exit(1); });
