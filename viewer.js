// The showcase reuses the live rigs and materials. It never sets boost,
// advances the course or spawns followers.
function makeViewer(canvas) {
  let visible = false,
    shifted = false,
    drag = null,
    angle = 0,
    aim = 0;
  const labels = ["エレン", "アルミン", "ジーク", "ピーク", "進撃の巨人", "ライナー"];
  const giants = [
    "進撃の巨人",
    "超大型巨人",
    "獣の巨人",
    "車力の巨人",
    "始祖の巨人",
    "鎧の巨人",
  ];
  const costumes = [
    "Attack Titan",
    "Colossal Titan",
    "Beast Titan",
    "Cart Titan",
    "Founding Titan",
    "Armored Titan",
  ];
  const colors = ["#00a492", "#1b97dc", "#d48320", "#c55278", "#d44a30", "#d8ae65"];
  function refresh() {
    angle = aim = 0;
    drag = null;
    const enlarged = visible && shifted;
    $("name").textContent = enlarged ? costumes[choice] : names[choice];
    $("map").textContent = visible
      ? (shifted ? giants : labels)[choice]
      : powers[choice];
    $("plate").setAttribute(
      "aria-label",
      (visible ? "Close portrait of " : "View portrait of ") +
        $("name").textContent,
    );
    $("shift").textContent = shifted ? "RUNNER" : "TITAN FORM";
    $("shift").setAttribute(
      "aria-label",
      "Show " + (shifted ? names[choice] : costumes[choice]),
    );
    document.body.style.setProperty("--splash", colors[choice]);
  }
  function toggle() {
    if (mode !== "home") return;
    visible = !visible;
    shifted = false;
    cancelGestures();
    document.body.classList.toggle("viewing", visible);
    $("plate").setAttribute("aria-expanded", String(visible));
    $("plate").blur();
    studio.visible = !visible;
    refresh();
  }
  function swap() {
    shifted = !shifted;
    refresh();
  }
  $("plate").onclick = toggle;
  $("closeUp").onclick = toggle;
  $("shift").onclick = swap;
  canvas.addEventListener("pointerdown", (e) => {
    if (!visible || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e.clientX;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag === null || !e.isPrimary) return;
    aim = T.MathUtils.clamp(
      ((e.clientX - drag) * 2.9) / Math.min(innerWidth, innerHeight),
      -1.3,
      1.3,
    );
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    aim = 0;
  });
  function pose(runner, dt) {
    angle += (aim - angle) * (1 - Math.exp(-dt * (drag === null ? 6 : 26)));
    const yaw = angle + 0.128 * sin(time * 0.92);
    const cartView = runner === cart,
      beast = runner === ape,
      bones = runner === founder;
    // Pivot at the head, including the Cart's long neck and Founder's skull.
    const z = cartView ? 1.43 : beast ? 0.27 : bones ? 1.47 : 0;
    runner.scale.setScalar(1);
    runner.rotation.y = yaw;
    runner.position.set(-z * sin(yaw), 0, -z * cos(yaw));
    runner.pose(time * (beast ? 0.97 : 2.15), false);
    if (beast) {
      // Keep the small head centred while the massive shoulders see-saw.
      const body = runner.children[0];
      runner.position.x += 2.48 * Math.sin(body.rotation.z) * Math.cos(yaw);
    }
    const height = cartView ? 1.38 : beast ? 2.43 : bones ? 1.45 : 2.01;
    const d =
      (cartView ? 6.67 : beast ? 4.06 : bones ? 4.5 : 5.42) *
      Math.max(1, (beast ? 0.719 : 0.649) / cam.aspect);
    cam.position.set(0, height + 0.22, d);
    cam.rotation.set(-0.043 - 0.22 / d, 0, 0);
    cam.fov = 32;
  }
  return {
    toggle,
    swap,
    pose,
    refresh,
    get visible() {
      return visible;
    },
    get actor() {
      return (shifted ? forms : cast)[choice];
    },
  };
}
