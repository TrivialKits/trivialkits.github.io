/* TrivialKits analytics: PostHog (EU cloud), cookieless, no session replay.
   Off until KEY is set. Runs only on the live site, never on localhost, never when the
   visitor's browser says Do Not Track. Nothing is stored on the device (memory only).
   Never sends file names, file contents, typed text or pasted text. Only: the page,
   which tool, which fixed option label was clicked, and size buckets.
   Events: task_done, files_added, option_selected, status_shown, problem_shown, zone_action, start_over,
   tool_card_click, theme_toggle, fun_click. Page views, country, device and referrer
   come from PostHog itself. */
(function () {
  var KEY = 'phc_mByBXggNMogFjpcAn4QLPUUkiqRwShCDLjvdD243oLLo';                                   // public project key, starts with phc_ (safe to publish)
  var HOST = 'https://eu.i.posthog.com', ASSETS = 'https://eu-assets.i.posthog.com';
  var LIVE = /^(www\.)?trivialkits\.github\.io$/.test(location.hostname);
  var dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1';
  var q = [], ready = false;

  function tool() { var m = location.pathname.match(/^\/([^\/]+)\//); return m ? m[1] : 'home'; }
  function bucket(n) { return n < 1 ? '0' : n < 3 ? '1-2' : n < 6 ? '3-5' : n < 11 ? '6-10' : '11+'; }
  function sizeBucket(b) { var mb = b / 1048576; return mb < 1 ? '<1 MB' : mb < 5 ? '1-5 MB' : mb < 20 ? '5-20 MB' : mb < 100 ? '20-100 MB' : '100+ MB'; }

  function track(name, props) {
    props = props || {}; props.tool = props.tool || tool();
    if (ready) window.posthog.capture(name, props); else if (q.length < 50) q.push([name, props]);
  }
  window.TKTrack = (KEY && LIVE && !dnt) ? track : function () {};
  window.TKTrackBuckets = { bucket: bucket, size: sizeBucket };
  if (!KEY || !LIVE || dnt) return;

  function start() {
    var s = document.createElement('script');
    s.async = true; s.src = ASSETS + '/static/array.js';
    s.onload = function () {
      window.posthog.init(KEY, {
        api_host: HOST, ui_host: 'https://eu.posthog.com',
        persistence: 'memory', person_profiles: 'identified_only', respect_dnt: true,
        autocapture: false, disable_session_recording: true, disable_surveys: true,
        capture_pageview: true, capture_pageleave: true
      });
      ready = true; q.forEach(function (e) { window.posthog.capture(e[0], e[1]); }); q = [];
    };
    document.head.appendChild(s);
  }
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 4000 }); else setTimeout(start, 1500);

  // --- Behaviour, with fixed labels only ---
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;   // only real clicks, not the page clicking its own buttons
    var t = e.target.closest && e.target.closest('a.tool, .tk-theme, .tk-fun, .tk-yeay, #again, [role=tab], .seg button, .method, .modes button, button[aria-pressed]');
    if (!t) return;
    if (t.matches('a.tool')) return track('tool_card_click', { to: (t.getAttribute('href') || '').replace(/[.\/]/g, '') });
    if (t.matches('.tk-theme')) return track('theme_toggle', { to: document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark' });
    if (t.matches('.tk-fun, .tk-yeay')) return track('fun_click', { which: t.matches('.tk-yeay') ? 'yeay' : 'party' });
    if (t.id === 'again') return track('start_over');
    var label = (t.getAttribute('aria-label') || t.textContent || '').trim().replace(/\s+/g, ' ');
    if (label && label.length <= 30) track('option_selected', { option: label });
  }, true);

  function added(n) { if (n > 0) track('files_added', { count: bucket(n) }); }
  document.addEventListener('change', function (e) { if (e.target && e.target.type === 'file') added(e.target.files.length); }, true);
  document.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) added(e.dataTransfer.files.length); }, true);

  // Known problems and actions on pages whose messages are not marked ok/warn/bad (QR, Time Zone, Text Comparison).
  // Fixed keys only: no message text, so file names and typed text can never be sent.
  var PROBLEMS = [
    [/too different/i, 'text_too_different'], [/Could not read/i, 'file_unreadable'], [/Add some text/i, 'empty_input'],
    [/did not allow copying/i, 'copy_blocked'], [/Could not make the PNG/i, 'png_failed'], [/Could not copy the image/i, 'copy_failed'],
    [/No place found/i, 'place_not_found'], [/Type a city|Choose your time zone/i, 'missing_input'], [/too long for a QR/i, 'qr_too_long'],
    [/does not exist in|happens twice/i, 'clock_change_date'], [/Low contrast/i, 'qr_low_contrast'], [/Light code on a dark/i, 'qr_inverted'],
    [/transparent background/i, 'qr_transparent'], [/small border/i, 'qr_small_border'], [/without https/i, 'qr_bare_link']
  ];
  var ACTIONS = [[/^Added /, 'city_added'], [/^Removed /, 'city_removed'], [/^Moved /, 'city_moved']];
  var seen = {};
  function watchKnown() {
    ['status', 'warn', 'empty', 'hint'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      new MutationObserver(function () {
        var t = el.textContent.trim(); if (!t) return;
        for (var i = 0; i < PROBLEMS.length; i++) if (PROBLEMS[i][0].test(t)) {
          if (!seen[PROBLEMS[i][1]]) { seen[PROBLEMS[i][1]] = 1; track('problem_shown', { key: PROBLEMS[i][1] }); } return;
        }
        if (id === 'status') for (var j = 0; j < ACTIONS.length; j++) if (ACTIONS[j][0].test(t)) return track('zone_action', { action: ACTIONS[j][1] });
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }
  if (document.readyState === 'complete') watchKnown(); else window.addEventListener('load', watchKnown);

  // Result of every run: ok, warn or bad (a rough message, with numbers removed, to show which problems people hit)
  window.addEventListener('load', function () {
    var el = document.getElementById('status'); if (!el) return; var last = '';
    new MutationObserver(function () {
      var kind = /\bok\b/.test(el.className) ? 'ok' : /\bwarn\b/.test(el.className) ? 'warn' : /\bbad\b/.test(el.className) ? 'bad' : '';
      var msg = el.textContent.trim(); if (!kind || !msg || msg === last) return; last = msg;
      track('status_shown', { kind: kind, message: kind === 'ok' ? undefined : msg.replace(/[0-9][0-9.,]*/g, '#').slice(0, 60) });
    }).observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  });
})();
