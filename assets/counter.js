/* TrivialKits usage counter.
   Sends only: tool name, number of files, total bytes before, total bytes after.
   Tools that make no files (QR code, time zones, text comparison) send only the tool name.
   No file names, no file content, no cookies. Skipped when Do Not Track is on.
   Does nothing until ENDPOINT is set (see counter-worker/README.md). */
(function () {
  var ENDPOINT = 'https://trivialkits-counter.trivialkits.workers.dev';      // e.g. 'https://trivialkits-counter.your-name.workers.dev'
  var SHOW_FROM = 10;     // keep the numbers hidden until the total reaches this

  // Local review only: on localhost the page talks to docs/dev-server.py (fake numbers), never the real counter.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ENDPOINT = location.origin + '/__counter';

  var dnt = navigator.doNotTrack === '1';
  var on = !!ENDPOINT && !dnt;
  if (on) document.documentElement.classList.add('tk-on');

  function fmtCount(n) { return Math.round(n).toLocaleString('en-US'); }

  function fmtBytes(b) {
    var KB = 1024, MB = KB * 1024, GB = MB * 1024, TB = GB * 1024;
    function one(v) { return v.toFixed(1).replace(/\.0$/, ''); }
    if (b >= TB) return one(b / TB) + ' TB';
    if (b >= GB) return one(b / GB) + ' GB';
    if (b >= MB) return Math.round(b / MB) + ' MB';
    return Math.max(1, Math.round(b / KB)) + ' KB';
  }

  function stats() {
    if (!on) return Promise.resolve(null);
    return fetch(ENDPOINT + '/stats')
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  // Call once per download. Resolves to the new totals, or null if counting is off or fails.
  function report(tool, files, before, after) {
    if (window.TKTrack && files) TKTrack('task_done', { tool: tool, files: TKTrackBuckets.bucket(files), size: TKTrackBuckets.size(before), saved_pct: before > 0 ? Math.max(0, Math.round((1 - after / before) * 10) * 10) : 0 });
    if (!on || !files) return Promise.resolve(null);
    return fetch(ENDPOINT + '/count', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ tool: tool, files: files, before: Math.round(before), after: Math.round(after) })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (t) {
        // remember the totals from before this request, so community() can spot a crossed milestone
        if (t) { t.prevFiles = t.files - files; t.prevSaved = Math.max(0, t.saved - Math.max(0, before - after)); }
        return t;
      })
      .catch(function () { return null; });
  }


  // Call once per finished action for tools with no files or sizes (a copy, a download, an export).
  // Sends only the tool name. Resolves to the new totals, or null if counting is off or fails.
  function task(tool) {
    if (window.TKTrack) TKTrack('task_done', { tool: tool });
    if (!on) return Promise.resolve(null);
    return fetch(ENDPOINT + '/count', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ tool: tool })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  // Round numbers worth a line of their own, the first time a download crosses them.
  var GB = 1024 * 1024 * 1024, TB = GB * 1024;
  var FILE_MILESTONES = [100, 1000, 10000, 100000, 1000000];
  var SAVED_MILESTONES = [1 * GB, 10 * GB, 100 * GB, 1 * TB, 10 * TB];

  // Returns [number, rest of the sentence], or null.
  function milestone(t) {
    var i, m;
    for (i = SAVED_MILESTONES.length - 1; i >= 0; i--) {
      m = SAVED_MILESTONES[i];
      if (t.prevSaved < m && t.saved >= m) return ['We just passed ', fmtBytes(m), ' saved.'];
    }
    for (i = FILE_MILESTONES.length - 1; i >= 0; i--) {
      m = FILE_MILESTONES[i];
      if (t.prevFiles < m && t.files >= m) return ['We just passed ', fmtCount(m), ' files.'];
    }
    return null;
  }

  // The line for the end of a job, as [before, number, after]. Null until the total passes SHOW_FROM.
  function communityParts(t, savedSomething) {
    if (!t || t.files < SHOW_FROM) return null;
    var m = milestone(t);
    if (m) { m.milestone = true; return m; }
    return savedSomething
      ? ['', fmtBytes(t.saved), ' saved by everyone so far.']
      : ['', fmtCount(t.files), ' files done by everyone so far.'];
  }

  function community(t, savedSomething) {
    var p = communityParts(t, savedSomething);
    return p ? p.join('') : '';
  }

  // Fills el with the line, the number in bold. Leaves el hidden when there's nothing to show.
  function showCommunity(el, t, savedSomething) {
    var p = communityParts(t, savedSomething);
    if (!p) return;
    el.textContent = '';
    var line = document.createElement('span');
    line.appendChild(document.createTextNode(p[0]));
    var b = document.createElement('strong'); b.textContent = p[1]; line.appendChild(b);
    line.appendChild(document.createTextNode(p[2]));
    el.appendChild(line);
    if (window.TKSuccess) {   // a little "Yeay!" button: confetti on click, just for fun
      var y = document.createElement('button');
      y.type = 'button'; y.className = 'tk-yeay';
      y.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.5-12 7.5 7.5z"/><path d="M13.5 5.5c.5-1 .5-2 0-3M18 9c1-.5 2-.5 3 0M16 4l1 1M20 13l1 1"/></svg>Yeay!';
      y.addEventListener('click', function () { window.TKSuccess.confetti(y, { force: true }); });
      el.appendChild(y);
    }
    el.classList.toggle('milestone', !!p.milestone);
    el.hidden = false;
  }


  // ---- Dashboard helpers (landing page) ----

  var MB = 1024 * 1024;
  // Steps for the thin bar under each stat. Smaller steps early on, so the bar moves from the start.
  var STEPS = {
    count: [10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000],
    bytes: [100 * MB, 500 * MB, 1 * GB, 5 * GB, 10 * GB, 50 * GB, 100 * GB, 500 * GB, 1 * TB, 10 * TB]
  };

  // Where a value sits between the last step passed and the next one. next is null past the last step.
  function progress(value, kind) {
    var steps = STEPS[kind], prev = 0, next = null, i;
    for (i = 0; i < steps.length; i++) {
      if (value < steps[i]) { next = steps[i]; break; }
      prev = steps[i];
    }
    var pct = next === null ? 100 : Math.max(0, Math.min(100, (value - prev) / (next - prev) * 100));
    return { next: next, pct: pct };
  }

  function reducedMotion() {
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Counts el up from 0 to value in about a second, easing out. Shows the final value at once under
  // reduced motion. format(n) turns a number into text.
  function countUp(el, value, format) {
    if (reducedMotion() || !window.requestAnimationFrame) { el.textContent = format(value); return; }
    var start = null, ms = 1000;
    function frame(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / ms);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = format(value * eased);
      if (k < 1) requestAnimationFrame(frame); else el.textContent = format(value);
    }
    requestAnimationFrame(frame);
  }

  // Shows the "we only count..." sentence only while counting is actually on.
  document.addEventListener('DOMContentLoaded', function () {
    if (!on) return;
    var nodes = document.querySelectorAll('[data-counting]');
    for (var i = 0; i < nodes.length; i++) nodes[i].hidden = false;
  });

  window.TK = { SHOW_FROM: SHOW_FROM, fmtCount: fmtCount, fmtBytes: fmtBytes, stats: stats, report: report, task: task, community: community, showCommunity: showCommunity,
    progress: progress, countUp: countUp };
})();
