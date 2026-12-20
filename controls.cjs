// Exercise browser input handlers against the actual offline bundle.
// Advance the game clock explicitly so a slow test GPU cannot skip the input windows.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        hasTouch: mobile,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1100, height: 720 },
      });
      const errors = [];
      p.setDefaultTimeout(15000);
      p.setDefaultNavigationTimeout(15000);
      console.log(`START ${mobile ? "touch" : "keyboard"} controls`);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (msg) => {
        if (msg.type() === "error" || msg.text().includes("WebGL: INVALID_"))
          errors.push(msg.text());
      });
      await p.addInitScript(() => {
        window.requestAnimationFrame = () => 0;
      });
      await p.goto(pathToFileURL(__dirname + "/Skywall-Rush.html").href);
      await p.evaluate(() => {
        muted = true;
        frame(then + 16);
      });
      const key = (k) => p.keyboard.press(k);
      const session = await p.context().newCDPSession(p);
      async function canvasPoint() {
        return p.evaluate(() => {
          for (const [x, y] of [
            [20, 250],
            [innerWidth * 0.5, innerHeight * 0.45],
          ])
            if (document.elementFromPoint(x, y) === renderer.domElement)
              return { x, y };
          throw new Error("No unobstructed canvas point for touch gesture");
        });
      }
      async function input(k, point) {
        if (!mobile) return key(k);
        const x = point?.x ?? 191,
          y = point?.y ?? 490;
        const send = (type, touchPoints) =>
          session.send("Input.dispatchTouchEvent", { type, touchPoints });
        await send("touchStart", [{ x, y }]);
        await send("touchMove", [
          {
            x: x + (k === "ArrowLeft" ? -85 : k === "ArrowRight" ? 85 : 0),
            y: y - (k === "Space" ? 98 : 0),
          },
        ]);
        await send("touchEnd", []);
      }
      const advance = async (m, expected = "run") => {
        const state = await p.evaluate((m) => {
          for (let i = 0; distance < m && mode === "run" && i < 500; i++)
            tick(1 / 120);
          frame(then);
          return [mode, distance];
        }, m);
        assert.equal(state[0], expected, JSON.stringify(state));
        if (expected === "run") assert(state[1] >= m);
      };
      await key("Escape");
      assert.equal(await p.evaluate(() => mode), "home");
      await input("ArrowRight");
      await input("ArrowRight");
      assert.equal(await p.evaluate(() => choice), 0);
      await key("Enter");
      await advance(13);
      await input("Space");
      await advance(39);
      assert(await p.evaluate(() => attack.visible && pressure === 0));
      await advance(52);
      await input("Space");
      await advance(65);
      await input("ArrowRight");
      assert(await p.evaluate(() => frontView && lane === -1));
      await key("Escape");
      await advance(76, "paused");
      const frozen = await p.evaluate(() => distance);
      await input("ArrowLeft");
      await p.evaluate(() => frame(then + 80));
      assert(await p.evaluate((f) => distance === f && lane === -1, frozen));
      await key("Escape");
      await advance(88);
      await input("ArrowLeft");
      assert(await p.evaluate(() => committed && lane === 0));
      await advance(110);
      await input("ArrowLeft");
      assert(await p.evaluate(() => frontView && lane === 1));
      await advance(132);
      await input("ArrowLeft");
      assert(await p.evaluate(() => !frontView && lane === 0));
      const orb = await p.evaluate(
        () => objects.find((i) => i.kind === "orb").l,
      );
      if (orb) await input(orb < 0 ? "ArrowLeft" : "ArrowRight");
      await advance(146);
      assert(
        await p.evaluate(() => founder.visible && army.every((a) => a.visible)),
      );
      await advance(206, "lost");
      assert.equal(await p.evaluate(() => $("titleText").textContent), "FELL!");
      await key("Enter");
      await advance(1);
      assert(
        await p.evaluate(
          () =>
            !frontView &&
            !boost &&
            !saved &&
            !pressure &&
            hero.visible &&
            army.every((a) => !a.visible),
        ),
      );
      await advance(53);
      await input("Space");
      await advance(104);
      assert(await p.evaluate(() => frontView && !committed));
      await advance(117, "lost");
      assert.equal(
        await p.evaluate(() => $("titleText").textContent),
        "MISSED TURN",
      );
      assert.match(await p.locator("#detail").innerText(), /Bend 1 · Mirrored/);
      // The expanded loss menu covers the old playfield coordinate; keep
      // native RETRY above separate from this canvas-owned post-loss swipe.
      await input("ArrowRight", await canvasPoint());
      await p.evaluate(() => frame(then + 16));
      assert(
        await p.evaluate(
          () =>
            mode === "home" &&
            !frontView &&
            !landing &&
            choice === 1 &&
            armin.visible,
        ),
      );
      // Reproduce the opening at speed, including the two old cutoffs at
      // 102 and 242 m. Wait until the road visibly curves before steering.
      await input("ArrowLeft");
      // The original last entry, Attack Titan, is now one step further left.
      // Retain the original Levi-chaser assertion instead of selecting Reiner.
      await input("ArrowLeft");
      await input("ArrowLeft");
      await key("Enter");
      await advance(9);
      assert(
        await p.evaluate(() => pilot.visible && pilot.position.z >= 4.4),
        JSON.stringify(await p.evaluate(() => ({ mode, distance, choice, selected: names[choice], human: isHuman(), pilotVisible: pilot.visible, pilotZ: pilot.position.z, attack: attack.visible, hero: hero.visible, reiner: reiner.visible }))),
      );
      await advance(32);
      assert(
        await p.evaluate(() => pilot.position.z < 1.5 && !$("chase").hidden),
      );
      assert.equal(await p.locator("#chaseName").innerText(), "LEVI CLOSE!");
      await key("Escape");
      assert(await p.locator("#chase").isHidden());
      await key("Escape");
      await advance(33);
      assert(await p.locator("#chase").isVisible());
      await advance(40);
      assert(
        await p.evaluate(
          () => !pressure && $("chase").hidden && founder.visible,
        ),
      );
      await advance(51);
      await input("Space");
      await advance(111);
      assert(await p.evaluate(() => frontView && !committed && x < -0.5));
      if (!mobile) {
        // Interrupt a real WebGL context with the mirrored inset active.
        const progress = () =>
          p.evaluate(() => [distance, boost, x, time, turnIndex]);
        const before = await progress();
        await p.evaluate(
          () =>
            new Promise((resolve) => {
              const canvas = renderer.domElement;
              window.testGL = renderer
                .getContext()
                .getExtension("WEBGL_lose_context");
              canvas.addEventListener("webglcontextlost", () => resolve(), {
                once: true,
              });
              testGL.loseContext();
            }),
        );
        await key("Enter");
        await p.evaluate(() => frame(then + 2000));
        assert(await p.locator("#graphics").isVisible());
        assert(await p.locator("#go").isDisabled());
        assert.deepEqual(await progress(), before);
        await p.evaluate(
          () =>
            new Promise((resolve) => {
              renderer.domElement.addEventListener(
                "webglcontextrestored",
                () => resolve(),
                { once: true },
              );
              testGL.restoreContext();
            }),
        );
        await p.evaluate(() => frame(then + 50));
        assert(
          await p.evaluate(() => mode === "paused" && $("graphics").hidden),
        );
        assert.deepEqual(await progress(), before);
        await key("Enter");
      }
      await input("ArrowLeft");
      await advance(118);
      assert(await p.evaluate(() => turnIndex === 1 && lane === 1));
      await advance(192);
      await input("Space");
      await advance(253);
      assert(
        await p.evaluate(() => !frontView && !committed && turnIndex === 1),
      );
      await input("ArrowLeft");
      await advance(315);
      assert(
        await p.evaluate(() => turnIndex === 2 && !boost && pilot.visible),
      );
      assert.deepEqual(errors, []);
      console.log(mobile ? "Touch passed" : "Keyboard passed");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
