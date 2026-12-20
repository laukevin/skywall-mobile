"use strict";
const T = THREE,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(49, 1, 0.1, 160),
  renderer = new T.WebGLRenderer({ antialias: false, alpha: true });
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute(
  "aria-label",
  "Skywall Rush. Left and right arrows steer, Up or Space jumps, Escape pauses.",
);
document.body.append(renderer.domElement);
const printFrame = inkRenderer(renderer, scene, cam);
let impact = 0,
  landing = 0,
  wideShot = 0;
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
let seed = 126;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function group(p = scene, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 20, 14),
  cone = new T.ConeGeometry(0.5, 1, 9),
  mats = {};
function mesh(p, g, c, x, y, z, w, h, d) {
  let m = (mats[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 1 }));
  let o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  p.add(o);
  return o;
}
const ball = (p, ...a) => mesh(p, sphere, ...a),
  box = (p, ...a) => mesh(p, cube, ...a),
  spike = (p, ...a) => mesh(p, cone, ...a);
// Bake rigid pieces into a single draw call.
const painted = new T.MeshStandardMaterial({ vertexColors: true });
function bake(p) {
  p.updateWorldMatrix(true, true);
  let inv = p.matrixWorld.clone().invert(),
    pos = [],
    norm = [],
    colors = [],
    idx = [];
  p.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry
        .clone()
        .applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)),
      n = pos.length / 3;
    for (let i of g.index.array) idx.push(n + i);
    pos.push(...g.attributes.position.array);
    norm.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(...o.material.color.toArray());
    g.dispose();
  });
  let g = new T.BufferGeometry();
  for (let [a, b] of [
    ["position", pos],
    ["normal", norm],
    ["color", colors],
  ])
    g.setAttribute(a, new T.Float32BufferAttribute(b, 3));
  g.setIndex(idx);
  p.clear();
  p.add(new T.Mesh(g, painted));
  return p;
}
const hemi = new T.HemisphereLight(0xfff6ff, 0xffd6d3, 1.86);
scene.add(hemi);
let sun = new T.DirectionalLight(0xffefd2, 2.05);
sun.position.set(-6, 10, 5);
scene.add(sun);
scene.fog = new T.FogExp2(0xfff1d9, 0.023);
let sky = document.createElement("canvas");
sky.width = 1024;
sky.height = 512;
let ctx = sky.getContext("2d");
scene.background = new T.CanvasTexture(sky);
scene.background.colorSpace = T.SRGBColorSpace;
const dark = 0x202039,
  skin = 0xffbc87,
  gold = 0xffad19,
  red = 0xe82724,
  teal = 0x127382,
  white = 0xfff5cd;
function face(p, type, hair) {
  ball(p, hair, 0, 0.147, -0.182, 1.512, 1.266, 1.266);
  for (let side of [-1, 1]) {
    ball(p, skin, side * 0.637, -0.14, 0.093, 0.193, 0.31, 0.173);
    hairLock(
      p,
      hair,
      [
        [side * 0.364, 0.624, 0.124],
        [side * 0.57, 0.335, 0.377],
        [side * 0.605, 0.061, 0.396],
        [side * 0.552, -0.232, 0.375],
      ],
      0.146,
      0.138,
      0x8e6857,
    );
  }
  for (let j = -3; j <= 3; j++) {
    let a = j * 0.23;
    ball(
      p,
      hair,
      a * 0.84,
      0.45 - a * a * 0.31,
      0.41 - a * a * 0.37,
      0.435,
      0.68,
      0.49,
    ).rotation.z = -0.44 + a * 0.53;
    spike(
      p,
      hair,
      a * 0.84 + 0.107,
      0.259 - a * a * 0.33,
      0.57 - a * a * 0.41,
      0.36,
      0.43,
      0.26,
    ).rotation.z = pi - 0.46 + a * 0.52;
  }
  if (type === "pilot") {
    for (let j = -2; j <= 2; j++)
      spike(
        p,
        hair,
        j * 0.235,
        0.762 - Math.abs(j) * 0.045,
        -0.06,
        0.41,
        0.48,
        0.5,
      ).rotation.z = -0.53 + j * 0.18;
    box(p, 0x512933, 0, 0.431, 0.39, 1.52, 0.159, 0.312);
    for (let s of [-1, 1]) {
      let lens = group(p, s * 0.324, 0.51, 0.617);
      lens.rotation.y = s * 0.28;
      lens.rotation.x = -0.32;
      ball(lens, dark, 0, 0, 0, 0.633, 0.54, 0.23);
      ball(lens, gold, 0, 0, 0.054, 0.584, 0.493, 0.215);
      ball(lens, 0x16425c, 0, 0, 0.103, 0.46, 0.374, 0.192);
      ball(lens, 0x40d6ee, 0, -0.043, 0.144, 0.39, 0.244, 0.135);
      ball(lens, 0xffffff, -0.093, 0.06, 0.201, 0.13, 0.066, 0.025).rotation.z =
        0.6;
    }
  }
  bake(p);
  const mask = group(p);
  mask.scale.set(0.787, 0.807, 0.8);
  mangaHead(mask, type === "pilot" ? 1 : 0, true);
  return p;
}
function actor(type, hair, coat) {
  let titan = ["ape", "colossal", "attack", "armored"].includes(type),
    root = group(),
    body = group(root),
    head = (titan ? titanFace : face)(group(body, 0, 1.798, 0), type, hair),
    limbs = [],
    big = titan || ["giant", "beast"].includes(type),
    pilot = type === "pilot",
    main = type === "hero" || pilot;
  head.scale.setScalar(titan ? 0.829 : 0.886);
  let trunk = group(body);
  if (titan) {
    ribMantle(trunk, type);
    let col = type === "colossal",
      ape = type === "ape";
    ball(trunk, coat, 0, 0.903, 0, 1.14, 1.033, 0.698);
    for (let s of [-1, 1]) {
      ball(trunk, coat, s * 0.246, 1.066, 0.235, 0.622, 0.465, 0.416);
      for (let j = 0; j < 3; j++) {
        ball(
          trunk,
          coat,
          s * 0.126,
          0.516 + j * 0.151,
          0.275,
          0.238,
          0.177,
          0.169,
        );
        if (col)
          box(
            trunk,
            white,
            s * 0.176,
            0.59 + j * 0.157,
            0.355,
            0.334,
            0.042,
            0.041,
          ).rotation.z = s * 0.376;
      }
      for (let j = 0; j < 4; j++)
        ball(
          trunk,
          ape ? hair : coat,
          s * 0.241,
          0.64 + j * 0.152,
          -0.246,
          0.595,
          0.24,
          0.316,
        ).rotation.z = s * 0.34;
    }
    for (let side of [-1, 1]) {
      ball(
        trunk,
        col ? 0x932632 : 0xb76649,
        side * 0.266,
        1.113,
        -0.307,
        0.551,
        0.236,
        0.193,
      ).rotation.z = side * 0.5;
      for (let j = 0; j < 3; j++)
        ball(
          trunk,
          col ? 0xffc38b : 0xb86a44,
          side * 0.355,
          0.757 + j * 0.093,
          -0.32,
          0.25,
          0.032,
          0.044,
        ).rotation.z = side * 0.51;
    }
    if (col)
      for (let z of [-0.406, 0.44])
        box(trunk, white, 0, 0.94, z, 0.067, 0.731, 0.051);
  } else {
    ball(trunk, coat, 0, 0.888, 0, big ? 1.24 : 0.83, 0.959, 0.62);
    ball(trunk, dark, 0, 0.606, 0, 0.82, 0.25, 0.65);
    box(trunk, gold, 0, 0.622, 0.338, 0.229, 0.176, 0.064);
    box(trunk, white, 0, 0.931, 0.271, 0.24, 0.433, 0.062);
    box(trunk, 0x603638, 0, 0.889, 0.318, 0.118, 0.738, 0.048).rotation.z =
      -0.86;
  }
  for (let s of [-1, 1]) {
    let leg = group(body, s * 0.219, 0.554, 0),
      arm = group(body, s * (big ? 0.57 : 0.395), 1.107, 0);
    ball(leg, titan ? coat : dark, 0, -0.19, 0, 0.341, 0.525, 0.347);
    ball(leg, titan ? hair : 0x462835, 0, -0.415, 0.049, 0.374, 0.355, 0.502);
    if (!titan) box(leg, 0xb67233, 0, -0.331, 0.003, 0.354, 0.09, 0.364);
    arm.rotation.z = s * (big ? 0.61 : 0.32);
    ball(
      arm,
      type === "ape" ? hair : coat,
      0,
      -0.19,
      0,
      big ? 0.55 : 0.36,
      0.563,
      big ? 0.57 : 0.36,
    );
    ball(
      arm,
      big ? hair : 0x573037,
      0,
      -0.493,
      0.06,
      big ? 0.549 : 0.32,
      big ? 0.58 : 0.337,
      big ? 0.589 : 0.32,
    );
    if (pilot) {
      for (let j = 0; j < 3; j++)
        box(
          trunk,
          0xb9d8df,
          s * 0.3,
          0.647 + j * 0.177,
          -0.548,
          0.256,
          0.046,
          0.044,
        );
      ball(trunk, 0x26313c, s * 0.3, 0.459, -0.347, 0.327, 0.2, 0.328);
      ball(trunk, 0x92faff, s * 0.3, 0.392, -0.347, 0.241, 0.119, 0.26);
      box(trunk, 0x51708a, s * 0.3, 0.87, -0.347, 0.34, 0.83, 0.36);
      spike(
        trunk,
        0x20eaff,
        s * 0.3,
        0.152,
        -0.347,
        0.295,
        0.726,
        0.301,
      ).rotation.z = pi;
      box(arm, 0xbcf8ff, 0, -0.51, 0.667, 0.115, 0.06, 1.3);
    }
    if (titan) {
      // Layer tendons over the shoulders and continue the rib colours
      // down the forearms. All relief is baked into its moving limb.
      const pale = type === "colossal" ? 0xffd4a9 : 0xf4b980;
      const sinew = type === "colossal" ? 0x982430 : 0xa75939;
      for (let k = -1; k <= 1; k++) {
        const u = k * 0.103;
        etchedArc(
          arm,
          [
            [u, -0.016, -0.197],
            [u + s * 0.069, -0.169, -0.279],
            [u + s * 0.061, -0.307, -0.236],
            [u, -0.443, -0.221],
          ],
          0.018,
          k ? pale : sinew,
          0.005,
        );
        etchedArc(
          arm,
          [
            [u, -0.012, 0.207],
            [u + s * 0.074, -0.175, 0.276],
            [u + s * 0.045, -0.301, 0.266],
            [u, -0.411, 0.301],
          ],
          0.016,
          k ? sinew : pale,
          0.004,
        );
      }
      ball(arm, coat, s * 0.153, -0.161, -0.006, 0.337, 0.398, 0.407);
      ball(leg, hair, 0, -0.245, 0.143, 0.229, 0.242, 0.136);
      for (let j = -1.5; j <= 1.5; j++) {
        const u = j * 0.108;
        ball(
          arm,
          hair,
          u,
          -0.694 + 0.016 * j * j,
          0.028,
          0.132,
          0.279 - 0.017 * j * j,
          0.376,
        ).rotation.z = j * 0.074;
        ball(
          arm,
          pale,
          u * 1.11,
          -0.735 + 0.016 * j * j,
          -0.142,
          0.081,
          0.097,
          0.042,
        );
      }
      ball(
        arm,
        hair,
        -s * 0.195,
        -0.529,
        0.241,
        0.187,
        0.242,
        0.183,
      ).rotation.z = -s * 0.44;
      ball(leg, hair, 0, -0.494, 0.146, 0.389, 0.239, 0.412);
      for (let toe = -1; toe <= 1; toe++)
        ball(leg, hair, toe * 0.102, -0.52, 0.302, 0.124, 0.129, 0.138);
    }
    if (!titan)
      for (let finger = -1; finger <= 1; finger++) {
        ball(
          arm,
          big ? hair : 0x573037,
          finger * (big ? 0.11 : 0.068),
          big ? -0.682 : -0.589,
          0.146,
          big ? 0.137 : 0.077,
          big ? 0.199 : 0.104,
          big ? 0.331 : 0.139,
        );
      }
    if (titan) {
      runningLeg(leg, true, coat, hair);
      runningArm(arm, true, coat);
    } else {
      bake(leg);
      bake(arm);
      limbs.push({ leg, arm, s });
    }
  }
  let scarf = group(body, 0, 1.229, -0.171);
  if (pilot) {
    ball(trunk, pilot ? 0x319fff : red, 0, 1.248, 0, 1.12, 0.355, 0.907);
    for (let j = 0; j < 2; j++) {
      let tail = group(scarf);
      tail.rotation.y = 2.49 + j * 0.29;
      tail.rotation.z = 0.33 - j * 0.49;
      box(tail, j ? 0xbd1321 : red, 0.481, 0, 0, 1.04, 0.215, 0.088);
      box(
        tail,
        j ? 0xbd1321 : red,
        1.183,
        0.092,
        0,
        0.523,
        0.215,
        0.088,
      ).rotation.z = 0.37;
    }
    bake(scarf);
  }
  bake(trunk);
  if (titan) return bindTitan(root, type === "colossal" ? 5 : 4);
  root.pose = (t, run) => {
    let f = sin(t);
    body.position.y = 0.05 + Math.abs(f) * (run ? 0.136 : 0.041);
    body.rotation.z = (run ? 0.073 : 0.037) * f;
    head.rotation.x = run && frontView ? -0.16 : 0;
    head.rotation.y = 0.064 * f;
    scarf.rotation.x = 0.28 * sin(t * 2);
    scarf.rotation.z = 0.13 * sin(t);
    for (let { leg, arm, s } of limbs) {
      leg.rotation.x = s * f * (run ? 0.94 : 0.14);
      arm.rotation.x =
        -s * f * (run ? 0.92 : 0.27) - (titan ? 0.41 : big ? 1.12 : 0.34);
    }
  };
  return root;
}
const { land, tiles } = makeScenery();
const period = 140,
  gapStart = 60,
  bendStart = 102,
  bendLength = 28,
  radius = (2 * bendLength) / pi,
  // Accept steering from the camera cut at the gap through the apex.
  turnLead = bendStart - gapStart,
  turnGrace = bendLength / 2;
