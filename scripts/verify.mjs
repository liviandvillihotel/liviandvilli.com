// lightweight static site verifier (zero external dependencies)
// checks relative links, folder-based clean urls, image paths, json-ld validity, and basic security hygiene

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const skipDirs = new Set(['node_modules', '.git', '.github', '_site']);

/** recursively gathers all html files inside the repository */
function collectHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        collectHtmlFiles(path.join(dir, entry.name), out);
      }
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const htmlFiles = collectHtmlFiles(root).sort();

const errors = [];
let checkedRefs = 0;
let checkedSchemas = 0;

// verify required root files exist for github pages and crawlability
for (const required of ['CNAME', 'robots.txt']) {
  if (!fs.existsSync(path.join(root, required))) {
    errors.push(`missing required root file: ${required}`);
  }
}

const cnamePath = path.join(root, 'CNAME');
if (fs.existsSync(cnamePath)) {
  const cname = fs.readFileSync(cnamePath, 'utf8').trim();
  if (cname !== 'liviandvilli.com') {
    errors.push(`CNAME must be liviandvilli.com, found: ${cname}`);
  }
}

for (const filePath of htmlFiles) {
  const relFile = path.relative(root, filePath).replace(/\\/g, '/');
  const isNotFoundPage = relFile === '404.html';
  const html = fs.readFileSync(filePath, 'utf8');

  // validate every json-ld block parses cleanly and defines @context + @type
  const schemaMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const match of schemaMatches) {
    try {
      const parsed = JSON.parse(match[1]);
      if (!parsed['@context'] || !parsed['@type']) {
        errors.push(`${relFile}: json-ld missing @context or @type`);
      }
      checkedSchemas++;
    } catch (err) {
      errors.push(`${relFile}: invalid json-ld (${err instanceof Error ? err.message : String(err)})`);
    }
  }

  // enforce relative paths on local assets and links (allow root-relative "/" only in root 404.html)
  const refMatches = [...html.matchAll(/(?:src|href|data-full-src)="([^"]+)"/g)];
  for (const match of refMatches) {
    const attrTag = match[0];
    const val = match[1];
    if (
      val.startsWith('http://') ||
      val.startsWith('https://') ||
      val.startsWith('mailto:') ||
      val.startsWith('tel:') ||
      val.startsWith('#') ||
      val === ''
    ) {
      continue;
    }

    // prevent .html page links from creeping back in
    if (attrTag.startsWith('href=') && /\.html(?:[?#]|$)/i.test(val)) {
      errors.push(`${relFile}: local href must use clean folder url without .html -> ${val}`);
      continue;
    }

    const clean = val.split('#')[0].split('?')[0];
    let resolved;
    if (val.startsWith('/')) {
      if (!isNotFoundPage) {
        errors.push(`${relFile}: avoid leading-slash path "${val}" (use relative "./" or "../")`);
        continue;
      }
      resolved = path.resolve(root, clean.replace(/^\/+/, ''));
    } else {
      resolved = path.resolve(path.dirname(filePath), clean);
    }

    checkedRefs++;
    if (!fs.existsSync(resolved)) {
      errors.push(`${relFile}: broken local reference -> ${val}`);
      continue;
    }
    if (fs.statSync(resolved).isDirectory() && !fs.existsSync(path.join(resolved, 'index.html'))) {
      errors.push(`${relFile}: directory reference missing index.html -> ${val}`);
    }
  }

  // enforce zero inline styles or inline js handlers so strict csp (style-src 'self'; script-src 'self') holds
  if (/\sstyle="/i.test(html)) {
    errors.push(`${relFile}: inline style attribute violates strict csp (use css classes instead)`);
  }
  if (/\son[a-z]+="/i.test(html)) {
    errors.push(`${relFile}: inline event handler violates strict csp (bind listeners in js/app.js)`);
  }

  // ensure target="_blank" links always include noopener noreferrer
  const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];
  for (const match of blankLinks) {
    const tag = match[0];
    if (!tag.includes('noopener') || !tag.includes('noreferrer')) {
      errors.push(`${relFile}: external link missing rel="noopener noreferrer" -> ${tag}`);
    }
  }
}

console.log(`verified ${htmlFiles.length} html file(s), ${checkedRefs} local ref(s), ${checkedSchemas} json-ld block(s)`);

if (errors.length > 0) {
  console.error('verification failed:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('all checks passed');
