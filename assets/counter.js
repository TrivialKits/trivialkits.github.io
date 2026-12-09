/* TrivialKits usage counter.
   Sends only: tool name, number of files, total bytes before, total bytes after.
   No file names, no file content, no cookies. Skipped when Do Not Track is on.
   Does nothing until ENDPOINT is set (see counter-worker/README.md). */
(function () {
  var ENDPOINT = 'https://trivialkits-counter.trivialkits.workers.dev';      // e.g. 'https://trivialkits-counter.your-name.workers.dev'
  var SHOW_FROM = 10;     // keep the numbers hidden until the total reaches this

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
    el.classList.toggle('milestone', !!p.milestone);
    el.hidden = false;
  }

  // Shows the "we only count..." sentence only while counting is actually on.
  document.addEventListener('DOMContentLoaded', function () {
    if (!on) return;
    var nodes = document.querySelectorAll('[data-counting]');
    for (var i = 0; i < nodes.length; i++) nodes[i].hidden = false;
  });

  window.TK = { SHOW_FROM: SHOW_FROM, fmtCount: fmtCount, fmtBytes: fmtBytes, stats: stats, report: report, community: community, showCommunity: showCommunity };
})();