function direction(i) {
  return [1, -1, -1, 1, -1, 1, 1][i % 7];
}
function path(s) {
  const a = Math.min(pi / 2, Math.max(0, s / radius));
  return [
    radius * (1 - cos(a)) + Math.max(0, s - bendLength),
    radius * sin(a) + Math.min(0, s),
    a,
  ];
}
// A pair of enamel strips on the curved section. Mirror the same baked
// geometry for either direction, including in the forward-looking inset.
const kerbs = group();
for (let s = 0.5; s < bendLength; s++) {
  const [px, pz, yaw] = path(s);
  const section = group(kerbs, px, 0, -pz);
  section.rotation.y = -yaw;
  for (let side of [-1, 1]) {
    const stretch = 1 - (side * 3.94) / radius;
    box(section, 0x282447, side * 3.94, 0.008, 0, 0.6, 0.018, stretch);
    box(section, 0xffffff, side * 3.94, 0.024, 0, 0.46, 0.018, 0.86 * stretch);
  }
}
bake(kerbs);
const kerbPaint = new T.MeshBasicMaterial({ vertexColors: true });
kerbs.children[0].material = kerbPaint;
kerbs.visible = false;
function drawTrack(home) {
  const index = Math.max(0, Math.floor((distance - 46) / period)),
    dir = direction(index);
  const origin = distance - bendStart - index * period;
  const [ox, oz, yaw] = path(origin);
  const ca = cos(yaw),
    sa = sin(yaw);
  function at(ahead) {
    const [px, pz, h] = path(origin + ahead),
      angle = (h - yaw) * dir;
    return [
      dir * ((px - ox) * ca - (pz - oz) * sa),
      -((pz - oz) * ca + (px - ox) * sa),
      cos(angle),
      sin(angle),
      angle,
    ];
  }
  const [tx, tz, , , angle] = at(-origin);
  kerbs.position.set(tx, 0, tz);
  kerbs.rotation.y = -angle;
  kerbs.scale.x = dir;
  kerbPaint.color.setHex(index < turnIndex || committed ? 0x28ffb6 : 0xffb425);
  finishGate.visible = cup.race && distance > cup.finish - 64;
  if (finishGate.visible) {
    const [fx, fz, , , angle] = at(cup.finish - distance);
    finishGate.position.set(fx, 0, fz);
    finishGate.rotation.y = -angle;
  }
  tiles[6].visible = false;
  // In the reverse shot the street behind the runner is now visible.
  const start = Math.floor((distance - 5) / 20) * 20 - 8 - (frontView ? 40 : 0);
  for (let j = 0; j < 6; j++) {
    const base = start + j * 20,
      slot = ((base + 8) / 20 + 6) % 6,
      gap = base >= 52 && (base - 52) % period === 0;
    const tile = gap ? tiles[6] : tiles[slot];
    tiles[slot].visible = !gap;
    if (gap) tiles[6].visible = true;
    const shape = tile.children[0],
      pos = shape.geometry.attributes.position;
    shape.frustumCulled = false;
    if (!tile.raw) tile.raw = pos.array.slice();
    const raw = tile.raw,
      offset = base - distance;
    if (home || origin + offset + 20 < 0 || origin + offset >= bendLength) {
      const [x0, z0, , , ang] = home ? [0, -offset, 1, 0, 0] : at(offset);
      tile.position.set(x0, 0, z0);
      tile.rotation.y = -ang;
      if (tile.bent) {
        pos.array.set(raw);
        pos.needsUpdate = true;
        tile.bent = false;
      }
    } else {
      // Bend once in turn-local coordinates. Only the rigid transform changes as we run.
      const local = base - bendStart - index * period,
        key = local * 4 + dir;
      tile.position.set(tx, 0, tz);
      tile.rotation.y = -angle;
      if (tile.bent && tile.bendKey === key) continue;
      tile.bent = true;
      tile.bendKey = key;
      bendWall(pos.array, raw, local, 0, dir);
      pos.needsUpdate = true;
    }
  }
  for (let item of objects) {
    const { o, kind, l, s } = item;
    let a = s - distance;
    if (!home) {
      const [px, pz, c, b, ang] = at(a);
      o.position.set(px + l * 2.68 * c, 0, pz + l * 2.68 * b);
      o.rotation.y = -ang;
      o.visible = a < 81 && a > -5;
    }
    if (kind === "target") {
      const danger = isHuman() && !item.protected;
      if (item.extra && danger) o.visible = false;
      o.children[0].visible = !danger;
      o.children[1].visible = danger;
      if (danger && o.visible)
        o.children[1].pose(Math.floor(time * 18) / 6 + s, false);
      o.children[0].position.y = 0.08 + 0.072 * sin(3 * time + s);
      if (home) o.rotation.y = 0;
      o.rotation.y += 0.12 * sin(time * 2 + s);
    }
    if (kind === "wing") {
      o.position.y = 3.12 + 0.12 * sin(6 * time);
      o.rotation.y += 0.31 * sin(time * 4);
      o.rotation.z = 0.1 * cos(time * 3);
    }
    if (kind === "orb") {
      o.children.at(-1).rotation.z = time * 2;
      o.children.at(-2).scale.setScalar(1 + 0.12 * sin(6 * time));
      o.position.y = 0.14 + 0.12 * sin(time * 3);
      o.rotation.y += 0.12 * sin(time * 2);
    }
  }
}
// Studio lighting and enamel bases for the character picker.
const studio = group(),
  platforms = [];
// Keep the scenic layer independent of the game's halftone filter.
for (let i = 0; i < 19; i++) {
  const glint = document.createElement("i");
  glint.style.cssText =
    "left:" +
    (((i * 43) % 95) + 2) +
    "%;top:" +
    (((i * 17) % 66) + 5) +
    "%;animation-delay:-" +
    i * 0.76 +
    "s";
  $("glints").append(glint);
}
const outdoor = scene.background;
outdoor.generateMipmaps = false;
outdoor.minFilter = T.LinearFilter;
const journey = makeJourney();
const shadowTex = document.createElement("canvas");
shadowTex.width = shadowTex.height = 128;
const sc = shadowTex.getContext("2d"),
  sg = sc.createRadialGradient(64, 64, 0, 64, 64, 64);
