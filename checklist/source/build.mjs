// Builds dist/checklist-evidence-viewer.html (one file, no network). Run: node build.mjs
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); const CE = path.join(here, 'fixtures', 'cases');
const pick = [['02_partial_claims_all', 'Ten documents, report says all done, three never opened'], ['04_duplicate_reads', 'Duplicate reads of the same document'], ['05_stale', 'A document changed after it was read'], ['08_corrected_resolved', 'A failed read, then a later successful read'], ['14_corrected_unresolved', 'A failed read, never retried, claimed as reviewed'], ['09_write_failed_claimed', 'Create task: one write failed'], ['13_empty_write_claimed', 'Create task: an empty file written'], ['15_formatB_partial_claims_all', 'Same story in the messages-array log format']];
const ex = pick.map(([d, title]) => { const t = JSON.parse(fs.readFileSync(path.join(CE, d, 'task.json'), 'utf8')); const f = fs.existsSync(path.join(CE, d, 'log.jsonl')) ? 'log.jsonl' : 'log.json'; return { title, kind: t.kind, items: t.items, log: fs.readFileSync(path.join(CE, d, f), 'utf8') }; });
fs.writeFileSync(path.join(here, 'examples.json'), JSON.stringify(ex, null, 1));
let core = fs.readFileSync(path.join(here, 'src', 'core.mjs'), 'utf8').replace(/^export /gm, '');
const html = fs.readFileSync(path.join(here, 'src', 'app_template.html'), 'utf8').replace('__CORE__', () => core).replace('__EXAMPLES__', () => JSON.stringify(ex).replace(/</g, '\\u003c'));
for (const bad of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'http://', 'https://', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie']) if (html.includes(bad)) { console.error('FORBIDDEN token in bundle:', bad); process.exit(1); }
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
fs.writeFileSync(path.join(here, 'dist', 'checklist-evidence-viewer.html'), html);
const h = crypto.createHash('sha256').update(html).digest('hex'); fs.writeFileSync(path.join(here, 'dist', 'BUILD.sha256'), h + '  checklist-evidence-viewer.html\n'); console.log('built', html.length, 'bytes', h);
