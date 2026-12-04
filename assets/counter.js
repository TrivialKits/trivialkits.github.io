/* TrivialKits usage counter.
   Sends only: tool name, number of files, total bytes before, total bytes after.
   No file names, no file content, no cookies. Skipped when Do Not Track is on.
   Does nothing until ENDPOINT is set (see counter-worker/README.md). */
(function () {
  var ENDPOINT = '';      // e.g. 'https://trivialkits-counter.your-name.workers.dev'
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
      .catch(function () { return null; });
  }

  // One quiet line for the end of a job. Empty until the total passes SHOW_FROM.
  function community(t, savedSomething) {
    if (!t || t.files < SHOW_FROM) return '';
    return savedSomething
      ? fmtBytes(t.saved) + ' saved by everyone so far.'
      : fmtCount(t.files) + ' files done by everyone so far.';
  }

  // Shows the "we only count..." sentence only while counting is actually on.
  document.addEventListener('DOMContentLoaded', function () {
    if (!on) return;
    var nodes = document.querySelectorAll('[data-counting]');
    for (var i = 0; i < nodes.length; i++) nodes[i].hidden = false;
  });

  window.TK = { SHOW_FROM: SHOW_FROM, fmtCount: fmtCount, fmtBytes: fmtBytes, stats: stats, report: report, community: community };
})();
