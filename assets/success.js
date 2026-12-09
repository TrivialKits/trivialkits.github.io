/* TrivialKits success states.
   TKSuccess.check(el)            puts a small animated check mark in front of a status line.
   TKSuccess.confetti(el, opts)   a festive burst of confetti from the top middle of the page. For a real win only
                                  (any download that saved 1% or more), never with reduced motion.
   A small party button in the top bar (left of the theme switch) fires it for fun.
   No library. Colors are the brand cyan and blue plus the page's text color. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '.tk-check{display:inline-block;vertical-align:-4px;width:20px;height:20px;margin-right:8px}' +
    '.tk-check circle{fill:none;stroke:currentColor;stroke-width:2;stroke-dasharray:57;stroke-dashoffset:57;animation:tk-draw .5s cubic-bezier(.2,.7,.2,1) forwards}' +
    '.tk-check path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:16;stroke-dashoffset:16;animation:tk-draw .35s .35s cubic-bezier(.2,.7,.2,1) forwards}' +
    '@keyframes tk-draw{to{stroke-dashoffset:0}}' +
    '@media (prefers-reduced-motion:reduce){.tk-check circle,.tk-check path{animation:none;stroke-dashoffset:0}}';
  document.head.appendChild(css);

  function check(el) {
    if (!el) return;
    var old = el.querySelector('.tk-check'); if (old) old.remove();
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'tk-check'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>';
    el.insertBefore(s, el.firstChild);
  }

  var last = 0;
  function confetti(el, opts) {
    opts = opts || {};
    if (reduce && !opts.force) return;
    if (Date.now() - last < 1200) return;   // no double bursts
    last = Date.now();
    var dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50';
    cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    // Two cannons at the top, left and right of the middle, plus a shower across the whole width.
    var colors = ['#01BCD3', '#0264FB', '#FFC93C', '#FF5C7A', '#7B5CFF', '#2ED8A3', '#FF9F43', '#FFFFFF'];
    var P = [];
    function add(x, y, a, v, delay) {
      P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 7, h: 4 + Math.random() * 6,
               rot: Math.random() * 6, vr: (Math.random() - .5) * .4, wob: Math.random() * 6, c: colors[(Math.random() * colors.length) | 0],
               round: Math.random() < .25, delay: delay || 0 });
    }
    var cx = W / 2, i;
    for (i = 0; i < 70; i++) add(cx - 30, 0, Math.PI / 2 + (Math.random() * .9 - .1) + .2 * 0, 5 + Math.random() * 9, 0);
    for (i = 0; i < 70; i++) add(cx + 30, 0, Math.PI / 2 - (Math.random() * .9 - .1), 5 + Math.random() * 9, 0);
    for (i = 0; i < 90; i++) add(Math.random() * W, -20 - Math.random() * 60, Math.PI / 2 + (Math.random() - .5) * .6, 1 + Math.random() * 3, Math.random() * 700);
    var t0 = performance.now(), DUR = 3200;
    (function frame(now) {
      var t = now - t0; ctx.clearRect(0, 0, W, H);
      var fade = t > DUR * .7 ? Math.max(0, 1 - (t - DUR * .7) / (DUR * .3)) : 1;
      P.forEach(function (p) {
        if (t < p.delay) return;
        p.vy += .16; p.vx *= .985; p.vy *= .992; p.x += p.vx + Math.sin(p.wob += .08) * .6; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 7); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (t < DUR) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  window.TKSuccess = { check: check, confetti: confetti };

  // Party button, just for fun. Sits left of the theme switch.
  var fun = document.createElement('style');
  fun.textContent =
    '.tk-fun{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;margin-left:auto;border:1px solid var(--line-strong,#8e8e93);border-radius:50%;' +
    'background:var(--bg,var(--cream,#fff));color:var(--text,var(--ink,#1d1d1f));cursor:pointer;font:inherit;transition:transform .15s}' +
    '.tk-fun:hover{border-color:var(--text,var(--ink,#1d1d1f));transform:rotate(-8deg) scale(1.05)}' +
    '.tk-fun:focus-visible{outline:2px solid var(--text,var(--ink,#1d1d1f));outline-offset:3px}' +
    '.tk-fun + .tk-theme{margin-left:8px!important}';
  fun.textContent += '.community{flex-wrap:wrap}.tk-yeay{display:inline-flex;align-items:center;gap:6px;margin-left:auto;min-height:44px;padding:0 16px;border:1px solid var(--line-strong,#8e8e93);border-radius:999px;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer;transition:transform .15s}' +
    '.tk-yeay,.tk-fun{--gold:#9A6700;--gold-line:#F0B429}:root[data-theme="dark"] .tk-yeay,:root[data-theme="dark"] .tk-fun{--gold:#FFC93C;--gold-line:#FFC93C}' +
    '.tk-yeay{color:var(--gold);border-color:var(--gold-line);background:color-mix(in srgb,var(--gold-line) 14%,transparent)}.tk-fun{color:var(--gold);border-color:var(--gold-line)}.tk-fun:hover{border-color:var(--gold)}' +
    '.tk-yeay:hover{transform:scale(1.04);border-color:var(--gold)}.tk-yeay:focus-visible{outline:2px solid currentColor;outline-offset:3px}';
  document.head.appendChild(fun);
  function addFun() {
    var theme = document.querySelector('.topbar .tk-theme');
    if (!theme || document.querySelector('.tk-fun')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tk-fun'; b.setAttribute('aria-label', 'Celebrate'); b.title = 'Celebrate';
    b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.5-12 7.5 7.5z"/><path d="M13.5 5.5c.5-1 .5-2 0-3M18 9c1-.5 2-.5 3 0M16 4l1 1M20 13l1 1"/></svg>';
    b.addEventListener('click', function () { confetti(b, { force: true }); });
    theme.parentNode.insertBefore(b, theme);
  }
  if (document.readyState === 'complete') addFun(); else window.addEventListener('load', addFun);
})();
