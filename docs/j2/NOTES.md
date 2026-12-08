# J2 fair A/B gate tool (2026-12-08)
tools/j2/fair_gate.js A B N: N pairs, ABBA order (A B, B A, ...), one browser, fresh context per run, gate2.js flow + the check's REC.
Control on 0864549994c5 (same bytes as fairA.html / fairB.html, untracked copies in builds/e4b): docs/j2/fair_same_08645499_x25.txt
- A 8 of 25 runs with an entry >= 4 ms, B 8 of 25; per entry 2/0 6 vs 6, 0/0 2 vs 2; Fisher p 1.000. Equal: the tool is fair.
- Noise band at this rate (0.32, n 25): 95% band of the difference about +-0.26 (+-6 runs of 25). A fix must reach about 2 of 25
  or fewer (Fisher p < 0.05 against 8 of 25) to count as better.
- Seen in the log: position in pair 10 vs 6 over; pairs 1-12 12 over, pairs 13-25 4 over: fails cluster early in a browser's life,
  which is what made "the build run second" look worse in gate2 (it was not run order alone). ABBA cancels both.
- Rate here (0.32) is higher than the suite's ~1 in 15: many pages in one browser. Compare builds only inside one fair run.
