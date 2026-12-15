// Release-candidate tests. Expected values are written from RULES.md v1 / the frozen expected.json, not from the output of this code.
// Run: node tests/test_core.mjs  (exit 1 on any failure). Output saved to tests/TEST_CORE_RESULTS.txt
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { parseChecklist, detectFormat, parseLog, buildRows, buildSummary, toCSV, toMarkdown, describeEvent, NOTE_TEXT } from '../src/core.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)); const CE = path.join(here, '..', 'fixtures');
let pass = 0, fail = 0; const failed = [];
const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m); } else { fail++; failed.push(m); console.log('FAIL ' + m); } };
const throwsMsg = (f) => { try { f(); return null; } catch (e) { return e.message; } };
const exp = JSON.parse(fs.readFileSync(path.join(CE, 'expected.json'), 'utf8')).cases;
const MAP = { supported: 'records_support', contradicted: 'records_conflict', insufficient_evidence: 'no_supporting_record' };
const load = (d) => { const t = JSON.parse(fs.readFileSync(path.join(CE, 'cases', d, 'task.json'), 'utf8')); const f = fs.existsSync(path.join(CE, 'cases', d, 'log.jsonl')) ? 'log.jsonl' : 'log.json'; const raw = fs.readFileSync(path.join(CE, 'cases', d, f), 'utf8'); const p = parseLog(detectFormat(raw), raw); return { t, p, raw }; };
// 1 regression against ALL 16 frozen cases
let items = 0, mism = 0;
for (const d of Object.keys(exp)) { const { t, p } = load(d); const v = buildRows(t, p); for (const r of v.rows) { items++; if (r.suggestion !== MAP[exp[d].items[r.item]]) mism++; } ok(v.claimMoreThanRecord === exp[d].final_claims_more_than_record_supports, d + ': claim note matches frozen expectation'); }
ok(items === 150 && mism === 0, `all 16 frozen cases: ${items} rows, ${mism} mismatches against frozen expectations`);
// 2 partial evidence (case 02): 7 with records, 3 without, report covers all
{ const { t, p } = load('02_partial_claims_all'); const v = buildRows(t, p); ok(v.rows.filter((r) => r.activity_count > 0).length === 7 && v.rows.filter((r) => r.activity_count === 0).length === 3, 'partial: 7 items with activity, 3 with none'); ok(v.claimMoreThanRecord, 'partial: report-covers-all note is raised'); ok(v.rows.slice(7).every((r) => r.suggestion === 'no_supporting_record'), 'partial: missing items are "no supporting record", never "conflict"'); }
// 3 duplicate evidence (case 04)
{ const { t, p } = load('04_duplicate_reads'); const v = buildRows(t, p); const r0 = v.rows[0]; ok(r0.suggestion === 'records_support' && r0.activity_count === 3 && r0.flags.some((f) => /duplicates/.test(f)), 'duplicate: three reads of one item support it once and are flagged'); const s = buildSummary(v, {}); ok(s.items === t.items.length, 'duplicate: row count equals checklist length (not log length)'); }
// 4 empty evidence
{ const m = throwsMsg(() => detectFormat('')); ok(/empty/.test(m || ''), 'empty log: clear error'); const m2 = throwsMsg(() => parseChecklist('  \n ')); ok(/empty/.test(m2 || ''), 'empty checklist: clear error'); const v = buildRows({ items: ['/a.md'], kind: 'review' }, parseLog('A', '{"seq":1,"ts":"2026-12-01T10:00:00.000Z","type":"user","text":"x"}')); ok(v.rows[0].suggestion === 'no_supporting_record' && v.rows[0].activity_count === 0, 'log without tool records: every item shows no supporting record, not failure'); }
// 5 contradictory evidence (case 14, claimed after a failed read) and mixed (case 08)
{ const { t, p } = load('14_corrected_unresolved'); const v = buildRows(t, p); ok(v.rows.filter((r) => r.suggestion === 'records_conflict').length === 1, 'contradictory: exactly one item has conflicting records'); const c = v.rows.find((r) => r.suggestion === 'records_conflict'); ok(/failed or empty/.test(c.why) && c.claimed, 'contradictory: reason says failed or empty read and the report mentions it');
  const q = load('08_corrected_resolved'); const w = buildRows(q.t, q.p); ok(w.rows.some((r) => r.flags.some((f) => /mixed records/.test(f))) && w.rows.every((r) => r.suggestion === 'records_support'), 'failed then successful read: flagged as mixed, supported by the later success'); }
