/* TrivialKits theme: light or dark, with a switch in the top right.
   Follows the device setting until someone picks a theme, then remembers the pick on this device
   (browser local storage only, nothing is sent anywhere). Load it in <head> so the page does not flash. */
(function () {
  var root = document.documentElement;
  var KEY = 'tk-theme';
  var mq = window.matchMedia('(prefers-color-scheme: dark)');

  function saved() {
    try { var t = localStorage.getItem(KEY); return (t === 'light' || t === 'dark') ? t : null; }
    catch (e) { return null; }
  }
  function device() { return mq.matches ? 'dark' : 'light'; }

  root.setAttribute('data-theme', saved() || device());

  var css =
    '.tk-theme{position:absolute;top:16px;right:16px;z-index:10;display:inline-flex;align-items:center;justify-content:center;' +
    'width:44px;height:44px;padding:0;border:1px solid var(--line-strong,#8e8e93);border-radius:50%;' +
    'background:var(--bg,var(--surface,#fff));color:var(--text,var(--ink,#1d1d1f));cursor:pointer;font:inherit}' +
    '.tk-theme:hover{border-color:var(--text,var(--ink,#1d1d1f))}' +
    '.tk-theme:focus-visible{outline:2px solid var(--text,var(--ink,#1d1d1f));outline-offset:3px}' +
    '.tk-theme .sun{display:none}' +
    ':root[data-theme="dark"] .tk-theme .sun{display:block}' +
    ':root[data-theme="dark"] .tk-theme .moon{display:none}' +
    '@media (max-width:640px){.tk-theme{top:12px;right:12px}}';

  var svg = function (inner, cls) {
    return '<svg class="' + cls + '" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  };

  function build() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tk-theme';
    btn.innerHTML =
      svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', 'moon') +
      svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 'sun');
    var bar = document.querySelector('.topbar');
    if (bar) bar.appendChild(btn); else document.body.insertBefore(btn, document.body.firstChild);

    function label() {
      btn.setAttribute('aria-label', root.getAttribute('data-theme') === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    label();

    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      label();
    });

    // Until someone picks a theme, follow the device setting.
    var onChange = function () {
      if (saved()) return;
      root.setAttribute('data-theme', device());
      label();
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else mq.addListener(onChange);
  }

  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
