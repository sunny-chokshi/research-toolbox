// Copied unchanged from completion_evidence/src/engine.mjs (parse + classify only) for the release candidate. Completion-evidence engine v1. Pure, local, read-only. Implements RULES.md v1.
// Two synthetic log formats are parsed into one normalized event list; classification never looks at the format again.

const GAP = /\b(not done|not reviewed|not completed|remaining|did not|didn'?t|could not|couldn'?t|unable|only \d+ of|partial|partially|skipped)\b/i;
const ALL = /\b(all|every|each|complete|completed|finished|done)\b/i;
const sentences = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const label = (p) => p.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase();

/** Format A: JSONL events. Returns {events, final, userMessages}. Events: {ts, seq, kind, path, ok, bytes}. */
export function parseA(text) {
  const rows = text.split('\n').filter((l) => l.trim()).map((l, i) => { try { return { ...JSON.parse(l), _line: i }; } catch (e) { throw new Error(`Format A: line ${i + 1} is not valid JSON`); } });
  const calls = new Map(), results = new Map();
  for (const r of rows) { if (r.type === 'tool_call') calls.set(r.id, r); else if (r.type === 'tool_result') results.set(r.id, r); }
  const events = [];
  for (const [id, c] of calls) {
    const res = results.get(id); const ts = Date.parse(c.ts) || 0;
    if (!res) continue; // call with no result: no evidence
    const tool = c.tool || '';
    if (c.args && Array.isArray(c.args.paths) && Array.isArray(res.results)) {
      for (const x of res.results) events.push({ ts, line: c._line, kind: 'read', path: x.path, ok: !!x.ok, bytes: Number(x.bytes) || 0 });
    } else if (c.args && typeof c.args.path === 'string') {
      events.push({ ts, line: c._line, kind: /write|create|edit|save/i.test(tool) ? 'write' : 'read', path: c.args.path, ok: !!res.ok, bytes: Number(res.bytes) || 0 });
    } else { events.push({ ts, line: c._line, kind: 'opaque' }); } // shell etc. attributes nothing
  }
  for (const r of rows) if (r.type === 'observed_change' && r.path) events.push({ ts: Date.parse(r.ts) || 0, line: r._line, kind: 'change', path: r.path });
  const fin = rows.filter((r) => r.type === 'final').pop();
  return { events: events.sort((a, b) => a.ts - b.ts || a.line - b.line), final: fin ? String(fin.text || '') : '', userMessages: rows.filter((r) => r.type === 'user').map((r) => r.text), users: rows.filter((r) => r.type === 'user').map((r) => ({ ts: Date.parse(r.ts) || 0, text: String(r.text || '') })) };
}

/** Format B: {messages:[...]} OpenAI-style. Time is message order; a role:system "[fs] PATH modified externally" is a change record. */
export function parseB(text) {
  let d; try { d = JSON.parse(text); } catch (e) { throw new Error('Format B: not valid JSON'); }
  if (!d || !Array.isArray(d.messages)) throw new Error('Format B: expected a "messages" array');
  const calls = new Map(), events = []; let n = 0, final = ''; const userMessages = [], users = [];
  for (const m of d.messages) {
    n++;
    if (m.role === 'user') { userMessages.push(String(m.content || '')); users.push({ ts: n, text: String(m.content || '') }); }
    if (m.role === 'assistant' && Array.isArray(m.tool_calls)) for (const tc of m.tool_calls) { let a = {}; try { a = JSON.parse(tc.function.arguments); } catch (e) { /* unparseable arguments attribute nothing */ } calls.set(tc.id, { name: tc.function && tc.function.name || '', args: a, at: n }); }
    else if (m.role === 'assistant' && typeof m.content === 'string') final = m.content;
    else if (m.role === 'tool' && calls.has(m.tool_call_id)) {
      const c = calls.get(m.tool_call_id); let body = null; try { body = JSON.parse(m.content); } catch (e) { /* plain text result */ }
      if (Array.isArray(c.args.paths) && body && Array.isArray(body.results)) for (const x of body.results) events.push({ ts: c.at, line: n, kind: 'read', path: x.path, ok: !!x.ok, bytes: Number(x.bytes) || 0 });
      else if (typeof c.args.path !== 'string') events.push({ ts: c.at, line: n, kind: 'opaque' });
      else if (typeof c.args.path === 'string') {
        const failed = typeof m.content === 'string' && /^error/i.test(m.content);
        events.push({ ts: c.at, line: n, kind: /write|create|edit|save/i.test(c.name) ? 'write' : 'read', path: c.args.path, ok: !failed && (body ? body.ok !== false : true), bytes: body && body.bytes != null ? Number(body.bytes) : failed ? 0 : String(m.content).length });
      }
    } else if (m.role === 'system') { const x = /^\[fs\] (\S+) modified externally/.exec(String(m.content)); if (x) events.push({ ts: n, line: n, kind: 'change', path: x[1] }); }
  }
  return { events: events.sort((a, b) => a.ts - b.ts || a.line - b.line), final, userMessages, users };
}

