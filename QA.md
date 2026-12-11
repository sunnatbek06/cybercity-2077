# Verification report

The final production build was verified on December 11, 2026 on macOS arm64, using Node.js 26.15.0, npm 11.21.3, and Google Chrome 159.0.8154.58. Playwright used a 1440 × 900 desktop viewport and Chromium mobile touch emulation.

| Check | Result |
| --- | --- |
| `npm install` | Passed with the pinned dependency versions. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed in strict TypeScript mode. |
| `npm run test` | 14 Vitest tests passed in two files. |
| `npm run build` | Passed. Vite emitted the static site into `dist/`. |
| `npm run test:e2e` | 12 Playwright tests passed against the production build. |
| Desktop browser spot checks | Fullscreen entered and exited in Chrome. Mouse lock engaged and released on an exploration-mode switch. |
| Visual inspection | 14 production-site captures reviewed, including the plaza, two district landmarks, rain, and mobile portrait and landscape. |

## Browser coverage

- Boot progress, boot skip, cinematic entry and skip, natural flyover completion, orbit, zoom, pan, and camera reset.
- Hover and click on 3D geometry, minimap selection, desktop movement, a street entrance interaction via E, and mobile touch movement.
- All eight lab inputs, data chips and achievements, persisted discoveries across reload, confirmed progress reset, database filters, keyboard focus return, and reduced motion.
- Landmark continuity across camera modes, Roboforge’s target-based chip award, and the rooftop preview on narrow screens.
- Neon night, rain and sunset, quality selection, performance display, sound enable and mute, absent WebGL 2, simulated context loss, and corrupt local storage.
- Landing and database article Axe scans using WCAG 2.0, 2.1 and 2.2 A/AA rules found no violations in those views. Mobile checks included both orientations and widths of 320 and 280 CSS pixels.
- Runtime checks found no uncaught page exceptions, console errors or failed local asset responses in the monitored flows. Chrome emitted one upstream Three.js Clock deprecation warning in the smoke run.

## Limits of verification

Mobile tests used Chromium emulation. Native Safari and Firefox, physical mobile GPU behavior, and a sustained 60 FPS target across devices remain unverified. Road reflections and volumetric lighting use real-time approximations. Vehicle routes are choreographed, and the landmarks are exterior exhibits. The build was verified locally.

## Screenshot index

| Screen | Production capture |
| --- | --- |
| Boot while the scene module was loading | [01-boot.png](screenshots/01-boot.png) |
| Arrival screen | [02-arrival.png](screenshots/02-arrival.png) |
| Central Plaza at the end of the cinematic | [03-central-plaza.png](screenshots/03-central-plaza.png) |
| City overview | [04-city-overview.png](screenshots/04-city-overview.png) |
| Street Explorer | [05-street-explorer.png](screenshots/05-street-explorer.png) |
| Drone View | [06-drone-view.png](screenshots/06-drone-view.png) |
| District information | [07-district-information.png](screenshots/07-district-information.png) |
| Nexus AI landmark | [08-nexus-ai.png](screenshots/08-nexus-ai.png) |
| Quantum Core landmark | [09-quantum-core.png](screenshots/09-quantum-core.png) |
| Interactive qubit lab | [10-qubit-lab.png](screenshots/10-qubit-lab.png) |
| Rainstorm at street level | [11-rainstorm.png](screenshots/11-rainstorm.png) |
| Sunset | [12-sunset.png](screenshots/12-sunset.png) |
| Mobile portrait | [13-mobile-portrait.png](screenshots/13-mobile-portrait.png) |
| Mobile landscape | [14-mobile-landscape.png](screenshots/14-mobile-landscape.png) |

For the boot capture, the test held the scene module request open to record the loading state before allowing the real download to finish. Other screenshots use the live page as it rendered from the production build.
