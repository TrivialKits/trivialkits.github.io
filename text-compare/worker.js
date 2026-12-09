/* Runs the comparison off the main thread, so long texts never freeze the page. */
importScripts('../assets/vendor/diff.min.js', 'compare.js');

self.onmessage = function (e) {
  var d = e.data;
  try {
    self.postMessage({ id: d.id, result: TextCompare.compare(self.Diff, d.a, d.b, d.opts) });
  } catch (err) {
    self.postMessage({ id: d.id, error: String(err && err.message || err) });
  }
};
