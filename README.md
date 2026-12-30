# Dead Air

A browser arcade prototype with a Blood/WebAssembly crowd simulation and a
Three.js renderer. The simulation owns no mutable globals: the host allocates
the interleaved zombie and grid buffers in Wasm memory and passes them to the
exports. The renderer binds the same zombie buffer as an instanced attribute.
Blood 0.0.28 and Node.js are required to rebuild the engine.

## Run

```sh
cd web
npm ci
npm run build
npm run preview
```

For development, run `npm run build:wasm` once and then `npm run dev`. Rebuild
the Wasm after changing Blood code. The build looks for `blood` on PATH or in
`~/.blood/bin`. Run the simulation tests with
`cd zombie_sim && PATH="$HOME/.blood/bin:$PATH" blood test`.

The game starts in the helicopter door-gunner's first-person view. Hold the
left mouse button to fire, and use right click or space for a rocket. The HUD
switches to the exterior camera, resets the horde, and enables endless respawning.

## Deploy

Build locally and publish `web/dist` as a static site, for example with
`npx vercel --prod dist` or `npx wrangler pages deploy dist` from `web/`.
Alternatively, install Blood 0.0.28 in the hosting build environment and set the
project root to `web`, the build command to `npm run build`, and the output
directory to `dist`. Do not deploy the Vite development server.

The simulation uses a coarse density grid and spatially indexed radial hits,
not per-limb ragdoll or per-zombie health. Frame rate and upload times depend
on the browser and GPU; the HUD reports measured values, not guarantees. The
Blood step uses preallocated buffers, while the JavaScript effects and renderer
may allocate.
