"use strict";
// Tilt input tests. An explicit CDP capability probe determines whether sensor
// events represent emulation. Synthetic Event/property injections test logic only.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { mkdtemp, readFile, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const assert = require("node:assert/strict");
const targets = [
  ["source", "index.html"],
  ["standalone", "Skywall-Rush.html"],
];
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const artifacts = await mkdtemp(join(tmpdir(), "skywall-tilt-"));
  const errors = [];
  let cases = 0;
  const passed = (name) => console.log(`${++cases}. ${name}`);
  try {
    const probe = await browser.newPage();
    const probeSession = await probe.context().newCDPSession(probe);
    let hardwareEmulation = false;
    try {
      await probeSession.send("Emulation.setDeviceOrientationOverride", {
        alpha: 0,
        beta: 0,
        gamma: 0,
      });
      hardwareEmulation = true;
    } catch {
      /* This desktop protocol has no genuine orientation-emulation method. */
    }
    await probe.close();
    console.log(
      `Hardware emulation: ${hardwareEmulation ? "available" : 'unavailable ("Emulation" method not found)'}`,
    );
    console.log(
      "The probe checks support; all remaining sensor events stay explicitly synthetic for this run.",
    );

    // Isolate orientation math/latching from rendering and simulation timing.
    const unit = await browser.newPage();
    await unit.goto("about:blank");
    await unit.addScriptTag({
      content: await readFile(join(__dirname, "tilt.js"), "utf8"),
    });
    const result = await unit.evaluate(async () => {
      document.body.innerHTML =
        '<div id="tiltControls"><button id="tilt"><span></span></button></div><div id="status"></div>';
      let allowed = true,
        angle = 0;
      Object.defineProperty(screen, "orientation", {
        configurable: true,
        get: () => ({ angle }),
      });
      window.DeviceOrientationEvent = class extends Event {
        static requestPermission() {
          return Promise.resolve("granted");
        }
      };
      const moves = [];
      const controller = tiltControls({
        element: (id) => document.getElementById(id),
        status: document.getElementById("status"),
        enabled: () => true,
        playing: () => allowed,
        move: (d) => moves.push(d),
      });
      document.getElementById("tilt").click();
      await Promise.resolve();
      const sample = (beta, gamma) =>
        dispatchEvent(
          Object.assign(new Event("deviceorientation"), { beta, gamma }),
        );
      const reset = async (degrees) => {
        allowed = false;
        controller.reset();
        angle = degrees;
        allowed = true;
        sample(0, 0);
      };
      sample(5, 7); // Finite nonzero neutral must not actuate.
      sample(5, 18.999);
      sample(5, 19);
      sample(5, 29);
      const deadzone = [...moves];
      sample(5, 31);
      const held = [...moves];
      sample(5, 11.999);
      sample(5, 19);
      const rearmed = [...moves];
      sample(5, 7);
      sample(null, -15);
      sample(NaN, -15);
      const invalid = [...moves];
      sample(5, -5);
      sample(5, 21);
      const directOpposite = [...moves];
      const signs = [];
      for (const [degrees, b, g, expected] of [
        [0, 0, 14, 1],
        [90, 14, 0, 1],
        [180, 0, -14, 1],
        [270, -14, 0, 1],
        [-90, -14, 0, 1],
      ]) {
        await reset(degrees);
        moves.length = 0;
        sample(b, g);
        signs.push(moves[0] === expected);
      }
      await reset(0);
      moves.length = 0;
      sample(0, -14);
      signs.push(moves[0] === -1);
      await reset(45);
      moves.length = 0;
      sample(Math.SQRT2 * 14, 0);
      signs.push(moves[0] === 1);
      allowed = false;
      const beforeInactive = moves.length;
      sample(0, 30);
      return {
        deadzone,
        held,
        rearmed,
        invalid,
        directOpposite,
        signs,
        inactive: moves.length === beforeInactive,
      };
    });
    assert.deepEqual(result.deadzone, [1]);
    assert.deepEqual(result.held, [1]);
    assert.deepEqual(result.rearmed, [1, 1]);
    assert.deepEqual(result.invalid, [1, 1]);
    assert.deepEqual(result.directOpposite, [1, 1, -1, 1]);
    assert(result.signs.every(Boolean));
    assert(result.inactive);
    passed(
      "12° actuation, 5° rearm, finite neutral, invalid and diagonal samples",
    );
    passed(
      "right/left at 0/90/180/270 and legacy -90; touch-disabled inputs block",
    );
    await unit.close();

    async function fixture(target, permission = "granted", options = {}) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        ...options,
      });
      const p = await context.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (e) => {
        if (e.type() === "error" || e.text().includes("WebGL: INVALID_"))
          errors.push(e.text());
      });
      await p.addInitScript((permission) => {
        window.requestAnimationFrame = () => 0;
        window.permissionCalls = 0;
        window.testTiltPermission = permission;
        window.syntheticOrientationEvents = 0;
        window.pendingTiltGrant = new Promise((resolve) => {
          window.grantTestTilt = () => resolve("granted");
        });
        class TestOrientationEvent extends Event {
          constructor(type, { beta = null, gamma = null } = {}) {
            super(type);
            this.beta = beta;
            this.gamma = gamma;
            syntheticOrientationEvents++;
          }
          static requestPermission() {
            permissionCalls++;
            if (testTiltPermission === "throw")
              return Promise.reject(new Error("Test sensor blocked"));
            if (testTiltPermission === "pending") return pendingTiltGrant;
            return Promise.resolve(testTiltPermission);
          }
        }
        if (permission === "unsupported") delete window.DeviceOrientationEvent;
        else {
          window.DeviceOrientationEvent = TestOrientationEvent;
          if (permission === "permissionless")
            TestOrientationEvent.requestPermission = undefined;
        }
      }, permission);
      await p.goto(pathToFileURL(join(__dirname, target)).href);
      await p.evaluate(() => {
        muted = true;
        frame(then);
        window.testJumps = 0;
        const oldJump = jump;
        jump = () => {
          testJumps++;
          oldJump();
        };
      });
      return { p, context };
    }
    const snapshot = (p) =>
      p.evaluate(() => ({
        mode,
        lane,
        front: frontView,
        selected: choice,
        jumps: testJumps,
        ...tilt.inspect(),
      }));
    const tilt = async (p, beta, gamma) => {
      const synthetic = await p.evaluate(
        ({ beta, gamma }) => {
          const event =
            "DeviceOrientationEvent" in window
              ? new DeviceOrientationEvent("deviceorientation", { beta, gamma })
              : Object.assign(new Event("deviceorientation"), { beta, gamma });
          dispatchEvent(event);
          return !event.isTrusted;
        },
        { beta, gamma },
      );
      assert(
        synthetic,
        "Injected events must disclose their synthetic/untrusted origin",
      );
    };
    const enable = async (p) => {
      await p.locator("#tilt").click();
      await p.waitForFunction(() => tilt.inspect().state === "enabled");
    };
    const start = async (p) => {
      await p.locator("#go").tap();
      await p.waitForFunction(() => mode === "run");
    };
    async function swipe(p, cdp, dx, dy = 0, second = false) {
      const points = [
        { x: 20, y: 250, id: 0 },
        ...(second ? [{ x: 150, y: 400, id: 1 }] : []),
      ];
      const send = (type, touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await send("touchStart", points);
      await send(
        "touchMove",
        points.map(({ x, y, id }) =>
          id ? { x, y, id } : { x: x + dx, y: y + dy, id },
        ),
      );
      await send("touchEnd", []);
      await p.waitForFunction(
        () => swipe === null && suppressCanvasClick === null,
      );
    }

    for (const [name, target] of targets) {
      for (const permission of ["unsupported", "denied", "throw"]) {
        const { p, context } = await fixture(target, permission);
        assert(await p.evaluate(() => matchMedia("(pointer: coarse)").matches));
        assert.equal(await p.evaluate(() => mode), "home");
        assert.equal(
          await p.evaluate(() => permissionCalls),
          0,
          "no permission prompt on page load",
        );
        await p.locator("#tilt").click();
        assert.equal(
          await p.evaluate(() => tilt.inspect().state),
          "unavailable",
        );
        assert.equal(await p.evaluate(() => mode), "home");
        assert.equal(await p.locator("#go").isEnabled(), true);
        assert.match(
          await p.locator("#tiltStatus").innerText(),
          /Use buttons or swipes/,
        );
        const cdp = await context.newCDPSession(p);
        await swipe(p, cdp, 95);
        assert.equal(
          await p.evaluate(() => choice),
          0,
          "permission fallback preserves home swipe selection",
        );
        await start(p);
        await tilt(p, 0, 0);
        await swipe(p, cdp, -95);
        assert.equal(await p.evaluate(() => lane), -1);
        await p.keyboard.press("ArrowRight");
        assert.equal(await p.evaluate(() => lane), 0);
        if (permission !== "unsupported") {
          await p.evaluate(() => {
            testTiltPermission = "granted";
          });
          await enable(p);
          await p.locator("#touchRight").tap();
          assert.equal(await p.evaluate(() => lane), 1);
        }
        await context.close();
        passed(
          `${name}: ${permission} can retry and retains buttons, keyboard, and swipes`,
        );
      }
      const permissionless = await fixture(target, "permissionless");
      await enable(permissionless.p);
      await start(permissionless.p);
      await tilt(permissionless.p, 0, 0);
      const permissionlessSession = await permissionless.context.newCDPSession(
        permissionless.p,
      );
      await tilt(permissionless.p, 0, 14);
      await swipe(permissionless.p, permissionlessSession, 100);
      assert.equal(await permissionless.p.evaluate(() => permissionCalls), 0);
      assert.equal(await permissionless.p.evaluate(() => lane), 1);
      await permissionless.context.close();
      passed(
        `${name}: permission API is optional with an available orientation API`,
      );
      const pending = await fixture(target, "pending");
      const pendingRect = await pending.p.locator("#tilt").boundingBox();
      const pendingPoint = {
        x: pendingRect.x + pendingRect.width / 2,
        y: pendingRect.y + pendingRect.height / 2,
      };
      await pending.p.mouse.click(pendingPoint.x, pendingPoint.y);
      await pending.p.mouse.click(pendingPoint.x, pendingPoint.y);
      assert.equal(
        await pending.p.evaluate(() => tilt.inspect().state),
        "requesting",
      );
      await pending.p.evaluate(() => grantTestTilt());
      await pending.p.waitForFunction(() => tilt.inspect().state === "enabled");
      assert.equal(await pending.p.evaluate(() => permissionCalls), 1);
      await pending.p.mouse.click(pendingPoint.x, pendingPoint.y);
      await pending.p.waitForFunction(() => tilt.inspect().state === "off");
      assert.equal(await pending.p.evaluate(() => permissionCalls), 1);
      await pending.context.close();
      passed(
        `${name}: duplicate double activation and permission promise races are idempotent`,
      );

      const { p, context } = await fixture(target);
      const cdp = await context.newCDPSession(p);
      const orientation = (angle) =>
        p.evaluate((angle) => {
          Object.defineProperty(screen, "orientation", {
            configurable: true,
            value: { angle },
          });
          dispatchEvent(new Event("orientationchange"));
        }, angle);
      assert.equal(await p.locator("#tiltControls").isVisible(), true);
      const box = await p.locator("#tilt").boundingBox();
      assert(box.height >= 44 && box.width >= 44);
      await enable(p);
      await tilt(p, 6, 0);
      assert.equal((await snapshot(p)).mode, "home");
      await p.locator("#go").tap();
      await p.waitForFunction(() => mode === "run");
      await tilt(p, 0, 0);
      const turn = await p.evaluate(() => {
        distance = gapStart + 1;
        lane = 0;
        frontView = false;
        const directionSign = direction(turnIndex);
        dispatchEvent(
          new DeviceOrientationEvent("deviceorientation", {
            beta: 0,
            gamma: 14 * directionSign,
          }),
        );
        return {
          committed,
          target: steeringTarget(),
          expected: directionSign,
          lane,
        };
      });
      assert.equal(turn.committed, true);
      assert.equal(Math.sign(turn.target), turn.expected);
      assert.equal(turn.lane, turn.expected);
      passed(
        `${name}: tilt in an existing turn window uses move() exactly once`,
      );
      await p.evaluate(() => stop(true));
      await start(p);
      await tilt(p, 0, 0);
      await swipe(p, cdp, 100);
      assert.equal((await snapshot(p)).lane, 0);
      await tilt(p, 0, 11.99);
      assert.equal((await snapshot(p)).lane, 0);
      await tilt(p, 0, 12);
      assert.equal((await snapshot(p)).lane, 1);
      await tilt(p, 0, 20);
      assert.equal((await snapshot(p)).lane, 1);
      const jumps = (await snapshot(p)).jumps;
      await swipe(p, cdp, 4, -95, true); // stationary second playfield finger
      assert.equal((await snapshot(p)).jumps, jumps + 1);
      assert.equal((await snapshot(p)).lane, 1);
      await tilt(p, 0, 0);
      await tilt(p, 0, -20);
      assert.equal((await snapshot(p)).lane, 0);
      await keyboardDoubleTap(p);
      await tilt(p, 0, 0);
      await tilt(p, 0, 22);
      assert.equal((await snapshot(p)).lane, 1);
      await tilt(p, 0, 0);
      await tilt(p, 0, -22);
      assert.equal((await snapshot(p)).lane, 0);
      await p.keyboard.press("Escape");
      const paused = await snapshot(p);
      assert.equal(paused.mode, "paused");
      assert.equal(paused.calibratedAngle, null);
      await tilt(p, 0, 45);
      await tilt(p, 0, -40);
      assert.deepEqual(await snapshot(p), paused);
      await p.keyboard.press("Enter");
      await tilt(p, 0, 40);
      assert.equal((await snapshot(p)).lane, 0, "resume consumes new neutral");
      await p.keyboard.press("ArrowRight");
      assert.equal((await snapshot(p)).lane, 1);
      await p.locator("#touchLeft").tap();
      assert.equal((await snapshot(p)).lane, 0);
      await p.locator("#touchRight").tap();
      assert.equal((await snapshot(p)).lane, 1);
      await p.keyboard.press("ArrowLeft");
      assert.equal((await snapshot(p)).lane, 0);
      for (const [angle, beta, gamma] of [
        [0, 0, 14],
        [90, 14, 0],
        [180, 0, -14],
        [270, -14, 0],
        [-90, -14, 0],
      ]) {
        await orientation(angle);
        await tilt(p, 0, 0);
        await tilt(p, beta, gamma);
        assert.equal((await snapshot(p)).lane, 1, `screen right at ${angle}`);
        await p.keyboard.press("ArrowLeft");
      }
      await orientation(0);
      await p.evaluate(() => {
        frontView = true;
        lane = 0;
        tilt.reset();
      });
      await tilt(p, 0, 0);
      await tilt(p, 0, 14);
      assert.equal(
        (await snapshot(p)).lane,
        -1,
        "move() performs frontView reversal exactly once",
      );
      await p.evaluate(() => {
        stop(true);
        frontView = false;
        frame(then + 17);
      });
      const lost = await snapshot(p);
      await tilt(p, 0, 40);
      assert.deepEqual(await snapshot(p), lost);
      await p.keyboard.press("ArrowRight");
      await p.locator("#next").tap();
      await p.locator("#course").tap();
      await p.waitForFunction(() => $("book").open);
      const dialog = await snapshot(p);
      await tilt(p, 0, 40);
      assert.deepEqual(await snapshot(p), dialog);
      await p.locator("#close").tap();
      await p.locator("#go").tap();
      await p.waitForFunction(() => mode === "run");
      await p.keyboard.press("ArrowLeft");
      await tilt(p, 0, 0);
      await p.evaluate(() => dispatchEvent(new Event("blur")));
      assert.equal((await snapshot(p)).mode, "paused");
      await tilt(p, 0, 50);
      assert.equal((await snapshot(p)).lane, -1);
      await p.locator("#go").tap();
      await p.waitForFunction(() => mode === "run");
      await tilt(p, 0, 0);
      await p.evaluate(() => stop(true));
      await p.locator("#go").tap();
      await tilt(p, 0, 0);
      await tilt(p, 0, 20); // A live lane/steering latch must be cleared by context loss.
      assert.equal(await p.evaluate(() => tilt.inspect().latched), 1);
      await p.evaluate(
        async () => {
          const canvas = renderer.domElement;
          window.glLoss = canvas
            .getContext("webgl2")
            .getExtension("WEBGL_lose_context");
          window.glLossSeen = new Promise((resolve) =>
            canvas.addEventListener("webglcontextlost", resolve, {
              once: true,
            }),
          );
          glLoss.loseContext();
        },
        { timeout: 15000 },
      );
      await p.evaluate(() => glLossSeen);
      assert.equal(
        await p.evaluate(() => tilt.inspect().calibratedAngle),
        null,
      );
      assert.equal(await p.evaluate(() => tilt.inspect().latched), 0);
      await tilt(p, 0, 40);
      assert.equal(await p.evaluate(() => mode), "paused");
      await p.evaluate(async () => {
        const canvas = renderer.domElement;
        window.glRestoreSeen = new Promise((resolve) =>
          canvas.addEventListener("webglcontextrestored", resolve, {
            once: true,
          }),
        );
        glLoss.restoreContext();
      });
      await p.evaluate(() => glRestoreSeen);
      await p.locator("#go").tap();
      await p.waitForFunction(() => mode === "run");
      const recoveryLane = await p.evaluate(() => lane);
      await tilt(p, 0, 40);
      const recovery = await snapshot(p);
      assert.equal(recovery.lane, recoveryLane);
      assert.equal(recovery.latched, 0);
      assert(
        Number.isFinite(recovery.origin),
        "first reading is a fresh neutral",
      );
      await tilt(p, 0, 0);
      await tilt(p, 0, 50);
      await tilt(p, 0, 0);
      await p.locator("#tilt").click();
      assert.equal((await snapshot(p)).state, "off");
      await p.evaluate(() => stop(true));
      await start(p);
      await swipe(p, cdp, -100);
      assert.equal((await snapshot(p)).lane, -1);
      for (const width of [320, 390, 844]) {
        const height = width === 844 ? 390 : 844;
        await p.setViewportSize({ width, height });
        await enable(p);
        const bounds = await p.locator("#tilt").boundingBox();
        assert(
          bounds.x >= -0.01 &&
            bounds.y >= -0.01 &&
            bounds.x + bounds.width <= width &&
            bounds.y + bounds.height <= height,
        );
        await p.evaluate(() => frame(then));
        await p.screenshot({
          path: join(artifacts, `${name}-${width}-tilt.png`),
        });
        await p.locator("#tilt").click();
      }
      assert(await p.evaluate(() => syntheticOrientationEvents > 0));
      await context.close();
      passed(
        `${name}: no horizontal steering when on; one two-finger up-swipe jump`,
      );
      passed(
        `${name}: threshold hold/hysteresis; four rotations and frontView sign`,
      );
      passed(
        `${name}: enabled native controls, off/on, pause/resume, lost/dialog/blur/WebGL`,
      );
      passed(`${name}: tilt UI in bounds with screenshots at 320/390/844`);
    }
    const fine = await fixture("index.html", "granted", { hasTouch: false });
    assert.equal(await fine.p.locator("#tiltControls").isVisible(), false);
    await fine.p.evaluate(() => $("tilt").click());
    assert.equal(await fine.p.evaluate(() => permissionCalls), 0);
    await fine.context.close();
    passed("Fine pointer neither shows tilt nor requests permission");
    assert.deepEqual(errors, []);
    await writeFile(
      join(artifacts, "results.json"),
      JSON.stringify(
        { cases, errors, hardwareEmulation, syntheticEvents: true },
        null,
        2,
      ),
    );
    console.log(`${cases} tilt checks passed. Evidence: ${artifacts}`);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

// Space belongs to a focused native toggle, never to jump/pause globally.
async function keyboardDoubleTap(p) {
  await p.locator("#tilt").focus();
  await p.keyboard.press("Space");
  assert.equal(await p.evaluate(() => mode), "run");
  assert.equal(await p.evaluate(() => tilt.inspect().state), "off");
  await p.keyboard.press("Space");
  await p.waitForFunction(() => tilt.inspect().state === "enabled");
  assert.equal(await p.evaluate(() => mode), "run");
  await p.locator("canvas").focus();
  await p.evaluate(() =>
    dispatchEvent(
      new DeviceOrientationEvent("deviceorientation", { beta: 0, gamma: 0 }),
    ),
  );
}
