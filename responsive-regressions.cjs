const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { mkdir, writeFile } = require("node:fs/promises");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const root = mkdtempSync(join(tmpdir(), "skywall-responsive-regressions-"));
const project = __dirname;
const vps = [
  [320, 568],
  [390, 844],
  [844, 390],
  [844, 340],
  [768, 1024],
  [1024, 768],
];
const settle = (page) =>
  page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const results = {
    sha: require("node:child_process")
      .execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" })
      .trim(),
    errors: [],
    cases: [],
  };
  try {
    for (const [kind, entry] of process.argv.includes("--source")
      ? [["source", "index.html"]]
      : [
          ["standalone", "Skywall-Rush.html"],
          ["source", "index.html"],
        ]) {
      const url = pathToFileURL(join(project, entry)).href;
      const out = join(root, "responsive", kind);
      await mkdir(out, { recursive: true });
      async function make(w, h, touch) {
        const context = await browser.newContext({
          viewport: { width: w, height: h },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: touch,
        });
        const page = await context.newPage(),
          cdp = await context.newCDPSession(page);
        await page.addInitScript(() => {
          window.requestAnimationFrame = () => 0;
        });
        page.on("pageerror", (e) =>
          results.errors.push(`${kind} ${w}x${h}: ${e.message}`),
        );
        page.on("console", (m) => {
          if (m.type() === "error" || m.text().includes("WebGL: INVALID_"))
            results.errors.push(`${kind} ${w}x${h}: ${m.text()}`);
        });
        await page.goto(url);
        await page.evaluate(async () => {
          await document.fonts.ready;
          muted = true;
          frame(then);
        });
        return { context, page, cdp };
      }
      async function run(group, label, page, fn, filename) {
        const data = { kind, group, label, pass: false };
        try {
          Object.assign(data, await fn());
          data.pass = true;
        } catch (e) {
          data.fail = e.stack || String(e);
        }
        await page
          .screenshot({ path: join(out, filename + ".png") })
          .catch(() => {});
        results.cases.push(data);
        console.log(
          `${kind} ${group} ${label} ${data.pass ? "PASS" : "FAIL"} ${JSON.stringify(data)}`,
        );
        await writeFile(
          join(root, "responsive-results.json"),
          JSON.stringify(results, null, 2),
        );
      }
      for (const [width, height] of vps)
        for (const side of [false, true])
          for (const touch of [true, false]) {
            const safe = side
              ? { top: 47, right: 57, bottom: 34, left: 57 }
              : width > height
                ? { top: 0, right: 57, bottom: 25, left: 57 }
                : { top: 47, right: 0, bottom: 34, left: 0 };
            const label = `${width}x${height}-${side ? "side-and-top" : "device-default"}-${touch ? "coarse" : "fine"}`;
            const { context, page, cdp } = await make(width, height, touch);
            await cdp.send("Emulation.setSafeAreaInsetsOverride", {
              insets: safe,
            });
            await page.evaluate(() => {
              start();
              window.insets = [];
              const orig = renderer.setViewport.bind(renderer);
              renderer.setViewport = (x, y, w, h) => {
                if (w !== innerWidth || h !== innerHeight)
                  insets.push([x, innerHeight - y - h, w, h]);
                orig(x, y, w, h);
              };
              distance = gapStart + 1;
              air = jumpTime = 1;
              boost = pressure = 2;
              activeForm = ape;
              tick(1 / 120);
              frame(then);
            });
            await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
            await run(
              "safe/reverse",
              label,
              page,
              () =>
                page.evaluate(
                  ({ safe, touch }) => {
                    const rect = (s) => {
                      const e = document.querySelector(s),
                        r = e.getBoundingClientRect();
                      return {
                        left: r.left,
                        right: r.right,
                        top: r.top,
                        bottom: r.bottom,
                        width: r.width,
                        height: r.height,
                        visible:
                          !e.hidden &&
                          r.width > 0 &&
                          r.height > 0 &&
                          getComputedStyle(e).display !== "none",
                      };
                    };
                    const bounds = {};
                    for (const [id, s] of Object.entries({
                      header: "header",
                      nav: "nav",
                      race: "#race",
                      chase: "#chase",
                      controls: "#touchControls",
                      left: "#touchLeft",
                      right: "#touchRight",
                      jump: "#touchJump",
                    }))
                      bounds[id] = rect(s);
                    const failures = [];
                    for (const [name, r] of Object.entries(bounds))
                      if (
                        r.visible &&
                        (r.left < safe.left - 1 ||
                          r.right > innerWidth - safe.right + 1 ||
                          r.top < safe.top - 1 ||
                          r.bottom > innerHeight - safe.bottom + 1)
                      )
                        failures.push(name);
                    const i = insets.at(-1);
                    if (
                      !i ||
                      i[0] < safe.left - 1 ||
                      i[1] < safe.top ||
                      i[0] + i[2] > innerWidth - safe.right + 1
                    )
                      failures.push("scout");
                    if ($("power")) failures.push("obsolete power overlay");
                    const fine = matchMedia("(any-pointer:fine)").matches,
                      coarse = matchMedia("(any-pointer:coarse)").matches;
                    if (
                      !frontView ||
                      !document.body.classList.contains("reversed")
                    )
                      failures.push("reversal");
                    if (touch ? !coarse : !fine) failures.push("pointer");
                    if (bounds.controls.visible === !touch)
                      failures.push("controls");
                    if (
                      getComputedStyle(document.querySelector("#chase"))
                        .transform !== "none"
                    )
                      failures.push("unsettled");
                    if (failures.length)
                      throw Error(
                        JSON.stringify({
                          failures,
                          bounds,
                          insets: i,
                          safe,
                        }),
                      );
                    return {
                      safe,
                      pointer: touch ? "coarse" : "fine",
                      powerAbsent: !$("power"),
                      transform: getComputedStyle(
                        document.querySelector("#chase"),
                      ).transform,
                      bounds,
                      scout: i,
                      frontView,
                    };
                  },
                  { safe, touch },
                ),
              `safe-${label}`,
            );
            await context.close();
          }
      for (const [width, height] of vps) {
        const label = `${width}x${height}`,
          { context, page } = await make(width, height, true);
        await page.evaluate(() => {
          muted = true;
          start();
          distance = gapStart + 1;
          air = jumpTime = 1;
          boost = pressure = 2;
          activeForm = ape;
          tick(1 / 120);
          frame(then);
        });
        await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));

        await run(
          "hybrid-equivalent",
          label,
          page,
          () =>
            page.evaluate(() => {
              if (
                !matchMedia("(any-pointer:coarse)").matches ||
                matchMedia("(any-pointer:fine) and (not (any-pointer:coarse))")
                  .matches
              )
                throw Error("fixture must retain only a real coarse pointer");
              const c = $("chase").getBoundingClientRect();
              if (
                getComputedStyle($("touchControls")).display === "none" ||
                $("power")
              )
                throw Error("Coarse-pointer controls must remain available without the removed power overlay");
              return {
                coarseControlsPreserved: true,
                powerAbsent: true,
                chase: c.toJSON(),
                fixture: "Actual coarse pointer; removed fine-only power fixture retired",
              };
            }),
          `hybrid-${label}`,
        );
        await context.close();
      }
      for (const [width, height] of vps) {
        const label = `${width}x${height}`,
          { context, page } = await make(width, height, true);
        await page.locator("#course").focus();
        await page.keyboard.press("Enter");
        await page.waitForFunction(() => $("book").open);
        await page.evaluate(() => {
          $("book").style.fontSize = "200%";
        });
        await settle(page);
        await run(
          "text200",
          label,
          page,
          async () => {
            const before = await page.evaluate(() => {
              const b = $("book"),
                r = b.getBoundingClientRect(),
                v = visualViewport;
              return {
                client: b.clientWidth,
                scroll: b.scrollWidth,
                clientHeight: b.clientHeight,
                scrollHeight: b.scrollHeight,
                rect: {
                  left: r.left,
                  right: r.right,
                  top: r.top,
                  bottom: r.bottom,
                },
                overflow: document.documentElement.scrollWidth > innerWidth + 1,
                labels: [...b.querySelectorAll("button:not([disabled])")].map(
                  (e) => ({
                    id:
                      e.id ||
                      `${e.dataset.mode !== undefined ? "mode" : "stage"}${e.dataset.mode ?? e.dataset.stage}`,
                    client: e.clientWidth,
                    scroll: e.scrollWidth,
                  }),
                ),
                scale: v.scale,
              };
            });
            await page.locator("#accept").focus();
            await settle(page);
            const after = await page.evaluate(() => {
              const b = $("book"),
                e = document.activeElement,
                r = e.getBoundingClientRect(),
                p = b.getBoundingClientRect();
              return {
                active: e.id,
                scrollLeft: b.scrollLeft,
                scrollTop: b.scrollTop,
                rect: {
                  left: r.left,
                  right: r.right,
                  top: r.top,
                  bottom: r.bottom,
                },
                inDialog:
                  r.left >= p.left - 1 &&
                  r.right <= p.right + 1 &&
                  r.top >= p.top - 1 &&
                  r.bottom <= p.bottom + 1,
              };
            });
            if (
              before.scroll > before.client + 1 ||
              before.overflow ||
              !after.inDialog ||
              after.active !== "accept" ||
              before.labels.some((e) => e.scroll > e.client + 1)
            )
              throw Error(JSON.stringify({ before, after }));
            return { before, after };
          },
          `text200-select-${label}`,
        );
        await context.close();
      }
      for (const [width, height] of vps) {
        const label = `${width}x${height}`,
          { context, page, cdp } = await make(width, height, true);
        await page.locator("#course").focus();
        await page.keyboard.press("Enter");
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
        await page.evaluate(() => {
          $("book").scrollTop = 0;
        });
        const initial = await page.evaluate(() => ({
          scale: visualViewport.scale,
          focus: document.activeElement.id,
          insideDialog: $("book").contains(document.activeElement),
          mode,
          bookOpen: $("book").open,
        }));
        const gesture = await page.evaluate(() => {
          const b = $("book").getBoundingClientRect();
          return {
            x: Math.min(b.right - 28, visualViewport.width - 30),
            y: Math.min(b.bottom - 10, visualViewport.height - 25),
          };
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ ...gesture, id: 0 }],
        });
        await page.evaluate(() => new Promise((r) => setTimeout(r, 35)));
        for (let i = 1; i <= 6; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: gesture.x, y: gesture.y - i * 30, id: 0 }],
          });
          await page.evaluate(() => new Promise((r) => setTimeout(r, 35)));
        }
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await settle(page);
        const touch = await page.evaluate(({ x, y }) => {
          const e = document.elementFromPoint(x, y);
          return {
            hit: $("book").contains(e),
            scrollHeight: $("book").scrollHeight,
            clientHeight: $("book").clientHeight,
            scrollTop: $("book").scrollTop,
            scale: visualViewport.scale,
            swipe: swipe || null,
            mode,
          };
        }, gesture);
        await page.evaluate(() => $("close").focus());
        await run(
          "native-scale2-course",
          label,
          page,
          async () => {
            const stops = [
                "mode0",
                "mode1",
                "stage0",
                "stage1",
                "stage2",
                "accept",
              ],
              focus = [];
            for (const expected of stops) {
              await page.keyboard.press("Tab");
              await settle(page);
              focus.push(
                await page.evaluate(() => {
                  const e = document.activeElement,
                    r = e.getBoundingClientRect(),
                    b = $("book").getBoundingClientRect(),
                    v = visualViewport;
                  return {
                    id:
                      e.id ||
                      `${e.dataset.mode !== undefined ? "mode" : "stage"}${e.dataset.mode ?? e.dataset.stage}`,
                    tag: e.tagName,
                    scale: v.scale,
                    bookOpen: $("book").open,
                    mode,
                    outline: parseFloat(getComputedStyle(e).outlineWidth),
                    focusVisible: e.matches(":focus-visible"),
                    rect: {
                      left: r.left,
                      right: r.right,
                      top: r.top,
                      bottom: r.bottom,
                    },
                    view: {
                      left: v.offsetLeft,
                      top: v.offsetTop,
                      right: v.offsetLeft + v.width,
                      bottom: v.offsetTop + v.height,
                    },
                    inDialog:
                      r.left >= b.left - 1 &&
                      r.right <= b.right + 1 &&
                      r.top >= b.top - 1 &&
                      r.bottom <= b.bottom + 1,
                    visible:
                      r.left >= v.offsetLeft - 1 &&
                      r.right <= v.offsetLeft + v.width + 1 &&
                      r.top >= v.offsetTop - 1 &&
                      r.bottom <= v.offsetTop + v.height + 1,
                    scroll: $("book").scrollTop,
                  };
                }),
              );
              if (focus.at(-1).id !== expected)
                throw Error(
                  `expected ${expected}: ${JSON.stringify(focus.at(-1))}`,
                );
            }
            const scroll = await page.evaluate(() => ({
              top: $("book").scrollTop,
              scrollHeight: $("book").scrollHeight,
              clientHeight: $("book").clientHeight,
              scale: visualViewport.scale,
              swipe: swipe || null,
            }));
            await page.keyboard.press("Shift+Tab");
            await page.keyboard.press("Shift+Tab");
            await page.keyboard.press("Space");
            await settle(page);
            const selection = await page.evaluate(() => ({
              stage: document.activeElement.dataset.stage,
              pressed: document.activeElement.getAttribute("aria-pressed"),
              scale: visualViewport.scale,
              mode,
              bookOpen: $("book").open,
            }));
            if (
              initial.scale !== 2 ||
              !initial.insideDialog ||
              !initial.bookOpen ||
              initial.mode !== "home" ||
              !touch.hit ||
              (touch.scrollHeight > touch.clientHeight &&
                touch.scrollTop <= 0) ||
              touch.scale !== 2 ||
              touch.swipe ||
              touch.mode !== "home" ||
              (scroll.scrollHeight > scroll.clientHeight && scroll.top <= 0) ||
              scroll.scale !== 2 ||
              scroll.swipe ||
              focus.some(
                (f) =>
                  !f.visible ||
                  !f.inDialog ||
                  f.scale !== 2 ||
                  !f.bookOpen ||
                  f.mode !== "home" ||
                  !f.focusVisible ||
                  f.outline < 3,
              ) ||
              selection.stage !== "1" ||
              selection.pressed !== "true" ||
              selection.scale !== 2 ||
              selection.mode !== "home" ||
              !selection.bookOpen
            )
              throw Error(
                JSON.stringify({ initial, touch, scroll, focus, selection }),
              );
            return { initial, touch, scroll, focus, selection };
          },
          `native-course-${label}`,
        );
        await context.close();
      }
      for (const [width, height] of vps) {
        const label = `${width}x${height}`,
          { context, page, cdp } = await make(width, height, true);
        await page.locator("#records").focus();
        await page.keyboard.press("Enter");
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
        await settle(page);
        await run(
          "native-scale2-records",
          label,
          page,
          async () => {
            const opener = await page.evaluate(() => ({
              scale: visualViewport.scale,
              bookOpen: $("book").open,
              insideDialog: $("book").contains(document.activeElement),
              active: document.activeElement.id,
              mode,
            }));
            if (opener.active !== "scores") {
              await page.keyboard.press("Tab");
              await settle(page);
            }
            const initial = await page.evaluate(() => {
              const b = $("book"),
                s = $("scores"),
                r = s.getBoundingClientRect(),
                v = visualViewport;
              return {
                scale: v.scale,
                active: document.activeElement.id,
                bookOpen: b.open,
                rows: $("bests").rows.length,
                expectedRows: names.length,
                role: s.getAttribute("role"),
                tabindex: s.getAttribute("tabindex"),
                overflow: s.scrollWidth > s.clientWidth + 1,
                vertical: s.scrollHeight > s.clientHeight + 1,
                client: s.clientWidth,
                scrollWidth: s.scrollWidth,
                clientHeight: s.clientHeight,
                scrollHeight: s.scrollHeight,
                left: s.scrollLeft,
                top: s.scrollTop,
                rect: {
                  left: r.left,
                  right: r.right,
                  top: r.top,
                  bottom: r.bottom,
                },
                bookClient: b.clientWidth,
                bookScroll: b.scrollWidth,
                outline: parseFloat(getComputedStyle(s).outlineWidth),
                focusVisible: s.matches(":focus-visible"),
                visible:
                  r.left >= v.offsetLeft - 1 &&
                  r.right <= v.offsetLeft + v.width + 1 &&
                  r.top >= v.offsetTop - 1 &&
                  r.bottom <= v.offsetTop + v.height + 1,
              };
            });
            await page.keyboard.press("ArrowRight");
            await settle(page);
            const right = await page
              .locator("#scores")
              .evaluate((e) => e.scrollLeft);
            await page.keyboard.press("ArrowLeft");
            await settle(page);
            const left = await page
              .locator("#scores")
              .evaluate((e) => e.scrollLeft);
            await page.keyboard.press("ArrowDown");
            await settle(page);
            const down = await page
              .locator("#scores")
              .evaluate((e) => e.scrollTop);
            await page.keyboard.press("ArrowUp");
            await page.waitForFunction(() => $("scores").scrollTop <= 1, null, {
              polling: 50,
              timeout: 1500,
            });
            await settle(page);
            const up = await page
              .locator("#scores")
              .evaluate((e) => e.scrollTop);
            await page.keyboard.press("Escape");
            await settle(page);
            const restored = await page.evaluate(() => ({
              scale: visualViewport.scale,
              bookOpen: $("book").open,
              active: document.activeElement.id,
              mode,
            }));
            if (
              opener.scale !== 2 ||
              !opener.bookOpen ||
              !opener.insideDialog ||
              opener.mode !== "home" ||
              initial.scale !== 2 ||
              initial.active !== "scores" ||
              !initial.bookOpen ||
              initial.rows !== initial.expectedRows ||
              initial.role !== "region" ||
              initial.tabindex !== "0" ||
              !initial.visible ||
              !initial.focusVisible ||
              initial.outline < 3 ||
              initial.bookScroll > initial.bookClient + 1 ||
              (initial.overflow && right <= 0) ||
              (!initial.overflow && right !== 0) ||
              left > 1 ||
              (initial.vertical && down <= 0) ||
              up > 1 ||
              restored.scale !== 2 ||
              restored.bookOpen ||
              restored.active !== "records" ||
              restored.mode !== "home"
            )
              throw Error(
                JSON.stringify({
                  opener,
                  initial,
                  right,
                  left,
                  down,
                  up,
                  restored,
                }),
              );
            return { opener, initial, right, left, down, up, restored };
          },
          `native-records-${label}`,
        );
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  await writeFile(
    join(root, "responsive-results.json"),
    JSON.stringify(results, null, 2),
  );
  const groups = {};
  for (const c of results.cases) {
    groups[c.group] ??= { pass: 0, total: 0 };
    groups[c.group].total++;
    if (c.pass) groups[c.group].pass++;
  }
  console.log(
    `FINAL ${JSON.stringify(groups)}; browser errors ${results.errors.length}; artifacts ${root}`,
  );
  if (results.cases.some((c) => !c.pass) || results.errors.length)
    throw Error("Focused responsive regression failures");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
