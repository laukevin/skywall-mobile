# Skywall Rush

Open **Skywall-Rush.html** in a WebGL browser. It includes all assets and runs offline.

The color manga renderer uses depth outlines, screentone shading and animated speed lines.

Use left/right arrows to select a figure, move between lanes and follow turns. Jump with Up or Space. Enter starts a run and Escape pauses. Touchscreens retain native Left, Jump and Right buttons for two-thumb play. An upward playfield swipe always jumps.

**Tilt steering is optional on coarse-pointer touch devices.** Tap **Enable tilt** and, when a browser requests it, approve motion/orientation access. Permission is requested only by that explicit tap; denial, rejection, or a missing API leaves a retriable **Retry tilt** button and the normal fallback controls. Right and left tilts move one lane at a time: a 12° change from neutral engages, and returning within 5° rearms. Hold your device comfortably when enabling, starting/resuming, or rotating; the first valid reading becomes neutral without moving. Holding a tilt does not repeat a lane command; recenter between lane changes. Tilting never starts or resumes a run, and pause, blur, page lifecycle, camera resets, graphics loss, menus, and the preview/dialog block steering. Pause/resume clears calibration so a late sensor sample cannot make a ghost move. Turn commitment and reversed-camera steering continue through the same `move()` code as buttons and keys, so lane bounds and vertical-crack timing are unchanged.

With calibrated tilt enabled, horizontal canvas movement does not steer: use the screen-relative device roll or either native steering button. With tilt off, denied, unavailable, or still waiting for permission or motion data, horizontal swipes remain the fallback steering control. Swipe up in every tilt state to jump; a stationary second canvas finger does not inhibit this. The tilt button remains an ordinary native tabbable button; Space and Enter activate it without simultaneously jumping or pausing. Recalibrate at any time by disabling and re-enabling tilt.

Each bend accepts a matching press or swipe from the start of the preceding gap through the midpoint of the curve. The gold edges turn green when the input registers. You can change lanes again freely. With no matching input you drift out toward the parapet and lose the run at the midpoint.

The camera flips on the first gap jump and every other gap jump after that. It stays in front through the bend. Left and right reverse for lanes, turns and swipes. The small mirrored view shows the road ahead. Space and Up still jump.

Speed rises from 23 to 35 m/s over 600 metres. A collision with a giant or an unpowered hit on a barricade brings the pursuer closer. Eren in Attack Titan form chases humans. Levi chases Titans until the Rumbling. A warning shows who is close and how long the danger lasts. Take another hit within four seconds and you're caught. Transforming clears the warning immediately. Falling or missing a turn ends the run even during a power-up.

Switching away pauses the run. If the browser temporarily loses its WebGL context, the game freezes the simulation until graphics return. Resume continues at the same spot with a lower rendering resolution cap for the rest of the session.

Humans dodge giants. Titan forms collect people. The first power-up appears at 38 metres. Later pickups are 700 or 840 metres apart. Gaps and turns still matter during a power-up.

Armin becomes the Colossal Titan, Zeke becomes the Beast Titan, and Pieck becomes the Cart Titan. Eren first becomes the Attack Titan and gets one extra chance to pick up a red-ringed orb 107 metres later. That orb transforms the Attack Titan into the Founding Titan for ten seconds and summons eight Colossal Titans. Starting as the Attack Titan gives direct access to that transformation.

## Character art and motion

Reiner Braun is a sixth selectable character. The Armored Titan is his powered
form, with the existing ten-second duration and pickup/refund rules. The
front-of-play Titan countdown is removed; the boost itself has not changed.
His original generated source artwork, optimized portrait and full-body image,
and generation provenance are in `art/reiner/`. The optimized artwork is embedded
in the source and the standalone HTML; the original source PNG is retained only
in its project asset folder.

Select a figure or its nameplate to see a close-up. Drag to turn the model. Use **Titan Form** and **Runner** to switch between the two forms, or browse with the arrows. Back returns to the lineup. The keyboard shortcuts are V to open the viewer, Space to switch form and Escape to exit. This preview leaves your starting form and power-ups untouched.

[The portrait gallery](portraits.jpg) is captured directly from the interactive viewer. The [motion reel](cast-motion.mp4) shows the models at reduced stride speed. Neither file is needed to play.

