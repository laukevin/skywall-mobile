const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright"),
  assert = require("assert");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 720 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(pathToFileURL(__dirname + "/Skywall-Rush.html").href);
    await p.waitForTimeout(300);
    assert(await p.evaluate(() => bendWall.usesWasm));
    await p.evaluate(() => {
      window.requestAnimationFrame = () => {};
    });
    await p.waitForTimeout(150);
    console.log(
      await p.evaluate(() => {
        muted = true;
        const results = [];
        if (
          document.querySelector("#cue,#hint") ||
          names.join(",") !== "Eren,Armin,Zeke,Pieck,Attack Titan,Reiner"
        )
          throw Error("unexpected UI");
        const press = (key) =>
          window.dispatchEvent(new KeyboardEvent("keydown", { key }));
        const steer = (delta) =>
          press((frontView ? -1 : 1) * delta < 0 ? "ArrowLeft" : "ArrowRight");
        // Sample full strides, banked jumps and landings on every rig.
        for (const model of models) {
          const bounds = new T.Box3();
          for (let sample = 0; sample < 24; sample++) {
            const phase = (sample * Math.PI) / 12;
            model.pose(
              phase,
              true,
              Math.max(0, Math.sin(phase)),
              Math.cos(phase),
            );
            model.updateMatrixWorld(true);
            model.traverse((part) => {
              if (!part.matrixWorld.elements.every(Number.isFinite))
                throw Error("invalid joint");
              if (part.geometry && sample === 0) {
                part.geometry.computeBoundingBox();
                bounds.copy(part.geometry.boundingBox);
                if (
                  !Number.isFinite(
                    bounds.min.x +
                      bounds.min.y +
                      bounds.min.z +
                      bounds.max.x +
                      bounds.max.y +
                      bounds.max.z,
                  )
                )
                  throw Error("invalid surface");
              }
            });
          }
          model.pose(0, false);
        }
        if (
          titanPaint.size !== 4 ||
          new Set([...titanPaint.values()].map((m) => m.map)).size !== 4
        )
          throw Error("shared Titan portrait");
        const expected = [attack, colossus, ape, cart, founder, armored];
        for (let c of order) {
          choice = c;
          mode = "home";
          start();
          let picks = [],
            last = 0;
          while (mode === "run" && distance < 1850) {
            const a = distance % 140;
            if (
              (a > 23 - speed * 0.53 && a < 23) ||
              (a > 62 - speed * 0.53 && a < 62)
            )
              press(" ");
            if (turnDue() < 15 && !committed) steer(direction(turnIndex));
            const near = objects.filter(
              (i) => !i.extra && i.s > distance - 1 && i.s < distance + 7,
            );
            let target = near.find((i) => i.kind !== "block");
            if (target) {
              const desired =
                target.kind === "orb" || !isHuman() || target.protected
                  ? target.l
                  : [0, -1, 1].find((l) => near.every((i) => l !== i.l));
              if (lane !== desired) steer(desired - lane);
            }
            tick(0.025);
            if (boost > last) {
              picks.push(Math.floor(distance));
              frame(then);
              const form = c === 0 && last > 0 ? founder : expected[c];
              if (!form.visible || models.some((m) => m !== form && m.visible))
                throw Error("wrong transformation " + c);
              if (!army.every((a) => a.visible === (form === founder)))
                throw Error("wrong army " + c);
            }
            if (!boost && last > 0) {
              frame(then);
              if (!cast[c].visible || army.some((a) => a.visible))
                throw Error("unexpired power");
            }
            last = boost;
          }
          results.push([c, distance, saved, turnIndex, picks]);
          if (
            mode !== "run" ||
            turnIndex < 12 ||
            picks.length < (c === 0 ? 6 : 3)
          )
            throw Error(JSON.stringify(results));
        }
        for (const index of [0, 1]) {
          mode = "home";
          start();
          turnIndex = index;
          distance = 102 + 140 * index - 13;
          const sign = direction(index);
          move(-sign);
          if (lane !== -sign || committed)
            throw Error("Opposite steering blocked");
          move(sign);
          if (lane !== 0 || !committed) throw Error("Turn input ignored");
          move(sign);
          if (lane !== sign) throw Error("Lane locked after turn input");
          move(-sign);
          if (lane !== 0 || !committed)
            throw Error("Cannot steer back after turning");
          while (mode === "run" && turnIndex === index) tick(0.015);
          if (mode !== "run") throw Error("Correct turn failed");
          move(sign);
          if (lane !== sign) throw Error("Lane locked mid-bend");
          mode = "home";
          start();
          turnIndex = index;
          distance = 102 + 140 * index - 0.1;
          move(-sign);
          tick(0.015);
          if (mode !== "run" || committed) throw Error("No correction window");
          while (mode === "run" && distance < 118 + 140 * index) tick(0.015);
          if (mode !== "lost" || $("titleText").textContent !== "MISSED TURN")
            throw Error("Wrong turn accepted");
        }
        for (const i of [0, 2]) {
          mode = "home";
          choice = 1;
          start();
          const base = i * period;
          turnIndex = i;
          distance = base + 52;
          press(" ");
          while (distance < base + 61 && mode === "run") tick(0.01);
          if (!frontView || !air || mode !== "run") throw Error("jump cut");
          const right = direction(i) === 1;
          press(right ? "ArrowRight" : "ArrowLeft");
          if (lane !== -direction(i) || committed) throw Error("reverse lane");
          distance = base + 86;
          jumpTime = 0;
          press(" ");
          if (!jumpTime) throw Error("front jump");
          press(right ? "ArrowRight" : "ArrowLeft");
          if (committed) throw Error("unreversed turn");
          press(right ? "ArrowLeft" : "ArrowRight");
          if (!committed) throw Error("reverse turn");
          while (distance < base + 104 && mode === "run") tick(0.01);
          if (!frontView || mode !== "run") throw Error("front bend");
          while (distance < base + 130 && mode === "run") tick(0.01);
          if (!frontView) throw Error("cut during bend");
          while (distance < base + 142 && mode === "run") tick(0.01);
          press("ArrowRight");
          if (frontView || lane !== 1)
            throw Error("normal steering not restored");
        }
        for (const d of [10, 23]) {
          mode = "home";
          choice = 1;
          start();
          distance = d - 0.2;
          if (d === 10) x = (lane = objects[0].l) * 2.68;
          tick(0.02);
          if (mode !== "run" || !pressure) throw Error("no recovery");
          for (let i = 0; i < 16; i++) tick(0.015);
          frame(then);
          if ($("chase").hidden || $("chaseName").textContent !== "EREN CLOSE!")
            throw Error("missing human pursuit warning");
          if (!erenChaser.visible || erenChaser.position.z > 2)
            throw Error("chaser did not close");
          if (d === 10) {
            distance = 22.9;
            tick(0.02);
            if (mode !== "lost" || !$("detail").textContent.includes("Eren"))
              throw Error("second hit ignored");
          } else {
            clear();
            next = 999;
            for (let i = 0; i < 410; i++) {
              distance = 30;
              tick(0.01);
            }
            frame(then);
            if (
              pressure ||
              erenChaser.position.z < 3 ||
              !$("chase").hidden ||
              $("stamp").textContent !== "ESCAPED!"
            )
              throw Error("no recovery");
          }
        }
        // Steering just after the camera cut must count, even if the
        // player immediately steers back towards the middle lane.
        mode = "home";
        choice = 4;
        start();
        distance = 52;
        jump();
        while (mode === "run" && distance < 61) tick(0.01);
        press("ArrowLeft");
        press("ArrowRight");
        if (!frontView || !committed || lane) throw Error("early turn dropped");
        while (mode === "run" && distance < 118) tick(0.01);
        if (turnIndex !== 1) throw Error("early turn forgotten");
        // An unpowered Titan can still be caught by Levi on a second hit.
        clear();
        next = 999;
        add("block", 0, 120);
        add("block", 0, 136);
        while (distance < 137 && mode === "run") tick(0.01);
        if (
          mode !== "lost" ||
          $("titleText").textContent !== "CAUGHT!" ||
          !$("detail").textContent.includes("Levi")
        )
          throw Error("wrong Titan pursuit result");
        for (const d of [62, 116]) {
          mode = "home";
          choice = 1;
          start();
          distance = d - 0.2;
          tick(0.02);
          if (mode !== "lost") throw Error("no collision " + d);
          results.push($("titleText").textContent);
        }
        // A lane change can't collect a neighbouring pickup remotely.
        mode = "home";
        choice = 3;
        start();
        clear();
        next = 999;
        activeForm = cart;
        boost = 1;
        add("target", 1, 0.2);
        tick(0.01);
        if (saved) throw Error("wrong lane collected");
        add("target", 0, 4);
        add("block", 0, 7);
        boost = 0.005;
        tick(0.01);
        frame(then);
        if (
          boost ||
          activeForm ||
          objects.length !== 3 ||
          !objects[1].o.children[0].visible
        )
          throw Error("row changed on expiry");
        while (distance < 8 && mode === "run") tick(0.01);
        if (saved !== 1 || pressure) throw Error("unsafe power expiry");
        for (const fps of [30, 60, 120]) {
          mode = "home";
          start();
          clear();
          next = 999;
          press(" ");
          const dt = 1 / fps;
          for (let j = 0; j < Math.ceil(0.73 * fps); j++) tick(dt);
          press(" ");
          for (let j = 0; j < Math.ceil(0.16 * fps); j++) tick(dt);
          if (queuedJump || jumpTime < 0.8) throw Error("jump buffer " + fps);
          // Test buffered landing in the hole and input right on the lip.
          distance = 60.8;
          jumpTime = 0.01;
          press(" ");
          tick(dt);
          if (mode !== "lost") throw Error("jumped off thin air");
          start();
          distance = 60;
          press(" ");
          tick(dt);
          if (!frontView || mode !== "run") throw Error("lip takeoff failed");
        }
        return results;
      }),
    );
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
