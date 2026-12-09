Libraries used by the tools, hosted here so no page loads code from another site.

qrcode.js        qrcode-generator 2.0.4, Kazuhiko Arase, MIT licence (notice kept at the top of the file).
                 About 56 KB. Used by qr-code/.
diff.min.js      jsdiff (diff) 9.0.0, Kevin Decker, BSD 3-Clause (LICENSE-diff.txt). About 37 KB.
                 Used by text-compare/.

pdf.min.js,       pdf.js 3.11.174, Mozilla, Apache 2.0 (LICENSE-pdfjs.txt). About 1.4 MB together, loaded only when
pdf.worker.min.js someone opens a PDF in text-compare/ (reads the text inside the browser).

Fonts are in assets/fonts/ with their licences:
Inter (latin subset, variable)      OFL-Inter.txt
Mona Sans Expanded (variable)       OFL-MonaSans.txt