sg.addColorStop(0, "#fff");
sg.addColorStop(0.38, "rgba(255,255,255,.6)");
sg.addColorStop(1, "rgba(255,255,255,0)");
sc.fillStyle = sg;
sc.fillRect(0, 0, 128, 128);
const softShadow = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadowTex),
  color: 0x26133a,
  transparent: true,
  depthWrite: false,
  opacity: 0.52,
});
const plane = new T.PlaneGeometry(1, 1);
function shade(p, w) {
  const o = new T.Mesh(plane, softShadow);
  o.rotation.x = -pi / 2;
  o.position.y = 0.014;
  o.scale.set(w * 1.48, w, 1);
  p.add(o);
  return o;
}
for (let j = 0; j < 3; j++) {
  const podium = group(studio);
  platforms.push(podium);
  const profile = [
    [0, -0.291],
    [1.26, -0.291],
    [1.315, -0.274],
    [1.356, -0.23],
    [1.375, -0.15],
    [1.374, -0.088],
    [1.36, -0.047],
    [1.325, -0.014],
    [1.29, 0],
    [0, 0],
  ];
  const base = new T.Mesh(
    new T.LatheGeometry(
      profile.map((v) => new T.Vector2(...v)),
      96,
    ),
    new T.MeshStandardMaterial({
      color: j ? 0x6497e3 : 0xffdc75,
      roughness: 0.39,
    }),
  );
  podium.add(base);
  base.receiveShadow = true;
  const band = new T.Mesh(
    new T.TorusGeometry(1.364, 0.038, 12, 96),
    new T.MeshStandardMaterial({
      color: j ? 0x184683 : 0xe17700,
      metalness: 0.2,
      roughness: 0.31,
    }),
  );
  band.rotation.x = pi / 2;
  band.position.y = -0.188;
  podium.add(band);
  const contact = shade(podium, 3.1);
  contact.position.y = -0.304;
  contact.material = softShadow.clone();
  contact.material.opacity = 0.57;
  const trim = new T.Mesh(
    new T.TorusGeometry(1.19, 0.032, 8, 80),
    new T.MeshBasicMaterial({ color: j ? 0xecffff : 0xfff6dc }),
  );
  trim.rotation.x = pi / 2;
  podium.add(trim);
}
function vinyl(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material === painted) o.material = satin;
  });
}
const satin = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.59,
});
// Soft studio reflections travel across curved vinyl as the joints turn.
// Tag the opaque figure pixels in the offscreen alpha channel. This keeps
// screentones off their faces without a separate mask draw.
satin.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    vec3 viewDir=normalize(vViewPosition);
    float facing=abs(dot(normal,viewDir));
    // View-relative fill keeps both chase angles legible. Warm key,
    // blue-violet shadow and a narrow backlight are separate paint bands.
    vec3 paint=diffuseColor.rgb;
    float lit=dot(normal,normalize(vec3(-.53,.73,.57)));
    float keyLight=smoothstep(.036,.127,lit);
    float topLight=smoothstep(.52,.62,lit);
    float warmth=smoothstep(.11,.52,paint.r-paint.b);
    float darkPaint=1.-smoothstep(.02,.14,dot(paint,vec3(.3,.58,.12)));
    vec3 tint=mix(vec3(.535,.467,.619),vec3(1.,.986,.985),keyLight);
    vec3 fill=paint*(.69+.26*lit+.17*topLight);
    outgoingLight=mix(outgoingLight,fill,.48)*tint;
    outgoingLight+=paint*vec3(.146,.072,.013)*warmth;
    float rim=pow(1.-facing,2.);
    vec3 reflection=reflect(-viewDir,normal);
    float softbox=max(dot(reflection,normalize(vec3(-.55,.81,.62))),0.);
    float strip=max(dot(reflection,normalize(vec3(.82,.52,-.6))),0.);
    float silk=smoothstep(.24,.31,normal.y)*(1.-smoothstep(.37,.44,normal.y));
    outgoingLight+=vec3(1.,.91,.79)*(.062*pow(softbox,11.)+.059*pow(softbox,84.));
    outgoingLight+=vec3(.074,.058,.066)*silk*darkPaint*keyLight*facing;
    outgoingLight+=vec3(.54,.76,1.)*(.185*pow(strip,17.)+.188*rim*max(0.,normal.y+.42));
    outgoingLight=mix(vec3(.007,.003,.009),outgoingLight,smoothstep(.056,.246,facing));
    #include <opaque_fragment>
    gl_FragColor.a=.25;
  `,
  );
};
const key = new T.DirectionalLight(0xfff3df, 2.36);
key.position.set(-4, 7, 5);
key.castShadow = true;
Object.assign(key.shadow.camera, {
  left: -6,
  right: 6,
  top: 6,
  bottom: -6,
  near: 0.5,
  far: 22,
});
key.shadow.mapSize.set(1536, 1536);
key.shadow.normalBias = 0.014;
key.shadow.bias = -0.00019;
key.shadow.radius = 4.5;
scene.add(key);
const edge = new T.DirectionalLight(0xc4e9ff, 2.6);
edge.position.set(3, 4, -4);
scene.add(edge);
renderer.shadowMap.type = T.PCFShadowMap;
let lastHome;
function lightScene(home) {
  if (lastHome === home) return;
  lastHome = home;
  document.body.classList.toggle("studio", home);
  scene.background = home ? null : outdoor;
  if (home) journey.reset();
  studio.visible = home;
  renderer.shadowMap.enabled = home;
  land.visible = !home;
  kerbs.visible = !home;
  for (const tile of tiles) tile.visible = !home;
  key.visible = home;
  sun.visible = !home;
  edge.intensity = home ? 2.75 : 1.12;
  hemi.intensity = home ? 1.38 : 1.78;
}
const order = [0, 1, 2, 3, 4, 5];
renderer.domElement.addEventListener("click", (e) => {
  // Compatibility clicks carry the swiped pointer's identity. Do not let a
  // swipe without such a click (or a cancelled pointer) swallow the next tap.
  if (e.pointerId === suppressCanvasClick) {
    suppressCanvasClick = null;
    return;
  }
  if (mode !== "home" || viewer.visible) return;
  if (
    Math.abs(e.clientX - innerWidth * 0.5) < innerHeight * 0.188 &&
    e.clientY > innerHeight * 0.31 &&
    e.clientY < innerHeight * 0.742
  )
    return viewer.toggle();
  if (cam.aspect < 1.08) return;
  const dx = e.clientX - innerWidth * 0.5,
    dy = e.clientY / innerHeight;
  if (
    dy > 0.315 &&
    dy < 0.735 &&
    Math.abs(dx) > innerHeight * 0.235 &&
    Math.abs(dx) < innerHeight * 0.565
  )
    select(Math.sign(dx));
});

function lineup(runner, narrow) {
  const m = order.indexOf(choice);
  const scale =
    (runner === attack ? 1.055 : 1.126) * Math.min(1, cam.aspect * 2.6);
  const intro = Math.max(0, 1 - (time - selectedAt) * 3.6);
  runner.position.y = 0.17 * Math.sin(intro * pi);
  runner.position.x = intro * intro * selectFrom * 0.51;
  runner.scale.setScalar(scale);
  runner.rotation.y = -0.095 + 0.15 * sin(time * 0.89);
  platforms[0].scale.setScalar(Math.min(1.1, cam.aspect * 2.65));
  for (let j = 1; j <= 2; j++) {
    const side = j === 1 ? -1 : 1,
      neighbor = cast[order[(m + side + order.length) % order.length]],
      pod = platforms[j];
    pod.visible = !narrow;
    if (narrow) continue;
    const dx = side * Math.min(3.58, cam.aspect * 2.41);
    pod.position.set(dx, -0.12, -1.2);
    pod.scale.setScalar(0.92);
    neighbor.visible = true;
    neighbor.rotation.set(0, -side * 0.33, 0);
    neighbor.position.copy(pod.position);
    neighbor.scale.setScalar(neighbor === attack ? 0.89 : 0.806);
    neighbor.children.at(-1).visible = true;
    neighbor.pose(time * 2.45 + j, false);
  }
}

let hero = makeFigure(1),
  erenChaser = actor("attack", 0xc98055, 0xde9066),
  monster = grinningTitan(),
  pilot = actor("pilot", 0x21212d, 0x884529);
vinyl(pilot);
vinyl(erenChaser);
for (let a of [hero, monster, erenChaser]) shade(a, 1.76);
let people = [
  actor("kid", 0x882f18, 0xfb9021),
  actor("kid", 0xfdaf28, 0x219a89),
  actor("kid", 0x3f2141, 0xe14658),
];
for (let a of people) {
  vinyl(a);
  a.pose(1, false);
  shade(a, 1.7);
  a.removeFromParent();
}
let mask = group();
titanFace(group(mask, 0, 1.36, 0), "colossal");
let ring = new T.Mesh(
  new T.TorusGeometry(1.14, 0.099, 8, 48),
  new T.MeshBasicMaterial({ color: 0xffba14 }),
);
ring.position.set(0, 1.4, -0.2);
mask.add(ring);
shade(mask, 2);
mask.removeFromParent();
let block = group();
for (let s of [-1, 1]) box(block, 0x63342b, s * 0.82, 0.68, 0, 0.24, 1.36, 0.4);
for (let h of [0.465, 1.05]) {
  box(block, 0xb72816, 0, h, 0.23, 2.37, 0.49, 0.17);
  for (let j = -2; j <= 2; j++)
    box(block, white, j * 0.445, h, 0.33, 0.21, 0.5, 0.04).rotation.z = -0.4;
}
bake(block);
const stripes = painted.clone();
stripes.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    outgoingLight+=diffuseColor.rgb*vec3(.51,.43,.43);
    #include <opaque_fragment>
  `,
  );
};
block.children[0].material = stripes;
shade(block, 2.5);
block.removeFromParent();
let objects = [],
  effects = [],
  air = 0,
  jumpTime = 0,
  queuedJump = false,
  chaserX = 1.94,
  turnIndex = 0,
  committed = false,
  orbLoop = 0;
function isHuman() {
  return !boost && cast[choice] !== attack;
}
function add(kind, l, s, pickup = orbs[choice]) {
  let o;
  if (kind === "target") {
    o = group();
    let kid = people[Math.floor(rnd() * 3)].clone(),
      foe = monster.clone();
    kid.scale.setScalar(0.54);
    foe.scale.setScalar(1.08);
    foe.visible = true;
    foe.position.set(0, 0, 0);
    foe.rotation.set(0, 0, 0);
    foe.pose = monster.pose;
    foe.pose(0, false);
    o.add(kid, foe);
  } else {
    o = (kind === "block" ? block : pickup).clone();
    scene.add(o);
  }
  o.position.set(l * 2.68, 0, -s);
  objects.push({ o, kind, l, s });
}
// Trigger at the lip of alternate gap jumps, never on a free jump.
// The same flag owns both cameras and the direction mapping.
let frontView = false,
  frontEnd = 0;
