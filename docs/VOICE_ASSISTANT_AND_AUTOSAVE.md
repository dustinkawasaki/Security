# Named voice assistant and autosave

## Personal assistant
Players can choose their assistant's display name, language and an available browser voice. Speech output uses SpeechSynthesis; speech input uses Web Speech API where supported and permission is granted. Browser/device support varies, so a text command fallback is needed.

Recognized examples include "Hey [Name], fahr mich nach Hause", "Beeil dich", and vehicle status questions. Parsing returns structured intents; it does not directly execute arbitrary code.

## Autonomous driving design
The voice layer only creates a navigation intent. Actual autonomous driving still needs a city road graph, lane/traffic-light rules, obstacle detection, vehicle-to-vehicle collision avoidance, route replanning and a driving controller integrated with Three.js. "Urgent" and "reckless" are fictional game driving styles with increased risk and damage consequences; no real-world driving advice is represented. The prototype should not promise zero collisions.

## Autosave
VexoraAutoSaveManager saves a supplied game-state snapshot every 300,000 ms (five minutes) and supports explicit named save slots. It wraps VexoraSaveStore, which currently uses browser localStorage and separates story and multiplayer namespaces. This is local to the current browser/device, not cloud sync or secure multiplayer persistence.

## Integration status
These are source modules only. They are not yet imported into index.html or connected to the existing vehicle movement, user interface, or complete game-state serialization.
