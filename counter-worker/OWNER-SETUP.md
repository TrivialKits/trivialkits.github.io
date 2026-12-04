# Turn on the counter (about 15 minutes)

The site already has the counter built in. It is switched off until you connect a small server that stores the numbers. This guide does that. You only use a web browser. No terminal, no coding.

**What it costs:** nothing. The free Cloudflare plan is far more than this needs.

**What it stores:** four numbers. Files processed, space saved, PDFs and images. It never receives file names or file content.

**If you skip this:** nothing breaks. The site works as it does today and shows no numbers.

## What visitors will see once it's on

- Home page, under the intro: "12 files done. 4 MB saved." It appears once 10 files have been processed.
- Tool pages, after a download: a quiet line like "4 MB saved by everyone so far."
- On round numbers (100 files, 1,000 files, 1 GB saved, 10 GB saved and so on), the line says "We just passed 1 GB saved." once, to whoever crosses it.
- Tool pages also show one extra sentence in the note at the bottom: "We only count how many are processed and how much space is saved."

## Before you start

- The account that owns the site, or any email you want to run the counter from. Use a project email, not a personal one, so the project keeps control.
- The files from this repo folder: `counter-worker/schema.sql` and `counter-worker/worker.js`. On GitHub, open each file and tap **Raw**, then select all and copy.

## Step 1. Make a Cloudflare account

1. Go to **dash.cloudflare.com** and sign up (free).
2. Confirm the email they send you.

## Step 2. Create the database

1. In the left menu, open **Storage & Databases**, then **D1 SQL Database**.
2. Tap **Create database**. Name it exactly `trivialkits-counter`. Create it.
3. Open the database and go to the **Console** tab.
4. Paste everything from `schema.sql` into the box and run it.
5. You should see a message that the query ran. This created four counters, all at 0.

## Step 3. Create the Worker

The Worker is the small program that receives the counts.

1. In the left menu, open **Workers & Pages**, then **Create**, then **Create Worker**.
2. Name it exactly `trivialkits-counter`. Tap **Deploy**. This puts a starter program in place.
3. Tap **Edit code**.
4. Delete everything in the editor and paste everything from `worker.js`.
5. Tap **Deploy** again.

## Step 4. Connect the Worker to the database

1. Open the Worker you just made, then **Settings**, then **Bindings**.
2. Tap **Add**, then choose **D1 database**.
3. Set the variable name to exactly `DB` (capital letters).
4. Choose `trivialkits-counter` as the database. Save and deploy.

## Step 5. Copy the Worker address

On the Worker's page you will see an address that looks like this:

`https://trivialkits-counter.something.workers.dev`

Copy it. You need it in the next step.

If you open that address in a browser, you should see **Not allowed**. That is correct. The Worker only accepts requests from trivialkits.github.io, so everything else is turned away. Seeing this message means it is running.

## Step 6. Tell the site about it

1. On GitHub, open the repo `trivialkits.github.io`, then the folder `assets`, then the file `counter.js`.
2. Tap the pencil icon to edit.
3. Near the top, find this line:

   `var ENDPOINT = '';`

4. Put the address between the quotes, with no slash at the end:

   `var ENDPOINT = 'https://trivialkits-counter.something.workers.dev';`

5. Commit the change to the main branch. The site updates in a minute or two.

## Step 7. Check that it works

1. Open **trivialkits.github.io/image-compressor/** and compress one image. Download it.
2. Repeat until you have processed 10 files in total. A batch of 10 images in one go counts as 10.
3. Open the home page. You should see the line with the numbers.

If the line doesn't show up:
- Refresh the page, or wait a minute. The home page may keep the numbers for up to a minute.
- Check that the address in `counter.js` is exact, with `https://` at the start and no slash at the end.
- Check that the binding in Step 4 is named `DB`, in capitals.
- Open the browser's developer console on the page. A red message mentioning "CORS" or "403" means the page is not served from `trivialkits.github.io`. This happens if you test from a different address.

## Changing things later

- **Show the numbers sooner or later:** change `SHOW_FROM` in `assets/counter.js`. It is 10 now.
- **Start from zero again:** in the Cloudflare database Console, run `UPDATE counters SET value = 0`.
- **Turn the counter off:** put `''` back as the `ENDPOINT`. The site stops sending and hides the numbers.
- **Visitors who turn on Do Not Track in their browser** are not counted and see no numbers. That is intended.

## Good to know

- The counter is a nice touch, not an audit. Anyone technical could send fake counts to the Worker. Each request is capped (200 files, 5 GB), so one request can't change the numbers much. Don't use these numbers for anything that needs to be exact.
- The numbers belong to whoever owns the Cloudflare account. Keep the login with the project.
