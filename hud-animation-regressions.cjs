const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync } = require("node:fs");
const { writeFile } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const vps = [[320, 568], [390, 844], [844, 390],
  [844, 340], [768, 1024], [1024, 768]];
const phases = [0, 55, 110, 165, 220];
const results = {
  base: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  errors: [], cases: [],
};
const root = mkdtempSync(join(tmpdir(), "skywall-hud-animation-"));

(async () => {
  const browser = await chromium.launch({ channel: "chrome",
    args: ["--enable-unsafe-swiftshader"] });
  try {
    for (const [kind, entry] of [["source", "index.html"],
      ["standalone", "Skywall-Rush.html"]]) {
      const url = process.env.SKYWALL_TEST_URL
        ? new URL(entry, process.env.SKYWALL_TEST_URL.endsWith("/")
          ? process.env.SKYWALL_TEST_URL : process.env.SKYWALL_TEST_URL + "/").href
        : pathToFileURL(join(__dirname, entry)).href;
      for (const [width, height] of vps) for (const touch of [true, false]) {
        const label = `${kind} ${width}x${height} ${touch ? "coarse" : "fine"}`;
        const context = await browser.newContext({
          viewport: { width, height }, deviceScaleFactor: 2,
          isMobile: true, hasTouch: touch,
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", e => errors.push(`page: ${e.message}`));
        page.on("requestfailed", r => errors.push(`request: ${r.url()} ${r.failure()?.errorText}`));
        page.on("response", r => {
          if (r.status() >= 400) errors.push(`response: ${r.status()} ${r.url()}`);
        });
        page.on("console", m => {
          if (m.type() === "error") errors.push(`console: ${m.text()}`);
        });
        try {
          // Stop the simulation's frame loop without changing actual CSS time.
          await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
          const cdp = await context.newCDPSession(page);
          await cdp.send("Network.enable");
          await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
          await page.goto(url);
          const icon = await page.evaluate(async () => {
            await document.fonts.ready;
            const assertFont = name => {
              const face = [...document.fonts].find(f => f.family === name);
              if (!face || face.status !== "loaded") throw Error(`Font not loaded: ${name}`);
            };
            assertFont("Luck");
            assertFont("Nun");
            const link = document.querySelector('link[rel~="icon"]');
            if (!link) throw Error("Missing explicit icon");
            const image = new Image();
            image.src = link.href;
            await image.decode();
            return { href: link.getAttribute("href"), type: link.type,
              width: image.naturalWidth, height: image.naturalHeight };
          });
          if (kind === "source") {
            assert.equal(icon.href, "crest.svg", `${label}: icon must retain its project-relative URL`);
          } else {
            assert.ok(icon.href.startsWith("data:image/svg+xml;base64,"),
              `${label}: standalone icon must use bundled asset bytes`);
          }
          assert.ok(icon.width > 0 && icon.height > 0, `${label}: decoded icon has no size`);
          if (touch) await page.locator("#go").tap();
          else await page.locator("#go").click();
          await page.waitForFunction(() => mode === "run");
          const record = await page.evaluate(async (phaseMs) => {
            muted = true;
            distance = gapStart + 1;
            air = jumpTime = 1;
            boost = pressure = 2;
            activeForm = ape;
            tick(1 / 120);
            frame(then);
            if (!frontView || !document.body.classList.contains("reversed"))
              throw Error("Fixture did not enter playing/reversed state");
            const chase = $("chase");
            const animations = chase.getAnimations();
            const animation = animations.find(a => a.animationName === "closeIn");
            if (!animation) throw Error("Missing actual closeIn CSS animation");
            // Pause the real CSS timing object; this is not a stylesheet play-state edit.
            animation.pause();
            await animation.ready;
            const rect = id => {
              const element = $(id);
              const r = element.getBoundingClientRect();
              return { left: r.left, right: r.right, top: r.top, bottom: r.bottom,
                visible: !element.hidden && r.width > 0 && r.height > 0 };
            };
            const samples = [];
            for (const requestedMs of phaseMs) {
              animation.currentTime = requestedMs;
              const c = rect("chase"), p = rect("power"), t = rect("touchControls");
              if (!c.visible || !p.visible) throw Error("Expected visible HUD");
              if (!matchMedia("(any-pointer:coarse)").matches && t.visible)
                throw Error("Fine pointer unexpectedly has touch controls");
              if (matchMedia("(any-pointer:coarse)").matches && !t.visible)
                throw Error("Coarse pointer has no touch controls");
              if (c.bottom < p.bottom) throw Error("Power must remain above pursuit");
              const powerGap = c.top - p.bottom;
              const controlsGap = t.visible ? t.top - c.bottom : null;
              if (powerGap < 0) throw Error(`Power/chase overlap at ${requestedMs}ms: ${powerGap}`);
              if (controlsGap !== null && controlsGap < 0)
                throw Error(`Chase/controls overlap at ${requestedMs}ms: ${controlsGap}`);
              const style = getComputedStyle(chase);
              if (style.animationName !== "closeIn" || style.animationDuration !== "0.22s" ||
                  style.animationTimingFunction !== "ease-out" ||
                  animation.playState !== "paused" || animation.currentTime !== requestedMs)
                throw Error(`Not the frozen real closeIn animation at ${requestedMs}ms`);
              samples.push({ requestedMs, actualMs: animation.currentTime,
                playState: animation.playState,
                transform: style.transform, chase: c, power: p, controls: t,
                powerGap, controlsGap });
              if (requestedMs === 220) {
                if (style.transform !== "none") throw Error("End does not retain untransformed HUD layout");
                if (controlsGap !== null && Math.abs(controlsGap - 12) >= 0.02)
                  throw Error(`Reserved 12px control space changed: ${controlsGap}`);
                if (controlsGap !== null && powerGap < 40 - 0.02)
                  throw Error(`Settled coarse power space changed: ${powerGap}`);
              }
            }
            return samples;
          }, phases);
          if (width === 320 && touch) {
            // Capture the completed state sampled above; ended CSS animations leave getAnimations().
            await page.screenshot({ path: join(root, `${kind}-${label}-end.png`) });
          }
          results.cases.push({ label, phases: phases.length, icon, samples: record });
          const minimumControls = touch ? Math.min(...record.map(s => s.controlsGap)): null;
          console.log(`PASS ${label}: ${phases.length} frozen real CSS phases; ` +
            `minimum control gap ${minimumControls ?? "n/a (fine pointer)"}${touch ? "px" : ""}; ` +
            `minimum power gap ${Math.min(...record.map(s => s.powerGap))}px`);
        } catch (error) {
          results.errors.push(`${label}: ${error.stack || error}`);
          console.error(`FAIL ${label}: ${error.message}`);
        } finally {
          await context.close();
        }
        if (errors.length) results.errors.push(`${label}: ${JSON.stringify(errors)}`);
      }
    }
  } finally {
    await browser.close();
  }
  await writeFile(join(root, "results.json"), JSON.stringify(results, null, 2));
  console.log(`Results: ${join(root, "results.json")}`);
  assert.equal(results.cases.length, 24);
  assert.deepEqual(results.errors, []);
  console.log(`PASS ${results.cases.length} cases, ${results.cases.length * phases.length} frozen CSS frames: ${join(root, "results.json")}`);
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
