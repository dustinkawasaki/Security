# VEXORA: RISE OF LEGENDS
## Engine foundation — technical blueprint

This repository currently contains a browser-based Three.js prototype. The long-term target is a cross-platform open-world game. This document defines the first engine foundation without pretending that a complete AAA engine already exists.

## Visual target
- High-end target: cinematic lighting, detailed materials, dense city blocks, reflections, believable animation and long view distance.
- Scalable target: the same world and gameplay on lower settings, with reduced shadows, effects, draw distance and render resolution.
- The target image is a visual direction, not a promise of current in-game fidelity.

## Architecture
1. **Vexora Core** — game loop, time, scene lifecycle and entity registration.
2. **World Streaming** — load nearby city cells, unload distant cells, and use lower-detail representations at medium distance.
3. **Interaction** — doors, interiors, shops, vehicles and usable objects.
4. **Character & Equipment** — characters, modular suits, stats, energy, abilities and progression.
5. **Vehicle System** — owned vehicles, traffic, vehicle entry/exit and fictional vehicle theft gameplay.
6. **Property System** — purchasable homes, interiors, ownership and persistent storage.
7. **Mission & Law System** — missions, wanted level, witnesses, security and consequences as fictional gameplay.
8. **Online Layer (later)** — authoritative server, player persistence, replication and server-side unique-hero rules.

## World streaming rules
- Divide the city into fixed-size cells.
- Keep a high-detail radius around the player.
- Keep a medium-detail ring beyond it.
- Unload cells outside the active radius.
- Keep mission-critical interiors and network-owned entities alive when required.
- Use occlusion, instancing and level-of-detail meshes to reduce rendering cost.
- Stream assets asynchronously and show a safe fallback while a cell is loading.

## First implementation milestone
The first code module is a renderer-independent cell streamer. It accepts callbacks to create and dispose cell contents, so it can be connected to the existing Three.js scene now and to a future engine backend later.

## Important platform reality
- Current prototype: browser-based Three.js; useful for learning and early experiments.
- Production PC/mobile: Godot or Unreal are practical engine options.
- Xbox: requires platform-holder approval, supported development hardware and a platform-specific build path. A browser demo on GitHub Pages is not an Xbox game.
- A custom AAA engine, photorealistic assets and a persistent multiplayer world require substantial development time and hardware.

## Development order
1. Stable core and streaming prototype.
2. Modular city blocks and reusable building/interior kits.
3. Player controller, interaction and vehicles.
4. Suit progression and hero origin missions.
5. Property ownership and economy.
6. Optimization profiles and mobile controls.
7. Multiplayer architecture and console feasibility.