const scoutCamera = new T.PerspectiveCamera(49, 2, 0.1, 160);
function resetView() {
  cancelGestures();
  frontView = false;
  frontEnd = 0;
}
function jump() {
  if (mode !== "run") return;
  if (jumpTime > 0) {
    // Remember a second tap in the last 140 ms of the descent.
    if (jumpTime * 0.83 <= 0.14) queuedJump = true;
    return;
  }
  queuedJump = false;
  jumpTime = 1;
  tone(460, 0.24);
}
function turnDue() {
  return bendStart + period * turnIndex - distance;
}
function inTurnWindow() {
  const remaining = turnDue();
  return remaining >= -turnGrace && remaining <= turnLead;
}
function steeringTarget() {
  const laneX = lane * 2.68;
  if (committed || turnDue() >= 0) return laneX;
  // Carry an unsteered runner towards the outside parapet. A late press
  // can still pull them back into any lane until the middle of the curve.
  const slip = Math.min(1, -turnDue() / turnGrace);
  return T.MathUtils.lerp(laneX, -direction(turnIndex) * 3.9, slip * slip);
}
let mode = "home",
  lane = 0,
  x = 0,
  distance = 0,
  saved = 0,
  time = 0,
  boost = 0,
  next = 0,
  step = 0,
  pressure = 0,
  speed = 23,
  muted = false,
  audio;
function tone(freq, dur = 0.13) {
  if (muted || !audio) return;
  let osc = audio.createOscillator(),
    vol = audio.createGain();
  osc.connect(vol);
  vol.connect(audio.destination);
  osc.frequency.value = freq;
  vol.gain.value = 0.074;
  vol.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  osc.start();
  osc.stop(audio.currentTime + dur);
}
function clear() {
  for (let { o } of objects) o.removeFromParent();
  objects = [];
  for (let o of effects) o.removeFromParent();
  effects = [];
}
function row() {
  const loop = step++,
    base = loop * period;
  if (cup.race && base >= cup.finish) {
    next = Infinity;
    return;
  }
  let lanePick = () => Math.floor(rnd() * 3) - 1;
  function targets(offset) {
    let a = loop === 0 && offset === 10 ? (rnd() < 0.5 ? -1 : 1) : lanePick();
    add("target", a, base + offset);
    for (let i = 1; i <= 2; i++) {
      add("target", a, base + offset + 2.65 * i);
      objects.at(-1).extra = true;
    }
    if (offset === 76 && loop > 0)
      add("block", ((a + 2) % 3) - 1, base + offset);
  }
  targets(10);
  for (let l = -1; l <= 1; l++) add("block", l, base + 23);
  if (loop === orbLoop) {
    add("orb", loop === 0 ? 0 : lanePick(), base + 38);
    orbLoop += 5 + Math.floor(rnd() * 2);
  } else {
    targets(38);
    add("block", ((objects.at(-1).l + 2) % 3) - 1, base + 38);
  }
  add("wing", loop === 0 ? 0 : lanePick(), base + 62, wing);
  targets(76);
  // Keep the camera cut clear of pickups and leave time to line up
  // for Eren's optional orb at 145 m.
  if (loop % 2 === 0) targets(121);
  else {
    targets(135);
    targets(124);
  }
  next = base + period;
}
function start() {
  if (mode === "run" || graphicsLost) return;
  if (viewer.visible) viewer.toggle();
  if (window.AudioContext) {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
  }
  cancelGestures();
  if (mode !== "paused") {
    cup.begin();
    clear();
    distance =
      saved =
      lane =
      x =
      step =
      boost =
      jumpTime =
      air =
      turnIndex =
      orbLoop =
        0;
    committed = queuedJump = false;
    chaserX = 1.94;
    $("count").textContent = "0";
    $("dist").textContent = "0 m";
    speed = 23;
    pressure = 0;
    wideShot = landing = impact = 0;
    activeForm = null;
    resetView();
    next = 11;
    while (next < 78) row();
  }
  mode = "run";
  tilt.update();
  document.body.classList.add("playing");
  lightScene(false);
  $("menu").hidden = true;
  $("race").hidden = false;
  $("pause").hidden = false;
  $("touchControls").hidden = false;
  renderer.domElement.focus({ preventScroll: true });
  tone(520);
}
function stop(lost, reason = "PAUSED", detail = "") {
  cancelGestures();
  mode = lost ? "lost" : "paused";
  document.body.classList.remove("playing");
  $("pause").hidden = true;
  $("touchControls").hidden = true;
  $("menu").hidden = false;
  $("titleText").textContent = reason;
  $("detail").textContent = detail;
  cup.result(lost, reason === "CUP CLEAR!");
  $("go").textContent = lost ? "RETRY" : "RESUME";
  if (!graphicsLost) $("go").focus({ preventScroll: true });
  if (lost) tone(reason === "CUP CLEAR!" ? 880 : 115, 0.6);
  tilt.update();
}
const controlPointers = new Map();
$("go").onclick = start;
$("pause").onclick = () => stop(false);
for (const [id, control] of [
  ["touchLeft", () => move(-1)],
  ["touchJump", () => jump()],
  ["touchRight", () => move(1)],
]) {
  const button = $(id);
  // Contact is immediate, and each pointer owns only its pressed button.
  // Native/assistive clicks still work without a second pointer activation.
  button.addEventListener("pointerdown", (event) => {
    if (
      mode !== "run" ||
      controlPointers.has(event.pointerId) ||
      (event.pointerType === "mouse" && event.button !== 0)
    )
      return;
    event.preventDefault();
    controlPointers.set(event.pointerId, button);
    button.setPointerCapture(event.pointerId);
    control();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(type, (event) => {
      if (controlPointers.get(event.pointerId) !== button) return;
      controlPointers.delete(event.pointerId);
      if (
        type !== "lostpointercapture" &&
        button.hasPointerCapture(event.pointerId)
      )
        button.releasePointerCapture(event.pointerId);
    });
  button.addEventListener("click", (event) => {
    if (event.detail === 0 && mode === "run") control();
  });
}
$("sound").onclick = () => {
  muted = !muted;
  $("waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14",
  );
  tone(635);
};
function move(d) {
  if (mode === "home" || mode === "lost") select(d);
  if (mode !== "run") return;
  if (frontView) d = -d;
  // Steering stays live before, during and after a turn. A matching press
  // also takes the corner, even from the outer lane.
  lane = Math.max(-1, Math.min(1, lane + d));
  if (!committed && inTurnWindow() && d === direction(turnIndex)) {
    committed = true;
    tone(690);
  }
}
const tilt = tiltControls({
  element: $,
  status: $("tiltStatus"),
  enabled: () => matchMedia("(pointer: coarse)").matches,
  playing: () =>
    matchMedia("(pointer: coarse)").matches &&
    mode === "run" &&
    !graphicsLost &&
    !viewer.visible &&
    !$("book").open,
  move,
});
onkeydown = (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || $("book").open) return;
  if (mode === "home" && e.key === "v" && !e.repeat) return viewer.toggle();
  if (viewer.visible) {
    if (e.repeat) return;
    if (e.key === "Escape") return viewer.toggle();
    if (e.key === " " || e.key === "Enter") {
      if (
        e.target instanceof HTMLButtonElement &&
        e.target.matches(":focus-visible")
      )
        return;
      e.preventDefault();
      return viewer.swap();
    }
    if (e.key === "c" || e.key === "r") return;
  }
  if (mode === "home" && e.key === "c") return $("course").click();
  if (mode === "home" && e.key === "r") return $("records").click();
  if (
    (e.key === "Enter" || e.key === " ") &&
    e.target instanceof HTMLButtonElement &&
    !e.target.disabled
  )
    return;
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Enter", "Escape"].includes(
      e.key,
    )
  )
    e.preventDefault();
  if (e.repeat) return;
  if (e.key === "ArrowLeft" || e.key === "a") move(-1);
  if (e.key === "ArrowRight" || e.key === "d") move(1);
  if (e.key === "ArrowUp" || e.key === "w" || (mode === "run" && e.key === " "))
    return jump();
  if (e.key === "Escape" && (mode === "home" || mode === "lost")) return;
  if (e.key === "Escape" || e.key === " " || e.key === "Enter")
    mode === "run" ? stop(false) : start();
};
function pauseOnBlur() {
  cancelGestures();
  if (mode === "run") stop(false, "PAUSED", "The game lost focus.");
}
onblur = pauseOnBlur;
let swipe = null,
  suppressCanvasClick = null;
