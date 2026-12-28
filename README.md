# CubeBuddy

Teaches anyone, from about age 8, to solve a 3×3 cube. React, TypeScript, Three.js and Tailwind CSS.

    npm install
    npm run dev      # work on it (the camera needs localhost or https)
    npm test         # moves, solvers, validation and photo reading
    npm run build    # one self-contained file: dist/index.html

## Where things are
- `src/cube/model.ts` – the 54 stickers, every move, and the check for impossible cubes
- `src/cube/coach.ts` – the layer-by-layer teacher (lessons 2 to 8)
- `src/cube/quick.worker.ts`, `src/lib/quick.ts` – short solutions, using cubejs (MIT)
- `src/cube/colours.ts` – colours and presets; `src/cube/scan.ts` – colour reading
- `src/three/` – the 3D cube; `src/ui/` – shared parts; `src/screens/` – one file per screen
- `src/lib/store.ts` – progress, saved in this browser only

Stickers store the side they belong to, never a colour, so any colour scheme works everywhere.
