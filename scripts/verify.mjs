// lightweight static site verifier (zero external dependencies)
// checks relative links, image paths, json-ld validity, and basic security hygiene

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlFiles = fs
  .readdirSync(root)
  .filter((name) => name.endsWith('.html'))
  .sort();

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

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');

  // validate every json-ld block parses cleanly and defines @context + @type
  const schemaMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const match of schemaMatches) {
    try {
      const parsed = JSON.parse(match[1]);
      if (!parsed['@context'] || !parsed['@type']) {
        errors.push(`${file}: json-ld missing @context or @type`);
      }
      checkedSchemas++;
    } catch (err) {
      errors.push(`${file}: invalid json-ld (${err instanceof Error ? err.message : String(err)})`);
    }
  }

  // enforce relative paths on local assets and links so both subpath and custom domain work
  const refMatches = [...html.matchAll(/(?:src|href)="([^"]+)"/g)];
  for (const match of refMatches) {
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

    if (val.startsWith('/')) {
      errors.push(`${file}: avoid leading-slash path "${val}" (use relative "./..." for subpath safety)`);
      continue;
    }

    const clean = val.split('#')[0].split('?')[0];
    const resolved = path.resolve(root, clean);
    checkedRefs++;
    if (!fs.existsSync(resolved)) {
      errors.push(`${file}: broken local reference -> ${val}`);
    }
  }

  // enforce zero inline styles or inline js handlers so strict csp (style-src 'self'; script-src 'self') holds
  if (/\sstyle="/i.test(html)) {
    errors.push(`${file}: inline style attribute violates strict csp (use css classes instead)`);
  }
  if (/\son[a-z]+="/i.test(html)) {
    errors.push(`${file}: inline event handler violates strict csp (bind listeners in js/app.js)`);
  }

  // ensure target="_blank" links always include noopener noreferrer
  const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];
  for (const match of blankLinks) {
    const tag = match[0];
    if (!tag.includes('noopener') || !tag.includes('noreferrer')) {
      errors.push(`${file}: external link missing rel="noopener noreferrer" -> ${tag}`);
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