function releaseSwipe() {
  if (!swipe) return;
  const id = swipe.pointerId;
  swipe = null;
  if (renderer.domElement.hasPointerCapture(id))
    renderer.domElement.releasePointerCapture(id);
}
function cancelGestures() {
  tilt.reset();
  releaseSwipe();
  suppressCanvasClick = null;
  for (const [id, button] of controlPointers) {
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }
  controlPointers.clear();
}
// Only the playfield owns a swipe. Tracking its pointer through capture makes
// off-canvas release and touchstart/move/end cancellation behave identically.
renderer.domElement.addEventListener("pointerdown", (event) => {
  if (
    swipe ||
    viewer.visible ||
    $("book").open ||
    !(mode === "run" || mode === "home" || mode === "lost") ||
    !["touch", "pen"].includes(event.pointerType)
  )
    return;
  swipe = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener("pointermove", (event) => {
  if (!swipe || event.pointerId !== swipe.pointerId) return;
  const dx = event.clientX - swipe.x,
    dy = event.clientY - swipe.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  event.preventDefault();
  const pointerId = swipe.pointerId;
  releaseSwipe();
  // Keep this gesture's compatibility click from also selecting a menu item.
  suppressCanvasClick = pointerId;
  if (-dy > Math.abs(dx)) jump();
  else if (Math.abs(dx) > Math.abs(dy) && !tilt.blocksHorizontalSwipe())
    move(Math.sign(dx));
});
renderer.domElement.addEventListener("pointerup", (event) => {
  if (swipe?.pointerId === event.pointerId) releaseSwipe();
});
renderer.domElement.addEventListener("pointercancel", (event) => {
  if (swipe?.pointerId === event.pointerId) releaseSwipe();
});
renderer.domElement.addEventListener("lostpointercapture", (event) => {
  if (swipe?.pointerId === event.pointerId) swipe = null;
});
// Capture-phase window cleanup also handles releases outside the canvas.
// Compatibility clicks follow pointerup in the same task, so defer that clear.
function finishPointerGesture(event) {
  const id = event.pointerId;
  if (swipe?.pointerId !== id && suppressCanvasClick !== id) return;
  const clear = () => {
    if (swipe?.pointerId === id) releaseSwipe();
    if (suppressCanvasClick === id) suppressCanvasClick = null;
  };
  if (event.type === "pointercancel") clear();
  else setTimeout(clear, 0);
}
window.addEventListener("pointerup", finishPointerGesture, { capture: true });
window.addEventListener("pointercancel", finishPointerGesture, {
  capture: true,
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseOnBlur();
  else cancelGestures();
});
window.addEventListener("pagehide", pauseOnBlur);
function titanFace(p, type) {
  const flesh = 0xffc8a0,
    muscle = 0xc42e28,
    col = type === "colossal",
    hair = 0x281f2b;
  if (col) {
    for (let j = -4; j <= 4; j++)
      ball(p, muscle, j * 0.111, -0.152, -0.633 + j * j * 0.008, 0.12, 1, 0.16);
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = 0.156 + j * 0.142;
        etchedArc(
          p,
          [
            [s * x * 0.6, -0.406, -0.647],
            [s * x, -0.211, -0.775 + x * x * 0.57],
            [s * x * 1.23, 0.035, -0.811 + x * x * 0.87],
            [s * x * 1.39, 0.249 - j * 0.055, -0.786 + x * x * 1.2],
          ],
          0.023,
          0xcd5841,
          0.006,
        );
      }
  } else {
    ball(
      p,
      hair,
      0,
      0.375,
      -0.083,
      1.54,
      type === "founder" ? 1.337 : 1.276,
      1.567,
    );
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.151;
      hairLock(
        p,
        j % 2 ? 0x30222e : hair,
        [
          [x * 0.48, 0.94, -0.093],
          [x, 0.698, -0.648 + x * x * 0.43],
          [x, 0.146, -0.826 + x * x * 0.61],
          [x + 0.076, -0.738, -0.761 + x * x * 0.551],
        ],
        0.158,
        0.122,
        null,
      );
    }
    for (let j = -4; j <= 4; j++) {
      let x = j * 0.164;
      ball(
        p,
        hair,
        x,
        0.5 - x * x * 0.61,
        0.408 - x * x * 0.45,
        0.416,
        0.694,
        0.49,
      ).rotation.z = -0.48 + x;
      spike(
        p,
        hair,
        x + 0.089,
        0.29 - x * x * 0.61,
        0.54 - x * x * 0.4,
        0.318,
        0.53,
        0.23,
      ).rotation.z = pi - 0.45 + x;
      const shade = j % 2 ? hair : 0x372633;
      const z = -0.61 + x * x * 0.55;
      ball(
        p,
        shade,
        x,
        -0.036,
        z,
        0.396,
        1.19 + 0.108 * cos(j),
        0.529,
      ).rotation.z = 0.08 * sin(j);
      spike(p, shade, x, -0.494, z, 0.324, 0.428, 0.309).rotation.z =
        pi + 0.237;
      ball(
        p,
        0x614554,
        x,
        0.254 + 0.066 * cos(j),
        z - 0.236,
        0.089,
        0.154,
        0.023,
      ).rotation.z = 0.51;
    }
  }
  if (!col) {
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.176;
      const lock = new T.SphereGeometry(0.5, 18, 14),
        v = lock.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const t = 0.5 - v.getY(i);
        v.setXYZ(
          i,
          v.getX(i) * (0.45 - 0.308 * t) + (0.082 - 0.16 * x) * t * t,
          v.getY(i) * (0.591 + 0.092 * cos(3 * j)),
          v.getZ(i) * 0.239 + 0.116 * sin(t * pi) + 0.133 * t,
        );
      }
      lock.computeVertexNormals();
      mesh(
        p,
        lock,
        j % 2 ? 0x352733 : hair,
        x,
        0.531 - x * x * 0.53,
        0.485 - x * x * 0.45,
        1,
        1,
        1,
      );
    }
  }
  for (let s of [-1, 1]) {
    if (!col) {
      hairLock(
        p,
        0x281b22,
        [
          [s * 0.188, 0.811, 0.112],
          [s * 0.211, 0.642, 0.488],
          [s * 0.182, 0.429, 0.706],
          [s * 0.076, 0.166, 0.769],
        ],
        0.139,
        0.078,
        0x674650,
      );
      hairLock(
        p,
        0x352432,
        [
          [s * 0.274, 0.797, 0.182],
          [s * 0.394, 0.602, 0.514],
          [s * 0.537, 0.347, 0.61],
          [s * 0.48, 0.074, 0.642],
        ],
        0.153,
        0.077,
        0x694750,
      );
      hairLock(
        p,
        0x211924,
        [
          [s * 0.546, 0.545, 0.204],
          [s * 0.664, 0.309, 0.418],
          [s * 0.692, -0.192, 0.46],
          [s * 0.514, -0.687, 0.478],
        ],
        0.142,
        0.097,
        0x503540,
      );
    }
    ball(p, col ? flesh : 0xce7c54, s * 0.738, -0.112, 0, 0.227, 0.416, 0.259);
    if (!col) {
      spike(p, 0xe09a69, s * 0.816, 0.034, 0, 0.252, 0.543, 0.242).rotation.z =
        -s * 0.75;
      for (let j = 0; j < 5; j++)
        hairLock(
          p,
          j % 2 ? 0x34222a : hair,
          [
            [s * 0.519, 0.653, 0.061 - j * 0.055],
            [s * 0.669, 0.35, 0.27 - j * 0.079],
            [s * (0.664 + j * 0.02), -0.091, 0.339 - j * 0.104],
            [s * (0.676 + 0.057 * j), -0.967 + j * 0.068, 0.264 - j * 0.191],
          ],
          0.172,
          0.153,
          j % 2 ? 0x65444a : null,
        );
    } else {
      ball(p, muscle, s * 0.698, 0.285, 0.043, 0.18, 0.611, 0.37);
    }
  }
  bake(p);
  titanSculpt(p, type);
  return p;
}
function beastHead(p) {
  const fur = 0x39222a;
  ball(p, fur, 0, 0.08, -0.113, 1.553, 1.565, 1.356);
  for (const side of [-1, 1]) {
    const ear = group(p, side * 0.729, -0.02, -0.011);
    ear.rotation.z = -side * 0.69;
    spike(ear, 0xde945d, 0, 0.12, 0, 0.437, 0.858, 0.239);
    spike(ear, 0x8b412d, 0, 0.122, 0.062, 0.304, 0.674, 0.209);
    for (let j = 0; j < 6; j++) {
      const q = 0.093 * j;
      hairLock(
        p,
        j % 2 ? fur : 0x503035,
        [
          [side * (0.06 + q), 0.692 - 0.45 * q, 0.29 - 0.24 * q],
          [side * (0.333 + q * 0.63), 0.486 - q * 0.4, 0.553 - 0.33 * q],
          [side * (0.577 + q * 0.32), 0.073 - q * 0.44, 0.403 - q * 0.46],
          [side * (0.63 + q * 0.39), -0.41 - 0.38 * q, 0.28 - q * 0.62],
        ],
        0.136,
        0.108,
        0x845040,
      );
      const x = 0.058 + j * 0.103;
      hairLock(
        p,
        j % 2 ? 0x43232a : 0x552d2e,
        [
          [side * x, -0.308 + 0.23 * x, 0.536 - x * 0.27],
          [side * x * 1.11, -0.521 + 0.21 * x, 0.689 - x * 0.349],
          [side * x * 0.99, -0.712 + 0.25 * x, 0.592 - x * 0.371],
          [side * x * 0.931, -0.975 + 0.646 * x, 0.341 - x * 0.197],
        ],
        0.123,
        0.125,
        0x774039,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 0.113;
      hairLock(
        p,
        i % 2 ? 0x46262c : 0x553034,
        [
          [side * 0.019, 0.494, 0.226],
          [side * (0.136 + a), 0.873 - 0.76 * a, 0.197],
          [side * (0.23 + a), 0.587 - 0.59 * a, 0.556 - a * 0.39],
          [side * (0.235 + a), 0.416 - 0.48 * a, 0.568 - 0.39 * a],
        ],
        0.131,
        0.128,
        0x814d3c,
      );
    }
  }
  bake(p);
  const shape = new T.SphereGeometry(1, 104, 84, -pi / 2);
  const { position: v, uv } = shape.attributes;
  const gauss = (x, w) => Math.exp(-((x / w) ** 2));
  for (let i = 0; i < v.count; i++) {
    const angle = (uv.getX(i) - 0.5) * 2 * pi;
    const height = (1 - uv.getY(i)) * pi;
    const y = 0.765 * cos(height) - 0.019;
    const x = 0.712 * sin(height) * sin(angle),
      u = Math.abs(x);
    const front = cos(angle);
    let z = 0.084 + 0.661 * sin(height) * front;
    if (front > 0) {
      const bridge = 0.131 * gauss(x, 0.136) * gauss(y + 0.195, 0.17);
      const tip = 0.097 * gauss(x, 0.17) * gauss(y + 0.252, 0.079);
      const sockets = -0.064 * gauss(u - 0.31, 0.193) * gauss(y + 0.044, 0.119);
      const forehead = 0.076 * gauss(u - 0.27, 0.219) * gauss(y - 0.132, 0.11);
      const muzzle = 0.242 * gauss(x, 0.46) * gauss(y + 0.435, 0.227);
      z += front * (bridge + tip + sockets + forehead + muzzle);
    }
    v.setXYZ(i, x, y, z);
    uv.setY(i, 0.5 + (y * 400) / 1024);
  }
  shape.computeVertexNormals();
  p.add(new T.Mesh(shape, paintMuzzle("beast")));
  return p;
}
function beastRunner() {
  let root = group(),
    body = group(root),
    torso = group(body),
    head = beastHead(group(body, 0, 2.468, 0.236)),
    arms = [],
    legs = [];
  head.scale.setScalar(0.596);
  ribMantle(torso, "beast");
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const v = j * 0.112;
      etchedArc(
        torso,
        [
          [s * (0.108 + v), 1.994, -0.356],
          [s * (0.38 + v), 2.024 - v * 0.15, -0.408],
          [s * (0.64 + v), 1.932 - v * 0.3, -0.344],
          [s * (0.79 + v * 0.77), 1.801 - v * 0.38, -0.234],
        ],
        0.023,
        0xf4cc88,
      );
    }
  }
  torso.scale.set(1.259, 1.245, 1.31);
  torso.position.y = -0.337;
  const tan = 0xdb9461,
    fur = 0x412832,
    brown = 0x59383b;
  ball(torso, fur, 0, 1.35, -0.097, 1.733, 1.57, 1.092);
  ball(torso, tan, 0, 1.107, 0.11, 1.479, 1.208, 1.064);
  ball(torso, fur, 0, 1.645, -0.04, 2.108, 0.86, 1.197);
  for (let s of [-1, 1]) {
    ball(torso, tan, s * 0.389, 1.41, 0.321, 0.917, 0.526, 0.551).rotation.z =
      s * 0.29;
    ball(
      torso,
      brown,
      s * 0.448,
      1.701,
      0.298,
      1.047,
      0.528,
      0.691,
    ).rotation.z = s * 0.22;
    for (let j = 0; j < 3; j++)
      ball(
        torso,
        tan,
        s * 0.151,
        1.309 - j * 0.155,
        0.59 - j * 0.008,
        0.289,
        0.18,
        0.121,
      );
    for (let j = 0; j < 9; j++) {
      let u = j / 9;
      for (let z of [-1, 1])
        spike(
          torso,
          [fur, brown, 0x694643][j % 3],
          s * (0.08 + u * 0.823),
          1.688 - u * u * 0.12,
          z * (0.53 - 0.29 * u * u),
          0.172,
          0.548 - u * 0.15,
          0.13,
        ).rotation.z = pi - s * 0.53;
    }
    let arm = group(body, s * 1.288, 1.752, 0.057),
      leg = group(body, s * 0.519, 0.417, 0);
    arm.scale.setScalar(0.546);
    leg.scale.setScalar(0.609);
    const upper = group(arm),
      elbow = group(arm, 0, -0.72, 0),
      forearm = group(elbow),
      wrist = group(elbow, 0, -0.647, 0);
    arms.push({ arm, elbow, wrist, side: s });
    legs.push(leg);
    ball(upper, fur, 0, -0.268, 0, 0.535, 1.083, 0.616);
    ball(upper, brown, 0, -0.648, 0, 0.391, 0.425, 0.428);
    for (let j = 0; j < 8; j++) {
      const a = (pi * j) / 4;
      spike(
        upper,
        [brown, fur, 0x744942, fur][j % 4],
        0.173 * cos(a),
        -0.357,
        0.197 * sin(a),
        0.225,
        0.688,
        0.253,
      ).rotation.z = pi + 0.23 * cos(a);
    }
    ball(forearm, brown, 0, -0.281, 0, 0.399, 0.865, 0.429);
    for (let j = 0; j < 6; j++) {
      let a = (pi * j) / 3;
      spike(
        forearm,
        j % 2 ? fur : brown,
        0.115 * cos(a),
        -0.298,
        0.143 * sin(a),
        0.14,
        0.609,
        0.153,
      ).rotation.z = pi + 0.134 * cos(a);
    }
    ball(wrist, tan, 0, -0.108, 0, 0.382, 0.389, 0.238);
    for (let j = 0; j < 4; j++) {
      const u = j - 1.5;
      ball(
        wrist,
        tan,
        u * 0.087,
        -0.278 + 0.015 * Math.abs(u),
        0.016,
        0.1,
        0.29 - 0.029 * Math.abs(u),
        0.149,
      ).rotation.z = u * 0.091;
      ball(
        wrist,
        0xfad099,
        u * 0.098,
        -0.345 + 0.022 * Math.abs(u),
        -0.046,
        0.066,
        0.094,
        0.027,
      );
    }
    ball(
      wrist,
      tan,
      -s * 0.182,
      -0.122,
      0.056,
      0.148,
      0.252,
      0.155,
    ).rotation.z = -s * 0.68;
    etchedArc(
      upper,
      [
        [0, 0.003, -0.296],
        [s * 0.188, -0.231, -0.231],
        [s * 0.258, -0.414, -0.061],
        [s * 0.157, -0.526, 0.099],
      ],
      0.036,
    );
    bake(upper);
    bake(forearm);
    bake(wrist);
    wrist.scale.setScalar(1.19);
    ball(leg, fur, s * 0.155, -0.154, 0, 0.488, 0.704, 0.542).rotation.z =
      s * 0.976;
    ball(leg, brown, s * 0.244, -0.4, 0.048, 0.337, 0.538, 0.368).rotation.z =
      -s * 0.48;
    ball(leg, tan, s * 0.212, -0.607, 0.128, 0.434, 0.235, 0.628);
    for (let j = 0; j < 4; j++)
      ball(leg, tan, s * (0.07 + j * 0.089), -0.624, 0.38, 0.111, 0.155, 0.184);
    bake(leg);
  }
  bake(torso);
  root.pose = (t, run, lift = 0, bank = 0) => {
    // One swing per pair of strides. Each joint trails the one above it.
    // Yaw angles the forward sweep across the chest and flings the return outward.
    const cycle = 0.5 * t,
      rock = sin(cycle),
      step = sin(t);
    body.position.y = 0.009 + 0.076 * step * step;
    body.rotation.y = 0.29 * rock;
    body.rotation.z = 0.086 * cos(cycle);
    torso.rotation.x = -0.088;
    head.rotation.y = -body.rotation.y * 0.83 - bank * 0.18;
    head.rotation.z = -body.rotation.z * 0.85;
    head.rotation.x = -0.095 + 0.058 * cos(t);
    arms.forEach(({ arm, elbow, wrist, side }, j) => {
      const phase = cycle + (side < 0 ? pi : 0);
      const swing = sin(phase),
        lag = sin(phase - 0.77),
        flick = sin(phase - 1.63);
      arm.rotation.set(
        -1.417 * swing * (1 - lift * 0.52) - 0.053,
        -side * (0.618 - 0.236 * swing),
        side * (0.405 - 0.216 * swing + 0.132 * cos(2 * phase) + 0.74 * lift),
        "YXZ",
      );
      elbow.rotation.set(
        -0.185 + 0.49 * (swing - lag),
        -side * 0.21,
        side * (0.32 * cos(phase - 0.7) + 0.054),
      );
      wrist.rotation.set(
        1.37 * (lag - flick),
        side * 0.52 * cos(phase - 0.78),
        side * 0.94 * sin(phase - 1.48),
        "ZXY",
      );
      legs[j].rotation.x =
        -side * step * 1.1 * (1 - lift) - lift * (0.398 + side * 0.63);
    });
  };
  return root;
}
let colossus = actor("colossal", 0xf3b88a, 0xc1362b),
  ape = beastRunner(),
  attack = actor("attack", 0xc98055, 0xde9066);

