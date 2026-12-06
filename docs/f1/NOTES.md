# F1 (2026-12-07, owner pick "F1"): title warm-up texture uploads (index.html c7431ee0a4fd)

Cause: one split source's pages uploaded together in one title frame (11.6-20.8 ms of it; docs/a1/title_probe_bd041fec.txt,
rerun today docs/f1/title_probe_bd041fec_rerun.txt: frames 7-24 ms with texSubImage2D of 4-6 pages).
Removed by: GLX upPage / upLeft (one page per call; pages keep the version they hold); warmMain draws a source only when all its
pages are up; on moving screens (title without the front end, menus) one page per browser idle period (upIdle, UI.UP_IDLE_MS 8);
under the front end's dark, still loading screen (fe 'painted') and without requestIdleCallback the frame uploads single pages
until UI.WARM_SLICE_MS (4).
Proof: docs/f1/title_probe_f1.txt (only the first loading-screen frame and program-link frames remain over 4 ms).

Variants measured (E4c0b standalone, warm part = JIT warm-up window, gap limit 25 ms wall):
- bd041fec today: 6 of 6 PASS (docs/f1/e4c0b_x6_bd041fec_today.txt). The a1 baseline 3 of 6 FAIL did not repeat today.
- one page per idle period: 7 of 7 PASS (e4c0b_x7_onepage_v1.txt). But the warm-up ends at loop frame 39-49:
  E4c0 warm-up check FAIL (its no-front-end journey tapped at 400 ms, docs/f1/browser_f1.txt) and, with the front end, the splash
  began at 1.27-1.54 s (old 0.53-0.63 s).
- pages filling each idle period: 6 of 8 FAIL, warm gap 33 ms (e4c0b_x8_fillidle.txt). Cause: two or more pages per vsync.
- 1 Mpx budget per idle period: 3 of 8 FAIL, gap 33 ms (e4c0b_x8_1mpx.txt).
- kept: one page per idle period on moving screens + page slices under the dark loading screen: splash 0.59-0.70 s.
No requestIdleCallback (Safari): page slices, worst title frame 9.4-13.7 ms vs 18.1 old (/tmp probe, title_noidle).

Still open (not F1): the loading screen's first frame (flat canvas 1664x832, 2 pages) 26-41 ms, the first frame of the page;
F2 (entry Canvas2D slices) and F3 (Maglev finalize) not started.
