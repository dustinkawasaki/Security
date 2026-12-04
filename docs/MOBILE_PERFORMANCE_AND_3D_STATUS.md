# Mobile performance pass — VEXORA CITY

## Changes integrated in index.html

- WebGL antialiasing disabled for lower GPU cost.
- Renderer prefers low-power GPU mode and caps device pixel ratio at 1.
- Shadow maps disabled; the previous large real-time shadow map was expensive on phones.
- Lighting and tone mapping simplified.
- City density reduced: fewer buildings, trees and streetlights.
- Road marking geometry reduced substantially.
- Render loop capped at approximately 30 FPS and skips rendering while the page is hidden.
- Mobile joystick is hidden in the main menu and shown after entering the game.

## Current 3D content

The browser prototype still uses procedural Three.js geometry:
- articulated player character,
- three basic car models with visible cabin/interior elements, doors, wheels and dashboard,
- procedural buildings, roads, trees and streetlights.

These are engine-generated prototype models, not imported photorealistic GLB/GLTF assets. No licensed or custom high-detail model pack has been supplied or added. The separate vehicle catalog is data, not a set of 3D meshes.

## Known limitations

- The city is still a compact prototype map, not a GTA-scale world.
- Vehicle and character collisions, pedestrian AI, missions and multiplayer are incomplete.
- The mobile pass has been committed but has not been measured on the user's exact phone. Thermal behavior and frame rate need an actual device test.
- The 30 FPS cap, reduced scene density and disabled shadows are intended to lower load, but cannot guarantee that every phone will run cool.
- Real high-detail 3D assets require actual model files and integration work; the current procedural models are placeholders.
