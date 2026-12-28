# VEXORA Smart Home

VEXORA Smart Home is being developed as a phone-first Android assistant with a separate web/PWA dashboard.

## Android app (early prototype)

The native Android project lives in `android/app`. The first prototype includes:
- German speech input through Android speech recognition.
- Text-to-speech replies.
- A user-enabled Android Accessibility Service.
- A visible on-screen banner while phone-control mode is active, with a STOPP button.
- Basic commands to open selected apps, scroll, go back, and read accessible text from the current screen.

This is an early prototype, not a finished all-purpose phone agent. The wake phrase “Hey VEXORA” with continuous background listening is not implemented yet. Speech input currently starts when the user taps the microphone button. Some apps and protected screens do not expose readable content to Android accessibility services.

## Permissions and safety

The user must manually enable VEXORA Handy-Steuerung in Android Settings. The service only performs commands after the user activates control mode. Stop it at any time using the visible STOPP button or the app. Message sending, purchases, account changes, and other sensitive actions are not automated in this prototype and must remain under the user's direct control.

## Build without a PC

GitHub Actions builds a debug APK in the cloud. Open the repository's **Actions** tab, choose **Build VEXORA Android APK**, and run the workflow. Download the artifact named `vexora-smart-home-debug-apk` from the completed run. No computer needs to stay on; the APK can be downloaded on an Android phone.

## Existing web app

The root `index.html`, `app.js`, and `style.css` files remain the browser/PWA interface. Its smart-home device controls are local demonstrations until real device integrations are configured.

## VEXORA AI Control Center

The consolidated product requirements, safety rules, target architecture, current limitations, and implementation roadmap are documented in [`docs/VEXORA_AI_MASTERPLAN.md`](docs/VEXORA_AI_MASTERPLAN.md). This is the source of truth for the Jarvis-style phone, smart-home, Xbox, PC, and TV assistant scope.
