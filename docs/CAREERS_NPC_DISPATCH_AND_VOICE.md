# VEXORA Career, NPC and Dispatch foundation

This commit adds reusable gameplay logic, not a fully connected online simulation.

## Careers
Taxi, bus, train, pilot, police, fire service, EMS and dispatch use the same application lifecycle:
not applied -> pending -> accepted/rejected. Duties are unavailable until accepted.
The current module exposes employer decisions for a prototype. In a real multiplayer game, only a trusted server/authorized employer player should be able to decide applications.

## NPC interaction
Passenger reactions are selected from abstract driving context (speed relative to a configured limit and driving style). NPC responses are short dialogue events. A UI and optional speech synthesis adapter must display/play them.

## Emergency calls
Calls create structured events for police, fire or EMS dispatch. This module does not connect players, place real phone calls, or route live audio.

## Multiplayer voice
Real player-to-player voice requires authenticated sessions, a signaling service, WebRTC media transport, permissions, push-to-talk controls, mute/block/report tools and moderation. It cannot be made functional by adding a browser button alone. Do not expose dispatch or radio channels to unauthorized users.

## World and vehicles
The career definitions declare vehicle categories, but do not yet create buses, trains, aircraft, motorcycles, interiors, passengers, physics, or vehicle audio. Those require separate 3D assets, simulation systems and integration into the Three.js scene.
