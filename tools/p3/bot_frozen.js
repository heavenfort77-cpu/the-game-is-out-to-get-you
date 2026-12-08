// P3 mutation: a bot that never moves or slashes (the perf gate's "bot slashing" line must FAIL with it)
(function (root) { function makeBot() { return function () {}; } if (typeof module !== 'undefined') module.exports = { makeBot }; root.makeBot = makeBot; })(typeof globalThis !== 'undefined' ? globalThis : this);
