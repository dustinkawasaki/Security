# VEXORA vehicle damage and recovery

## Added simulation modules
- `engine/vehicles/VexoraVehicleDamageSystem.js`: abstract collision damage, body zones, component condition, tire pressure/flat/burst states, diagnostics through returned state, and repair methods.
- `VexoraRecoverySystem`: trailer/truck deployment, lowered bed and ramps, loading by winch/push/drive, securing, release, unloading, and pushing a disabled vehicle.

## Design rules
- Collision results depend on game-side speed, mass, impact zone, and surface category.
- Body deformation values are intended to drive later mesh deformation and damaged-part visuals.
- Tire states and component condition are game values, not engineering predictions.
- Recovery equipment must be physically animated in the scene. The state machine does not teleport a vehicle or create the 3D ramps, winch, straps, or truck model by itself.
- The next integration step is to connect these classes to the active Three.js vehicle objects, collision callbacks, wheel meshes, animation clips, UI and save data.
