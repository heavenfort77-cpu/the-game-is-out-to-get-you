// a1 probe: playwright with extra trace categories (GC, compile, CPU samples); the trace buffer is kept in global.__TRACE
const pw = require('/opt/npm-tools/node_modules/playwright');
const EXTRA = ['v8', 'disabled-by-default-v8.gc', 'disabled-by-default-devtools.timeline', 'disabled-by-default-v8.compile', 'v8.execute', 'disabled-by-default-v8.cpu_profiler', 'gpu'];
module.exports = { chromium: { launch: async (o) => {
  const b = await pw.chromium.launch(o);
  const st = b.startTracing.bind(b), sp = b.stopTracing.bind(b);
  b.startTracing = (pg, opt) => st(pg, Object.assign({}, opt, { categories: (opt.categories || []).concat(EXTRA) }));
  b.stopTracing = async () => { const buf = await sp(); global.__TRACE = buf; return buf; };
  return b;
} } };
