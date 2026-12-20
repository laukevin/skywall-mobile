// Paint in frontal coordinates (one unit = 400 px), then project onto
// the cheek planes. Ink follows the sculpt when seen in three-quarter view.
function drawPortrait(id, small) {
  const tex = document.createElement("canvas");
  tex.width = tex.height = small ? 256 : 768;
  const g = tex.getContext("2d");
  g.translate(tex.width * 0.5, tex.height * 0.5);
  g.scale(tex.width / 800, tex.height / 800);
  const ink = "#211724";
  function path(shape, fill, stroke, w = 2) {
    const p = new Path2D(shape);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke(p);
    }
    return p;
  }
  function oval(x, y, w, h, c) {
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * pi);
    g.fillStyle = c;
    g.fill();
  }
  function gradient(y, z, ...colors) {
    const a = g.createLinearGradient(0, y, 0, z);
    colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
    return a;
  }
  g.fillStyle = gradient(
    -207,
    338,
    "#d58662",
    ["#ffe4c6", "#ffceab", "#ffe2ca", "#f8c399"][id],
    "#ffdaba",
    "#ef9c78",
  );
  g.fillRect(-400, -400, 800, 800);
  g.lineJoin = "round";
  g.lineCap = "round";
  // Soft pigment settles in the cheek hollows. The contours on top stay crisp.
  function haze(x, y, rx, ry, color) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, color);
    fade.addColorStop(1, color.slice(0, 7) + "00");
    oval(0, 0, 1, 1, fade);
    g.restore();
  }
  haze(0, 88, 265, 258, "#fff3c984");
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    haze(232, 117, 134, 141, "#e95b3963");
    haze(181, 147, 103, 58, id === 2 ? "#f254709e" : "#ef584168");
    haze(236, 193, 146, 75, "#ff6a471e");
    haze(144, 28, 123, 66, "#ae413454");
    if (id === 0 || id === 2) {
      for (let i = 0; i < 7; i++) {
        const x = 100 + i * 21 + (s > 0 ? 0 : 7),
          y = 143 + 17 * sin(i * 4 + s * 0.8);
        oval(x, y, i % 2 ? 3 : 2.2, 2.9, id === 0 ? "#ac563c9b" : "#cc586269");
      }
      for (let j = 0; j < 3; j++)
        path(`M${158 + j * 16} 163l9 -12`, null, "#c4585261", 2.4);
    }
    if (id === 1) {
      for (let j = 0; j < 3; j++)
        path(
          `M${127 + 24 * j} ${134 - j * 6}l${2 * j - 3} 19 -4 -8Z`,
          "#9b4f42",
        );
      path("M37 6Q70 4 144 -45L208 -59 Q176 -50 148 -31 Q49 34 37 6Z", ink);
      path("M37 5Q33 -6 35 -17", null, "#964d3c", 3);
      path("M49 55Q97 3 196 0", null, "#9c5540", 3.1);
    } else if (id === 2) {
      path(
        s < 0
          ? "M49 -13C84 -57 196 -54 226 -32 Q124 -58 53 -4Z"
          : "M48 -8C89 -41 176 -53 234 -26Q134 -47 54 0Z",
        "#4b2c2b",
      );
      path("M76 27Q129 -10 208 12", null, "#98554d", 3.5);
      path("M89 125 Q144 146 196 117", null, "#ae5f56", 3);
      if (s === 1) oval(221, 142, 4.4, 4.4, "#5b2e2d");
    } else if (id === 0) {
      path("M48 -21Q93 -57 191 -29 Q114 -45 56 -9Z", "#96603a");
      path("M61 15Q101 -20 158 -7", null, "#c0845a", 3.5);
    } else {
      path("M37 -17L81 -8L197 -39 L233 -25 L193 -27 L74 9L45 0Z", "#79482b");
      path("M41 19Q28 -1 29 -25M67 33 Q109 9 204 27", null, "#8d513d", 4);
      path("M69 112Q117 146 194 119Q122 157 69 112", "#ac6348");
      path("M68 128Q102 150 147 141", null, "#a36c56", 3.5);
    }
    g.restore();
  }
  // A rounded nose with a reflected pin light and soft nostril shadows.
  const ny = [155, 158, 153, 154][id];
  haze(0, ny - 6, 41, 28, "#e2714c76");
  haze(7, ny + 6, 26, 12, "#a9513e73");
  haze(-6, ny - 14, 16, 16, "#fff5d6ed");
  path(`M-19 ${ny}q1 5 12 5M10 ${ny + 4}q5 0 8 -3`, null, "#99523caa", 3.1);
  oval(-6, ny - 14, 5.4, 3.6, "#fffbe798");

  // Two transparent ink drawings in the unused upper corners of the texture.
  // The vertex normals give both expressions the same rounded lip volume.
  for (const running of [false, true]) {
    g.save();
    g.translate(running ? 269 : -269, -536);
    g.clearRect(-120, 157, 240, 124);
    const lip = "#66242a";
    if (id === 0 && !running) {
      path("M-65 199 Q-4 225 64 192Q55 205 40 209Q-25 230 -65 199", lip);
      path("M-23 229Q0 233 23 224", null, "#cf8463", 3.5);
    } else if (id === 1 && !running) {
      path("M-68 207C-14 213 31 210 79 185 Q40 237 -42 217Z", lip, lip, 4);
      path("M-45 211 Q20 219 69 193 Q24 224 -45 211", "#fff6e5");
      path("M64 186Q77 180 83 191", null, "#aa5b44", 4);
    } else if (id === 2 && !running) {
      path("M-77 193C-42 206 22 207 76 186Q6 263 -77 193", "#7e343a", lip, 4);
      path("M-61 199Q0 212 63 192 Q12 219 -61 199", "#fffae6");
      path("M-34 215 Q-2 205 29 216 Q-3 230 -34 215", "#f28375");
      path("M-25 235Q0 243 19 232", null, "#cf6e64", 4);
    } else if (id === 3 && !running) {
      path("M-46 210 Q-9 221 54 200 L42 212 Q-7 228 -46 210", "#491e24");
    } else if (id === 1) {
      path(
        "M-63 224 Q-57 191 -15 192 L38 191 Q53 192 60 215 Q15 210 -63 224Z",
        lip,
      );
      path("M-51 214 Q-32 189 47 198L50 207 Q20 201 -51 214", "#fff9e5");
    } else if (id === 2) {
      path("M-64 204 Q-5 213 63 191 Q6 228 -64 204", "#6c2930");
    } else {
      path(
        id === 0
          ? "M-55 218Q-15 187 53 214 Q-15 203 -55 218"
          : "M-46 218L-3 201L46 211 L-4 211Z",
        lip,
      );
      path("M-24 230Q-2 234 21 225", null, "#c78169", 3);
    }
    g.restore();
  }
  if (id === 3) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      path(
        "M-1 170 C33 158 77 176 99 218 Q188 218 254 133 L298 75 L335 360 H-1V233Q35 242 66 222 Q49 185 -1 187Z",
        gradient(158, 339, "#aa6936", "#c99754", "#724424"),
      );
      for (let j = 0; j < 17; j++) {
        const x = 7 + j * 14.2,
          y = 249 - 0.0018 * x * x;
        path(
          `M${x} ${y}q${8 - x * 0.07} 22 ${4 - x * 0.11} 40l18 -28`,
          "#72453466",
        );
        path(`M${x - 4} ${y + 3}l${9 - x * 0.065} 20 1 -19`, "#e9bf77aa");
      }
      for (let j = 1; j < 7; j++)
        path(`M${3 + j * 9} ${174 + j * 1.3}l16 17`, null, "#ecbd7399", 2);
      g.restore();
    }
  }

  const map = new T.CanvasTexture(tex);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function mangaHead(head, id, small = false) {
  if (id === 4) {
    const texture = new T.Texture();
    texture.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.84,
      side: T.DoubleSide,
    });
    ball(head, 0xe3b48b, 0, -0.02, 0, 1.31, 1.59, 1.08);
    ball(head, 0xe6c269, 0, 0.45, 0.09, 1.38, 0.85, 1.05);
    const art = new T.Mesh(new T.PlaneGeometry(1.55, 1.078), material);
    art.name = "codex-reiner-portrait-sprite";
    art.position.set(0, -0.02, -0.61);
    head.add(art);
    reinerArtReady.then(() => {
      texture.image = reinerArt.portrait;
      texture.needsUpdate = true;
      material.map = texture;
      material.needsUpdate = true;
    });
    return (running) => { art.rotation.z = running ? 0.035 : 0; };
  }
  const jaw = [0.659, 0.584, 0.639, 0.686][id],
    chin = [0.831, 0.881, 0.861, 0.897][id];
  const profile = [
    [0.8, 0, 0],
    [0.607, 0.546, 0.551],
    [0.344, 0.754, 0.773],
    [0.033, 0.8, 0.861],
    [-0.176, 0.788, 0.881],
    [-0.365, [0.773, 0.73, 0.759, 0.757][id], 0.859],
    [-0.543, jaw, 0.805],
    [-0.685, jaw * [0.73, 0.657, 0.67, 0.722][id], 0.776],
    [-chin + 0.063, [0.284, 0.216, 0.232, 0.273][id], 0.711],
    [-chin + 0.014, 0.153, 0.62],
    [-chin, 0.071, 0.538],
    [-chin + 0.005, 0, 0.48],
  ];
  const geo = new T.SphereGeometry(1, small ? 30 : 112, small ? 24 : 80);
  const { position: v, uv } = geo.attributes;
  for (let i = 0; i < v.count; i++) {
    const t =
      (Math.acos(T.MathUtils.clamp(v.getY(i), -1, 1)) / pi) *
      (profile.length - 1);
    const k = Math.min(profile.length - 2, Math.floor(t)),
      u = t - k;
    const [y, width, depth] = profile[k].map((a, m) => {
      const b = profile[k + 1][m],
        prev = profile[Math.max(0, k - 1)][m],
        after = profile[Math.min(profile.length - 1, k + 2)][m];
      return (
        a +
        0.5 *
          u *
          (b -
            prev +
            u *
              (2 * prev -
                5 * a +
                4 * b -
                after +
                u * (3 * (a - b) + after - prev)))
      );
    });
    const a = Math.atan2(v.getX(i), v.getZ(i)),
      c = cos(a),
      x = width * sin(a);
    const gauss = (d, w) => Math.exp(-((d / w) ** 2));
    const edge = 1 - Math.abs(c),
      rear = y < -0.36 ? Math.max(0, (-y - 0.36) * 1.46) : 0;
    const absX = Math.abs(x);
    const socket = gauss(absX - 0.35, 0.264) * gauss(y + 0.177, 0.19);
    const cornea = gauss(absX - 0.339, 0.177) * gauss(y + 0.19, 0.153);
    const cheek = gauss(absX - 0.441, 0.219) * gauss(y + 0.396, 0.15);
    const nose =
      gauss(x, [0.09, 0.076, 0.081, 0.097][id]) *
        ([0.072, 0.091, 0.075, 0.091][id] * gauss(y + 0.353, 0.081) +
          0.053 * gauss(y + 0.217, 0.15)) +
      0.022 * gauss(absX - 0.05, 0.042) * gauss(y + 0.379, 0.037);
    const lips = 0.018 * gauss(x, 0.152) * gauss(y + 0.551, 0.035);
    const brow = 0.027 * gauss(absX - 0.32, 0.197) * gauss(y - 0.025, 0.098);
    const temple = (0.53 - 0.226 * rear) * edge + 0.11 * edge * edge;
    const z =
      c > 0
        ? depth -
          temple +
          c *
            (nose +
              cheek * 0.057 +
              brow +
              cornea * 0.083 -
              socket * 0.062 +
              lips)
        : depth - 0.64 + 0.226 * rear + 0.525 * c * (1 - rear) * width;
    v.setXYZ(i, x, y, z);
    uv.setXY(i, c > 0.01 ? 0.5 + 0.5 * x : 0.01, 0.5 + 0.5 * y);
  }
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map: drawPortrait(id, small),
    roughness: 0.84,
  });
  head.add(new T.Mesh(geo, mat));
  return facePerformance(mat, id, small);
}

