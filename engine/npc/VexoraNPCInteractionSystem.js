const REACTIONS = {
  calm: ["Danke, so ist die Fahrt angenehm.", "Alles gut, wir haben genug Zeit."],
  fast: ["Könnten Sie bitte etwas langsamer fahren?", "Wir müssen uns nicht in Gefahr bringen."],
  late: ["Ich muss pünktlich ankommen. Schaffen wir das noch?", "Ich hoffe, wir kommen rechtzeitig an."],
  smooth: ["Danke für die ruhige Fahrt.", "So fährt es sich wirklich angenehm."]
};

export class VexoraNPCInteractionSystem {
  constructor({ speak = () => {}, dispatch = () => {} } = {}) {
    this.speak = speak;
    this.dispatch = dispatch;
    this.lastPassengerLine = 0;
  }
  passengerReaction({ speedKmh = 0, speedLimitKmh = 50, drivingStyle = "normal", passenger = "Fahrgast" } = {}) {
    let mood = "calm";
    if (speedKmh > speedLimitKmh * 1.25 || drivingStyle === "reckless") mood = "fast";
    else if (drivingStyle === "smooth") mood = "smooth";
    const lines = REACTIONS[mood];
    const line = lines[this.lastPassengerLine++ % lines.length];
    const event = { speaker: passenger, mood, text: line };
    this.speak(event);
    return event;
  }
  respondToNPC({ npcName = "Passant", topic = "greeting" } = {}) {
    const replies = {
      greeting: ["Hallo! Kann ich dir helfen?", "Guten Tag!"],
      directions: ["Ich kenne mich hier aus. Schau auf deine Karte.", "Das ist nicht weit von hier."],
      help: ["Was ist passiert? Soll ich Hilfe rufen?", "Brauchst du einen Notruf?"]
    };
    const choices = replies[topic] || replies.greeting;
    const event = { speaker: npcName, text: choices[Math.floor(Math.random() * choices.length)] };
    this.speak(event);
    return event;
  }
  placeEmergencyCall({ service, location, situation }) {
    if (!["police", "fire", "ems"].includes(service)) throw new Error("Unbekannter Notdienst.");
    const call = { id: crypto.randomUUID?.() || String(Date.now()), service, location, situation, status: "waiting_for_dispatcher", createdAt: Date.now() };
    this.dispatch(call);
    return call;
  }
}