function armoredArmor(root) {
  const body = root.children[0];
  const trunk = body.children[1];
  const plate = 0xe7d8b4, steel = 0x7e8b91;
  ball(trunk, steel, 0, 1.06, -0.32, 1.17, 0.88, 0.69);
  for (const s of [-1, 1]) {
    ball(trunk, plate, s * 0.35, 1.16, -0.42, 0.64, 0.45, 0.39).rotation.z = s * -0.23;
    for (let i = 0; i < 3; i++) {
      box(trunk, i % 2 ? steel : plate, s * 0.23, 0.53 + i * 0.19, -0.375,
        0.38, 0.12, 0.105).rotation.z = s * 0.09;
    }
    const shoulder = group(trunk, s * 0.64, 1.15, -0.03);
    ball(shoulder, plate, 0, -0.04, 0, 0.57, 0.63, 0.59);
    for (let j = 0; j < 3; j++) {
      etchedArc(shoulder, [[-0.19, 0.1, 0.2], [0, -0.13, -0.27], [0.19, 0.1, 0.2]],
        0.031, steel, 0.01 + j * 0.035);
    }
  }
  bake(trunk);
  // Artwork only: mechanics remain inherited from the existing Hero/Titan rigs.
  const head = body.children[0];
  for (const s of [-1, 1]) {
    ball(head, 0xb4a58a, s * 0.49, -0.22, -0.47, 0.31, 0.65, 0.3);
    ball(head, steel, s * 0.43, 0.34, -0.28, 0.49, 0.32, 0.43);
  }
  ball(head, plate, 0, 0.53, -0.06, 1.37, 0.42, 1.28);
  ball(head, plate, 0, -0.55, -0.13, 0.65, 0.34, 0.74);
}
const armin = makeFigure(0),
  pieck = makeFigure(2),
  zeke = makeFigure(3),
  cart = cartRunner(),
  founder = makeFounder();
for (const c of [armin, pieck, zeke, colossus, attack, ape])
  shade(c, c === ape ? 2.36 : 1.75);
const cartMask = mask.clone(),
  beastMask = mask.clone(),
  attackMask = mask.clone(),
  founderMask = mask.clone();
for (let orb of [cartMask, beastMask, attackMask, founderMask])
  orb.children[0].removeFromParent();
const armoredMask = mask.clone();
armoredMask.children[0].removeFromParent();
titanFace(group(armoredMask, 0, 1.36, 0), "armored");
for (const side of [-1, 1]) {
  ball(armoredMask, 0xe7d8b4, side * 0.4, 1.14, -0.36, 0.31, 0.58, 0.37);
}
for (let i = 0; i < 3; i++)
  box(armoredMask, 0xe7d8b4, 0, 0.55 + i * 0.34, -0.56, 0.73 - i * 0.1, 0.23, 0.16);
