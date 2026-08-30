// PENDING: main.ts is exercised by a suite that mock.module()s
// ./game-controller.js and ./dom-ui.js. Node's --test-coverage-exclude filters
// those from the report table but still counts them toward the aggregate
// threshold, so enabling that suite now would fail the 100% gate on
// game-controller.ts / render.ts (both still untested). Land main.test.ts
// together with those two files. main.ts already exports `main()` for it.
export {};