The portraits combine sculpted facial features with illustrated contours. `portraits.js` paints the skin, cheek details, brows and mouth drawings. `eyes.js` animates the human eyelids and gaze and shades the irises. `titan-art.js` uses painted masks to fit that shader to each Titan. `viewer.js` frames the live models for close inspection.

`motion.js` controls the two-bone leg solver, elbow movement and fabric folds. The Cart has four independently timed paws, and the Founding Titan moves its ribs in sequence. Hero animation uses the simulation clock so pause and resume preserve the pose.

## Development

Open index.html to use the source files. Run `python3 bundle.py` after editing to regenerate the single-file game. The renderer uses Three.js, with instanced meshes for the army and steam. The wall bends in turn-local coordinates once per affected tile. Only rigid transforms change while rounding that turn.

The WebAssembly module is embedded in bend.js. Browsers that block WebAssembly use the JavaScript implementation. After editing bend.wat, run `node build-bend.cjs` and rebuild the bundle. The builder uses the pinned WABT compiler through npx.

Run `node benchmark-bend.cjs` to check both implementations against the original vertex calculations and time the isolated bend routine. For a browser smoke test, install Playwright in a separate directory and use an installed Chrome browser.

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" playwright @axe-core/playwright
NODE_PATH="$deps/node_modules" node smoke.cjs
NODE_PATH="$deps/node_modules" node mobile.cjs --source
NODE_PATH="$deps/node_modules" node mobile.cjs
NODE_PATH="$deps/node_modules" node responsive-regressions.cjs
NODE_PATH="$deps/node_modules" node hud-animation-regressions.cjs
NODE_PATH="$deps/node_modules" node zoom-restoration-regressions.cjs
NODE_PATH="$deps/node_modules" node tilt-regressions.cjs
NODE_PATH="$deps/node_modules" node reiner-regressions.cjs
NODE_PATH="$deps/node_modules" node controls.cjs
NODE_PATH="$deps/node_modules" node wall-cup.cjs
NODE_PATH="$deps/node_modules" node portraits.cjs --sheet
```

The mobile test checks source and standalone builds with two-thumb buttons, exact-once taps, native keyboard activation, independent pointer ownership, cancellations and page lifecycle handling. It captures six phone/tablet viewports, verifies safe areas and target sizes, and exercises 200% text and true browser scale 2 without resetting browser zoom while checking focus or activation. Course selection and records retain visible keyboard focus; the bounded records table is also keyboard-scrollable. Settled fine-pointer pursuit geometry is checked under both default and emulated side/top safe-area insets. Screenshots and other temporary artifacts stay outside the repository.

The HUD animation test checks both entries, six viewports and coarse/fine pointers. It freezes the actual `closeIn` CSS animation at 0, 55, 110, 165 and 220 ms with loaded fonts, verifies the pursuit card stays clear of touch controls throughout entry, and preserves the settled pursuit-card/control spacing. It also validates the project-relative source icon, its embedded standalone counterpart and their decoded SVG dimensions.

The smoke test steers all six runners through 1,850 metres with key events. It checks transformations, pursuit, hazard interactions, both turn directions and jump timing. The controls test drives Chrome with keyboard and emulated touchscreen input, including pause, retry, late steering and the reversed camera. It also forces a WebGL interruption mid-bend and verifies that the run survives recovery.

The tilt suite covers permission grants, denials, rejection, unsupported APIs, repeated activation, 12°/5° hysteresis, finite baseline calibration, invalid samples, portrait/landscape/legacy rotation and reversed-camera sign routing, retained buttons/keyboard, exact-once two-finger upward swipes, and pause/lost/dialog/blur/WebGL cleanup. It runs against source and a standalone HTML copy in an isolated directory without adjacent assets, and writes 320/390/844 screenshots to an external temporary directory. The suite probes `Emulation.setDeviceOrientationOverride`; that method is unavailable in the installed Chrome CDP. Its orientation tests therefore explicitly dispatch **untrusted synthetic events** (with native touch input for gestures), and the pure thresholds and rotations are also tested without a scene. They are not physical-sensor, iOS permission-dialog, or hardware validation. The tilt state/status is exposed through the native button and its described status region; no production test bypass is needed.

The portrait test checks all runner and transformation pairings at desktop and phone sizes. Omit `--sheet` to skip writing `portraits.jpg`.
