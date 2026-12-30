# Dead Air: Zombie Sim

**60,000 zombies. One helicopter. A crowd simulation powered by Blood and WebAssembly.**

### [Play the live game](https://zombiesim.pages.dev/)

Dead Air is a stylized browser arcade shooter set above a night-time town
square. Take the door gunner's seat, watch the horde move below, and defend the
streets with a minigun and rockets.

## Blood at the heart of the horde

The simulation is written in [Blood](https://blood-lang.org/), an early
pre-alpha language that compiles to native code and WebAssembly. Blood handles
the crowd's movement, density-based separation, spatially indexed hits,
knockback, and respawning. React and Three.js handle the interface and 3D scene.

The host allocates the simulation buffers in Wasm linear memory and passes
them to Blood's exported functions. Each zombie occupies eight `f32` values:
position, horizontal velocity, vertical velocity, state, and a visual variant.
Three.js reads the same memory through an instanced attribute, uploading it to
the GPU each frame without serializing individual zombies.

Here's the grid lookup from [`zombie_sim/main.blood`](zombie_sim/main.blood):

```blood
fn cell(x: f32, z: f32) -> u64 {
    let cx = std.f32.clamp((x + 128.0) * 0.25, 0.0, 63.0).to_u64()
    let cz = std.f32.clamp((z + 128.0) * 0.25, 0.0, 63.0).to_u64()
    cz * GRID + cx
}
```

The grid also narrows the search for nearby zombies when a weapon fires. Blood
exports the rocket operation to the browser:

```blood
@export("fire_rocket")
pub fn fire_rocket(mut data: [f32], grid: [f32], x: f32, z: f32, radius: f32) -> u32 {
    fire(mut data, grid, x, z, radius, 13.0)
}
```

The horde is rendered with a single `THREE.InstancedMesh`; the HUD reports
live simulation time, frame rate, eliminations, and Wasm bundle size. The
simulation uses preallocated buffers, while the JavaScript effects and renderer
may allocate. Frame rate depends on the browser and GPU.

## Controls

| Input | Action |
| --- | --- |
| Move mouse | Aim |
| Hold left mouse button | Fire minigun |
| Right mouse button or Space | Fire rocket |
| Camera view button | Switch between door gunner and exterior views |
| Reset horde button | Restore all 60,000 zombies |
| Endless wave button | Toggle respawning |

## Run locally

**Requirements:** Node.js 20.19+ (20.x) or 22.12+, Blood 0.0.28, and `wasm-ld`.
See the [Blood getting-started guide](https://blood-lang.org/) for installation.

```sh
cd web
npm ci
npm run build
npm run preview
```

The build compiles the Blood engine to `web/public/zombie.wasm`, then builds the
frontend into `web/dist`. It finds `blood` on `PATH` or in `~/.blood/bin`.

For development, run `npm run build:wasm` once, then `npm run dev`. Rebuild the
Wasm after changing Blood code. To run the simulation tests:

```sh
cd zombie_sim
PATH="$HOME/.blood/bin:$PATH" blood test
```

## Deploy

Build locally and publish `web/dist` as a static site, for example with
`npx vercel --prod dist` or `npx wrangler pages deploy dist` from `web/`.
Alternatively, install Blood 0.0.28 in the hosting build environment and set the
project root to `web`, the build command to `npm run build`, and the output
directory to `dist`. Do not deploy the Vite development server.

This is an arcade prototype: the crowd uses coarse density-based separation and
radial hits rather than per-limb ragdolls or per-zombie health.
