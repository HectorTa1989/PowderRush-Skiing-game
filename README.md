# Powder Rush

Open **Powder Rush.html** in Chrome or Edge with WebGL 2 enabled. The game runs offline from that single file. Select a rider, pick a terrain and press **Drop in**.

| Terrain | Distance | Highlights |
| --- | --- | --- |
| Summit Ridge | 1.6 km | Wide daylight runs, chairlifts, long approaches |
| Ember Canyon | 2.0 km | Sunset, narrow rock spans, winding turns |
| Aurora Pass | 2.4 km | Steep banks, glowing tunnels, tighter turns through the forest |

## Ride

| Action | Keyboard |
| --- | --- |
| Carve on snow, spin in the air | A / D or left / right |
| Tuck on snow, frontflip in the air | W or up |
| Brake on snow, backflip in the air | S or down |
| Jump from snow or a rail | Space |
| Hold an Indy grab during flight | Shift |
| Pause / resume | Esc or P |
| Restart | R |
| Mute / unmute | M |

On touchscreens use the on-screen steering, tuck, brake, jump and grab buttons. Hold a steering button in the air to spin. Hold Tuck to frontflip or Brake to backflip.

The rider follows the mountain downhill automatically. Ride over turquoise arrows for a speed boost. Aim for the marked lip of a ramp to take off, then hold a direction in the air and release as you line up the landing. A gold ring gives points and another burst of speed.

Align your board with the beginning of a lime rail to grind. Ride the entire rail to earn a completion bonus. Chain air gates, tricks and grinds to raise your score multiplier up to 3×. A collision with a boulder or course edge breaks the chain. Personal bests and rider choice are stored in the current browser when local storage is available.

## Development

Use Node.js 22.12 or later and run `npm ci` to install locked dependencies.

- `npm run dev` starts Vite.
- `npm test` checks the simulation and scoring.
- `npm run build` bundles the game, artwork, fonts and third-party notices into **Powder Rush.html**.
- `node preview.js --finish` tests the built file in headless Chrome and writes screenshots to `qa/`. It requires Chrome installed locally.
- `node capture.js` records a silent gameplay preview using Chrome and FFmpeg when the output filename is available.

The game is single-player. It uses Three.js rendering, a fixed 120 Hz simulation and procedural rider animation. The cover and terrain illustrations were generated for this project. No footage from the reference videos is included.

## Mobile apps

The Android Kotlin and iOS Swift projects host the same bundled game in a system web view. This keeps the courses, graphics, animation, scoring, audio, and game logic shared with the browser version. WebGL 2 support is required. Saved scores and rider choices are stored separately on each device.

After editing the game, run `npm ci` and `npm run build` in the repository root before building either mobile app.

For Android, install Android Studio, SDK platform 36, and a compatible JDK. Open the `android` folder in Android Studio and build or run the app. Gradle copies the current standalone HTML into the app during the build. The minimum Android version is 8.0. A device with an up-to-date Android System WebView is recommended.

For iOS, use a Mac with Xcode and XcodeGen installed. From the `ios` folder run `xcodegen generate`, open `PowderRush.xcodeproj`, select a signing team and run on a device or simulator. The build copies the standalone HTML into the app bundle. The minimum iOS version is 15.0.
