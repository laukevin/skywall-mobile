"use strict";
// Steering emits screen-space directions through move(), which already handles
// camera reversal. No sensor reading starts/restarts the game or changes time.
function tiltControls({ element, status, enabled, playing, move }) {
  const TILT_DEGREES = 12,
    RECENTER_DEGREES = 5;
  let state = "off",
    listening = false,
    requesting = false,
    requestVersion = 0,
    calibratedAngle = null,
    origin = null,
    latched = 0;
  const button = element("tilt"),
    buttonLabel = button.querySelector("span");
  let lastUpdate = "";

  function orientationAngle() {
    const raw = screen.orientation?.angle ?? window.orientation ?? 0;
    return ((raw % 360) + 360) % 360;
  }
  function screenAngle(beta, gamma, angle) {
    const radians = (angle * Math.PI) / 180;
    return gamma * Math.cos(radians) + beta * Math.sin(radians);
  }
  function reset() {
    calibratedAngle = null;
    origin = null;
    latched = 0;
    update();
  }
  function update() {
    const visible = enabled();
    const running = state === "enabled" && playing();
    // Do not recreate live-region text for every silent/inactive sensor event.
    const fingerprint = [
      visible,
      state,
      requesting,
      running,
      calibratedAngle !== null,
    ].join();
    if (fingerprint === lastUpdate) return;
    lastUpdate = fingerprint;
    element("tiltControls").hidden = !visible;
    button.setAttribute(
      "aria-pressed",
      String(state === "enabled" || state === "requesting"),
    );
    button.setAttribute("aria-busy", String(requesting));
    button.disabled = requesting;
    const labels = {
      off: "Enable tilt",
      requesting: "Requesting tilt…",
      enabled: running ? "Disable tilt" : "Tilt ready",
      unavailable: "Retry tilt",
    };
    if (buttonLabel.textContent !== labels[state])
      buttonLabel.textContent = labels[state];
    const message =
      state === "off"
        ? "Optional tilt · Buttons / swipes available"
        : state === "requesting"
          ? "Requesting permission…"
          : state === "unavailable"
            ? "Tilt unavailable · Use buttons or swipes"
            : !running
              ? "Tilt ready · Neutral set on run start"
              : calibratedAngle === null
                ? "Waiting for motion · Buttons / swipes available"
                : "Tilt on · Center to steer again · Up jumps";
    if (status.textContent !== message) status.textContent = message;
  }
  function listen() {
    if (listening) return;
    window.addEventListener("deviceorientation", onOrientation);
    listening = true;
  }
  function unlisten() {
    if (listening)
      window.removeEventListener("deviceorientation", onOrientation);
    listening = false;
  }
  function unavailable() {
    requestVersion++;
    unlisten();
    requesting = false;
    state = "unavailable";
    reset();
  }
  function disable() {
    requestVersion++;
    unlisten();
    requesting = false;
    state = "off";
    reset();
  }
  function onOrientation(event) {
    if (state !== "enabled") return;
    const angle = orientationAngle();
    if (!playing()) {
      reset();
      return;
    }
    const beta = event.beta,
      gamma = event.gamma;
    if (![beta, gamma].every(Number.isFinite)) return;
    // A rotation or newly active run consumes a fresh neutral sample. Never
    // carry a queued tilt through pause, graphics loss, a dialog, or a menu.
    if (calibratedAngle !== angle) {
      calibratedAngle = angle;
      origin = screenAngle(beta, gamma, angle);
      latched = 0;
      update();
      return;
    }
    const delta = screenAngle(beta, gamma, angle) - origin;
    if (Math.abs(delta) <= RECENTER_DEGREES) latched = 0;
    if (Math.abs(delta) >= TILT_DEGREES) {
      const direction = Math.sign(delta);
      if (latched !== direction) move(direction);
      latched = direction;
    }
  }
  button.addEventListener("click", async () => {
    if (state === "enabled" || requesting) return disable();
    if (!enabled() || !("DeviceOrientationEvent" in window)) {
      unavailable();
      return;
    }
    const version = ++requestVersion;
    try {
      requesting = true;
      state = "requesting";
      reset();
      // iOS requires this call to occur synchronously within the button's
      // user-activation stack. Await it before observing any sensor data.
      const permission = await DeviceOrientationEvent.requestPermission?.();
      if (version !== requestVersion) return;
      if (permission === "denied") {
        unavailable();
        return;
      }
      requesting = false;
      state = "enabled";
      listen();
      reset();
    } catch {
      if (version === requestVersion) unavailable();
    }
  });
  window.addEventListener("resize", reset);
  window.addEventListener("orientationchange", reset);
  reset();
  return {
    reset,
    update,
    // Horizontal swipes work while awaiting permission or a finite neutral.
    // Only a calibrated, enabled coarse-pointer controller replaces them.
    blocksHorizontalSwipe: () =>
      enabled() && state === "enabled" && calibratedAngle !== null,
    inspect: () => ({ state, calibratedAngle, origin, latched, listening }),
  };
}
