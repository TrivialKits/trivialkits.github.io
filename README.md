# TrivialKits

Free tools for everyday file jobs. No sign-up, no ads, nothing to install. Everything runs in your browser, so your files stay on your device.

Think of it like a public water fountain. You walk up, use it, and carry on.

## Tools

- **PDF Combiner & Compressor**: https://trivialkits.github.io/pdf-combiner/
  Merge PDFs in any order, or make them smaller. Keep text re-saves the images and repacks the file, so text and layout stay as they are. Flatten turns each page into an image when you need a strict size.

- **Image Compressor**: https://trivialkits.github.io/image-compressor/
  Shrink images to a target size, resize them, or switch between JPEG, WebP and PNG. Do a batch and download it as a ZIP, with before and after sizes for each image.

## Structure

```
index.html          home page
pdf-combiner/       one folder per tool
  index.html
image-compressor/
  index.html
assets/             logos and counter.js
counter-worker/     the small server that keeps the counter
```

## Add a tool

Create a folder with an `index.html` inside, then copy a card block in the root `index.html` and point it at the new folder. The link becomes `https://trivialkits.github.io/<folder>/`.

## Counter

The site can show how many files were processed and how much space was saved. A small Cloudflare Worker keeps four numbers and nothing else. Each download sends the tool name, the number of files and the sizes before and after. It never sends file names or file content, and it is skipped when the browser has Do Not Track on.

Setup is in `counter-worker/README.md`. Until `ENDPOINT` is set in `assets/counter.js`, the site sends nothing and shows no numbers. The numbers stay hidden until 10 files have been processed.

## Analytics
Anonymous visit stats (PostHog, EU, no cookies, no session replay, off for Do Not Track) help decide how to improve the tools. They never include file names, file contents or typed text. What is measured and why: `docs/ANALYTICS.md`. Code: `assets/analytics.js`.

## Notes

- Each tool is one self-contained HTML file.
- Tools load a few libraries from a public CDN, so the first visit needs a connection. Most browsers cache them after that.
- Files are processed in the browser and never uploaded.