// Apply one continuous taper to all baked surfaces so teeth, temples,
// sideburns and the jaw remain aligned at every viewing angle.
function shapeJaw(mesh, style) {
  const geometry = mesh.geometry,
    v = geometry.attributes.position;
  const [width, height, taper, chin] = style;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const jaw = T.MathUtils.smoothstep(-y, 0.051, 0.744);
    const temple = T.MathUtils.smoothstep(y, 0.152, 0.79);
    const hollow = Math.exp(-(((y + 0.234) / 0.132) ** 2));
    v.setXYZ(
      i,
      x * width * (1 - taper * jaw - 0.093 * temple - 0.037 * hollow),
      y * height - chin * jaw * (1 - Math.min(1, Math.abs(x) * 1.24)),
      z + chin * jaw * 0.43,
    );
  }
  geometry.computeVertexNormals();
}

// Cylindrical UVs keep the jaw markings continuous around the temples.
// The Colossal's exposed muscle, Attack's slanted green stare and the
// Founder's recessed eyes each have a separately drawn set of contours.
const titanPaint = new Map();
function titanPortrait(type) {
  if (titanPaint.has(type)) return titanPaint.get(type);
  const col = type === "colossal",
    ancient = type === "founder";
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 768;
  const c = canvas.getContext("2d");
  c.translate(768, 384);
  c.scale(768 / (pi * 258), 0.96);
  c.lineJoin = "round";
  c.lineCap = "round";
  function draw(d, fill, edge, width = 3) {
    const shape = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(shape);
    }
    return shape;
  }
  function oval(x, y, w, h, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, pi * 2);
    c.fillStyle = color;
    c.fill();
  }
  const black = "#21131c",
    bone = "#ffdfb5",
    rust = "#8d382e";
  const wash = c.createLinearGradient(0, -270, 0, 292);
  wash.addColorStop(0, col ? "#ffdab9" : ancient ? "#9b7965" : "#bc7859");
  wash.addColorStop(0.48, col ? "#f7b497" : ancient ? "#e9cda3" : "#ffd4a3");
  wash.addColorStop(1, col ? "#b73b34" : ancient ? "#99634e" : "#a34b32");
  c.fillStyle = wash;
  c.fillRect(-850, -400, 1700, 800);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    if (col) {
      draw(
        "M43 8L104 -35Q202 -54 259 -132L280 -259Q315 -105 318 -64L514 -172L690 162L319 317L47 277L75 195L36 123L61 84Z",
        "#a02328",
        rust,
        4,
      );
      for (let j = 0; j < 13; j++) {
        const x = 239 + j * 16;
        draw(
          `M${x} -68Q${x + 10} 44 ${x + 75} 196`,
          null,
          j % 3 ? "#ef6853" : "#66222a",
          6,
        );
      }
      draw(
        "M16 17 L131 -23 Q216 -49 262 -105 L231 -33 Q196 49 88 74L31 61Z",
        "#541821",
        black,
        5,
      );
      draw("M34 97 Q178 146 254 41L290 53Q206 213 67 139Z", bone, rust, 4);
      for (let j = 0; j < 8; j++)
        draw(
          `M${58 + j * 22} ${61 - j * j * 0.75} l${16 + j} ${42 - j * 0.9}`,
          null,
          "#f78c79",
          4,
        );
      // Taper the plates into the forehead with fine lines between them.
      draw(
        "M6 -84 Q16 -26 26 -35 Q93 -64 156 -83 L91 -77 Q42 -71 20 -112Z",
        "#c0725273",
      );
      for (let j = 0; j < 8; j++) {
        const x = 27 + j * 20,
          y = -48 - 6 * j;
        draw(
          `M${x} ${y} q${-11 + j * 2} -24 ${-10 + j * 5} ${-56 - j * 7}q${-j * 2} 53 ${17 - j * 6} ${55 + j * 6}Z`,
          "#843e3266",
        );
      }
      draw(
        "M30 -124Q68 -111 107 -152M50 -54 Q57 -69 63 -91",
        null,
        "#9e523948",
        3,
      );
      draw(
        "M4 -95 L24 -16 L128 -52 Q185 -62 240 -92 L195 -60 L25 12L10 -1Z",
        "#9e4336",
      );
      draw("M28 10Q94 -14 207 -53 Q204 48 135 66 Q51 67 28 10", black);
    } else if (ancient) {
      draw(
        "M27 -14Q149 -133 237 -34L262 54L194 114L122 82L37 95L59 39Z",
        "#48272b",
        black,
        5,
      );
      draw("M44 -11Q94 -66 185 -50L232 -5L207 68L101 76L53 43Z", "#180f1a");
      for (let k = 0; k < 6; k++) {
        draw(
          `M${71 + k * 27} 58l${k * 7 - 18} 74 -9 43 -10 -68Z`,
          "#743e34",
          black,
          2,
        );
      }
      draw("M8 -18L52 -79 L207 -124L96 -70 L32 -6Z", "#6c4432", black, 3);
      draw("M0 85L35 24L42 123L96 140L12 142Z", "#f3d8a7", rust, 2);
    } else {
      draw("M19 16L79 -17L220 -59L175 19L98 53L29 42Z", "#84412c");
      draw("M22 10Q108 -16 228 -71L204 -23L130 11L47 31Z", black);
      draw("M43 63Q148 113 226 -9L206 53L152 87L88 104Z", "#a34735");
      for (let j = 0; j < 6; j++) {
        const x = 76 + j * 23;
        draw(
          `M${x} ${66 - j * j * 1.35}l${-9 + j * 6} ${28 + j * 4} -8 19`,
          null,
          "#70262a",
          3,
        );
      }
      draw("M31 -10L49 -68L56 -38L164 -89L85 -36Z", "#a15d40");
      draw(
        "M20 11Q66 -8 100 -21L201 -58L222 -88L237 -64L122 -9L54 26Z",
        "#2c1720",
      );
    }
    const eye = col
      ? "M38 15Q98 -9 203 -47Q197 45 137 59Q65 66 38 15Z"
      : ancient
        ? "M47 12Q103 -26 198 -6 Q176 57 94 47Z"
        : "M39 21Q85 -3 206 -46Q181 68 86 58Q54 51 39 21Z";
    cutEye(c, eye, black, 6);
    draw("M9 36Q11 73 43 87 L27 101L34 88 Q5 65 9 36", "#a05036");
    draw("M13 64L8 89L17 81Z", "#ffe6c5");
    draw("M33 64Q69 97 131 77Q75 109 33 64", ancient ? "#4a282c" : "#7f251e");
    draw("M168 68L243 21L227 46Z", ancient ? "#9b7965" : "#ffd2ab");
    if (!col && !ancient) {
      draw(
        "M44 6Q110 -30 191 -52L138 -44L196 -76L156 -64L240 -112L216 -58L90 -16Z",
        "#371c22",
      );
      draw("M15 -32L26 -54L26 -21L62 -48L34 -12L29 -20Z", "#763c28");
      draw("M27 111Q50 132 100 133L74 140Z", "#c2754e");
    }
    oval(18, 103, 7, 3, black);
    draw(
      "M52 127Q159 154 247 66L281 33L279 75L229 127L170 152Z",
      col ? "#ffc399" : "#844232",
      black,
      2,
    );
    if (!col) draw("M29 244 L166 231L133 270L34 289Z", "#77362655");
    c.restore();
  }
  draw(
    "M-260 79Q-160 157 0 149Q160 157 260 79Q217 232 0 244Q-217 232 -260 79Z",
    black,
    black,
    8,
  );
  for (let i = -9; i <= 9; i++) {
    const x = i * 25,
      u = x / 249,
      mid = 194 - 69 * u * u;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(x, mid);
      c.rotate(-u * 0.552);
      c.scale(0.99, side * (1 - 0.4 * u * u));
      const length = ancient ? 57 : !col && Math.abs(i) === 4 ? 58 : 43;
      const enamel = c.createLinearGradient(0, 0, 0, length);
      enamel.addColorStop(0, "#fff9e6");
      enamel.addColorStop(0.56, bone);
      enamel.addColorStop(1, ancient ? "#a17e61" : "#d1976a");
      draw(
        `M-12 3Q-3 -1 12 3L11 ${length - 8}Q6 ${length + 5} -10 ${length - 3}Z`,
        enamel,
        "#613529",
        2,
      );
      draw("M-8 5L-2 6L-6 33Z", "#fff9de");
      c.restore();
    }
  }
  draw("M-108 251Q-33 268 108 251Q25 277 -108 251", rust);
  if (!col)
    draw(
      "M-820 -410 H820 V-140 L335 -155 L158 -195 L0 -208 L-158 -195 L-335 -155 L-820 -140Z",
      "#2c1e28",
    );
  const mat = enamelFace(canvas, type);
  titanPaint.set(type, mat);
  return mat;
}
function titanSculpt(p, type) {
  const col = type === "colossal",
    founder = type === "founder";
  const rings = [
    [0.911, 0, 0],
    [0.881, 0.236, 0.203],
    [0.812, 0.422, 0.395],
    [0.712, 0.564, 0.531],
    [0.587, 0.667, 0.651],
    [0.425, 0.733, 0.712],
    [0.184, 0.745, 0.738],
    [0.018, 0.734, 0.739],
    [-0.207, 0.705, 0.756],
    [-0.388, col ? 0.661 : 0.589, 0.735],
    [-0.567, col ? 0.528 : 0.474, 0.673],
    [-0.696, 0.382, 0.615],
    [-0.789, 0.23, 0.48],
    [-0.821, 0, 0.224],
  ];
  const shape = new T.SphereGeometry(1, 96, 66, -pi / 2);
  const { position: v, uv } = shape.attributes;
  const gauss = (x, w) => Math.exp(-((x / w) ** 2));
  for (let i = 0; i < v.count; i++) {
    const a = (uv.getX(i) - 0.5) * 2 * pi;
    const t = (1 - uv.getY(i)) * (rings.length - 1),
      j = Math.min(rings.length - 2, Math.floor(t));
    const [y, w, d] = rings[j].map(
      (f, k) => f + (rings[j + 1][k] - f) * (t - j),
    );
    const x = w * sin(a),
      f = cos(a),
      u = Math.abs(x);
    const socket = gauss(u - 0.313, 0.199) * gauss(y + 0.011, 0.106);
    const brow = gauss(u - 0.281, 0.222) * gauss(y - 0.134, 0.085);
    const ridge =
      gauss(x, 0.079) *
      (0.095 * gauss(y + 0.124, 0.21) + 0.066 * gauss(y + 0.232, 0.052));
    const z =
      (d + 0.02) * f +
      0.012 +
      Math.max(0, f) *
        (ridge +
          0.062 * brow -
          (founder ? 0.117 : 0.071) * socket +
          0.059 * gauss(u - 0.398, 0.166) * gauss(y + 0.212, 0.115));
    v.setXYZ(i, x * (founder ? 0.877 : 1), y * (founder ? 1.081 : 1), z);
    uv.setY(i, 0.5 + y * 0.5);
  }
  shape.computeVertexNormals();
  p.add(new T.Mesh(shape, titanPortrait(type)));
}
