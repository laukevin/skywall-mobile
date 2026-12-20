// Exercise both the menu and the actual 3D portrait render in the offline game.
// Optional --sheet writes a contact sheet from the same frames.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const frames = new Map();
    const sheet = process.argv.includes("--sheet");
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        hasTouch: mobile,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 912, height: 640 },
      });
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 500));
      });
      await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await page.goto(pathToFileURL(__dirname + "/Skywall-Rush.html").href);
      await page.evaluate(async () => {
        muted = true;
        await reinerArtReady;
        frame(then + 1);
      });
      const press = (selector) =>
        mobile ? page.tap(selector) : page.click(selector);
      if (mobile) await page.touchscreen.tap(195, 405);
      else await press("#plate");
      assert(await page.evaluate(() => viewer.visible));
      for (const [position, i] of [5, 0, 1, 2, 3, 4].entries()) {
        await press("#next");
        for (const shifted of [false, true]) {
          if (shifted) await press("#shift");
          const state = await page.evaluate(
            ([i, form]) => {
              time = 0.23;
              lastStill = null;
              frame(then + 1);
              const item = form ? forms[i] : cast[i];
              return [
                item === viewer.actor,
                item.visible,
                models.filter((m) => m.visible).length,
                mode,
                choice,
                boost,
                army.some((a) => a.visible),
                $("name").textContent,
              ];
            },
            [i, shifted],
          );
          assert.deepEqual(state.slice(0, -1), [
            true,
            true,
            1,
            "home",
            i,
            0,
            false,
          ]);
          const name = state.at(-1);
          if (sheet && !mobile && !frames.has(name)) {
            const clip = { x: 246, y: 64, width: 420, height: 410 };
            frames.set(name, await page.screenshot({ clip }));
          }
        }
        if (position < 5) await press("#shift");
      }
      if (!mobile) {
        await page.mouse.move(420, 250);
        await page.mouse.down();
        await page.mouse.move(565, 270);
        await page.evaluate(() => frame(then + 70));
        assert(await page.evaluate(() => viewer.actor.rotation.y > 0.4));
        await page.mouse.up();
        await page.keyboard.press("Escape");
      } else await press("#closeUp");
      assert(await page.evaluate(() => !viewer.visible && studio.visible));
      await press("#go");
      await page.evaluate(() => frame(then + 1));
      assert(
        await page.evaluate(
          () =>
            mode === "run" &&
            attack.visible &&
            !founder.visible &&
            !boost &&
            army.every((a) => !a.visible),
        ),
      );
      assert.deepEqual(errors, []);
      await page.close();
      console.log((mobile ? "Phone" : "Desktop") + " portrait checks passed.");
    }
    if (sheet) {
      const order = [
        "Armin",
        "Eren",
        "Pieck",
        "Colossal Titan",
        "Attack Titan",
        "Cart Titan",
        "Zeke",
        "Beast Titan",
        "Founding Titan",
        "Reiner",
        "Armored Titan",
      ];
      assert.equal(frames.size, order.length);
      const board = await browser.newPage({
        viewport: { width: 1272, height: 1656 },
      });
      await board.setContent(
        '<body style="margin:0;display:grid;grid-template-columns:repeat(3,420px);gap:6px;background:#122048">' +
          order
            .map(
              (key) =>
                '<img src="data:image/png;base64,' +
                frames.get(key).toString("base64") +
                '">',
            )
            .join("") +
          "</body>",
      );
      await board.screenshot({
        path: __dirname + "/portraits.jpg",
        quality: 94,
      });
    }
  } finally {
    await browser.close();
  }
})();
