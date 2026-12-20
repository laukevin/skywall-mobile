const assert = require("node:assert/strict");
const { mkdtemp, copyFile, mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { spawn, execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:3001";
const port = Number(new URL(base).port || 80);
const jobs = Number(process.env.JOBS || 3);
const out = process.env.ARTIFACTS || join(tmpdir(), `skywall-viewer-${port}`);

// Freeze RAF, not DOM input: every control below is exercised by a real browser
// tap/click. A zero-delta render gives literal, comparable screenshots.
const frozenFrame = `(() => {
  let callbacks = new Map(), id = 0, last = 0;
  window.requestAnimationFrame = (fn) => (callbacks.set(++id, fn), id);
  window.cancelAnimationFrame = (key) => callbacks.delete(key);
  window.renderStill = () => {
    const work = [...callbacks.values()]; callbacks.clear();
    for (const fn of work) fn(last);
  };
})()`;

async function ready(page) {
  await page.waitForFunction(() => typeof renderStill === "function" && typeof cast !== "undefined" && cast.length === 6);
  await page.evaluate(async () => {
    await reinerArtReady;
    if (!reinerArt.spriteReady) throw new Error("Reiner art did not become sprite-ready");
    const decoding = [];
    for (const side of [cast, forms]) {
      for (const actor of side) {
        actor.traverse((object) => {
          if (object.material?.map?.image?.decode) decoding.push(object.material.map.image.decode());
        });
      }
    }
    await Promise.all(decoding);
    await document.fonts.ready;
    renderStill();
  });
}

async function state(page) {
  return page.evaluate(() => ({
    choice,
    visible: viewer.visible,
    name: $("name").textContent,
    shift: $("shift").textContent,
    bodyVisible: cast[choice].visible,
    formVisible: forms[choice].visible,
  }));
}
async function expectState(page, choice, name, shifted) {
  assert.equal((await state(page)).choice, choice, "real picker navigation");
  await page.waitForFunction(([name, shifted]) =>
    $("name").textContent === name &&
    $("shift").textContent === (shifted ? "RUNNER" : "TITAN FORM"), [name, shifted]);
  await page.evaluate(() => { lastStill = null; renderStill(); });
  await expectBounds(page, `${choice}/${name}`);
}

async function expectBounds(page, label) {
  const result = await page.evaluate(() => {
    const ids = ["closeUp", "prev", "plate", "next", "shift"];
    const boxes = Object.fromEntries(ids.map((id) => {
      const box = $(id).getBoundingClientRect();
      return [id, { left: box.left, right: box.right, top: box.top, bottom: box.bottom,
        width: box.width, height: box.height, hit: document.elementFromPoint(
          box.left + box.width / 2, box.top + box.height / 2)?.closest("button")?.id }];
    }));
    if (viewer.visible) boxes.back = (() => {
      const button = $("back"), box = button.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(button);
      const lines = [...range.getClientRects()].map(r => r.toJSON());
      const css = getComputedStyle(button);
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom,
        width: box.width, height: box.height, lines,
        textInside: lines.length > 0 && lines.every(line => {
          const epsilon = 0.5;
          return line.left >= box.left + parseFloat(css.borderLeftWidth) - epsilon &&
            line.right <= box.right - parseFloat(css.borderRightWidth) + epsilon &&
            line.top >= box.top + parseFloat(css.borderTopWidth) - epsilon &&
            line.bottom <= box.bottom - parseFloat(css.borderBottomWidth) + epsilon;
        }),
        heightFits: button.scrollHeight <= button.clientHeight + 1,
        hit: document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest("button")?.id };
    })();
    const hidden = ["header", "scorecard", "tiltControls", "titleText"].map((id) => {
      const node = id === "header" ? document.querySelector("header") : $(id);
      return { id, display: getComputedStyle(node).display, hidden: node.getBoundingClientRect().width === 0 };
    });
    for (const id of ["header", "scorecard", "tiltControls"]) {
      const node = id === "header" ? document.querySelector("header") : $(id);
      if (node.getClientRects().length) throw new Error(`${id} must not be visible: ${JSON.stringify({
        body: document.body.className, viewer: viewer.visible,
        html: node.outerHTML, display: getComputedStyle(node).display,
        hidden: node.hidden, matches: node.matches(".viewing #tiltControls"),
      })}`);
    }
    return { width: innerWidth, height: innerHeight,
      safeBottom: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-bottom")),
      boxes, hidden, pips: $("pips").children.length,
      pausedVisible: $("titleText").getClientRects().length > 0,
      nameOverflow: $("name").scrollWidth > $("name").clientWidth + 1,
      plateOverflow: $("plate").scrollWidth > $("plate").clientWidth + 1 ||
        $("plate").scrollHeight > $("plate").clientHeight + 1 };
  });
  assert.equal(result.pausedVisible, false, `${label}: no PAUSED heading while viewing`);
  assert(result.hidden.every(({ hidden }) => hidden), `${label}: irrelevant HUD hidden`);
  assert.equal(result.pips, 6, `${label}: six ordinary pips`);
  for (const [id, b] of Object.entries(result.boxes)) {
    assert(b.left >= -1 && b.right <= result.width + 1, `${label}: ${id} horizontally clipped ${JSON.stringify(b)}`);
    assert(b.top >= -1 && b.bottom <= result.height - result.safeBottom + 1,
      `${label}: ${id} safe-bottom bounds ${JSON.stringify(b)} / ${JSON.stringify(result)}`);
    assert(b.width >= 44 - 1 && b.height >= 44 - 1, `${label}: ${id} 44px target ${JSON.stringify(b)}`);
    assert.equal(b.hit, id, `${label}: ${id} not topmost/native-hittable ${JSON.stringify(result)}`);
  }
  const ids = Object.keys(result.boxes);
  for (let a = 0; a < ids.length; ++a) for (let b = a + 1; b < ids.length; ++b) {
    const one = result.boxes[ids[a]], two = result.boxes[ids[b]];
    assert(one.right <= two.left || two.right <= one.left || one.bottom <= two.top || two.bottom <= one.top,
      `${label}: ${ids[a]} overlaps ${ids[b]}`);
  }
  assert.equal(result.nameOverflow, false, `${label}: name clipped`);
  assert.equal(result.plateOverflow, false, `${label}: nameplate contents exceed the plate`);
  assert.equal(result.boxes.back.textInside, true,
    `${label}: every Back label/icon line must remain inside its border ${JSON.stringify(result.boxes.back)}`);
  assert.equal(result.boxes.back.heightFits, true,
    `${label}: Back must have adequate height ${JSON.stringify(result.boxes.back)}`);
  return result;
}
async function setTextZoom(page, multiplier) {
  await page.evaluate((multiplier) => {
    const value = multiplier === 1 ? "" : `calc(${multiplier} * var(--u))`;
    $("menu").querySelector("footer").style.fontSize = value;
    $("shift").style.fontSize = multiplier === 1 ? "" : `calc(${multiplier} * clamp(17px, 1.5vh, 21px))`;
    $("closeUp").style.fontSize = multiplier === 1 ? "" : `calc(${multiplier} * clamp(12px, 2.1vh, 21px))`;
    $("back").style.fontSize = multiplier === 1 ? "" : `calc(${multiplier} * 14px)`;
    renderStill();
  }, multiplier);
}
async function normalGeometry(page) {
  return page.evaluate(() => {
    const ids = ["prev", "plate", "next", "pips", "go"];
    const r = Object.fromEntries(ids.map(id => [id, {
      bounds: $(id).getBoundingClientRect().toJSON(),
      css: { fontSize: getComputedStyle($(id)).fontSize, width: getComputedStyle($(id)).width, height: getComputedStyle($(id)).height },
    }]));
    return { pips: $("pips").children.length, controls: r };
  });
}
function expectNormalGeometry(actual, expected, label) {
  assert.equal(actual.pips, expected.pips, `${label}: ordinary six-pip selector`);
  for (const id of Object.keys(expected.controls)) {
    assert.deepEqual(actual.controls[id].css, expected.controls[id].css, `${label}: ${id} CSS unchanged`);
    for (const [axis, value] of Object.entries(expected.controls[id].bounds)) {
      assert(Math.abs(actual.controls[id].bounds[axis] - value) <= 0.05,
        `${label}: ${id}.${axis} differs by more than 0.05px; before=${value}, after=${actual.controls[id].bounds[axis]}`);
    }
  }
}

(async () => {
  let server, browser;
  const failures = [], results = [];
  try {
    await mkdir(out, { recursive: true });
    if (process.env.ARTIFACTS) {
      const copy = join(tmpdir(), `skywall-viewer-isolated-${process.pid}.html`);
      await copyFile(join(process.cwd(), "Skywall-Rush.html"), copy);
      process.env.STANDALONE = `file://${copy}`;
    }
    server = spawn(process.execPath, ["-e", `require("http").createServer((q,s)=>{
      const name = new URL(q.url, "http://localhost").pathname;
      const file = require("node:path").resolve(${JSON.stringify(process.cwd())}, "." + (name === "/" ? "/index.html" : name));
      require("node:fs").readFile(file, (error, body) => {
        s.setHeader("Cache-Control", "no-store");
        if (error || (!file.startsWith(${JSON.stringify(process.cwd())} + "/"))) { s.statusCode = 404; s.end("Not found"); return; }
        const ext = require("node:path").extname(file);
        s.setHeader("Content-Type", ({".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".webp":"image/webp", ".ttf":"font/ttf", ".svg":"image/svg+xml"}[ext] || "text/plain"));
        s.end(body);
      });
    }).listen(${port}, "127.0.0.1", () => console.log("READY"))`], { stdio: ["ignore", "pipe", "inherit"] });
    await Promise.race([
      new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("error", reject);
        server.once("exit", () => reject(new Error("local HTTP server exited early")));
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("local HTTP server did not start")), 10000)),
    ]);
    const browserModule = execFileSync(process.execPath, ["-p", "require.resolve('playwright')"], { encoding: "utf8" });
    assert(browserModule.includes("node_modules/playwright"), "use the installed public browser dependency only");
    browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
    const standalone = process.env.STANDALONE;
    const targets = [];
    for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
      targets.push(`source/${width}x${height}`);
      if (standalone) targets.push(`standalone/${width}x${height}`);
    }
    async function one(label) {
      const [kind, dimensions] = label.split("/");
      const [width, height] = dimensions.split("x").map(Number);
      const caseName = label.replaceAll("/", "-");
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true,
        isMobile: true, deviceScaleFactor: 2 });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.on("pageerror", error => errors.push(error.message));
      if (kind === "standalone") await context.route(/^https?:/, route => route.abort());
      const session = await context.newCDPSession(page);
      await session.send("Emulation.setSafeAreaInsetsOverride", { insets: width > height
        ? { top: 0, bottom: 25, left: 57, right: 57 }
        : { top: 47, bottom: 34, left: 0, right: 0 } });
      await page.addInitScript({ content: frozenFrame });
      try {
        await page.goto(kind === "source" ? `${base}/?viewer-layout-${Date.now()}` : `${standalone}?viewer-layout-${Date.now()}`, { waitUntil: "load" });
        if (kind === "standalone") assert.equal(
          await page.evaluate(() => document.querySelectorAll("script[src]").length), 0,
          "isolated standalone without external scripts");
        await ready(page);
        const nativeTap = (id) => page.locator(`#${id}`).tap();
        const homeBefore = await normalGeometry(page);
        await nativeTap("next");
        await page.waitForFunction(() => choice === 5);
        await nativeTap("next");
        await page.waitForFunction(() => choice === 0);
        await nativeTap("prev");
        await page.waitForFunction(() => choice === 5);
        await page.locator("#plate").tap();
        await page.waitForFunction(() => viewer.visible);
        await expectState(page, 5, "Reiner", false);
        await page.screenshot({ path: join(out, `${caseName}-human.png`) });
        await nativeTap("shift");
        await expectState(page, 5, "Armored Titan", true);
        await page.screenshot({ path: join(out, `${caseName}-armor.png`) });
        await nativeTap("next");
        await page.waitForFunction(() => choice === 0);
        await page.evaluate(() => { lastStill = null; renderStill(); });
        await expectBounds(page, `${caseName}/next-wrap`);
        await nativeTap("prev");
        await expectState(page, 5, "Armored Titan", true);
        await setTextZoom(page, 2);
        const enlarged = await expectBounds(page, `${caseName}/200% text probe`);
        await page.screenshot({ path: join(out, `${caseName}-enlarged-text.png`) });
        await nativeTap("closeUp");
        await page.waitForFunction(() => !viewer.visible);
        await setTextZoom(page, 1);
        const homeAfter = await normalGeometry(page);
        expectNormalGeometry(homeAfter, homeBefore, label);
        await page.locator("#plate").tap();
        await page.waitForFunction(() => viewer.visible);
        await expectState(page, 5, "Reiner", false);
        await nativeTap("back");
        await page.waitForFunction(() => !viewer.visible);
        expectNormalGeometry(await normalGeometry(page), homeBefore, `${label}/second-exit`);
        assert.equal(await page.locator("#power").count(), 0);
        if (width === 390 && kind === "source") {
          await page.locator("#go").tap();
          await page.waitForFunction(() => mode === "run");
          await page.locator("#touchJump").tap();
          const nativeJump = await page.evaluate(() => {
            frame(performance.now() + 16);
            return { air, jumpTime };
          });
          assert(nativeJump.air > 0 && nativeJump.jumpTime > 0, `native jump button: ${JSON.stringify(nativeJump)}`);
          await page.evaluate(() => {
            const start = performance.now();
            // Frozen real physics frames: allow a full natural jump, not a
            // shortened test physics step or a fixed gameplay timing change.
            for (let i = 1; i <= 120; ++i) frame(start + 16 * i);
            time = 0;
          });
          const landed = await page.evaluate(() => ({ air, jumpTime }));
          assert.equal(landed.jumpTime, 0, `land between native jump checks: ${JSON.stringify(landed)}`);
          assert(landed.air <= 0, `grounded before native swipe: ${JSON.stringify(landed)}`);
          const start = await page.evaluate(() => {
            for (const [x, y] of [[20, 250], [innerWidth / 2, innerHeight * 0.45]])
              if (document.elementFromPoint(x, y) === renderer.domElement) return { x, y };
            throw new Error("No unobstructed canvas point for focused native swipe");
          });
          await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
          await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: start.x, y: start.y - 90 }] });
          await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          const swiped = await page.evaluate(() => {
            frame(then + 16);
            return { mode, air, jumpTime };
          });
          assert(swiped.air > 0 && swiped.jumpTime > 0, `native upward swipe: ${JSON.stringify(swiped)}`);
          assert.equal(await page.evaluate(() => tilt.inspect().state), "off");
          assert.equal(await page.locator("#power").count(), 0);
        }
        assert.deepEqual(errors, [], "no browser page errors");
        results.push({ case: label, safeArea: true, enlargedTextBounds: enlarged, output: "PASS" });
        console.log(`PASS ${label}`);
      } finally {
        if (errors.length) console.error(`${label} browser errors: ${JSON.stringify(errors)}`);
        await context.close();
      }
    }
    if (process.env.ONLY_CASE) targets.splice(0, targets.length, ...targets.filter(label => label === process.env.ONLY_CASE));
    for (let at = 0; at < targets.length; at += jobs) {
      await Promise.all(targets.slice(at, at + jobs).map(label => one(label).catch(error => {
        failures.push({ case: label, error: error.message }); console.error(`FAIL ${label}: ${error.message}`);
      })));
    }
    await require("node:fs/promises").writeFile(join(out, "results.json"), JSON.stringify({ results, failures }, null, 2));
    if (failures.length) throw new Error(`${failures.length} focused viewer case(s) failed`);
    console.log(`PASS ${results.length}/${targets.length}; artifacts ${out}; standalone SHA ${execFileSync("shasum", ["-a", "256", join(process.cwd(), "Skywall-Rush.html")], { encoding: "utf8" }).split(" ")[0]}`);
  } finally {
    if (browser) await browser.close();
    if (server) server.kill("SIGTERM");
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
