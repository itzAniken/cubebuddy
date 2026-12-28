import Cube from 'cubejs';
/** Two-phase solver (cubejs, MIT). Building its tables takes a few seconds, so it lives here. */
let ready = false;
self.onmessage = (e: MessageEvent<string>) => {
  try {
    if (!ready) { Cube.initSolver(); ready = true; }
    if (e.data) self.postMessage({ ok: Cube.fromString(e.data).solve() });
  } catch (err) { self.postMessage({ error: String(err) }); }
};
