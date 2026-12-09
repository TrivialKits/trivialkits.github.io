# Handoff notes for Claude (chat and Claude Code)

Read this first, then check the repo before trusting it. Last updated 9 Dec 2026.

## Where things live
- Live site: trivialkits.github.io. Owner account: trivialkits. Repo: TrivialKits/trivialkits.github.io.
- Maintainer's fork: muammar-irfan/trivialkits.github.io. The chat version of Claude can only push branches to the fork. It cannot open or merge a pull request on the owner repo.
- Claude Code on the maintainer's Mac can open the pull request from the fork. The maintainer merges it as trivialkits.
- If the compare page says "nothing to compare", the fork stopped being a fork (the owner repo went private once). Fix: delete the fork, fork again, push the branch again.

## Open branches
- `pdf-compress-separate`: ready to merge, built from main at 92aadf9.
- `counter-live`: sets `ENDPOINT` in `assets/counter.js` after the Cloudflare Worker is deployed (see `counter-worker/` and `OWNER-SETUP.md`). Different files from the branch above, so merge order does not matter.

## What `pdf-compress-separate` changes
PDF tool (`pdf-combiner/index.html`)
- Compress handles every file on its own. No merging in Compress.
- Merging with shrinking moved to the Combine tab: checkbox "Make it smaller too".
- "Keep original file names" (default on) adds `-compressed`. Off: name-1, name-2 and so on.
- Compress shows each result in its row (before, after, % smaller, or "Already as small as it gets"). Then a Download button appears: ZIP or Separate for several files. Nothing downloads by itself. Each row also has its own download button.
- The ZIP is written in the page, no new library.
- Start over link in the list header and after a finished job.

Both tools
- Files can be dropped anywhere on the page. The image tool also takes pasted images.
- Counter: reports once per file, only when it is downloaded. Changing files or settings clears results and the counted flag.

## Rules that must not break
- Files never leave the device. Only counters go to the Worker: tool name, file count, size before and after. No file names, no content, no cookies. Skipped when Do Not Track is on.
- Privacy line: "Files stay on this device. We only count how many are processed and how much space is saved." The second sentence shows only while the counter is on.
- Copy: plain, human, no em dashes, no AI-sounding words.
- Layout: Inter, 960px container, 8px spacing scale, light and dark.
- Do not turn on Workers logs.

## Tested, and not
Tested with Playwright, CDN libraries stubbed: Compress flows, ZIP contents, naming, counting once, Start over, page-wide drop, paste, mobile width.
Not tested: real PDF compression (the libraries load from a CDN the chat environment cannot reach) and the Worker on a real database. After merging, do one real check in a browser: compress two real PDFs, download the ZIP, open it.
