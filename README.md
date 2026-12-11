# CYBERCITY 2077

**Explore the World of Tomorrow**

The future isn't coming. You're already inside it.

Cybercity 2077 is an original interactive 3D metropolis and an educational exhibition about eight fields of technology. Explore by orbiting the city, walking its streets, or flying a drone. Every district also has an HTML field guide and a working lab in the City Directory.

![Cybercity overview with the eight district landmarks and city map](screenshots/04-city-overview.png)

## Start locally

Use Node.js 22.13 or later in the 22.x line, Node.js 24.x, or Node.js 26 and newer. The lockfile records the dependency versions used for the verified build.

```sh
git clone https://github.com/sunnatbek06/cybercity-2077.git
cd cybercity-2077
npm ci
npm run dev
```

Open the localhost address printed by Vite. City audio starts muted. If WebGL 2 is unavailable, the opening screen leads to the directory and all eight labs.

### Production build

```sh
npm run build
npm run preview -- --port 4173
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The preview command serves the built `dist/`, including the self-hosted fonts and art.

## Navigation and controls

| Mode | Controls |
| --- | --- |
| Overview | Drag to orbit, scroll or pinch to zoom, right-drag or two-finger drag to pan. Select a landmark, map icon, or district card to inspect it. |
| Street | Move with WASD or arrow keys. Drag on the scene to look, or use the Lock mouse button. Hold Shift to run and press E when the entrance prompt appears. Escape releases mouse lock. |
| Drone | Move with WASD or arrow keys. Drag or lock the mouse to aim, use Space and C to ascend and descend, and hold Shift to boost. Settings includes a flight-speed slider. |
| Touch | Use pinch and drag in Overview, or the on-screen movement buttons in Street and Drone. The map and directory provide guided navigation. |
| All modes | Use the camera bar to switch modes, reset the active camera, set the weather, or enter fullscreen where available. |

Select **Enter city** for the flyover. **Skip boot** and **Skip cinematic** bypass their respective screens. The City Directory, Technology Database, and Mission Log are available from the top navigation. Open Settings to set graphics, sound, motion, or lightning preferences.

Switching camera modes keeps you near the landmark you’re exploring. **Reset camera** returns to the starting view for the current mode.

The **Discover the Future** mission awards 100 knowledge points for a discovery and 150 for completing its lab. Each lab completion also awards a data chip. Discoveries, chips, achievements, and settings use browser-local storage. Clear mission data in **Mission Log → Reset progress**. The audio permission remains session-based.

## Districts and labs

| Sector | Landmark | Lab |
| --- | --- | --- |
| 01 Nexus AI | Cognition Spire and rotating neural lattice | Vary demand and temperature in a fixed two-layer classifier. |
| 02 Quantum Core | Coherence Reactor and concentric rings | Set the polar angle and phase, compare X and Z measurements, and sample a qubit. |
| 03 Roboforge | Assembly Foundry and moving arm-and-conveyor cells | Control the rooftop arm with two joint sliders. Guide the gripper into the target to earn a data chip. |
| 04 Green Grid | Verdant Exchange, gardens, solar arrays and wind turbines | Balance modeled solar and wind generation against 120 kW of demand. |
| 05 Neuralink City | Parallax Lab and a holographic portal | Pan a simulated camera to compare fixed and world-anchored overlays. |
| 06 Skyport | Aero Terminal, elevated guideway and landing pad | Change density on a shuttle loop and inspect components of an automated vehicle. |
| 07 Cyber Shield | Sentinel Citadel and scanning security gates | Check a fictional practice password and compare guest and operator permissions. |
| 08 Orbital Gate | Horizon Launch Tower and a satellite model | Compare speed and period at different circular Earth orbit altitudes. |

The apps and infrastructure of 2077 are fictional. Each lab explains the assumptions in its educational model. The database makes the articles, reference links, and labs accessible without entering the 3D world. See [asset credits and sources](ATTRIBUTION.md).

## Architecture and rendering

- `src/data/` owns the district definitions, educational articles, city coordinates, weather labels, and graphics presets. The minimap and 3D world use the same sector coordinates.
- `src/city/` contains the seeded Three.js city plan, architecture batches, landmark geometry, WebGL lifecycle, spline traffic, weather shaders, and camera controls. Building footprints and elevated structures feed the street and drone collision checks.
- `src/components/` contains the HUD, dock, native dialogs, directory, knowledge base, mission log, and settings. The HTML views work even when the city fails to initialize.
- `src/simulations/` separates the reusable numerical models from the input controls and diagrams.
- `src/lib/` manages application state with Zustand, validates stored settings and progress, and synthesizes sound with Web Audio. The password lab keeps only its current input in component memory.
- `src/styles/` implements the custom responsive design using self-hosted Orbitron, Space Grotesk, and IBM Plex Mono. Lucide provides the interface icons.

Vite splits the WebGL code from the first UI load. The boot progress uses the page shell, opening image, city module, and first renderer frame as milestones. Three.js geometry and materials are batched by city block for frustum culling. Façades shade windows analytically, distant buildings use simplified geometry, traffic uses instancing, and rain uses a shader for streak motion. Auto quality starts from device signals and can lower the preset after sustained low frame rates. Low, Medium, and Ultra balance pixel ratio, traffic, shadows, and postprocessing differently.

Native dialogs manage focus and Escape. The app includes keyboard controls, a skip link, visible focus styles, a touch interface, and a separate directory. It follows system reduced-motion preferences by default and provides reduced motion and lightning controls in Settings.

## Checks

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright suite serves the production build on port 4173. Set `CYBERCITY_CHROME_EXECUTABLE` to use an installed Chrome executable. Tests cover the loading flow, 3D navigation, every lab, storage, fallback, and desktop and mobile layouts. `npm run screenshots` regenerates the desktop gallery. The mobile Playwright project also writes its screenshots to `screenshots/`. See [QA and screenshot index](QA.md).

GitHub Actions checks pull requests and pushes to `main` on Node.js 24. It runs lint, unit tests, and the production build with TypeScript checking. The desktop and mobile browser tests run in three groups with Low graphics as the starting preset for software rendering. Failed runs retain browser diagnostics. [CI workflow](.github/workflows/ci.yml)

## Static deployment

Upload the **contents of `dist/`** to a static host, such as a GitHub Pages artifact, Netlify, or Cloudflare Pages. For a build-based host, configure `npm ci && npm run build` and publish `dist`. Serve the files over HTTPS with standard JavaScript, CSS, WebP, and WOFF2 MIME types. Vite uses relative assets, so the same build can run under a subdirectory. Use an HTTP server when previewing locally. The application has one entry URL and needs no rewrite rule, credentials, or backend.

## Known limitations

- The opening image and district thumbnails are original generated illustrations. Exploration, weather, traffic, and the plaza are rendered in real time.
- Road reflections and volumetric lighting use shader and geometry approximations. Traffic follows choreographed paths and the city has exterior views. Lab diagrams use educational simplifications.
- The performance counter reports local rendering cadence. Native mobile Safari, Firefox, and a cross-device 60 FPS target are outside the verified test coverage. See the [QA report](QA.md) for the environment and console output.
- Offline installation and service-worker caching are optional follow-up work.