const reiner = makeFigure(4);
shade(reiner, 1.76);
const reinerHumanSprite = reinerSprite(reiner);
cartHead(group(cartMask, 0, 1.36, 0));
beastHead(group(beastMask, 0, 1.36, 0));
titanFace(group(attackMask, 0, 1.36, 0), "attack");
const relic = founder.clone();
relic.scale.setScalar(0.438);
relic.position.y = 0.61;
relic.rotation.y = -0.93;
relic.children.at(-1).visible = false;
founderMask.add(relic);
founderMask.children[0].material = new T.MeshBasicMaterial({ color: 0xff521f });
const armored = actor("armored", 0xded3ab, 0x865f4a);
armoredArmor(armored);
vinyl(armored);
// Keep the body separate from the root's final shadow slot used by frame(),
// exactly as for the other Titan forms when they leave the ground.
shade(armored, 1.75);
const cast = [hero, armin, zeke, pieck, attack, reiner];
const names = ["Eren", "Armin", "Zeke", "Pieck", "Attack Titan", "Reiner"];
const orbs = [attackMask, mask, beastMask, cartMask, founderMask, armoredMask];
const forms = [attack, colossus, ape, cart, founder, armored];
// The aura stays behind the masked portrait. It has no depth edge of its own.
const aura = new T.PlaneGeometry(4.9, 4.9);
for (const item of orbs) {
  const halo = new T.Mesh(
    aura,
    new T.MeshBasicMaterial({
      map: softShadow.map,
      transparent: true,
      depthWrite: false,
      fog: false,
      color: item === founderMask ? 0xff6624 : 0xffce23,
      blending: T.AdditiveBlending,
    }),
  );
  halo.position.set(0, 1.4, -0.46);
  item.add(halo);
  const ring = item.children.find((c) => c.geometry?.type === "TorusGeometry");
  ring.material.fog = false;
  const sparks = group(item, 0, 1.4, -0.08);
  for (let i = 0; i < 4; i++) {
    const a = (pi * i) / 2;
    const spark = mesh(
      sparks,
      new T.SphereGeometry(0.5, 4, 2),
      0xffe530,
      1.42 * cos(a),
      1.42 * sin(a),
      0,
      0.17,
      0.43,
      0.17,
    );
    spark.rotation.z = a;
  }
  bake(sparks);
  sparks.children[0].material = new T.MeshBasicMaterial({
    color: 0xfffaad,
    fog: false,
  });
}
const powers = [
  "ATTACK TITAN",
  "COLOSSAL TITAN",
  "BEAST TITAN",
  "CART TITAN",
  "FOUNDING TITAN",
  "ARMORED TITAN",
];
const models = [...new Set([...cast, ...forms])];
for (const c of models) vinyl(c);
let selectedAt = -1,
  selectFrom = 0;
let choice = 4,
  activeForm = null;
const cup = makeCup(),
  wing = wingCrest(),
  finishGate = finishLine();
const viewer = makeViewer(renderer.domElement);
select(0);
let army = Array.from({ length: 8 }, () => bindTitan(colossus.clone(), 5));
// All eight runners share one draw per moving part. The source rigs supply
// bone transforms without being submitted separately to the renderer.
function instancedRigs(rigs) {
  const parts = rigs.map((r) => {
    const list = [];
    r.traverse((o) => {
      if (o.isMesh) list.push(o);
    });
    return list;
  });
  const draws = parts[0].map((o) => {
    const m = new T.InstancedMesh(o.geometry, o.material, rigs.length);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  return (visible) => {
    for (const draw of draws) draw.visible = visible;
    if (!visible) return;
    for (let i = 0; i < rigs.length; i++) {
      rigs[i].updateMatrixWorld(true);
      draws.forEach((draw, j) => draw.setMatrixAt(i, parts[i][j].matrixWorld));
    }
    draws.forEach((draw) => (draw.instanceMatrix.needsUpdate = true));
  };
}
const drawArmy = instancedRigs(army);

function select(d) {
  if (mode === "lost" || mode === "paused") {
    mode = "home";
    resetView();
    clear();
    distance = x = boost = air = jumpTime = lane = 0;
    landing = impact = pressure = wideShot = 0;
    activeForm = null;
    queuedJump = false;
    $("pause").hidden = true;
    $("go").textContent = "START RUN";
    $("count").textContent = "0";
    $("dist").textContent = "0 m";
  }
  choice = order[(order.indexOf(choice) + d + order.length) % order.length];
  clear();

  viewer.refresh();
  Array.from($("pips").children).forEach((pip, i) =>
    pip.classList.toggle("on", i === choice),
  );
  if (d) {
    selectedAt = time;
    selectFrom = Math.sign(d);
  }
  finishGate.visible = false;
  lightScene(true);
}
$("back").onclick = () => {
  if (viewer.visible) viewer.toggle();
  select(0);
};
$("next").onclick = () => select(1);
$("prev").onclick = () => select(-1);
function burst(o, c, n = 10) {
  for (let j = 0; j < n; j++) {
    let b = box(scene, c, o.position.x, 1, o.position.z, 0.116, 0.175, 0.116);
    b.v = new T.Vector3(
      Math.random() * 6 - 3,
      2 + Math.random() * 4,
      Math.random() * 4 - 2,
    );
    b.life = 0.57;
    effects.push(b);
  }
}
// One stumble per obstacle row, even when straddling adjacent barricades.
const recovery = 4;
function chasePressure() {
  const approach = isHuman() ? 0.22 : 0.35;
  const t = Math.min(1, (recovery - pressure) / approach, pressure / 0.55);
  return t * t * (3 - 2 * t);
}
function pursuerName() {
  return isHuman() ? "Eren" : "Levi";
}
function stumble(item) {
  item.hit = true;
  if (pressure > recovery - 0.18) return;
  if (pressure > 0)
    return stop(true, "CAUGHT!", pursuerName() + " caught you after two hits.");
  cup.hit();
  pressure = recovery;
  impact = 1;
  tone(145, 0.28);
  burst(item.o, red, 18);
}
function tick(dt) {
  impact = Math.max(0, impact - dt * 3.6);
  landing = Math.max(0, landing - dt * 4.5);
  if (pressure > 0) {
    pressure = Math.max(0, pressure - dt);
    if (!pressure) cup.cheer("ESCAPED!");
  }
  speed = Math.min(35, 23 + distance * 0.02);
  distance += dt * speed;
  if (cup.race && distance >= cup.finish) {
    distance = cup.finish;
    $("dist").textContent = distance + " m";
    return stop(true, "CUP CLEAR!");
  }
  const loop = Math.floor(distance / period);
  const gapLip = loop * period + gapStart;
  const inGap = distance > gapLip + 0.65 && distance < gapLip + 3.6;
  if (
    !frontView &&
    distance >= gapLip &&
    distance < gapLip + 2 &&
    jumpTime > 0 &&
    loop % 2 === 0
  ) {
    frontView = true;
    frontEnd = loop * period + bendStart + bendLength + 1;
    cancelGestures();
    impact = 0.62;
  }
  if (frontView && distance >= frontEnd) {
    resetView();
    impact = 0.45;
  }
  // Keep a nearby row as seen when entering it. Never delete obstacles
  // or turn somebody into a hazard directly under the runner.
  if (boost > 0 && boost <= dt) {
    for (const item of objects) {
      if (item.kind !== "orb" && item.s - distance < speed * 0.48)
        item.protected = true;
    }
    activeForm = null;
  }
  boost = Math.max(0, boost - dt);
  if (jumpTime > 0 && jumpTime <= dt / 0.83) {
    impact = Math.max(impact, 0.48);
    landing = 1;
  }
  jumpTime = Math.max(0, jumpTime - dt / 0.83);
  // A buffered jump still needs solid ground under the runner.
  if (!jumpTime && queuedJump && !inGap) jump();
  air = 10.8 * jumpTime * (1 - jumpTime);
  x += (steeringTarget() - x) * (1 - Math.exp(-dt * 23));
  // Follow the runner across lanes instead of teleporting to the opposite side.
  const close = chasePressure();
  const offset = 1.94 - (isHuman() ? 0.18 : 0.55) * close;
  const chaseGoal = x * (0.52 + 0.38 * close) + (lane === 1 ? -1 : 1) * offset;
  chaserX += (chaseGoal - chaserX) * (1 - Math.exp(-dt * 8));
  if (turnDue() <= -turnGrace) {
    if (!committed)
      return stop(
        true,
        "MISSED TURN",
        "Bend " +
          (turnIndex + 1) +
          (frontView ? " · Mirrored view" : " · Rear view"),
      );
    turnIndex++;
    committed = false;
  }
  // A small edge tolerance lets a takeoff right on the lip register.
  if (inGap && !jumpTime) return stop(true, "FELL!", "Gap in the wall");
  for (let item of [...objects]) {
    let { o, kind, l, s } = item,
      ahead = s - distance;
    const near =
      Math.abs(x - l * 2.68) <
      (kind === "block" ? 1.39 : kind === "target" && boost ? 1.52 : 1.25);
    const danger = isHuman() && !item.protected;
    if (item.extra && danger && ahead < 0.7) item.hit = true;
    if (!item.hit && ahead < 0.66 && ahead > -0.66 && near) {
      if (kind === "wing") {
        if (air > 0.95) {
          cup.collect();
          item.hit = true;
          burst(o, 0xffdc32, 18);
        }
      } else if (kind === "block") {
        if (!boost && !item.protected && air < 1.24) stumble(item);
        if (boost || item.protected) {
          impact = 0.68;
          burst(o, red);
          item.hit = true;
        }
      } else if (kind === "target") {
        if (danger) stumble(item);
        else {
          saved++;
          tone(760 + (saved % 5) * 97);
          burst(o, gold);
          item.hit = true;
        }
      } else {
        // Only the Attack Titan can take the second step into the Rumbling.
        const current = boost ? activeForm : cast[choice];
        activeForm = current === attack ? founder : forms[choice];
        if (activeForm === attack) {
          // An optional second ball on the straight after the next corner.
          add("orb", Math.floor(rnd() * 3) - 1, s + 107, founderMask);
        }
        impact = 1;
        // A transformation breaks pursuit, even if the pursuer changes.
        pressure = 0;
        boost = 10;
        tone(225, 0.61);
        burst(o, 0xff5522, 32);
        item.hit = true;
      }
    }
    if (mode !== "run") return;
    if (!item.hit && kind === "target" && ahead < -0.66 && !item.passed) {
      item.passed = true;
      if (danger) {
        saved++;
        tone(580);
      }
    }
    if (item.hit || ahead < -6) {
      o.removeFromParent();
      objects.splice(objects.indexOf(item), 1);
    }
  }
  while (next - distance < 85) row();
  for (let o of [...effects]) {
    o.position.addScaledVector(o.v, dt);
    o.v.y -= 12 * dt;
    o.scale.multiplyScalar(Math.max(0, 1 - dt * 2));
    o.rotation.z += dt * 7;
    if ((o.life -= dt) < 0) {
      o.removeFromParent();
      effects.splice(effects.indexOf(o), 1);
    }
  }
  if ($("count").textContent !== String(saved)) $("count").textContent = saved;
  const metres = Math.floor(distance) + " m";
  if ($("dist").textContent !== metres) $("dist").textContent = metres;
}
let graphicsLost = false;
let pixelBudget = 3600000;
function resize() {
  if (graphicsLost || !innerWidth || !innerHeight) return;
  cam.aspect = innerWidth / innerHeight;
  const ratio = Math.min(
    Math.max(1.5, devicePixelRatio),
    2,
    Math.sqrt(pixelBudget / (innerWidth * innerHeight)),
  );
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);

  cam.updateProjectionMatrix();
}
onresize = () => {
  cancelGestures();
  resize();
};
resize();
const mistMaterial = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
});
mistMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "attribute float fade; varying float vFade;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvFade=fade;",
    );
  shader.fragmentShader =
    "varying float vFade;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= vFade;\n#include <opaque_fragment>",
    );
};
const mist = new T.InstancedMesh(
  new T.SphereGeometry(0.5, 10, 8),
  mistMaterial,
  42,
);
const opacity = new T.InstancedBufferAttribute(new Float32Array(42), 1);
mist.geometry.setAttribute("fade", opacity);
mist.frustumCulled = false;
scene.add(mist);
const airShadow = shade(scene, 1.8);
const puff = new T.Object3D();
function followerJump(z) {
  const delta = Math.abs(((distance - z) % period) - 62);
  return Math.max(0, 2.3 * (1 - (delta * delta) / 29));
}
let lastWidth,
  lastHeight,
  lastStill,
  then = performance.now();