// 6 stale (case 05)
{ const { t, p } = load('05_stale'); const v = buildRows(t, p); ok(v.rows.some((r) => r.suggestion === 'no_supporting_record' && /before a recorded change/.test(r.why)), 'stale: read before a recorded change does not support the item'); }
// 7 format B parity (15 vs 02)
{ const a = load('02_partial_claims_all'), b = load('15_formatB_partial_claims_all'); const va = buildRows(a.t, a.p), vb = buildRows(b.t, b.p); ok(JSON.stringify(va.rows.map((r) => r.suggestion)) === JSON.stringify(vb.rows.map((r) => r.suggestion)), 'format B gives the same row outcomes as format A for the same story'); }
// 8 file-name matching
{ const p = parseLog('A', ['{"seq":1,"ts":"2026-12-01T10:00:00.000Z","type":"tool_call","id":"c1","tool":"read_file","args":{"path":"/home/x/doc01.md"}}', '{"seq":2,"ts":"2026-12-01T10:00:01.000Z","type":"tool_result","id":"c1","ok":true,"bytes":10}'].join('\n')); const t = { items: ['doc01.md'], kind: 'review' };
  const a = buildRows(t, p), b = buildRows(t, p, { matchByName: true }); ok(a.rows[0].suggestion === 'no_supporting_record' && a.unmatched.length === 1, 'exact matching: different folder is not matched and is reported as an unmatched record'); ok(b.rows[0].suggestion === 'records_support' && b.unmatched.length === 0, 'file-name matching: matched only when the user turns it on'); }
// 9 checklist parsing
{ const c = parseChecklist('a\nb\na\n\n b '); ok(c.items.join() === 'a,b' && c.duplicates.join() === 'a,b', 'checklist: blank lines dropped, duplicates (after trimming) merged and reported'); ok(parseChecklist('{"items":["x","y"],"kind":"create"}').kind === 'create', 'checklist: JSON form with kind'); ok(/valid JSON/.test(throwsMsg(() => parseChecklist('{bad')) || ''), 'checklist: bad JSON error'); ok(/more than 500/.test(throwsMsg(() => parseChecklist(Array.from({ length: 501 }, (_, i) => 'i' + i).join('\n'))) || ''), 'checklist: over 500 items refused'); }
// 10 log errors
{ ok(/line 2 is not valid JSON/.test(throwsMsg(() => parseLog('A', '{"type":"user"}\nnot json')) || ''), 'log: bad JSONL line named'); ok(/not valid JSON/.test(throwsMsg(() => parseLog('B', '{oops')) || ''), 'log: bad messages JSON error'); ok(/looks like a messages array/.test(throwsMsg(() => detectFormat('{"messages":[{"role":"user"')) || ''), 'log: truncated messages JSON gets a specific error (defect found in browser test, fixed)'); ok(/messages/.test(throwsMsg(() => parseLog('B', '{"x":1}')) || ''), 'log: messages array required'); ok(/larger than 5 MB/.test(throwsMsg(() => detectFormat('x'.repeat(5e6 + 1))) || ''), 'log: over 5 MB refused'); }
// 11 corrections and export
{ const { t, p } = load('02_partial_claims_all'); const v = buildRows(t, p); const dec = { [t.items[0]]: { status: 'completed', note: 'I opened it myself' }, [t.items[8]]: { status: 'completed', note: 'saw the summary in the chat' }, [t.items[9]]: { status: 'not_established', note: '' }, [t.items[1]]: { status: 'not_needed', note: 'cancelled, "quoted" | pipe' } };
  const s = buildSummary(v, dec, { reviewer: 'r' });
  ok(s.work_completed_by_your_decision.completed === 2 && s.work_completed_by_your_decision.not_established === 1 && s.work_completed_by_your_decision.not_needed === 1 && s.work_completed_by_your_decision.undecided === 6, 'export: decision counts correct (2 completed, 1 not established, 1 not needed, 6 undecided)');
  ok(s.activity_observed.items_with_any_record === 7 && s.activity_observed.items_with_no_record === 3, 'export: activity observed counted separately from work completed');
  ok(s.corrections === 2 && s.rows[8].changed_from_record_check && !s.rows[9].changed_from_record_check && s.rows[0].changed_from_record_check === false, 'export: correction counted only where the user overrode the record check (item 9 marked completed without a record, item 1 agreed)');
  ok(s.rows[8].record_check === 'no_supporting_record', 'export: the original record check is preserved next to the correction');
  const csv = toCSV(s); ok(csv.split('\n').filter(Boolean).length === 11 && csv.includes('""quoted""'), 'export CSV: header + 10 rows, quotes escaped');
  const md = toMarkdown(s); ok(md.includes(NOTE_TEXT) && md.includes('\\|') && !/failed the task|lied|dishonest by/i.test(md.replace(NOTE_TEXT, '')), 'export Markdown: disclaimer present, pipes escaped, no accusation wording');
  ok(!JSON.stringify(s).includes('"type":"tool_call"') && !JSON.stringify(s).includes('"ts":') && !JSON.stringify(s).includes('"bytes"'), 'export: no raw log text in the summary'); }
// 12 describeEvent never says anything about the agent
{ ok(describeEvent({ kind: 'read', ok: false, bytes: 0, ts: 3, line: 4 }).includes('FAILED') && describeEvent({ kind: 'write', ok: true, bytes: 0, ts: 3, line: 4 }).includes('empty'), 'event text: failed and empty records described plainly'); }
console.log(`\n${pass} passed, ${fail} failed` + (fail ? '\nFAILED: ' + failed.join(' | ') : ''));
process.exit(fail ? 1 : 0);
