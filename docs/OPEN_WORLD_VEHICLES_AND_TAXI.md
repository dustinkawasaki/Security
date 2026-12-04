# VEXORA Open-World Vehicle & Taxi Prototype

This document records the first integrated vehicle/job slice in the Three.js browser prototype.

## Included in index.html

- Three procedural prototype vehicles with original fictional names and prices:
  - Veyronix City — €2,800
  - Auron Tourer — €18,400
  - Veltrax GT — €148,000
- Visible cockpit primitives: seats, dashboard, steering wheel and instrument display.
- Hinged front doors that open on entry and can be toggled while seated.
- Enter/exit interaction (E; F exits while seated).
- Engine on/off, door and light controls in the vehicle HUD.
- Basic throttle, reverse, steering and speed display using keyboard controls.
- A taxi job panel with accept, pickup/drop-off destinations, fare meter and completion reward.
- Transparent glazing for vehicle windows.

## Prototype controls

- Walk close to a vehicle and press E to enter.
- W/S accelerate and reverse; A/D steer.
- Use the vehicle HUD to start/stop the engine, toggle doors/lights, or exit.
- Press E or F to leave the vehicle.
- Accept a taxi fare from the Vexora Taxi panel, drive to the pickup point, then the destination.

## Important limitations

This is a first playable systems prototype, not a finished realistic vehicle simulator.
The current cars are procedural blockout meshes, not production 3D assets. Door animation is a simple hinge rotation. There are no authored engine recordings, gear-shift audio, suspension simulation, wheel steering/rotation, collision physics, damage, ownership/garage persistence, real phone app UI, or full taxi NPC passenger animation yet. The taxi passenger is represented by a destination trigger. The taxi panel is currently a temporary HUD surface, not yet integrated into the in-game smartphone.

The current browser demo should be tested on target devices after each integration. Avoid describing any feature as realistic or complete until it has been tested and replaced with authored assets/physics/audio.

## Next implementation order

1. Extract the inline vehicle code into engine/vehicles/VexoraVehicleSystem.js without changing behavior.
2. Add wheel rotation, steering angle, suspension, braking and collision handling.
3. Add a reusable interaction system and passenger NPC pickup/drop-off.
4. Add an in-game phone app shell and move taxi dispatch into it.
5. Add a modular tuning/garage system with cosmetic and handling upgrades.
6. Replace procedural blockouts with original licensed/custom 3D vehicle assets and recorded or licensed sound effects.
7. Add persistence for owned vehicles and taxi progression, keeping Story and Multiplayer saves isolated.
