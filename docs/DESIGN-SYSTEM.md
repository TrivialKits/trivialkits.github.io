# TrivialKits design system

One system for every page. Change a value in the shared file, not in a page.

## Files
| File | What it holds |
|---|---|
| `assets/page.css` | The page frame on every page: container, top bar, header (icon, title, subtitle), spacing, Mona Sans |
| `assets/tk.css` | Components for the newer tools (QR, Time Zone, Text Comparison): colors, buttons, fields, switches, notes |
| `assets/theme.js` | Light and dark theme and the switch. It sits at the right end of `.topbar` |
| `assets/counter.js` | Usage counter (`TK`) |
| `pdf-combiner/`, `image-compressor/` | Original components. The newer pages copy their look |
| `index.html` | Landing page |

## Page frame (identical on all pages)
```
.wrap (960px, 32px side padding, 20px on phones)
  .topbar            44px high, 16px from the top. Back link left (text "Back"), theme switch right
  header.page-head   40px below the bar, 48px above the content
    img.logo         80px (64px on phones), the page logo, 24px below. Card icons on the landing page stay 56px
    h1               Mona Sans Expanded 700, 48/56 (36/40 on phones), 16px below
    p.sub            18/28, soft grey, max 560px
  content
```
The landing page uses the same frame; its bar has no back link.

## Spacing (8px scale)
48 between page sections. 24 between controls in a form. 8 between a label and its field. 12 between buttons in a row.

## Type
Body Inter. Headings Mona Sans Expanded. Labels 13/600 soft grey. Body 15. Hints 13. Notes 14.

## Components (same on every page)
| Component | Spec |
|---|---|
| Primary button `.go` / `.btn` | 46px high, 10px radius, 15px/600, dark fill. Ghost: inset 1.5px outline |
| Field | 46px high, 9px radius, 15px, 1px grey border. Focus: dark border + 2px halo |
| Field with suffix (`.pdf`, `MB`) | Field and suffix both 46px, suffix on the tinted background in normal text color |
| Switch (tabs) | 44px buttons in a tinted track, selected = white with a hairline ring |
| Tap targets | At least 44px, including icon buttons in lists |
| Start over | Text link at the right end of the status row, under the actions. Resets the tool to its first state |
| List row | White, 1px hairline, 12px radius, grip on the left, up, down and remove buttons on the right |
| Note | Lock icon + one line, 48px below the content |

## Adding a tool
1. Copy a tool folder, keep the frame markup from `qr-code/index.html`.
2. Link `../assets/page.css` then `../assets/tk.css`.
3. Add an icon: edit `docs/make-icons.py`, run `python3 docs/make-icons.py`.
4. Add a card to `index.html` (copy the commented block; `class="flagship"` only for a main tool).
5. Call `TK.task('your-tool')` when the user finishes (and add the name to `TOOLS` in `counter-worker/worker.js`).

## Local review
`python3 docs/dev-server.py` then open http://localhost:8000/. It fakes the counter so nothing touches the real numbers.

## Motion
On load the header pieces and then each block of content rise 14px and fade in, 70ms apart (`tk-rise` in `assets/page.css`). Cards on the landing page do the same. Switched off for people who ask their device for less motion.

## Success states (`assets/success.js`)
- `TKSuccess.check(el)`: animated check mark in front of a status line. Used on every finished action (compress, merge, download, copy).
- `TKSuccess.confetti(el)` (party buttons are party-gold: #9A6700 light, #FFC93C dark): festive burst from the top middle. Fired only by the user: the party button in the top bar and the "Yeay!" button in the community line. Never automatic. Never with reduced motion unless forced by a click.
- Compress headline: "You saved 456 KB (72%). 1 image, 632 KB → 176 KB." A saving under 10% shows the plain check; no saving shows a calm "already about as small as it gets" note.

## Analytics
See `docs/ANALYTICS.md`. Privacy line on every tool page: "We also see anonymous visit stats, never your files or text, to improve the tools." Any new feature that sends data must keep that promise.
