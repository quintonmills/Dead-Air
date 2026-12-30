<div align="center">

# Dead Air: Zombie Sim

**60,000 zombies. One helicopter. A crowd simulation powered by Blood and WebAssembly.**

**[Play the Live Game →](https://pages.dev)**

<img width="300" height="472" alt="demo" src="https://github.com/user-attachments/assets/4a23c0b5-5e6c-45a1-b316-35d1b8545518" />

</div>

Dead Air is a stylized browser arcade shooter set above a night-time town square. Take the door gunner's seat, watch the horde move below, and defend the streets with a minigun and rockets.

> **Note:** This is an arcade prototype—the crowd uses coarse density-based separation and radial hits rather than per-limb ragdolls or per-zombie health.

---

## Architecture

The simulation engine is written in [Blood](https://blood-lang.org), an early pre-alpha language that compiles to native code and WebAssembly, while React and Three.js power the UI and 3D scene.

* **Zero-copy Wasm memory:** The host allocates simulation buffers in Wasm linear memory and passes them to Blood's exported functions. Each zombie occupies eight `f32` values (position, horizontal velocity, vertical velocity, state, and visual variant). Three.js reads that same memory via an instanced attribute, uploading it to the GPU each frame without serializing individual entities.
* **Instanced rendering & telemetry:** The entire horde renders in a single `THREE.InstancedMesh`. The HUD tracks live simulation time, frame rate, eliminations, and Wasm bundle size. *(The simulation uses preallocated buffers, while JavaScript effects and the renderer may allocate; frame rate depends on your browser and GPU.)*

### Spatial Grid & Combat

Blood uses a uniform spatial grid in [`zombie_sim/main.blood`](zombie_sim/main.blood) to handle crowd separation and narrow down hit detection when weapons fire:

```blood
fn cell(x: f32, z: f32) -> u64 {
    let cx = std.f32.clamp((x + 128.0) * 0.25, 0.0, 63.0).to_u64()
    let cz = std.f32.clamp((z + 128.0) * 0.25, 0.0, 63.0).to_u64()
    cz * GRID + cx
}
```

Weapon impacts call directly into exported Wasm functions such as `fire_rocket`:

```blood
@export("fire_rocket")
pub fn fire_rocket(mut data: [f32], grid: [f32], x: f32, z: f32, radius: f32) -> u32 {
    fire(mut data, grid, x, z, radius, 13.0)
}
```

---

## Controls

| Input | Action |
| :--- | :--- |
| **Move mouse** | Aim |
| **Hold left mouse button** | Fire minigun |
| **Right mouse button** or **Space** | Fire rocket |
| **Camera view button** | Switch between door gunner and exterior views |
| **Reset horde button** | Restore all 60,000 zombies |
| **Endless wave button** | Toggle respawning |

---

## Local Development

### Prerequisites
* **Node.js** 20.19+ (20.x) or 22.12+
* **Blood** 0.0.28 (see the [Blood getting-started guide](https://blood-lang.org))
* **`wasm-ld`**

### Build & Preview
```sh
cd web
npm ci
npm run build
npm run preview
```
The build compiles the Blood engine to `web/public/zombie.wasm` (looking for `blood` on `PATH` or in `~/.blood/bin`) and bundles the frontend into `web/dist`.

### Dev Server
For active frontend iteration, compile the Wasm module once and start the Vite dev server (re-run `build:wasm` whenever you edit `.blood` files):
```sh
cd web
npm run build:wasm
npm run dev
```

### Run Simulation Tests
```sh
cd zombie_sim
PATH="$HOME/.blood/bin:$PATH" blood test
```

---

## Deployment

Build locally and publish `web/dist` as a static site (do not deploy the Vite dev server):

* **Vercel:** Run `npx vercel --prod dist` from `web/`
* **Cloudflare Pages:** Run `npx wrangler pages deploy dist` from `web/`
* **CI / Hosted Build:** Install Blood 0.0.28 in your build environment, set the project root to `web`, the build command to `npm run build`, and the output directory to `dist`.
