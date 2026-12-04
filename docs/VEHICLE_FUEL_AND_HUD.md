# VEXORA vehicle fuel and cockpit HUD

This update adds a first gameplay pass to the existing Three.js vehicle prototype.

## Included in index.html
- Per-vehicle fuel level and capacity.
- Fuel consumption while the engine is running; consumption increases with throttle/load and is higher for the sports car class.
- Empty tank prevents engine start and stops the engine when fuel runs out.
- Refuel button in the vehicle panel. The prototype currently refills the vehicle while stationary with the engine off and displays an estimated in-game cost.
- Dashboard readouts for speed (km/h), fuel, engine temperature and RPM.
- Basic temperature rise under load and cooling while the engine is off; high temperature displays an overheating warning and limits speed.
- Basic acceleration, coasting and steering response instead of instantly setting speed to the throttle target.

## Current limitations
- The refuel button is a temporary prototype interaction, not yet connected to a physical petrol station, fuel nozzle, payment account or PARTORA.
- The current view remains the existing third-person camera. The panel acts as a vehicle HUD; a true first-person cockpit camera, windshield-projected HUD and animated instrument cluster still need to be built.
- Vehicle meshes remain procedural placeholder models. No licensed real-world car model has been connected. Real brands/models require suitable asset licences and must be integrated individually.
- Driving and temperature values are gameplay approximations, not a validated physical vehicle simulation.
- The update does not add visible engine damage, realistic tire physics, or advanced suspension simulation.

## Next integration steps
1. Add gas stations to the city and a physical refuelling interaction.
2. Add first-person cockpit camera and instrument cluster.
3. Replace procedural placeholders with original or properly licensed vehicle assets.
4. Tune handling per vehicle class and test keyboard, touch and gamepad controls.
