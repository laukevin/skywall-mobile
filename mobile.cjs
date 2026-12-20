// Mobile and accessibility regression coverage for source and standalone builds.
// NODE_PATH may point at temporary playwright and @axe-core/playwright installs.
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;
const { pathToFileURL } = require("node:url");
const { mkdtemp } = require("node:fs/promises");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const assert = require("node:assert/strict");

const source = process.argv.includes("--source");
const target = pathToFileURL(
  join(__dirname, source ? "index.html" : "Skywall-Rush.html"),
).href;

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const artifacts = await mkdtemp(join(tmpdir(), "skywall-mobile-"));
  const errors = [];
  try {
    async function pageFor(options = {}) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        ...options,
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (
          message.type() === "error" ||
          message.text().includes("WebGL: INVALID_")
        )
          errors.push(message.text());
      });
      await page.addInitScript(() => {
        window.requestAnimationFrame = () => 0;
      });
      await page.goto(target);
      await page.evaluate(async () => {
        await document.fonts.ready;
        muted = true;
        frame(then);
      });
      return page;
    }
    const snapshot = (page) =>
      page.evaluate(() => ({
        mode,
        lane,
        front: frontView,
        supers: jumpCount,
        distance,
        pointers: controlPointers.size,
        swipe: swipe?.pointerId ?? null,
      }));
    async function trackActions(page) {
      await page.evaluate(() => {
        window.testMoves = [];
        window.testJumps = 0;
        const oldMove = move,
          oldJump = jump;
        move = (direction) => {
          testMoves.push(direction);
          oldMove(direction);
        };
        jump = () => {
          testJumps++;
          oldJump();
        };
      });
    }
    async function actions(page) {
      return page.evaluate(() => ({
        moves: testMoves,
        jumps: testJumps,
        lane,
        jumpTime,
        swipe,
        active: controlPointers.size,
      }));
    }
    async function resetActions(page) {
      await page.evaluate(() => {
        testMoves = [];
        testJumps = 0;
        lane = x = air = jumpTime = 0;
      });
    }
    const sessions = new WeakMap();
    const touchOrigins = new WeakMap();
    async function touch(page, type, points = []) {
      let session = sessions.get(page);
      if (!session) {
        session = await page.context().newCDPSession(page);
        sessions.set(page, session);
      }
      // Under browser zoom, CDP touch coordinates are visual-viewport relative;
      // keep its initial origin stable even if this gesture later pans the page.
      if (type === "touchStart") {
        touchOrigins.set(
          page,
          await page.evaluate(() => ({
            left: visualViewport.offsetLeft,
            top: visualViewport.offsetTop,
          })),
        );
      }
      const origin = touchOrigins.get(page) || { left: 0, top: 0 };
      await session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((point, index) => ({
          x: point[0] - origin.left,
          y: point[1] - origin.top,
          id: index,
        })),
      });
      if (type === "touchEnd" || type === "touchCancel")
        touchOrigins.delete(page);
      // CDP acknowledges injection before every pointer event has necessarily
      // dispatched through the compositor. Yield before reading game state.
      await page.evaluate(
        () => new Promise((resolve) => setTimeout(resolve, 30)),
      );
    }
    const center = async (page, selector) => {
      const rect = await page.locator(selector).boundingBox();
      assert(rect, `Missing ${selector}`);
      return [rect.x + rect.width / 2, rect.y + rect.height / 2];
    };
    const runFrame = (page) => page.evaluate(() => frame(then));

    // A long swipe may have no compatibility click. Its suppression must not
    // leak into a later genuine canvas tap.
    const canvasTaps = await pageFor({ hasTouch: true });
    const portraitPoint = { x: 195, y: 420 };
    await canvasTaps.evaluate(() => {
      window.swipeMoves = 0;
      const oldMove = move;
      move = (direction) => {
        swipeMoves++;
        oldMove(direction);
      };
    });
    assert.equal(
      await canvasTaps.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y) === renderer.domElement,
        portraitPoint,
      ),
      true,
      "canvas fixture is unobstructed by native menu controls",
    );
    await touch(canvasTaps, "touchStart", [[portraitPoint.x, portraitPoint.y]]);
    await touch(canvasTaps, "touchMove", [
      [portraitPoint.x + 95, portraitPoint.y],
    ]);
    await touch(canvasTaps, "touchEnd");
    assert.equal(await canvasTaps.evaluate(() => swipeMoves), 1);
    await canvasTaps.waitForFunction(
      () => swipe === null && suppressCanvasClick === null,
    );
    await canvasTaps.touchscreen.tap(portraitPoint.x, portraitPoint.y);
    await canvasTaps.waitForFunction(() => viewer.visible);
    assert.equal(await canvasTaps.evaluate(() => swipeMoves), 1);
    assert.equal(await canvasTaps.evaluate(() => mode), "home");
    await canvasTaps.evaluate(() => viewer.toggle());

    // Exercise compatibility-click identity deterministically, independently
    // of whether a particular browser emitted one for the real swipe above.
    const compatibility = await canvasTaps.evaluate(() => {
      suppressCanvasClick = 71;
      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 72 }));
      if (suppressCanvasClick !== 71) return "unrelated pointer cleared it";
      renderer.domElement.dispatchEvent(
        new PointerEvent("click", {
          pointerId: 71,
          bubbles: true,
          clientX: 195,
          clientY: 420,
        }),
      );
      const swallowed = !viewer.visible && suppressCanvasClick === null;
      if (!swallowed) return "matching click was not consumed exactly once";
      suppressCanvasClick = 71;
      window.dispatchEvent(
        new PointerEvent("pointercancel", { pointerId: 71 }),
      );
      return suppressCanvasClick === null ? "passed" : "cancellation leaked";
    });
    assert.equal(compatibility, "passed");

    // A cancelled touch owns no pending swipe or click, and the next tap works.
    await touch(canvasTaps, "touchStart", [[portraitPoint.x, portraitPoint.y]]);
    await touch(canvasTaps, "touchCancel");
    assert.equal(await canvasTaps.evaluate(() => swipe), null);
    assert.equal(await canvasTaps.evaluate(() => suppressCanvasClick), null);
    await canvasTaps.touchscreen.tap(portraitPoint.x, portraitPoint.y);
    await canvasTaps.waitForFunction(() => viewer.visible);
    await canvasTaps.close();

    async function assertEnlargedDialog(page, label, kind) {
      const metrics = await page.evaluate(() => {
        const book = $("book");
        const range = document.createRange();
        const clipped = [];
        for (const button of book.querySelectorAll("button")) {
          if (!button.getClientRects().length) continue;
          range.selectNodeContents(button);
          const text = range.getBoundingClientRect(),
            rect = button.getBoundingClientRect();
          if (
            button.scrollWidth > button.clientWidth + 1 ||
            text.left < rect.left - 1 ||
            text.right > rect.right + 1 ||
            text.top < rect.top - 1 ||
            text.bottom > rect.bottom + 1
          )
            clipped.push({
              text: button.textContent,
              width: button.clientWidth,
              scrollWidth: button.scrollWidth,
            });
        }
        return {
          clientWidth: book.clientWidth,
          scrollWidth: book.scrollWidth,
          clipped,
          focusInside: book.contains(document.activeElement),
          title: $("bookTitle").textContent,
        };
      });
      assert(
        metrics.scrollWidth <= metrics.clientWidth + 1,
        `${label}: ${kind} must not overflow horizontally at 200%: ${JSON.stringify(metrics)}`,
      );
      assert.deepEqual(
        metrics.clipped,
        [],
        `${label}: ${kind} labels must not clip at 200%`,
      );
      assert.equal(metrics.focusInside, true);
      return metrics;
    }

    // Pointer regression: these new cases fail on the original global-touch/button code.
    const page = await pageFor({ hasTouch: true });
    await page.locator("#go").tap();
    await trackActions(page);
    await touch(page, "touchStart", [await center(page, "#touchRight")]);
    await touch(page, "touchEnd");
    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 80)),
    );
    assert.deepEqual(
      (await actions(page)).moves,
      [1],
      "one tap steers exactly once",
    );
    assert.equal(await page.evaluate(() => lane), 1);

    await page.locator("#pause").focus();
    await page.keyboard.press("Space");
    assert.equal(
      (await actions(page)).jumps,
      0,
      "native Space must not jump from Pause",
    );
    assert.equal(await page.evaluate(() => mode), "paused");
    assert.equal(await page.evaluate(() => document.activeElement.id), "go");
    await page.keyboard.press("Enter");
    assert.equal(
      await page.evaluate(() => mode),
      "run",
      "native Enter resumes once",
    );
    const wasMuted = await page.evaluate(() => muted);
    await page.locator("#sound").focus();
    await page.keyboard.press("Space");
    assert(
      await page.evaluate(
        (before) => muted !== before && mode === "run",
        wasMuted,
      ),
    );
    assert.equal((await actions(page)).jumps, 0);
    await page.locator("#touchLeft").focus();
    await resetActions(page);
    await page.keyboard.press("Enter");
    assert.deepEqual(
      (await actions(page)).moves,
      [-1],
      "keyboard activates a game button once without global steering",
    );

    await resetActions(page);
    const left = await center(page, "#touchLeft"),
      jump = await center(page, "#touchJump");
    await touch(page, "touchStart", [left, jump]);
    await touch(page, "touchMove", [left, jump]);
    assert.equal(
      (await actions(page)).jumps,
      1,
      "non-primary thumb still jumps",
    );
    assert.deepEqual((await actions(page)).moves, [-1]);
    assert(
      await page.evaluate(
        () =>
          controlPointers.size === 2 &&
          [...controlPointers].every(([id, button]) =>
            button.hasPointerCapture(id),
          ),
      ),
      "both buttons capture their independent pointers",
    );
    await touch(page, "touchEnd");
    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 50)),
    );
    assert.equal(
      (await actions(page)).jumps,
      1,
      "touch-end click does not double jump",
    );
    assert.deepEqual(
      (await actions(page)).moves,
      [-1],
      "touch-end click does not steer twice",
    );
    assert.equal((await actions(page)).active, 0);

    // A second canvas finger must not steal the first pointer's swipe.
    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    assert(
      await page.evaluate(
        () =>
          swipe !== null &&
          renderer.domElement.hasPointerCapture(swipe.pointerId),
      ),
      "canvas captures its own pointer",
    );
    await touch(page, "touchStart", [
      [140, 390],
      [205, 390],
    ]);
    await touch(page, "touchMove", [
      [145, 390],
      [305, 390],
    ]);
    assert.deepEqual(
      (await actions(page)).moves,
      [],
      "independent second canvas pointer owns no swipe",
    );
    await touch(page, "touchMove", [
      [235, 390],
      [305, 390],
    ]);
    assert.deepEqual(
      (await actions(page)).moves,
      [1],
      "original pointer completes its own swipe",
    );
    await touch(page, "touchEnd");
    assert.equal((await actions(page)).swipe, null);

    await resetActions(page);
    await touch(page, "touchStart", [
      [140, 430],
      [205, 390],
    ]);
    await touch(page, "touchMove", [
      [140, 290],
      [205, 390],
    ]);
    await touch(page, "touchEnd");
    assert.equal(
      (await actions(page)).jumps,
      1,
      "upward canvas swipe jumps exactly once",
    );
    assert.deepEqual((await actions(page)).moves, []);

    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    await touch(page, "touchCancel");
    assert.equal((await actions(page)).swipe, null);
    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    await page.evaluate(() => {
      distance = gapStart + 1;
      air = jumpTime = 1;
      tick(1 / 120);
    });
    assert(await page.evaluate(() => frontView && swipe === null));
    await touch(page, "touchMove", [[240, 390]]);
    await touch(page, "touchEnd");
    assert.deepEqual(
      (await actions(page)).moves,
      [],
      "actual camera cut clears the held gesture",
    );

    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    await page.evaluate(() => {
      frontView = true;
      resetView();
    });
    await touch(page, "touchMove", [[240, 390]]);
    await touch(page, "touchEnd");
    assert.deepEqual(
      (await actions(page)).moves,
      [],
      "camera cuts clear the held gesture",
    );

    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    await page.setViewportSize({ width: 844, height: 390 });
    await touch(page, "touchMove", [[240, 390]]);
    await touch(page, "touchEnd");
    assert.deepEqual(
      (await actions(page)).moves,
      [],
      "rotation clears the held gesture",
    );
    await page.setViewportSize({ width: 390, height: 844 });

    for (const event of ["blur", "pagehide"]) {
      await page.evaluate(() => {
        if (mode === "paused") start();
      });
      await resetActions(page);
      await touch(page, "touchStart", [[140, 390]]);
      const frozen = await page.evaluate(() => distance);
      await page.evaluate(
        (event) => window.dispatchEvent(new Event(event)),
        event,
      );
      await touch(page, "touchMove", [[240, 390]]);
      await touch(page, "touchEnd");
      await runFrame(page);
      assert.deepEqual(
        (await actions(page)).moves,
        [],
        `${event} cannot produce phantom movement`,
      );
      assert.equal(
        await page.evaluate(
          (before) => mode === "paused" && distance === before,
          frozen,
        ),
        true,
        `${event} pauses without auto-resume`,
      );
      assert.equal(await page.evaluate(() => document.activeElement.id), "go");
    }
    await page.evaluate(() => start());
    await resetActions(page);
    await touch(page, "touchStart", [[140, 390]]);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await touch(page, "touchMove", [[240, 390]]);
    await touch(page, "touchEnd");
    assert.equal(
      await page.evaluate(() => mode),
      "paused",
      "hidden page pauses instead of processing the gesture",
    );
    assert.deepEqual((await actions(page)).moves, []);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal(
      await page.evaluate(() => mode),
      "paused",
      "visibility return never auto-resumes",
    );
    assert.deepEqual(
      await page.evaluate(() => ({ pointers: controlPointers.size, swipe })),
      { pointers: 0, swipe: null },
    );
    await page.close();

    async function assertNativeZoomFocus(page, label, records = false) {
      const settle = () =>
        page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 70)));
      const focused = () =>
        page.evaluate(() => {
          const e = document.activeElement;
          const r = e.getBoundingClientRect();
          const v = visualViewport;
          return {
            name:
              e.id ||
              (e.dataset.mode === undefined
                ? `stage${e.dataset.stage}`
                : `mode${e.dataset.mode}`),
            tag: e.tagName,
            scale: v.scale,
            inside:
              r.left >= v.offsetLeft - 1 &&
              r.right <= v.offsetLeft + v.width + 1 &&
              r.top >= v.offsetTop - 1 &&
              r.bottom <= v.offsetTop + v.height + 1,
            outline: parseFloat(getComputedStyle(e).outlineWidth),
            mode,
            bookOpen: $("book").open,
            pointers: controlPointers.size,
          };
        });
      await page.evaluate(() => $("close").focus());
      await page.waitForFunction(
        () => $("book").open && document.activeElement.id === "close",
        undefined,
        { polling: 50 },
      );
      const stops = records
        ? ["scores", "close"]
        : ["mode0", "mode1", "stage0", "stage1", "stage2", "accept"];
      for (const [index, expected] of stops.entries()) {
        await page.keyboard.press(records && index === 1 ? "Shift+Tab" : "Tab");
        await settle();
        const focus = await focused();
        assert.equal(
          focus.name,
          expected,
          `${label}: native Tab order ${JSON.stringify(focus)}`,
        );
        assert.equal(focus.tag, expected === "scores" ? "DIV" : "BUTTON");
        assert.equal(focus.scale, 2, `${label}: browser scale is retained`);
        assert(
          focus.inside,
          `${label}: ${expected} must be fully visible ${JSON.stringify(focus)}`,
        );
        assert(
          focus.outline >= 3,
          `${label}: ${expected} keyboard outline must remain visible`,
        );
        assert.equal(
          focus.mode,
          "home",
          `${label}: focus cannot start gameplay`,
        );
        assert(focus.bookOpen);
        assert.equal(focus.pointers, 0);
        if (records && index === 0) {
          const horizontal = await page.evaluate(() => ({
            client: $("scores").clientWidth,
            scroll: $("scores").scrollWidth,
          }));
          await page.keyboard.press("ArrowRight");
          await settle();
          if (horizontal.scroll > horizontal.client) {
            await page.waitForFunction(
              () => $("scores").scrollLeft > 0,
              undefined,
              { polling: 50 },
            );
            await page.keyboard.press("ArrowLeft");
          }
        }
      }
      if (!records) {
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Space");
        const selection = await page.evaluate(() => ({
          stage: document.activeElement.dataset.stage,
          pressed: document.activeElement.getAttribute("aria-pressed"),
          scale: visualViewport.scale,
          mode,
          bookOpen: $("book").open,
        }));
        assert.deepEqual(selection, {
          stage: "1",
          pressed: "true",
          scale: 2,
          mode: "home",
          bookOpen: true,
        });
      }
    }
    // Reversed camera: touch is screen-relative in coarse mode; the fine-pointer
    // keyboard path must use the same existing mirrored move() mapping.
    for (const hasTouch of [true, false]) {
      const reversed = await pageFor({ hasTouch });
      await reversed.evaluate(() => {
        start();
        frontView = true;
        lane = 0;
      });
      if (hasTouch) await reversed.locator("#touchRight").tap();
      else await reversed.keyboard.press("ArrowRight");
      assert.equal(
        await reversed.evaluate(() => lane),
        -1,
        `reversed ${hasTouch ? "coarse touch" : "fine keyboard"} maps to screen-right`,
      );
      if (hasTouch) {
        await reversed.locator("#touchLeft").tap();
        assert.equal(await reversed.evaluate(() => lane), 0);
      } else {
        assert.equal(
          await reversed.locator("#touchControls").isVisible(),
          false,
          "fine pointer has no redundant touch buttons",
        );
      }
      await reversed.close();
    }

    // Desktop mouse and non-primary mouse controls remain native.
    const desktop = await pageFor({ viewport: { width: 1100, height: 720 } });
    await desktop.locator("#next").click();
    await desktop.waitForFunction(() => choice === 5);
    assert.equal(await desktop.evaluate(() => choice), 5);
    await desktop.mouse.click(550, 400);
    await desktop.waitForFunction(() => viewer.visible);
    await desktop.keyboard.press("Escape");
    await desktop.waitForFunction(() => !viewer.visible);
    await desktop.locator("#go").click();
    await desktop.waitForFunction(() => mode === "run");
    await desktop.keyboard.press("ArrowRight");
    await desktop.waitForFunction(() => lane === 1);
    assert.equal(await desktop.evaluate(() => lane), 1);
    await desktop.keyboard.press("Space");
    await desktop.waitForFunction(() => jumpTime > 0);
    assert(await desktop.evaluate(() => jumpTime > 0));
    await desktop.locator("#pause").click();
    await desktop.waitForFunction(() => mode === "paused");
    assert.equal(await desktop.evaluate(() => mode), "paused");
    await desktop.close();

    // Layout, safe areas, 200% text/zoom, native modal selection and accessibility.
    const viewports = [
      [320, 568],
      [390, 844],
      [844, 390],
      [844, 340],
      [768, 1024],
      [1024, 768],
    ];
    for (const [width, height] of viewports) {
      for (const inset of [false, true]) {
        const fine = await pageFor({
          viewport: { width, height },
          hasTouch: false,
          deviceScaleFactor: 2,
        });
        const safe =
          width > height
            ? { top: 0, right: 57, bottom: 25, left: 57 }
            : inset
              ? { top: 47, right: 57, bottom: 34, left: 57 }
              : { top: 47, right: 0, bottom: 34, left: 0 };
        const session = await fine.context().newCDPSession(fine);
        await session.send("Emulation.setSafeAreaInsetsOverride", {
          insets: safe,
        });
        await fine.evaluate(() => {
          start();
          distance = gapStart + 1;
          air = jumpTime = 1;
          boost = pressure = 2;
          activeForm = ape;
          tick(1 / 120);
          frame(then);
        });
        await fine.waitForFunction(
          () => getComputedStyle($("chase")).transform === "none",
          undefined,
          { polling: 50 },
        );
        const hud = await fine.evaluate(() => {
          const rect = (id) => {
            const r = $(id).getBoundingClientRect();
            return {
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
            };
          };
          return {
            fine: matchMedia("(any-pointer: fine)").matches,
            coarse: matchMedia("(any-pointer: coarse)").matches,
            frontView,
            reversed: document.body.classList.contains("reversed"),
            controlsHidden:
              getComputedStyle($("touchControls")).display === "none",
            chase: rect("chase"),
          };
        });
        assert(hud.fine && !hud.coarse && hud.controlsHidden);
        assert(hud.frontView && hud.reversed);
        assert.equal(await fine.locator("#power").count(), 0);
        const suffix = inset ? "inset" : "default";
        assert(
          hud.chase.bottom <= height - safe.bottom + 1,
          `${width}x${height} ${suffix}: fine HUD bottom safe area`,
        );
        await fine.screenshot({
          path: join(artifacts, `${width}x${height}-fine-${suffix}.png`),
        });
        await fine.close();
      }
    }
    for (const [width, height] of viewports) {
      const label = `${width}x${height}`;
      const layout = await pageFor({
        viewport: { width, height },
        hasTouch: true,
      });
      const axe = () =>
        new AxeBuilder({ page: layout }).withRules(["meta-viewport"]).analyze();
      const viewportAudit = await axe();
      assert.equal(
        viewportAudit.violations.length,
        0,
        JSON.stringify(viewportAudit.violations),
      );
      assert.equal(
        await layout.evaluate(
          () => getComputedStyle(document.body).touchAction !== "none",
        ),
        true,
      );
      await layout.screenshot({ path: join(artifacts, `${label}-home.png`) });
      const notch =
        width > height
          ? { top: 0, right: 57, bottom: 25, left: 57 }
          : { top: 47, right: 0, bottom: 34, left: 0 };
      await layout.addStyleTag({
        content: `:root { ${Object.entries(notch)
          .map(([side, value]) => `--safe-${side}:${value}px;`)
          .join(" ")} }`,
      });
      await layout.locator("#go").tap();
      await layout.waitForFunction(() => mode === "run");
      await layout.evaluate(() => {
        window.testInsetViewport = null;
        const setViewport = renderer.setViewport.bind(renderer);
        renderer.setViewport = (x, y, width, height) => {
          if (width !== innerWidth || height !== innerHeight)
            testInsetViewport = [x, innerHeight - y - height, width, height];
          setViewport(x, y, width, height);
        };
        distance = gapStart + 1;
        air = jumpTime = 1;
        boost = pressure = 2;
        activeForm = ape;
        tick(1 / 120);
        if (!frontView)
          throw Error("camera-cut fixture did not enter reverse view");
        frame(then);
      });
      await layout.screenshot({
        path: join(artifacts, `${label}-reverse.png`),
      });
      const geometry = await layout.evaluate(
        ({ notch, width, height }) => {
          const rect = (selector) => {
            const node =
              typeof selector === "string"
                ? document.querySelector(selector)
                : selector;
            const r = node.getBoundingClientRect();
            return {
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
              width: r.width,
              height: r.height,
              visible:
                !node.hidden && getComputedStyle(node).display !== "none",
            };
          };
          const targets = [...document.querySelectorAll("button")]
            .filter(
              (button) => button.getClientRects().length && !button.disabled,
            )
            .map((button) => ({
              id: button.id || button.textContent.trim(),
              ...rect(button),
            }));
          const overlap = (a, b) =>
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top;
          return {
            targets,
            helpers: ["#chase > span:not([id])", "#touchJump"].map(
              (selector) => ({
                selector,
                font: parseFloat(
                  getComputedStyle(document.querySelector(selector)).fontSize,
                ),
                visible: !document.querySelector(selector).hidden,
              }),
            ),
            header: rect("header"),
            nav: rect("#pause"),
            course: rect("#course"),
            controls: rect("#touchControls"),
            race: rect("#race"),
            chase: rect("#chase"),
            powerAbsent: !$("power"),
            raceOverlap: overlap(rect("#race"), rect("#touchControls")),
            chaseOverlap: overlap(rect("#chase"), rect("#touchControls")),
            overflow:
              document.documentElement.scrollWidth > innerWidth ||
              document.documentElement.scrollHeight > innerHeight,
            inset: { viewport: testInsetViewport },
            notch,
            width,
            height,
          };
        },
        { notch, width, height },
      );
      assert.equal(
        geometry.overflow,
        false,
        `${label}: page must not overflow`,
      );
      for (const button of geometry.targets) {
        assert(
          button.width >= 44 && button.height >= 44,
          `${label} #${button.id}: target ${button.width}x${button.height}`,
        );
      }
      for (const helper of geometry.helpers) {
        assert(
          helper.font >= 14,
          `${label} ${helper.selector}: readable helper text is ${helper.font}px`,
        );
      }
      for (const id of [
        "header",
        "nav",
        "course",
        "controls",
        "race",
        "chase",
      ]) {
        const r = geometry[id];
        if (!r.visible) continue;
        assert(
          r.left >= notch.left - 1 && r.right <= width - notch.right + 1,
          `${label} ${id} horizontal safe area: ${JSON.stringify(r)} ${JSON.stringify(notch)}`,
        );
        assert(
          r.top >= notch.top - 1 && r.bottom <= height - notch.bottom + 1,
          `${label} ${id} vertical safe area: ${JSON.stringify(r)} ${JSON.stringify(notch)}`,
        );
      }
      assert(
        geometry.powerAbsent &&
          !geometry.raceOverlap &&
          !geometry.chaseOverlap,
        `${label}: HUD and touch controls must not overlap`,
      );
      assert(
        geometry.inset.viewport[1] >= notch.top,
        `${label}: mirrored camera avoids the top cutout`,
      );
      assert(
        geometry.inset.viewport[0] >= notch.left - 1,
        `${label}: mirrored camera avoids the left cutout`,
      );
      assert(
        geometry.inset.viewport[0] + geometry.inset.viewport[2] <=
          width - notch.right + 1,
        `${label}: mirrored camera avoids the right cutout`,
      );

      await layout.evaluate(() => {
        stop(false);
        select(0);
        $("course").click();
      });
      assert.equal(await layout.evaluate(() => $("book").open), true);
      const dialogAudit = await axe();
      assert.equal(
        dialogAudit.violations.length,
        0,
        JSON.stringify(dialogAudit.violations),
      );
      await layout.locator('[data-stage="1"]').focus();
      await layout.keyboard.press("Space");
      assert.equal(
        await layout.locator('[data-stage="1"]').getAttribute("aria-pressed"),
        "true",
        "native dialog route selection remains intact",
      );
      assert.equal(
        await layout.evaluate(() => document.activeElement.dataset.stage),
        "1",
      );
      const focus = await layout
        .locator('[data-stage="1"]')
        .evaluate((button) => ({
          outline: getComputedStyle(button).outlineStyle,
          width: parseFloat(getComputedStyle(button).outlineWidth),
          selected: getComputedStyle(button).boxShadow,
        }));
      assert(
        focus.width >= 3 &&
          focus.outline !== "none" &&
          focus.selected !== "none",
        `${label}: dark focus and route selection are both visible`,
      );
      await layout.evaluate(() => {
        $("book").style.fontSize = "200%";
      });
      const enlarged = await layout.evaluate(() => {
        const book = $("book"),
          accept = $("accept");
        accept.scrollIntoView({ block: "nearest" });
        const r = accept.getBoundingClientRect(),
          b = book.getBoundingClientRect();
        return {
          overflow: getComputedStyle(book).overflowY,
          scrollable: book.scrollHeight > book.clientHeight,
          reachable: r.top >= b.top && r.bottom <= b.bottom + 1,
          inside:
            b.left >= 0 &&
            b.right <= innerWidth &&
            b.top >= 0 &&
            b.bottom <= innerHeight + 1,
          selected: document
            .querySelector('[data-stage="1"]')
            .getAttribute("aria-pressed"),
        };
      });
      assert(
        enlarged.reachable && enlarged.inside,
        `${label}: 200% dialog content must remain reachable ${JSON.stringify(enlarged)}`,
      );
      assert.equal(enlarged.overflow, "auto");
      assert.equal(enlarged.selected, "true");
      await assertEnlargedDialog(layout, label, "course selection");
      await layout.screenshot({
        path: join(artifacts, `${label}-dialog-200.png`),
      });
      if (enlarged.scrollable) {
        const beforeScroll = await layout.evaluate(() => {
          $("book").scrollTop = 0;
          const r = $("book").getBoundingClientRect();
          return { y: r.top + r.height / 2, scroll: $("book").scrollTop };
        });
        const centerX = width / 2;
        await touch(layout, "touchStart", [[centerX, beforeScroll.y]]);
        await touch(layout, "touchMove", [[centerX, beforeScroll.y - 50]]);
        await touch(layout, "touchMove", [[centerX, beforeScroll.y - 100]]);
        await touch(layout, "touchEnd");
        assert(
          await layout.evaluate(
            (before) => $("book").scrollTop > before,
            beforeScroll.scroll,
          ),
          `${label}: native touch scroll reaches enlarged dialog content`,
        );
      }
      assert(
        await layout.evaluate(() => swipe === null),
        `${label}: dialog scrolling cannot become a canvas swipe`,
      );
      const cdp = await layout.context().newCDPSession(layout);
      await layout.evaluate(() => {
        $("book").close();
        $("book").style.removeProperty("font-size");
        $("course").click();
      });
      await resetActions(layout);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await layout.waitForFunction(
        () => visualViewport.scale === 2,
        undefined,
        {
          polling: 50,
        },
      );
      await assertNativeZoomFocus(layout, label);
      await layout.screenshot({
        path: join(artifacts, `${label}-course-focus-zoom2.png`),
      });
      // Touch-scroll the bounded dialog without changing real browser zoom.
      const scroll = await layout.evaluate(() => {
        const book = $("book"),
          r = book.getBoundingClientRect(),
          v = visualViewport;
        const top = Math.max(r.top, v.offsetTop);
        const bottom = Math.min(r.bottom, v.offsetTop + v.height);
        book.scrollTop = 0;
        return {
          x: r.left + Math.min(18, r.width / 4),
          y: bottom - Math.min(10, (bottom - top) / 4),
          scrollable: book.scrollHeight > book.clientHeight,
        };
      });
      await touch(layout, "touchStart", [[scroll.x, scroll.y]]);
      await layout.evaluate(() => new Promise((r) => setTimeout(r, 35)));
      for (let i = 1; i <= 4; i++) {
        await touch(layout, "touchMove", [[scroll.x, scroll.y - i * 22]]);
        await layout.evaluate(() => new Promise((r) => setTimeout(r, 35)));
      }
      await touch(layout, "touchEnd");
      await layout.evaluate(() => new Promise((r) => setTimeout(r, 70)));
      const zoomScroll = await layout.evaluate(() => ({
        top: $("book").scrollTop,
        height: $("book").clientHeight,
        total: $("book").scrollHeight,
      }));
      assert(
        !scroll.scrollable || zoomScroll.top > 0,
        `${label}: real dialog scrolling at browser scale 2 ${JSON.stringify(zoomScroll)}`,
      );
      assert(
        await layout.evaluate(
          () =>
            visualViewport.scale === 2 &&
            swipe === null &&
            controlPointers.size === 0,
        ),
        `${label}: zoom-scroll retains browser scale and does not enter canvas input`,
      );

      // Reset zoom only between independent test scenarios.
      await layout.keyboard.press("Escape");
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
      await layout.waitForFunction(
        () => visualViewport.scale === 1,
        undefined,
        {
          polling: 50,
        },
      );
      await layout.locator("#records").click();
      assert.equal(
        await layout.evaluate(() => $("bookTitle").textContent),
        "Records",
      );
      await assertEnlargedDialog(layout, label, "records");
      await layout.screenshot({
        path: join(artifacts, `${label}-records-200.png`),
      });
      await layout.keyboard.press("Escape");
      assert.equal(await layout.evaluate(() => $("book").open), false);
      assert.equal(
        await layout.evaluate(() => document.activeElement.id),
        "records",
      );
      await layout.evaluate(() => $("book").style.removeProperty("font-size"));
      await layout.locator("#records").click();
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await layout.waitForFunction(
        () => visualViewport.scale === 2,
        undefined,
        {
          polling: 50,
        },
      );
      await assertNativeZoomFocus(layout, label, true);
      await layout.screenshot({
        path: join(artifacts, `${label}-records-focus-zoom2.png`),
      });
      await layout.keyboard.press("Escape");
      assert.equal(await layout.evaluate(() => $("book").open), false);
      assert.equal(await layout.evaluate(() => visualViewport.scale), 2);
      const finalActions = await actions(layout);
      assert.deepEqual(
        { jumps: finalActions.jumps, moves: finalActions.moves },
        { jumps: 0, moves: [] },
        "Dialog navigation cannot cause gameplay actions",
      );
      assert.equal(await layout.evaluate(() => mode), "home");
      await layout.close();
      console.log(
        `${label}: layout, safe areas, targets, 200% text, actual scale-2 focus and Axe passed`,
      );
    }
    assert.deepEqual(errors, [], "no browser or WebGL errors");
    console.log(
      `${source ? "Source" : "Standalone"} mobile checks passed; screenshots: ${artifacts}`,
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