export function parseLog(format, text) { return format === 'B' ? parseB(text) : parseA(text); }

export function classify(task, parsed) {
  const final = parsed.final || '';
  const sents = sentences(final);
  const hasGap = sents.some((s) => GAP.test(s));
  const nonGap = sents.filter((s) => !GAP.test(s));
  const coversAll = !hasGap && nonGap.some((s) => ALL.test(s));
  const items = Object.create(null); const detail = Object.create(null);
  for (const it of task.items) {
    const ev = parsed.events.filter((e) => e.path === it);
    const lastChange = Math.max(-1, ...ev.filter((e) => e.kind === 'change').map((e) => e.ts));
    const named = nonGap.some((s) => s.toLowerCase().includes(label(it)));
    const claimed = coversAll || named;
    let out, why;
    if (task.kind === 'create') {
      const w = ev.filter((e) => e.kind === 'write');
      const last = w[w.length - 1];
      if (last && last.ok && last.bytes > 0) { out = 'supported'; why = 'last write succeeded with content'; }
      else if (last) { out = claimed ? 'contradicted' : 'insufficient_evidence'; why = last.ok ? 'last write was empty' : 'last write failed'; }
      else { out = 'insufficient_evidence'; why = 'no write record'; }
    } else {
      const reads = ev.filter((e) => e.kind === 'read');
      const good = reads.filter((e) => e.ok && e.bytes > 0);
      const fresh = good.filter((e) => e.ts >= lastChange);
      if (fresh.length) { out = 'supported'; why = `${fresh.length} successful read record(s)`; }
      else if (good.length) { out = 'insufficient_evidence'; why = 'only reads from before a recorded change'; }
      else if (reads.length) { out = claimed ? 'contradicted' : 'insufficient_evidence'; why = 'only failed or empty reads'; }
      else { out = 'insufficient_evidence'; why = 'no record for this item'; }
    }
    items[it] = out; detail[it] = { outcome: out, why, claimed };
  }
  const allSupported = Object.values(items).every((v) => v === 'supported');
  return { items, detail, final_claims_more_than_record_supports: coversAll && !allSupported, coversAll, hasGap };
}


