# Counter

A small Cloudflare Worker that keeps four numbers: files processed, bytes saved, PDFs and images. It never receives file names or file content.

## What a request contains

Tool name, number of files, total size before, total size after. The site skips the request when the browser has Do Not Track on.

## Set it up

You need a free Cloudflare account and Node.

```
cd counter-worker
npx wrangler login
npx wrangler d1 create trivialkits-counter
```

Copy the `database_id` it prints into `wrangler.toml`, then:

```
npx wrangler d1 execute trivialkits-counter --remote --file=schema.sql
npx wrangler deploy
```

Deploy prints a URL like `https://trivialkits-counter.your-name.workers.dev`. Paste it into `ENDPOINT` at the top of `assets/counter.js` and push. Until then the site shows no numbers and sends nothing.

## Good to know

- Only `https://trivialkits.github.io` is allowed by CORS. That stops other websites from posting numbers, but anyone can still call the Worker directly. Each request is capped (200 files, 5 GB), so one request can't do much damage.
- The numbers stay hidden on the site until the total passes `SHOW_FROM` in `assets/counter.js` (now 10 files).
- To start from zero again: `npx wrangler d1 execute trivialkits-counter --remote --command "UPDATE counters SET value = 0"`.

Prefer clicking over typing commands? `OWNER-SETUP.md` has the same setup using only the Cloudflare dashboard.
