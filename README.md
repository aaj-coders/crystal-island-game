# Crystal Island: Riftfall

**Original voxel-tactical survival and battle game — browser prototype.**

## Current build
Phase 1 provides a Three.js 3D island, third-person player controller, keyboard and touch movement, and responsive HUD placeholders.

## Step 1 performance pass
- All block props reuse one unit-cube geometry, reducing repeated GPU geometry allocations.
- Mobile rendering caps pixel ratio and disables real-time shadow maps to reduce GPU load.
- Adaptive render resolution steps down when frame times are high and recovers gradually when performance is stable.
- Desktop retains antialiasing and shadows, with a smaller shadow map.

## Controls
- Desktop: WASD / arrows to move, mouse drag to rotate camera, Shift to sprint, Space to jump.
- Mobile: landscape orientation, left joystick to move, drag to rotate camera, Jump button.

## Run
Open the GitHub Pages site or serve the project root with any static HTTP server. Three.js is loaded from jsDelivr, so an internet connection is required.

## Known limitations
This is still a prototype. Mining, crafting, combat, persistence, multiplayer, bots, matchmaking, and ranks are not implemented yet. Mobile performance must be measured on real devices; adaptive resolution is a safeguard, not a guaranteed frame rate.