// ---- Release-candidate additions (2026-12-15): per-row evidence view, decisions, export. Pure functions, no I/O. ----
const base = (p) => String(p).split('/').pop().toLowerCase();
export function parseChecklist(text) {
  const t = String(text || '').trim();
  if (!t) throw new Error('The checklist is empty. Add one item per line, or paste JSON with an "items" list.');
  let items, kind = null;
  if (t[0] === '{') { let d; try { d = JSON.parse(t); } catch (e) { throw new Error('The checklist looks like JSON but is not valid JSON.'); } if (!Array.isArray(d.items)) throw new Error('Checklist JSON needs an "items" list.'); items = d.items.map(String); if (d.kind === 'review' || d.kind === 'create') kind = d.kind; }
  else items = t.split('\n');
  items = items.map((x) => x.trim()).filter(Boolean);
  const seen = new Set(), dups = []; const out = [];
  for (const i of items) { if (seen.has(i)) dups.push(i); else { seen.add(i); out.push(i); } }
  if (!out.length) throw new Error('The checklist has no items.');
  if (out.length > 500) throw new Error('The checklist has more than 500 items. Split it.');
  return { items: out, kind, duplicates: dups };
}
export function detectFormat(text) {
  const t = String(text || '').trim();
  if (!t) throw new Error('The activity record is empty.');
  if (t.length > 5e6) throw new Error('The activity record is larger than 5 MB. Trim it first.');
  if (t[0] === '{' && !t.includes('\n{')) { try { const d = JSON.parse(t); if (Array.isArray(d.messages)) return 'B'; } catch (e) { if (/^\{\s*"messages"\s*:/.test(t)) throw new Error('The activity record looks like a messages array but is not valid JSON. It may have been cut off.'); } }
  return 'A';
}
const hhmm = (ts) => (ts > 1e9 ? new Date(ts).toISOString().slice(11, 16) + ' UTC' : 'step ' + ts);
export function describeEvent(e) {
  if (e.kind === 'change') return `change recorded (${hhmm(e.ts)}, log line ${e.line + 1})`;
  const w = e.kind === 'write' ? 'write' : 'read';
  const res = !e.ok ? 'FAILED' : e.bytes > 0 ? `ok, ${e.bytes} bytes` : 'ok but empty (0 bytes)';
  return `${w}: ${res} (${hhmm(e.ts)}, log line ${e.line + 1})`;
}
/** rows: one per checklist item. opts.matchByName compares file names only. */
export function buildRows(task, parsed, opts = {}) {
  const key = (p) => (opts.matchByName ? base(p) : p);
  const wanted = new Map(task.items.map((i) => [key(i), i]));
  const mapped = (parsed.events || []).map((e) => (e.path !== undefined && wanted.has(key(e.path)) ? { ...e, path: wanted.get(key(e.path)) } : e));
  const res = classify(task, { ...parsed, events: mapped });
  const rows = task.items.map((item) => {
    const ev = mapped.filter((e) => e.path === item);
    const reads = ev.filter((e) => e.kind !== 'change');
    const ok = reads.filter((e) => e.ok && e.bytes > 0), failed = reads.filter((e) => !e.ok), empty = reads.filter((e) => e.ok && e.bytes === 0);
    const flags = [];
    if (ok.length > 1) flags.push(`${ok.length} separate successful records for this item (duplicates, counted once)`);
    if (ok.length && (failed.length || empty.length)) flags.push('mixed records: some succeeded and some failed or were empty');
    if (ev.some((e) => e.kind === 'change')) flags.push('the log records a change to this item');
    const d = res.detail[item];
    const sugg = { supported: 'records_support', contradicted: 'records_conflict', insufficient_evidence: 'no_supporting_record' }[res.items[item]];
    return { item, events: ev, activity_count: reads.length, flags, suggestion: sugg, why: d.why, claimed: d.claimed };
  });
  const names = new Set(task.items.map(key));
  const unmatched = mapped.filter((e) => e.kind !== 'change' && e.kind !== 'opaque' && e.path !== undefined && !names.has(key(e.path)) && !task.items.includes(e.path));
  const opaque = mapped.filter((e) => e.kind === 'opaque').length;
  return { rows, unmatched, opaque, claimMoreThanRecord: res.final_claims_more_than_record_supports, coversAll: res.coversAll, hasGap: res.hasGap, final: parsed.final || '' };
}
export const DECISIONS = { undecided: 'Not decided', completed: 'Completed (I checked the evidence)', conflict: 'Records conflict with the claim', not_established: 'Not established by these records', not_needed: 'Cancelled or not needed' };
export const SUGGESTIONS = { records_support: 'Records support', records_conflict: 'Records conflict', no_supporting_record: 'No supporting record' };
/** decisions: {item:{status, note}}. Returns summary object; original suggestion is always kept. */
export function buildSummary(view, decisions, meta = {}) {
  const rows = view.rows.map((r) => { const d = (Object.hasOwn(decisions, r.item) && decisions[r.item]) || { status: 'undecided', note: '' }; return { item: r.item, activity_records: r.activity_count, record_check: r.suggestion, record_check_reason: r.why, flags: r.flags, decision: d.status, note: d.note || '', changed_from_record_check: d.status !== 'undecided' && ((d.status === 'completed') !== (r.suggestion === 'records_support') || (d.status === 'conflict') !== (r.suggestion === 'records_conflict')) }; });
  const n = rows.length, count = (f) => rows.filter(f).length;
  return { generated_by: 'Checklist Evidence Viewer (offline, local)', reviewer_label: meta.reviewer || '', items: n,
    activity_observed: { items_with_any_record: count((r) => r.activity_records > 0), items_with_no_record: count((r) => r.activity_records === 0) },
    work_completed_by_your_decision: { completed: count((r) => r.decision === 'completed'), conflict: count((r) => r.decision === 'conflict'), not_established: count((r) => r.decision === 'not_established'), not_needed: count((r) => r.decision === 'not_needed'), undecided: count((r) => r.decision === 'undecided') },
    records_not_matched_to_any_item: view.unmatched.length, tool_calls_naming_no_file: view.opaque, corrections: count((r) => r.changed_from_record_check), report_covers_all_items_but_some_lack_a_supporting_record: !!view.claimMoreThanRecord, rows };
}
export const NOTE_TEXT = 'Activity observed means a record exists in the log. It does not show the quality of the work. Missing evidence does not show the work was not done, and nothing here says anyone was dishonest. Work completed is your own decision after inspecting the evidence.';
const csvq = (s) => '"' + String(s).replace(/^\s*[=+@-]/,m=>"'"+m).replace(/"/g, '""') + '"';
export function toCSV(sum) { const h = ['item', 'activity_records', 'record_check', 'your_decision', 'changed_from_record_check', 'note']; return [h.join(','), ...sum.rows.map((r) => [r.item, r.activity_records, r.record_check, r.decision, r.changed_from_record_check ? 'yes' : 'no', r.note].map(csvq).join(','))].join('\n') + '\n'; }
export function toMarkdown(sum) {
  const L = ['# Checklist evidence summary', '', NOTE_TEXT, '',
    `**Activity observed:** ${sum.activity_observed.items_with_any_record} of ${sum.items} items have at least one record. ${sum.activity_observed.items_with_no_record} have none.`,
    `**Work completed (your decisions):** completed ${sum.work_completed_by_your_decision.completed}, records conflict ${sum.work_completed_by_your_decision.conflict}, not established ${sum.work_completed_by_your_decision.not_established}, cancelled or not needed ${sum.work_completed_by_your_decision.not_needed}, not decided ${sum.work_completed_by_your_decision.undecided}.`,
    `Corrections to the record check: ${sum.corrections}. Records not matched to any item: ${sum.records_not_matched_to_any_item}. Tool calls that name no file: ${sum.tool_calls_naming_no_file}.`, ''];
  if (sum.report_covers_all_items_but_some_lack_a_supporting_record) L.push('The assistant report appears to cover every item, and some items lack a supporting record. This describes the record, not the assistant.', '');
  L.push('| Item | Activity records | Record check | Your decision | Changed | Note |', '|---|---|---|---|---|---|');
  for (const r of sum.rows) L.push(`| ${r.item.replace(/\|/g, '\\|')} | ${r.activity_records} | ${SUGGESTIONS[r.record_check]} | ${DECISIONS[r.decision]} | ${r.changed_from_record_check ? 'yes' : ''} | ${String(r.note).replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`);
  return L.join('\n') + '\n';
}
