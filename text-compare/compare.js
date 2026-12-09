/* Comparison logic for the Text Comparison tool. Pure functions, no page access.
   The diff library (jsdiff, assets/vendor/diff.min.js) is passed in, so this file runs in the page,
   in a Web Worker, and in Node for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TextCompare = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  function normalize(s) { return String(s).replace(/^﻿/, '').replace(/\r\n?/g, '\n'); }

  // Runs the diff. Returns an array of { type: 'same' | 'add' | 'del', value, count }, or null if it
  // took too long (texts that are very different and very long).
  function diffParts(Diff, a, b, o) {
    o = o || {};
    a = normalize(a); b = normalize(b);
    var opts = { timeout: o.timeout || 10000, ignoreCase: !!o.ignoreCase };
    var parts;
    if (o.mode === 'word') {
      // The segmenter splits words properly in languages that do not use spaces, like Korean and Japanese.
      if (typeof Intl !== 'undefined' && Intl.Segmenter) opts.intlSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
      parts = o.ignoreWhitespace ? Diff.diffWords(a, b, opts) : Diff.diffWordsWithSpace(a, b, opts);
    } else {
      // A last line without a final newline is still the same line as one with it.
      if (a && a.slice(-1) !== '\n') a += '\n';
      if (b && b.slice(-1) !== '\n') b += '\n';
      // Our own comparison, so "ignore whitespace" covers spaces inside a line too (the library only trims line ends).
      var ws = !!o.ignoreWhitespace, ic = !!o.ignoreCase;
      var norm = function (t) { if (ws) t = t.replace(/\s+/g, ' ').trim(); if (ic) t = t.toLowerCase(); return t; };
      if (ws || ic) opts.comparator = function (l, r) { return norm(l) === norm(r); };
      parts = Diff.diffLines(a, b, opts);
    }
    if (!parts) return null;
    return parts.map(function (p) {
      return { type: p.added ? 'add' : p.removed ? 'del' : 'same', value: p.value, count: p.count };
    });
  }

  // Groups neighbouring added and removed parts into numbered changes and counts them.
  // A change with both removed and added text is "changed".
  function analyse(parts) {
    var changes = [], cur = null;
    parts.forEach(function (p) {
      if (p.type === 'same') { cur = null; return; }
      if (!cur) { cur = { index: changes.length, del: [], add: [] }; changes.push(cur); }
      (p.type === 'del' ? cur.del : cur.add).push(p);
      p.change = cur.index;
    });
    var counts = { total: changes.length, added: 0, removed: 0, changed: 0 };
    changes.forEach(function (c) {
      c.kind = c.del.length && c.add.length ? 'changed' : c.add.length ? 'added' : 'removed';
      counts[c.kind]++;
    });
    return { changes: changes, counts: counts };
  }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  // "12 changes: 7 added, 3 removed, 2 changed", or "No differences."
  function summaryLine(counts) {
    if (!counts.total) return 'No differences.';
    var bits = [];
    if (counts.added) bits.push(counts.added + ' added');
    if (counts.removed) bits.push(counts.removed + ' removed');
    if (counts.changed) bits.push(counts.changed + ' changed');
    return plural(counts.total, 'change') + ': ' + bits.join(', ');
  }

  function splitLines(value) {
    var lines = value.split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();   // text ended with a newline
    return lines;
  }

  // Line mode, one row per line, for the inline view.
  function lineRows(parts) {
    var rows = [], oldNo = 1, newNo = 1;
    parts.forEach(function (p) {
      splitLines(p.value).forEach(function (text) {
        if (p.type === 'same') rows.push({ kind: 'same', text: text, oldNo: oldNo++, newNo: newNo++ });
        else if (p.type === 'del') rows.push({ kind: 'del', text: text, oldNo: oldNo++, newNo: null, change: p.change });
        else rows.push({ kind: 'add', text: text, oldNo: null, newNo: newNo++, change: p.change });
      });
    });
    return rows;
  }

  // Line mode, paired up for the side by side view: removed lines on the left, added lines on the right.
  function sideRows(parts) {
    var rows = [], oldNo = 1, newNo = 1, i = 0;
    while (i < parts.length) {
      var p = parts[i];
      if (p.type === 'same') {
        splitLines(p.value).forEach(function (text) {
          rows.push({ left: { kind: 'same', text: text, no: oldNo++ }, right: { kind: 'same', text: text, no: newNo++ } });
        });
        i++;
        continue;
      }
      var dels = [], adds = [], change = p.change;
      while (i < parts.length && parts[i].type !== 'same') {
        splitLines(parts[i].value).forEach(function (text) { (parts[i].type === 'del' ? dels : adds).push(text); });
        i++;
      }
      for (var k = 0; k < Math.max(dels.length, adds.length); k++) {
        rows.push({
          change: change,
          left: k < dels.length ? { kind: 'del', text: dels[k], no: oldNo++ } : null,
          right: k < adds.length ? { kind: 'add', text: adds[k], no: newNo++ } : null
        });
      }
    }
    return rows;
  }

  function oneLine(s, max) {
    s = s.replace(/\n/g, ' ↵ ');
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }

  // Plain-text report for pasting into a ticket or a message.
  function report(parts, analysis, mode) {
    var out = ['Text comparison (' + mode + ' mode)', summaryLine(analysis.counts)];
    var oldNo = 1, newNo = 1, lastChange = -1;
    parts.forEach(function (p) {
      if (p.type !== 'same') {
        var c = analysis.changes[p.change];
        if (c.index !== lastChange) {
          lastChange = c.index;
          out.push('', 'Change ' + (c.index + 1) + ' of ' + analysis.counts.total + ' (' + c.kind + ')' +
            (mode === 'line' ? ', original line ' + oldNo + ', changed line ' + newNo : ''));
        }
        var mark = p.type === 'del' ? '- ' : '+ ';
        if (mode === 'line') splitLines(p.value).forEach(function (t) { out.push(mark + t); });
        else out.push(mark + oneLine(p.value, 400));
      }
      if (mode === 'line') {
        var lines = splitLines(p.value).length;
        if (p.type !== 'add') oldNo += lines;
        if (p.type !== 'del') newNo += lines;
      }
    });
    return out.join('\n');
  }

  // Everything the page needs, in one call.
  function compare(Diff, a, b, o) {
    var parts = diffParts(Diff, a, b, o);
    if (!parts) return null;
    var analysis = analyse(parts);
    return { parts: parts, changes: analysis.changes, counts: analysis.counts, summary: summaryLine(analysis.counts),
             report: report(parts, analysis, (o && o.mode) === 'word' ? 'word' : 'line') };
  }

  return { compare: compare, diffParts: diffParts, analyse: analyse, summaryLine: summaryLine,
           lineRows: lineRows, sideRows: sideRows, report: report, normalize: normalize };
});