// Three restores GPU resources, but it doesn't stop the simulation clock.
// Never cross a gap, consume a power-up or time out a turn on a blank canvas.
renderer.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  graphicsLost = true;
  tilt.reset();
  if (mode === "run") stop(false);
  $("go").disabled = true;
  $("graphics").hidden = false;
});
renderer.domElement.addEventListener("webglcontextrestored", () => {
  graphicsLost = false;
  pixelBudget = 1600000;
  resize();
  lastStill = null;
  then = performance.now();
  $("go").disabled = false;
  $("graphics").hidden = true;
  if (mode === "paused") {
    $("detail").textContent = "Graphics restored.";
    $("go").focus({ preventScroll: true });
  }
});
function frame(now) {
  requestAnimationFrame(frame);
  if (graphicsLost) return;
  if (
    mode !== "run" &&
    mode !== "home" &&
    lastStill === mode &&
    lastWidth === innerWidth &&
    lastHeight === innerHeight
  ) {
    then = now;
    return;
  }
  lastWidth = innerWidth;
  lastHeight = innerHeight;
  lastStill = mode;
  const dt = Math.max(0, Math.min(0.09, (now - then) / 1000));
  then = now;
  let home = mode === "home";
  if (mode === "run" || home) time += dt;
  if (mode === "run") {
    // Bound travel per collision check even when a rendered frame runs late.
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && mode === "run"; i++) tick(dt / steps);
  }
  const closeUp = home && viewer.visible;
  const runner = closeUp ? viewer.actor : boost ? activeForm : cast[choice],
    rum = !home && runner === founder,
    human = isHuman(),
    t = home ? time * 3.2 : time * 11 + distance * 0.24;
  for (let a of [...models, monster, pilot, erenChaser]) a.visible = false;
  runner.visible = true;
  runner.position.set(x, air, 0);
  const shadow = runner.children.at(-1);
  shadow.visible = air === 0;
  airShadow.visible =
    !home && air > 0 && Math.abs((distance % period) - 62) > 2;
  airShadow.position.x = x;
  airShadow.scale.set(2.24 - air * 0.22, 1.6 - air * 0.17, 1);
  const steer = home ? 0 : steeringTarget() - x;
  const lean = Math.max(-1, Math.min(1, steer));
  runner.rotation.z = lean * 0.17;
  runner.rotation.x = home ? 0 : 0.065 + air * 0.13 * (jumpTime - 0.53);

  runner.rotation.y = home
    ? -0.1
    : pi + T.MathUtils.clamp(steer * 0.17, -0.55, 0.55);
  runner.scale.setScalar(
    home
      ? runner === ape
        ? 1.09
        : 1.16
      : rum
        ? 1.42
        : runner === ape
          ? 0.91
          : human
            ? 0.89
            : runner === cart
              ? 1.12
              : 1.06,
  );
  if (!home) {
    const squash = 0.095 * landing * sin(pi * landing);
    runner.scale.y *= 1 - squash;
    runner.scale.x *= 1 + squash * 0.55;
  }
  if (!closeUp) runner.pose(t, !home, home ? 0 : air / 2.7, lean);
  const close = chasePressure();
  if (!rum && !home) {
    const enemy = human ? erenChaser : pilot,
      separation = human ? 3.25 - close * 1.68 : 4.5 - close * 3.25;
    enemy.visible = true;
    enemy.rotation.y = pi;
    enemy.pose(t + 1, true);
    // In chase view the pilot moves away from the camera to reach the
    // runner. Compensate for perspective so the lunge reads in both views.
    enemy.scale.setScalar(human ? 1.17 : 0.54 + close * 0.25);
    enemy.position.set(
      chaserX,
      human
        ? followerJump(separation)
        : 1.12 - 0.7 * close + 0.14 * sin(time * 5),
      separation,
    );
    enemy.rotation.x = human ? 0.04 : -0.56 + 0.061 * cos(time * 4);
    enemy.rotation.z = human ? 0 : 0.112 * sin(time * 4.9) + lean * 0.124;
    if (!human) {
      enemy.position.x += (0.28 - 0.21 * close) * sin(time * 4.9);
      if (!frontView && cam.aspect < 0.85) {
        const center = x * 0.64;
        const limit = Math.max(0.65, cam.aspect * 4.55 - 0.9);
        enemy.position.x =
          center + T.MathUtils.clamp(enemy.position.x - center, -limit, limit);
      }
    }
  }
  army.forEach((a, j) => {
    a.visible = rum;
    if (!rum) return;
    let row = Math.floor(j / 2);
    a.position.set(
      (j % 2 ? 1 : -1) * (row % 2 ? 1.1 : 2.8),
      0.11 * Math.abs(sin(t + j)) + followerJump(1.87 + row * 1.48),
      1.87 + row * 1.48,
    );
    a.rotation.y = pi;
    a.scale.setScalar(0.98);
    a.pose(t + row * 0.91 + (j % 2) * 2.85, true);
  });
  drawArmy(rum);
  mist.count = rum ? 32 : !home && !human ? (pressure ? 22 : 14) : 0;
  const cloudStart = mist.count;
  if (!home && landing > 0) mist.count += 10;
  mist.visible = mist.count > 0;
  for (let j = 0; j < mist.count; j++) {
    const o = puff;
    let f = (time * (rum ? 1.8 : 3.65) + j * 0.213) % 1,
      s = j % 2 ? 1 : -1;
    if (j >= cloudStart) {
      const u = 1 - landing,
        angle = (2 * pi * (j - cloudStart)) / 10;
      o.position.set(
        x + cos(angle) * (0.32 + 1.32 * u),
        0.066 + u * 0.22,
        sin(angle) * (0.36 + u * 0.67) + u * 0.99,
      );
      o.scale.setScalar(0.16 + u * 0.41);
      opacity.setX(j, landing * 0.82);
      o.updateMatrix();
      mist.setMatrixAt(j, o.matrix);
      continue;
    }
    if (rum) {
      let a = army[j % 8];
      o.position.set(
        a.position.x + 0.47 * sin(j * 23),
        f * 0.68,
        a.position.z + f * 1.61,
      );
    } else
      o.position.set(
        pilot.position.x + s * (0.21 + f * 0.07),
        pilot.position.y - 0.04 - f * 0.61,
        pilot.position.z + 0.52 + f * (1.52 + close),
      );
    o.scale.setScalar((0.14 + f * 0.69) * (rum ? 0.85 : 0.43 + 0.36 * close));
    opacity.setX(j, (1 - f) * 0.83);
    o.updateMatrix();
    mist.setMatrixAt(j, o.matrix);
  }
  if (mist.count) {
    opacity.needsUpdate = true;
    mist.instanceMatrix.needsUpdate = true;
  }
  lightScene(home);
  if (!home) {
    if (mode === "run") cup.update();
    journey.draw(
      (cup.race ? Math.min(distance, 1212) : distance) + cup.offset,
      time,
    );
    drawTrack(false);
  }
  let narrow = cam.aspect < 0.85;
  if (home && !closeUp) lineup(runner, cam.aspect < 1.08);

  if (mode === "run")
    wideShot += ((rum ? 1 : 0) - wideShot) * (1 - Math.exp(-dt * 10));
  cam.position.set(
    home ? 0 : x * (narrow ? 0.64 : 0.29),
    home ? 2.59 : 6.94 + 4.76 * wideShot + air * 0.31,
    home ? 8.54 : 9.45 + 4.8 * wideShot,
  );
  cam.rotation.set(home ? -0.105 : -0.428 - 0.161 * wideShot, 0, 0, "YXZ");
  cam.fov = home ? 49 : narrow ? 67 : 54;
  if (frontView) {
    const rise = rum ? 1.65 : 0;
    cam.position.set(
      x * (narrow ? 0.79 : 0.38),
      3.79 + rise + air * 0.67,
      -7.62 - rise,
    );
    cam.rotation.set(-0.213 - rise * 0.042 + air * 0.026, pi, 0, "YXZ");
    cam.fov = narrow ? 68 : 51;
    // A mirrored forward inset keeps the next bend and hazards readable.
    scoutCamera.position.set(x * 0.15, 9.25, 6.4);
    scoutCamera.rotation.x = -0.437;
    scoutCamera.updateProjectionMatrix();
  }
  if (closeUp) viewer.pose(runner, dt);
  land.rotation.y = frontView ? pi : 0;
  document.body.classList.toggle("reversed", frontView);
  cam.updateProjectionMatrix();
  $("picker").hidden = !home && mode !== "lost";
  printFrame(
    time,
    home ? 0 : Math.min(1, speed / 32 + air * 0.12),
    home ? 0 : impact,
    frontView && mode === "run" ? scoutCamera : null,
    home,
    committed || turnIndex > Math.floor(distance / period),
  );
}
requestAnimationFrame(frame);
