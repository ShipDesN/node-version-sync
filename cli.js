#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

function read(p) { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; } }

function collect(dir) {
  const found = [];
  for (const f of ['.nvmrc', '.node-version']) {
    const t = read(path.join(dir, f));
    if (t !== null) found.push({ src: f, val: t.trim().replace(/^v/, '') });
  }
  const pj = read(path.join(dir, 'package.json'));
  if (pj !== null) {
    try {
      const e = JSON.parse(pj).engines;
      if (e && e.node) found.push({ src: 'package.json engines.node', val: String(e.node).trim() });
    } catch (e) { /* ignore invalid json */ }
  }
  const wfDir = path.join(dir, '.github', 'workflows');
  let files = [];
  try { files = fs.readdirSync(wfDir).filter(f => /\.ya?ml$/.test(f)); } catch (e) { /* none */ }
  for (const f of files) {
    const t = read(path.join(wfDir, f)) || '';
    const re = /node-version:\s*['"]?([^'"\s#\[]+)['"]?/g;
    let m;
    while ((m = re.exec(t))) found.push({ src: '.github/workflows/' + f, val: m[1].replace(/^v/, '') });
  }
  return found;
}

// Major number if determinable ("20", "20.11.1", ">=20", "^20.1"); null for "lts/*" etc.
function major(v) {
  const m = /^[\^~>=\s]*(\d+)/.exec(v);
  return m ? m[1] : null;
}

function check(dir) {
  const found = collect(dir);
  const majors = new Set(found.map(x => major(x.val)).filter(x => x !== null));
  return { found, ok: majors.size <= 1, majors: [...majors] };
}

module.exports = { collect, major, check };

if (require.main === module) {
  if (process.argv.includes('-h') || process.argv.includes('--help')) {
    console.log('Usage: node-version-sync [dir]\nCompares the Node major version in .nvmrc, .node-version, package.json engines.node and GitHub workflow node-version. Exits 1 on mismatch.');
    process.exit(0);
  }
  const dir = process.argv[2] || process.cwd();
  const r = check(dir);
  if (!r.found.length) { console.log('No Node version declarations found.'); process.exit(0); }
  for (const x of r.found) console.log(x.src + ': ' + x.val);
  if (r.ok) console.log('OK: Node major versions agree.');
  else { console.error('MISMATCH: majors found: ' + r.majors.join(', ')); process.exit(1); }
}
