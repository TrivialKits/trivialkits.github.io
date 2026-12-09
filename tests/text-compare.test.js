// Run from the repo root:  node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const Diff = require('../assets/vendor/diff.min.js');
const T = require('../text-compare/compare.js');

const line = (a, b, o) => T.compare(Diff, a, b, Object.assign({ mode: 'line' }, o));
const word = (a, b, o) => T.compare(Diff, a, b, Object.assign({ mode: 'word' }, o));

test('identical text has no differences', () => {
  const r = line('same\ntext\n', 'same\ntext\n');
  assert.equal(r.counts.total, 0);
  assert.equal(r.summary, 'No differences.');
  assert.equal(word('a b c', 'a b c').counts.total, 0);
});

test('both sides empty', () => {
  const r = line('', '');
  assert.equal(r.counts.total, 0);
  assert.equal(r.summary, 'No differences.');
});

test('one side empty: everything is added or removed', () => {
  assert.deepEqual(line('', 'a\nb\n').counts, { total: 1, added: 1, removed: 0, changed: 0 });
  assert.deepEqual(line('a\nb\n', '').counts, { total: 1, added: 0, removed: 1, changed: 0 });
});

test('summary counts added, removed and changed', () => {
  const a = ['one', 'two', 'three', 'four', 'five', 'six'].join('\n') + '\n';
  const b = ['one', '2', 'three', 'five', 'six', 'seven'].join('\n') + '\n';
  const r = line(a, b);
  // two -> 2 (changed), four removed, seven added
  assert.deepEqual(r.counts, { total: 3, added: 1, removed: 1, changed: 1 });
  assert.equal(r.summary, '3 changes: 1 added, 1 removed, 1 changed');
  assert.equal(T.summaryLine({ total: 1, added: 1, removed: 0, changed: 0 }), '1 change: 1 added');
});

test('line rows number lines on both sides', () => {
  const r = line('a\nb\nc\n', 'a\nX\nc\nd\n');
  const rows = T.lineRows(r.parts);
  assert.deepEqual(rows.map((x) => x.kind), ['same', 'del', 'add', 'same', 'add']);
  assert.equal(rows[1].oldNo, 2); assert.equal(rows[2].newNo, 2); assert.equal(rows[4].newNo, 4);
});

test('side by side rows pair removed and added lines', () => {
  const r = line('a\nb\nc\ne\n', 'a\nB1\nB2\nc\ne\n');
  const rows = T.sideRows(r.parts);
  const pair = rows.filter((x) => x.change !== undefined);
  assert.equal(pair.length, 2);
  assert.equal(pair[0].left.text, 'b'); assert.equal(pair[0].right.text, 'B1');
  assert.equal(pair[1].left, null);     assert.equal(pair[1].right.text, 'B2');
});

test('ignore whitespace and ignore case', () => {
  assert.equal(line('a  b\n', 'a b\n').counts.total, 1);
  assert.equal(line('a  b\n', 'a b\n', { ignoreWhitespace: true }).counts.total, 0);
  assert.equal(line('Hello\n', 'hello\n').counts.total, 1);
  assert.equal(line('Hello\n', 'hello\n', { ignoreCase: true }).counts.total, 0);
  assert.equal(word('Hello  world', 'hello world', { ignoreCase: true, ignoreWhitespace: true }).counts.total, 0);
});

test('Windows line endings do not count as changes', () => {
  assert.equal(line('a\r\nb\r\n', 'a\nb\n').counts.total, 0);
});

test('Korean text: word mode finds the edit, and whole-word mode marks the whole word', () => {
  const a = '오늘 회의는 열 시에 시작합니다', b = '오늘 회의는 열한 시에 시작합니다';
  const exact = word(a, b);                       // keeps spaces: the extra syllable is the change
  assert.equal(exact.counts.total, 1);
  assert.equal(exact.changes[0].add[0].value, '한');
  const whole = word(a, b, { ignoreWhitespace: true });   // whole words
  assert.equal(whole.counts.changed, 1);
  assert.equal(whole.changes[0].del[0].value, '열');
  assert.equal(whole.changes[0].add[0].value, '열한');
});

test('Korean, Japanese and emoji survive line mode and the report', () => {
  const a = '안녕하세요\n東京は晴れ\nok 😀\n';
  const b = '안녕하세요\n東京は雨\nok 😀\n';
  const r = line(a, b);
  assert.equal(r.counts.changed, 1);
  assert.match(r.report, /- 東京は晴れ\n\+ 東京は雨/);
});

test('a long document with a few edits is fast', () => {
  const N = 30000;
  const base = Array.from({ length: N }, (_, i) => 'line ' + i + ' lorem ipsum dolor sit amet');
  const edited = base.slice();
  edited[100] = 'changed 100'; edited.splice(15000, 1); edited.push('new last line');
  const t0 = Date.now();
  const r = line(base.join('\n') + '\n', edited.join('\n') + '\n');
  const ms = Date.now() - t0;
  assert.deepEqual(r.counts, { total: 3, added: 1, removed: 1, changed: 1 });
  assert.ok(ms < 3000, 'took ' + ms + ' ms');
});

test('texts that are too different to compare in time return null instead of hanging', () => {
  const rnd = (seed) => { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; };
  const r1 = rnd(1), r2 = rnd(2);
  const mk = (r) => Array.from({ length: 4000 }, () => Math.floor(r() * 1e9).toString(36)).join('\n') + '\n';
  const out = T.compare(Diff, mk(r1), mk(r2), { mode: 'line', timeout: 1 });
  assert.equal(out, null);
});

test('report is plain text, lists each change, and has no long dashes', () => {
  const r = line('a\nb\nc\n', 'a\nB\nc\nd\n');
  assert.match(r.report, /^Text comparison \(line mode\)\n2 changes: 1 added, 1 changed\n\nChange 1 of 2 \(changed\), original line 2, changed line 2\n- b\n\+ B\n\nChange 2 of 2 \(added\), original line 4, changed line 4\n\+ d$/);
  assert.ok(!/[–—]/.test(r.report));
  const w = word('The quick brown fox', 'The slow brown fox');
  assert.match(w.report, /^Text comparison \(word mode\)\n1 change: 1 changed\n\nChange 1 of 1 \(changed\)\n- quick\n\+ slow$/);
});

test('a missing final newline does not count as a change', () => {
  assert.equal(line('a\nb\nc', 'a\nb\nc\n').counts.total, 0);
  assert.deepEqual(line('alpha\nbeta\ngamma', 'alpha\nBETA\ngamma\ndelta').counts, { total: 2, added: 1, removed: 0, changed: 1 });
});
