// Use the Founder's ivory highlights and dark back-facing contours for
// curved bones, armor seams and embroidered details. Bake both surfaces
// with the figure so the strokes follow every joint without extra draws.
function etchedArc(parent, points, width, color = 0xffe5bb, border = 0.011) {
  const path = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)));
  const line = new T.TubeGeometry(path, 10, width, 7, false);
  // Widen the root and taper the free end to a point.
  const verts = line.attributes.position;
  for (let ring = 0; ring <= 10; ring++) {
    const u = ring / 10,
      center = path.getPointAt(u),
      r = (1 + 0.18 * sin(pi * u)) * (1 - 0.89 * u ** 4);
    for (let k = 0; k <= 7; k++) {
      const i = ring * 8 + k;
      verts.setXYZ(
        i,
        center.x + (verts.getX(i) - center.x) * r,
        center.y + (verts.getY(i) - center.y) * r,
        center.z + (verts.getZ(i) - center.z) * r,
      );
    }
  }
  mesh(parent, line, color, 0, 0, 0, 1, 1, 1);
  const outline = line.clone(),
    { position, normal } = outline.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i) + border * normal.getX(i),
      position.getY(i) + border * normal.getY(i),
      position.getZ(i) + border * normal.getZ(i),
    );
  }
  const index = outline.index.array;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i];
    index[i] = index[i + 1];
    index[i + 1] = a;
  }
  mesh(parent, outline, 0x321b26, 0, 0, 0, 1, 1, 1);
}
// Vertebrae and curved ridges follow the volume of each different torso.
function ribMantle(p, style) {
  const beast = style === "beast",
    col = style === "colossal",
    wild = style === "grin";
  const count = beast ? 6 : col ? 5 : 4;
  const tint = wild ? 0xffcc8c : beast ? 0xf5d29a : col ? 0xffebc5 : 0xffd7a4;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const y = beast ? 1.89 - u * 0.933 : 1.155 - u * 0.521;
    const w = beast ? 0.976 - 0.334 * u : 0.556 - 0.114 * u;
    const depth = beast
      ? 0.671 + 0.044 * sin(pi * u) - 0.091 * u
      : wild
        ? 0.372 - 0.029 * u
        : 0.436 - 0.044 * u * u;
    const thick = beast ? 0.035 - 0.009 * u : wild ? 0.017 : 0.026;
    ball(p, 0x5c322e, 0, y, -depth, thick * 4.7, thick * 5.1, thick * 4.8);
    ball(
      p,
      tint,
      0,
      y + 0.013,
      -depth - 0.03,
      thick * 4.18,
      thick * 4.49,
      thick * 3.68,
    );
    if (!wild)
      spike(
        p,
        tint,
        0,
        y + 0.033,
        -depth - 0.103,
        thick * 3.8,
        thick * 6,
        thick * 3.8,
      ).rotation.x = -1.116;
    const front = beast ? 1.56 - 0.151 * i : 1.134 - 0.129 * i;
    const z = beast ? 0.672 - 0.037 * u : 0.447 - 0.068 * u;
    if (!wild) ball(p, tint, 0, front - 0.046, z, 0.082, 0.191, 0.068);
    for (let s of [-1, 1]) {
      etchedArc(
        p,
        [
          [0, y, -depth - 0.019],
          [s * w * 0.45, y + 0.046 - 0.047 * u, -depth - 0.023],
          [s * w * 0.84, y - 0.082, -depth * 0.79],
          [s * w, y - 0.189, -0.151],
          [s * w * 0.891, y - 0.233, 0.059],
        ],
        thick,
        tint,
        beast ? 0.015 : 0.009,
      );
      if (!wild) {
        const x = beast ? 0.87 - 0.055 * i : 0.571 - 0.035 * i;
        const h = front;
        etchedArc(
          p,
          [
            [s * 0.025, h - 0.042, z],
            [s * x * 0.46, h + 0.052 - 0.029 * u, z + 0.012],
            [s * x * 0.794, h + 0.028 - 0.038 * u, z * 0.869],
            [s * x, h - 0.066, 0.154],
            [s * x * 0.863, h - 0.149, 0.053],
          ],
          thick * 0.86,
          tint,
          0.009,
        );
      }
    }
  }
}
// Rounded vinyl figures. Each articulated piece is merged once at creation.
function makeFigure(id) {
  const [base, lock, coat, trim, skinTone] = [
    [0xc38d3d, 0xeaca75, 0x79412c, 0xe5d3b4, 0xffdbb8],
    [0x1c1824, 0x2e2732, 0x99542d, 0xe2ceab, 0xffc595],
    [0x211b21, 0x38292c, 0xe2cfbf, 0xffffff, 0xffcdaa],
    [0x927345, 0xc6a565, 0xefe2cf, 0xfff8ec, 0xf2bd8d],
    [0xbc963c, 0xe6c66b, 0x8f682c, 0xe6d5ae, 0xe5b28a],
  ][id];
  const brass = 0xffb737,
    ink = 0x25172a,
    boots = 0x462533;
  const root = group(),
    body = group(root),
    head = group(body, 0, 1.745, 0),
    trunk = group(body);
  const orb = (p, c, x, y, z, w, h, d, detail = 14) =>
    mesh(
      p,
      new T.SphereGeometry(0.5, detail, Math.round(detail * 0.72)),
      c,
      x,
      y,
      z,
      w,
      h,
      d,
    );
  function line(p, c, r, ...points) {
    const curve = new T.CatmullRomCurve3(
      points.map((a) => new T.Vector3(...a)),
    );
    return mesh(
      p,
      new T.TubeGeometry(curve, 12, r, 8, false),
      c,
      0,
      0,
      0,
      1,
      1,
      1,
    );
  }
  // Vary the cross section and curve of each fringe lock.
  function strand(x, y, z, w, h, d, sweep, c = lock) {
    const geo = new T.SphereGeometry(0.5, 20, 16),
      a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const t = 0.5 - a.getY(i);
      a.setXYZ(
        i,
        a.getX(i) * w * (1.35 - 0.65 * t) + sweep * (t * t - 0.25),
        a.getY(i) * h,
        a.getZ(i) * d + 0.13 * Math.sin(t * pi) - 0.22 * (1 - t) ** 2,
      );
    }
    geo.computeVertexNormals();
    mesh(head, geo, c, x, y, z, 1, 1, 1);
    // One raised strand spirals towards the tapered tip of each fringe.
    const ridge = [];
    for (const t of [0.2, 0.36, 0.54, 0.69, 0.83]) {
      const u = (t - 0.5) * 2;
      ridge.push([
        x + w * 0.088 * (1 - t) + sweep * (t * t - 0.25),
        y + h * (0.5 - t),
        z +
          d * 0.49 * Math.sqrt(1 - u * u) +
          0.13 * sin(t * pi) -
          0.22 * (1 - t) ** 2,
      ]);
    }
    line(head, c, 0.017, ...ridge);
  }
  orb(head, base, 0, 0.075, -0.127, 1.92, 1.747, 1.752, 36);

  for (let s of [-1, 1]) {
    orb(head, skinTone, s * 0.802, -0.182, 0.042, 0.327, 0.418, 0.279, 20);
    orb(head, 0xe97a69, s * 0.856, -0.182, 0.141, 0.164, 0.23, 0.077);
    if (id === 0) continue;
    strand(
      s * 0.771,
      0.224,
      0.324,
      0.331,
      id === 2 ? 1.414 : 0.917,
      0.381,
      s * 0.045,
    );
    for (let i = 0; i < 4; i++) {
      const a = 0.35 + i * 0.424;
      orb(
        head,
        i % 2 ? base : lock,
        s * 0.701 * sin(a),
        id === 0 ? 0.08 : 0.258,
        -0.704 * cos(a) - (id === 0 ? 0.175 : 0.104),
        0.527,
        id === 0 ? 1.54 : 1.25 - i * 0.043,
        0.491,
        20,
      ).rotation.z = -s * 0.16;
    }
  }
  // Layered locks follow the back of the skull. Short highlights break up
  // the silhouette without adding separate draw calls to the chase view.
  const glint = [0xffed9c, 0x534050, 0x59404a, 0xf3d68e, 0xf3d68e][id];
  if (id !== 0)
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.267,
        X = sin(a),
        Z = -cos(a);
      const lockGroup = group(head, X * 0.755, 0.1, Z * 0.72 - 0.13);
      lockGroup.rotation.y = -a;
      const len =
        [1.39, 1.25, 1.32 + 0.135 * Math.abs(i), 1.17, 1.17][id] +
        cos(i * 2.2) * 0.075;
      const y = id === 2 ? -0.14 - 0.033 * Math.abs(i) : 0.022;
      const tuft = orb(
        lockGroup,
        i % 2 ? base : lock,
        0,
        y,
        0,
        0.388,
        len,
        0.37,
        18,
      );
      tuft.rotation.z = 0.11 * sin(i * 0.7 + id);
      if (id === 1 || id === 3) {
        spike(
          lockGroup,
          i % 2 ? base : lock,
          0.038,
          y - len * 0.38,
          -0.006,
          0.283,
          0.419,
          0.289,
        ).rotation.z = pi + 0.19;
      }
      const start = id === 2 ? 0.22 : 0.31;
      orb(
        lockGroup,
        glint,
        0.006,
        start + cos(i) * 0.044,
        -0.163,
        0.067,
        0.144,
        0.028,
        10,
      ).rotation.z = 0.44;
      if (i % 2 === 0)
        orb(
          lockGroup,
          glint,
          0.072,
          start - 0.022,
          -0.165,
          0.037,
          0.082,
          0.021,
          10,
        ).rotation.z = 0.42;
    }
  if (id === 0) {
    // Longitudinal locks share a rounded crown, with a short fringe and
    // jaw-length side pieces that curl under the ears at the hem.
    function bob(angle, width, stop, sweep, color) {
      const geo = new T.SphereGeometry(1, 14, 22);
      const attr = geo.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const t = Math.acos(Math.max(-1, Math.min(1, attr.getY(i)))) / pi;
        const u = stop * t,
          theta = angle + sweep * t * t;
        const taper = Math.sqrt(Math.max(0, 1 - t ** 8));
        const radial = sin(u) * (0.975 + 0.031 * t) + attr.getZ(i) * 0.101;
        const tangent = attr.getX(i) * width * taper;
        attr.setXYZ(
          i,
          radial * sin(theta) + tangent * cos(theta),
          0.032 + 0.974 * cos(u),
          radial * cos(theta) - tangent * sin(theta) - 0.036,
        );
      }
      geo.computeVertexNormals();
      mesh(head, geo, color, 0, 0, 0, 1, 1, 1);
    }
    for (let j = -6; j <= 6; j++)
      bob(
        j * 0.102,
        0.13 + 0.027 * cos(j * 1.1),
        1.495 + 0.046 * sin(j * 2.31) + 0.018 * cos(j),
        0.036 * cos(j * 1.92) - 0.028,
        j % 3 ? lock : 0xe6bd63,
      );
    for (const side of [-1, 1])
      for (let j = 0; j < 15; j++) {
        bob(
          side * (0.717 + j * 0.171),
          0.181,
          2.467 + 0.052 * cos(j * 3.52),
          side * (0.052 + 0.055 * sin(j)),
          [0xebc56e, 0xe5b95c, 0xeac475][j % 3],
        );
      }
  } else if (id === 1) {
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++)
        strand(
          s * (0.096 + 0.222 * j),
          0.481 - 0.017 * j * j,
          0.599 - 0.061 * j * j,
          0.446,
          0.882,
          0.447,
          s * (j === 1 ? 0.065 : 0.279),
          j === 1 ? base : lock,
        );
    strand(-0.056, 0.541, 0.696, 0.336, 1.063, 0.36, 0.18);
  } else if (id === 2) {
    // Long center-parted waves framing Pieck's cheeks.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        strand(
          s * (0.25 + 0.196 * j),
          0.565 - j * 0.065,
          0.56 - j * 0.093,
          0.551,
          0.796,
          0.481,
          s * 0.481,
          j === 1 ? base : lock,
        );
        orb(
          head,
          j === 1 ? base : lock,
          s * (0.76 - 0.162 * j),
          -0.303,
          -0.308 - 0.19 * j,
          0.493,
          1.94,
          0.679,
          24,
        ).rotation.z = s * 0.116;
      }
      line(
        head,
        lock,
        0.121,
        [s * 0.798, 0.22, 0.34],
        [s * 0.748, -0.33, 0.389],
        [s * 0.867, -0.811, 0.147],
        [s * 0.693, -1.163, 0.157],
      );
    }
    for (let j = -2; j <= 2; j++)
      orb(
        head,
        j % 2 ? base : lock,
        j * 0.221,
        -0.108 - 0.06 * Math.abs(j),
        -0.664,
        0.478,
        1.319 + 0.196 * Math.abs(j),
        0.573,
        22,
      );
  } else {
    const beard = 0xb88a45,
      metal = 0x44424b;
    for (let s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        strand(
          s * (0.208 + 0.201 * j),
          0.52 - 0.046 * j,
          0.587 - 0.079 * j,
          0.453,
          0.872,
          0.474,
          s * 0.38,
          j === 1 ? base : lock,
        );
      mesh(
        head,
        new T.TorusGeometry(0.237, 0.013, 10, 52),
        metal,
        s * 0.337,
        -0.181,
        0.95,
        1,
        1,
        1,
      );
      line(
        head,
        metal,
        0.015,
        [s * 0.559, -0.094, 0.95],
        [s * 0.78, -0.089, 0.58],
        [s * 0.916, -0.06, 0.142],
      );
      line(
        head,
        metal,
        0.012,
        [0, 0.12, 0.953],
        [s * 0.41, 0.12, 0.953],
        [s * 0.467, 0.042, 0.958],
      );
      for (let j = 0; j <= 7; j++) {
        let a = j * 0.175;
        orb(
          head,
          beard,
          s * 0.701 * sin(a),
          -0.689 + 0.342 * (1 - cos(a)),
          0.57 * cos(a) + 0.069,
          0.298,
          0.398,
          0.243,
          18,
        );
      }
    }
    line(
      head,
      metal,
      0.018,
      [-0.105, -0.121, 0.964],
      [0, -0.084, 0.972],
      [0.105, -0.121, 0.964],
    );

    box(trunk, 0x18212f, 0, 0.786, 0.339, 0.096, 0.393, 0.049);
    for (let s of [-1, 1])
      box(
        trunk,
        0xfffaf0,
        s * 0.114,
        0.857,
        0.326,
        0.12,
        0.314,
        0.048,
      ).rotation.z = -s * 0.412;
  }
  orb(trunk, coat, 0, 0.743, 0, 0.799, 0.877, 0.639, 26);
  orb(trunk, ink, 0, 0.491, 0, 0.73, 0.172, 0.59, 18);
  if (id === 0) {
    orb(trunk, trim, 0, 0.787, 0.265, 0.356, 0.728, 0.201, 24);
    box(trunk, 0x392829, 0, 0.797, 0.37, 0.332, 0.055, 0.016);
    for (const s of [-1, 1]) {
      orb(trunk, coat, s * 0.215, 0.759, 0.227, 0.236, 0.578, 0.247, 20);
      line(
        trunk,
        0x592e21,
        0.021,
        [s * 0.127, 1.073, 0.29],
        [s * 0.158, 0.954, 0.35],
        [s * 0.134, 0.757, 0.359],
        [s * 0.122, 0.562, 0.305],
      );
      box(trunk, 0x593428, s * 0.241, 0.817, 0.343, 0.149, 0.121, 0.022);
      box(trunk, coat, s * 0.241, 0.858, 0.36, 0.156, 0.056, 0.023);
      orb(trunk, brass, s * 0.241, 0.854, 0.376, 0.029, 0.028, 0.018);
      line(
        trunk,
        trim,
        0.04,
        [s * 0.066, 0.94, 0.357],
        [s * 0.113, 1.047, 0.348],
        [s * 0.14, 1.114, 0.223],
      );
    }
    box(trunk, 0x323444, 0.24, 0.735, 0.366, 0.116, 0.143, 0.015);
    for (let i = 0; i < 4; i++)
      for (let s of [-1, 1])
        box(
          trunk,
          s < 0 ? 0xdde8ed : 0x849bbb,
          0.24 + s * 0.023,
          0.78 - i * 0.028,
          0.377,
          0.052,
          0.018,
          0.01,
        ).rotation.z = s * 0.55;
  } else orb(trunk, trim, 0, 1.078, 0, 0.997, 0.254, 0.881, 24);
  box(trunk, brass, 0, 0.498, 0.302, 0.152, 0.104, 0.064);
  line(
    trunk,
    trim,
    0.017,
    [0, 0.941, 0.306],
    [0, 0.773, 0.326],
    [0, 0.555, 0.286],
  );
  for (let j = 0; j < 3; j++)
    orb(trunk, brass, 0.069, 0.633 + j * 0.12, 0.314, 0.048, 0.048, 0.043);
  // A small backpack with straps and clasp is visible from chase camera.
  orb(trunk, boots, 0, 0.75, -0.267, 0.657, 0.647, 0.314, 20);
  orb(
    trunk,
    id === 1 ? 0x99542d : coat,
    0,
    0.779,
    -0.307,
    0.589,
    0.54,
    0.31,
    20,
  );
  orb(trunk, trim, 0, 0.883, -0.429, 0.479, 0.196, 0.11);
  orb(trunk, brass, 0, 0.825, -0.484, 0.09, 0.09, 0.039);
  for (const s of [-1, 1]) {
    const strap = 0x4d3030;
    if (id !== 0) {
      line(
        trunk,
        strap,
        0.034,
        [s * 0.229, 1.064, -0.231],
        [s * 0.283, 0.983, 0.165],
        [s * 0.154, 0.705, 0.318],
        [s * 0.17, 0.504, 0.247],
      );
      box(
        trunk,
        brass,
        s * 0.192,
        0.792,
        0.314,
        0.095,
        0.086,
        0.025,
      ).rotation.z = -s * 0.39;
      box(
        trunk,
        strap,
        s * 0.192,
        0.792,
        0.333,
        0.056,
        0.038,
        0.017,
      ).rotation.z = -s * 0.39;
    }
    box(trunk, strap, s * 0.186, 0.761, -0.439, 0.049, 0.379, 0.069);
    box(trunk, brass, s * 0.186, 0.693, -0.479, 0.079, 0.066, 0.022);
    if (id < 2) {
      const pod = group(trunk, s * 0.415, 0.486, -0.188);
      pod.rotation.x = -0.3;
      box(pod, 0x323448, 0, -0.024, 0, 0.189, 0.197, 0.53);
      for (const y of [-0.059, 0.034]) {
        mesh(
          pod,
          new T.CylinderGeometry(0.047, 0.047, 0.566, 12),
          0x778891,
          s * 0.081,
          y,
          0,
          1,
          1,
          1,
        ).rotation.x = pi / 2;
      }
      for (const z of [-0.198, 0.168]) {
        box(pod, 0x413338, 0, 0.002, z, 0.251, 0.244, 0.058);
        orb(pod, brass, s * 0.123, 0.017, z, 0.026, 0.047, 0.041, 10);
      }
      box(pod, 0x99aabc, 0, 0.045, 0, 0.22, 0.098, 0.57);
      for (let y of [-0.06, 0.037])
        box(pod, 0xcddbe1, 0, y, -0.307, 0.137, 0.039, 0.024);
      line(
        trunk,
        ink,
        0.019,
        [s * 0.365, 0.572, -0.371],
        [s * 0.343, 0.389, -0.422],
        [s * 0.217, 0.523, -0.296],
      );
    }
  }
  if (id < 2) {
    box(trunk, 0x253247, 0, 0.795, -0.494, 0.256, 0.276, 0.022);
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(
          trunk,
          s > 0 ? 0xfff7ed : 0x72bbff,
          s * 0.053,
          0.866 - j * 0.062,
          -0.516,
          0.12 - j * 0.012,
          0.032,
          0.019,
        ).rotation.z = s * 0.55;
  }
  let legs = [],
    arms = [];
  for (let s of [-1, 1]) {
    let arm = group(body, s * 0.367, 0.959, 0),
      leg = group(body, s * 0.184, 0.467, 0);
    orb(leg, ink, 0, -0.117, 0, 0.311, 0.446, 0.321, 18);
    orb(leg, boots, 0, -0.317, 0.066, 0.337, 0.318, 0.448, 20);
    orb(leg, 0x9d5c39, 0, -0.24, 0, 0.342, 0.086, 0.346);
    orb(arm, coat, 0, -0.166, 0, 0.313, 0.5, 0.368, 18);
    orb(arm, id === 0 ? coat : trim, 0, -0.31, 0.015, 0.302, 0.124, 0.322);
    orb(arm, skinTone, 0, -0.414, 0.039, 0.277, 0.286, 0.284, 18);
    for (let i = -1.5; i <= 1.5; i++)
      orb(
        arm,
        skinTone,
        s * 0.05,
        -0.51,
        0.039 + i * 0.061,
        0.161,
        0.144,
        0.072,
      );
    orb(arm, skinTone, -s * 0.083, -0.453, 0.135, 0.108, 0.153, 0.102);
    orb(leg, ink, 0, -0.436, 0.064, 0.336, 0.086, 0.454, 14);
    box(leg, brass, s * 0.139, -0.24, 0.087, 0.056, 0.068, 0.089);
    orb(arm, boots, 0, -0.368, 0.022, 0.284, 0.074, 0.294);
    orb(arm, 0x3b3943, s * 0.132, -0.139, 0.046, 0.057, 0.192, 0.181);
    orb(arm, brass, s * 0.163, -0.139, 0.046, 0.032, 0.08, 0.08);
    // Stitched cuffs, jointed glove seam, boot laces and heel tab.
    for (const y of [-0.287, -0.333])
      line(
        arm,
        boots,
        0.01,
        [-0.123, y, 0.079],
        [0, y - 0.011, 0.17],
        [0.123, y, 0.079],
      );
    for (let k = 0; k < 3; k++) {
      const y = -0.248 - k * 0.048;
      line(
        leg,
        0xd09a67,
        0.011,
        [-0.073, y, 0.228],
        [0, y - 0.018, 0.272],
        [0.073, y, 0.229],
      );
    }
    box(leg, 0x8b5036, 0, -0.319, -0.156, 0.075, 0.163, 0.042);
    orb(leg, brass, 0, -0.302, -0.18, 0.039, 0.039, 0.02, 10);
    if (id < 2) {
      box(arm, 0x263449, 0, -0.146, 0.18, 0.127, 0.146, 0.025);
      for (let k = 0; k < 3; k++)
        for (let side of [-1, 1])
          box(
            arm,
            side > 0 ? 0xfff4de : 0x74b8e2,
            side * 0.026,
            -0.112 - 0.034 * k,
            0.194,
            0.053,
            0.02,
            0.011,
          ).rotation.z = side * 0.56;
    }
    if (id === 3 && s === 1) {
      orb(arm, 0xa63231, 0, -0.195, 0, 0.347, 0.211, 0.393);
      for (let i = 0; i < 4; i++)
        box(
          arm,
          0xffefe2,
          0.081,
          -0.198,
          0.169,
          0.113,
          0.023,
          0.023,
        ).rotation.z = (i * pi) / 4;
    }
    arm.rotation.z = s * 0.325;
    legs.push(runningLeg(leg, false, ink, boots));
    arms.push(runningArm(arm, false, coat));
  }
  // Paired ivory piping follows the collar and the backpack straps.
  for (let side of [-1, 1]) {
    etchedArc(
      trunk,
      [
        [side * 0.3, 1.054, 0.217],
        [side * 0.255, 0.966, 0.318],
        [side * 0.091, 0.761, 0.344],
        [side * 0.039, 0.686, 0.322],
      ],
      0.014,
      0xffebbf,
      0.007,
    );
    for (let k = 0; k < 3; k++) {
      let y = 0.87 - k * 0.082;
      etchedArc(
        trunk,
        [
          [side * 0.024, y, -0.531],
          [side * 0.133, y + 0.034, -0.508],
          [side * 0.266, y + 0.108, -0.39],
          [side * 0.32, y + 0.145, -0.152],
        ],
        0.013,
        0xffe7bb,
        0.006,
      );
    }
    etchedArc(
      trunk,
      [
        [side * 0.274, 0.518, -0.239],
        [side * 0.35, 0.581, -0.089],
        [side * 0.299, 0.565, 0.195],
      ],
      0.016,
      0xffcc82,
      0.007,
    );
  }
  for (const side of [-1, 1]) {
    if (id === 1) {
      // Parted fringe with tapered wisps and a raised leather lapel.
      strand(
        side * 0.412,
        0.358,
        0.678,
        0.225,
        0.815,
        0.211,
        side * 0.119,
        0x352a31,
      );
      strand(side * 0.646, 0.157, 0.483, 0.213, 0.907, 0.224, side * 0.095);
      line(
        trunk,
        0x583326,
        0.044,
        [side * 0.19, 1.085, 0.252],
        [side * 0.249, 0.98, 0.34],
        [side * 0.083, 0.741, 0.368],
      );
      orb(trunk, brass, side * 0.211, 0.944, 0.388, 0.052, 0.052, 0.027);
    } else if (id === 2) {
      line(
        head,
        0x453337,
        0.083,
        [side * 0.632, 0.342, 0.508],
        [side * 0.787, 0.028, 0.483],
        [side * 0.724, -0.461, 0.526],
        [side * 0.826, -0.797, 0.32],
      );
      etchedArc(
        head,
        [
          [side * 0.68, 0.281, 0.561],
          [side * 0.767, -0.018, 0.574],
          [side * 0.694, -0.458, 0.596],
          [side * 0.817, -0.79, 0.394],
        ],
        0.014,
        0x805954,
        0.004,
      );
      line(
        trunk,
        0xcc9981,
        0.038,
        [side * 0.205, 1.085, 0.297],
        [side * 0.228, 0.954, 0.335],
        [side * 0.045, 0.774, 0.36],
      );
      orb(trunk, 0xa94435, 0, 0.805, 0.391, 0.11, 0.14, 0.057);
    } else if (id === 3) {
      for (let i = 0; i < 5; i++) {
        const u = (i + 0.5) * 0.124;
        etchedArc(
          head,
          [
            [side * u, -0.534 + u * 0.23, 0.753 - u * u * 0.75],
            [side * (u + 0.039), -0.65 + u * 0.259, 0.767 - u * u * 0.8],
            [side * (u + 0.008), -0.864 + u * 0.514, 0.651 - u * u * 0.61],
          ],
          0.024,
          0xe1b267,
          0.005,
        );
      }
      orb(head, brass, side * 0.575, -0.121, 0.933, 0.063, 0.054, 0.057);
      line(
        trunk,
        0xf5e7cc,
        0.044,
        [side * 0.186, 1.021, 0.329],
        [side * 0.207, 0.918, 0.364],
        [side * 0.085, 0.653, 0.364],
      );
      // Open white lapels, folded collar and two buttoned field pockets.
      box(trunk, 0xb69572, 0, 0.768, 0.369, 0.429, 0.582, 0.052);
      box(trunk, 0x785638, 0, 0.771, 0.401, 0.018, 0.473, 0.019);
      box(trunk, 0x9e7654, side * 0.132, 0.836, 0.404, 0.118, 0.143, 0.02);
      box(trunk, 0xd4ba94, side * 0.132, 0.884, 0.422, 0.129, 0.048, 0.02);
      orb(trunk, 0x49332b, side * 0.132, 0.862, 0.441, 0.026, 0.026, 0.017);
      line(
        trunk,
        0xfff5de,
        0.063,
        [side * 0.176, 1.085, 0.367],
        [side * 0.25, 0.961, 0.402],
        [side * 0.216, 0.799, 0.408],
        [side * 0.294, 0.521, 0.331],
        [side * 0.396, 0.366, 0.19],
      );
      line(
        trunk,
        0xd5bfa9,
        0.022,
        [side * 0.281, 0.945, 0.39],
        [side * 0.277, 0.867, 0.409],
        [side * 0.242, 0.788, 0.42],
      );
      box(trunk, 0x32232b, 0, 0.564, 0.389, 0.491, 0.089, 0.045);
      box(trunk, 0x99866c, 0, 0.562, 0.421, 0.138, 0.086, 0.024);
      box(trunk, 0x332629, 0, 0.562, 0.439, 0.096, 0.05, 0.013);
      for (let j = 0; j < 3; j++)
        orb(trunk, 0x4f3429, 0, 0.661 + j * 0.119, 0.42, 0.039, 0.039, 0.028);
    }
  }
  if (id === 3) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const h = j * 0.089;
        hairLock(
          head,
          j % 2 ? 0xb09252 : 0xc2a05d,
          [
            [s * 0.046, 0.826, 0.241],
            [s * (0.221 + h), 0.632, 0.651],
            [s * (0.301 + h), 0.368, 0.829 - h * 0.4],
            [s * (0.256 + 1.42 * h), 0.068 + 0.069 * j, 0.872 - h * 0.69],
          ],
          0.149,
          0.122,
          0xe0c183,
        );
      }
    }
    for (let i = -5; i <= 5; i++) {
      const u = i * 0.093;
      hairLock(
        head,
        i % 2 ? 0xb07939 : 0xc28e49,
        [
          [u, -0.665 + 0.241 * Math.abs(u), 0.827 - u * u * 0.63],
          [u, -0.767 + 0.325 * Math.abs(u), 0.8 - u * u * 0.555],
          [u * 0.92, -0.86 + 0.378 * Math.abs(u), 0.716 - u * u * 0.51],
          [u * 0.83, -0.982 + 0.474 * Math.abs(u), 0.64 - u * u * 0.33],
        ],
        0.081,
        0.073,
        0xe8c487,
      );
    }
  }
  const flyaways = group(head, 0, 0.531, 0);
  head.remove(flyaways);
  for (const s of [-1, 1]) {
    if (id === 0) {
      for (let j = 0; j < 3; j++) {
        const a = s * (0.633 + j * 0.082);
        hairLock(
          flyaways,
          lock,
          [
            [a * 0.783, 0.048, 0.52],
            [a * 0.98, -0.351, 0.617 - j * 0.076],
            [a, -0.822, 0.601 - j * 0.082],
            [a * 0.92, -1.124 - j * 0.061, 0.462 - j * 0.101],
          ],
          0.107,
          0.072,
          0xffdf91,
        );
      }
    } else {
      const long = id === 2;
      for (let j = id === 3 ? 2 : 0; j < 4; j++) {
        const x = 0.165 + j * 0.164;
        hairLock(
          flyaways,
          j % 2 ? lock : base,
          [
            [s * x * 0.59, 0.254, 0.429],
            [s * x, -0.004, 0.729 - x * x * 0.364],
            [s * (x + 0.084), -0.256, 0.881 - x * x * 0.467],
            [
              s * (x + (long ? 0.244 : 0.021)),
              -0.507 - (j === 3 ? 0.225 : 0.037 * cos(j)),
              0.91 - x * x * 0.51,
            ],
          ],
          0.127,
          0.079,
          glint,
        );
      }
      if (long)
        for (let j = 0; j < 3; j++)
          hairLock(
            flyaways,
            j === 1 ? lock : base,
            [
              [s * 0.666, -0.223, 0.098 - j * 0.14],
              [s * 0.783, -0.621, 0.229 - j * 0.177],
              [s * (0.839 - 0.066 * j), -1.226, 0.041 - j * 0.266],
              [s * (0.682 + 0.111 * j), -1.766 + j * 0.091, -0.32 - j * 0.21],
            ],
            0.192,
            0.139,
            glint,
          );
    }
    if (id !== 0)
      for (let j = 0; j < 4; j++) {
        const x = s * (0.14 + 0.183 * j);
        hairLock(
          flyaways,
          j % 2 ? lock : base,
          [
            [x * 0.6, 0.255, -0.516],
            [x, -0.114, -0.958 + x * x * 0.42],
            [x, -0.637, -0.989 + x * x * 0.481],
            [
              x * 1.103,
              -1.228 - 0.082 * sin(j) - (id === 2 ? 0.414 : 0),
              -0.805 + x * x * 0.51,
            ],
          ],
          0.179,
          0.102,
          null,
        );
      }
  }
  head.scale.set(0.753, 0.817, 0.806);
  bake(head);
  bake(trunk);
  head.add(bake(flyaways));
  const perform = mangaHead(head, id);
  if (id < 4) addSpectacles(head);
  const panels = coatPanels(trunk, id);
  // Carve the cap around the cheekbones and jaw instead of continuing
  // the sphere down to the chin. Keep long outer locks off the temples.
  for (const piece of [head.children[0], flyaways.children[0]]) {
    const geo = piece.geometry,
      pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + (piece === head.children[0] ? 0 : 0.531);
      const x = pos.getX(i),
        z = pos.getZ(i);
      const under = T.MathUtils.smoothstep(-y, 0.117, 0.851);
      const nape = id === 2 || id === 0 ? 0.135 : 0.329;
      pos.setXYZ(i, x * (1 - under * nape), pos.getY(i), z - under * 0.161);
    }
    geo.computeVertexNormals();
  }
  root.pose = (t, run, lift = 0, bank = 0) => {
    panels(t, run, lift, bank);
    runnerPose(body, head, trunk, legs, arms, id, t, run, lift, bank);
    perform(run, lift, bank, head.rotation.y + (run ? 0 : root.rotation.y));
    flyaways.rotation.set(
      (run ? 0.052 : 0.013) * sin(t * 1.83 - 0.7) + 0.105 * lift,
      0.039 * cos(t - 0.82),
      0.05 * bank + 0.031 * sin(t - 0.64),
    );
  };
  return root;
}

// The Cart runs low on four limbs, with its saddle strapped over the shoulders.
function cartHead(p) {
  const skin = 0xe6a879,
    hair = 0x241a20;
  // Cross sections of one continuous face, ordered crown to chin.
  // Each station gives height, half-width, front depth and back depth.
  const profile = [
    [0.765, 0, -0.05, -0.05],
    [0.631, 0.485, 0.38, -0.496],
    [0.431, 0.654, 0.593, -0.644],
    [0.172, 0.726, 0.686, -0.711],
    [0.04, 0.748, 0.73, -0.714],
    [-0.143, 0.733, 0.938, -0.61],
    [-0.36, 0.69, 1.119, -0.44],
    [-0.522, 0.616, 1.185, -0.251],
    [-0.618, 0.539, 1.154, -0.117],
    [-0.694, 0.501, 1.019, 0.038],
    [-0.79, 0.45, 0.99, 0.157],
    [-0.907, 0.38, 1.015, 0.277],
    [-1.018, 0.304, 0.941, 0.441],
    [-1.095, 0.196, 0.841, 0.561],
    [-1.126, 0, 0.701, 0.701],
  ];
  const face = new T.SphereGeometry(1, 112, 84, -pi / 2),
    v = face.attributes.position;
  const bell = (x, w) => Math.exp(-((x / w) ** 2));
  for (let i = 0; i < v.count; i++) {
    const a = T.MathUtils.clamp(
      (Math.acos(v.getY(i)) / pi) * (profile.length - 1),
      0,
      profile.length - 1,
    );
    const j = Math.min(profile.length - 2, Math.floor(a)),
      f = a - j;
    let [y, w, front, back] = profile[j].map((n, k) => {
      const next = profile[j + 1][k],
        prev = profile[Math.max(0, j - 1)][k],
        after = profile[Math.min(profile.length - 1, j + 2)][k];
      return (
        n +
        0.5 *
          f *
          (next -
            prev +
            f *
              (2 * prev -
                5 * n +
                4 * next -
                after +
                f * (3 * (n - next) + after - prev)))
      );
    });
    const theta = Math.atan2(v.getX(i), v.getZ(i)),
      x = w * sin(theta),
      u = Math.abs(x),
      c = cos(theta);
    let z = (front + back + (front - back) * c) / 2;
    if (c > 0) {
      const bridge =
        0.184 * bell(x, 0.106) * bell(y + 0.048, 0.229) +
        0.058 * bell(x, 0.119) * bell(y + 0.168, 0.06);
      const cheeks = 0.068 * bell(u - 0.407, 0.184) * bell(y + 0.233, 0.215);
      const split = 0.067 * bell(x, 0.048) * bell(y + 0.469, 0.182);
      const socket = 0.044 * bell(u - 0.332, 0.156) * bell(y - 0.126, 0.068);
      z += c * (bridge + cheeks - split - socket);
      y += c * bell(y + 0.72, 0.273) * (0.59 * x * x + 0.036 * bell(x, 0.066));
    }
    v.setXYZ(i, x, y, z);
    face.attributes.uv.setY(i, 0.5 + (y * 400) / 1024);
  }
  face.computeVertexNormals();
  ball(p, hair, 0, 0.288, -0.19, 1.542, 1.173, 1.368);
  // Flared sides blend into the muzzle. Keep the nostrils recessed.
  for (const s of [-1, 1]) {
    ball(p, skin, s * 0.735, 0.025, -0.011, 0.251, 0.474, 0.202).rotation.z =
      -s * 0.13;
    ball(p, 0x96503a, s * 0.764, 0.044, 0.076, 0.135, 0.319, 0.076);
    ball(p, skin, s * 0.731, -0.014, 0.114, 0.069, 0.195, 0.041).rotation.z =
      -s * 0.23;
    for (let k = 0; k < 6; k++) {
      const a = k * 0.05;
      etchedArc(
        p,
        [
          [s * (0.021 + a), 0.675, 0.39 - a * 0.5],
          [s * (0.197 + a), 0.508, 0.58 - a * 0.48],
          [s * (0.455 + a * 0.79), 0.388, 0.496 - a * 0.66],
          [s * (0.579 + a * 0.56), 0.316 - a, 0.394 - a * 0.748],
        ],
        0.063,
        k % 2 ? hair : 0x342424,
        0.004,
      );
    }
    etchedArc(
      p,
      [
        [s * 0.191, 0.617, 0.542],
        [s * 0.282, 0.472, 0.593],
        [s * 0.329, 0.38, 0.623],
        [s * 0.308, 0.264, 0.66],
      ],
      0.033,
      hair,
      0.003,
    );
    for (let k = 0; k < 3; k++)
      etchedArc(
        p,
        [
          [s * 0.569, 0.455, -0.181],
          [s * (0.68 + 0.038 * k), -0.06, -0.317],
          [s * (0.615 + 0.051 * k), -0.442, -0.366],
          [s * (0.736 + 0.076 * k), -0.755, -0.537],
        ],
        0.113,
        hair,
        0.004,
      );
  }
  bake(p);
  p.add(new T.Mesh(face, paintMuzzle("cart")));
  return p;
}
function cartRunner() {
  const root = group(),
    body = group(root),
    torso = group(body),
    head = cartHead(group(body, 0, 1.455, 1.065)),
    legs = [];
  head.scale.setScalar(0.917);
  ball(torso, 0xd99668, 0, 0.895, 0, 1.131, 0.937, 2.08);
  ball(torso, 0xba794e, 0, 0.93, -0.557, 1.241, 0.905, 1.137);
  for (let s of [-1, 1]) {
    box(torso, 0x533339, 0, 1, s * 0.395, 1.094, 0.794, 0.119);
    box(torso, 0x753e2b, s * 0.573, 1.13, -0.119, 0.47, 0.648, 1.15);
    box(torso, 0xaa6635, s * 0.573, 1.32, -0.105, 0.5, 0.291, 1.186);
    for (let j of [-1, 1])
      box(
        torso,
        0x402930,
        s * 0.573,
        1.149,
        -0.119 + j * 0.344,
        0.531,
        0.666,
        0.093,
      );
    box(torso, gold, s * 0.832, 1.197, -0.119, 0.057, 0.136, 0.213);
    for (let z of [-1, 1]) {
      let leg = group(body, s * 0.495, 0.896, z * 0.63);
      ball(leg, 0xe0a17b, 0, -0.219, 0, 0.387, 0.711, 0.455);
      ball(leg, 0xda946d, 0, -0.586, 0.019, 0.256, 0.577, 0.283);
      ball(leg, 0xe0a17b, 0, -0.786, 0.114, 0.331, 0.208, 0.496);
      for (let i = 0; i < 4; i++) {
        const u = i - 1.5;
        ball(
          leg,
          0xe0a17b,
          0.083 * u,
          -0.825,
          0.322 - 0.018 * u * u,
          0.097,
          0.135,
          0.213 - 0.03 * Math.abs(u),
        );
        ball(
          leg,
          0xffdab6,
          0.083 * u,
          -0.787,
          0.384 - 0.023 * u * u,
          0.064,
          0.033,
          0.079,
        );
      }
      etchedArc(
        leg,
        [
          [s * 0.157, -0.152, -0.117],
          [s * 0.163, -0.29, -0.091],
          [s * 0.095, -0.475, -0.08],
          [s * 0.114, -0.637, -0.026],
        ],
        0.017,
        0xfcc791,
        0.006,
      );
      const knee = group(leg),
        foot = group(leg);
      leg.remove(knee, foot);
      for (const part of [...leg.children]) {
        if (part.position.y < -0.72) {
          foot.add(part);
          part.position.y += 0.786;
        } else if (part.position.y < -0.43) {
          knee.add(part);
          part.position.y += 0.401;
        }
      }
      ball(knee, 0xd99169, 0, 0, 0, 0.326, 0.312, 0.331);
      ball(leg, 0xe0a17b, 0, -0.36, 0, 0.319, 0.421, 0.346);
      knee.position.y = -0.459;
      foot.position.y = -0.439;
      bake(leg);
      bake(knee);
      bake(foot);
      leg.add(knee);
      knee.add(foot);
      legs.push({ ...jointChain(leg, knee, foot), s, z });
    }
  }
  box(torso, 0x80402c, 0, 1.392, -0.151, 1.22, 0.209, 1.174);
  // Cart Titan's harness and gun carriage. It pitches with each stride.
  const carriage = group(body, 0, 1.47, -0.18);
  const steel = 0x50505a,
    plate = 0x777880,
    edge = 0x242129;
  function barrel(z, r, length, color) {
    mesh(
      carriage,
      new T.CylinderGeometry(r, r, length, 16),
      color,
      0,
      0.654,
      z,
      1,
      1,
      1,
    ).rotation.x = pi / 2;
  }
  box(carriage, edge, 0, 0.092, 0, 1.414, 0.174, 1.28);
  box(carriage, plate, 0, 0.408, 0, 1.182, 0.606, 0.98);
  box(carriage, steel, 0, 0.771, 0.031, 0.892, 0.382, 1.122);
  for (const s of [-1, 1]) {
    box(carriage, steel, s * 0.629, 0.493, -0.06, 0.342, 0.688, 0.899);
    box(carriage, plate, s * 0.629, 0.871, -0.082, 0.388, 0.122, 0.918);
    box(carriage, edge, s * 0.629, 0.648, -0.516, 0.226, 0.101, 0.035);
    for (let k of [-1, 1]) {
      box(
        carriage,
        edge,
        s * 0.836,
        0.538,
        k * 0.292 - 0.07,
        0.043,
        0.688,
        0.048,
      );
      ball(
        carriage,
        0xb4b0a3,
        s * 0.629,
        0.294,
        k * 0.467 - 0.058,
        0.07,
        0.07,
        0.07,
      );
    }
    box(carriage, edge, s * 0.341, 0.44, -0.512, 0.071, 0.46, 0.066);
  }
  barrel(0.723, 0.236, 0.664, edge);
  barrel(1.672, 0.123, 1.648, steel);
  for (const z of [1.09, 1.21, 2.177, 2.42]) barrel(z, 0.154, 0.076, edge);
  barrel(2.513, 0.179, 0.172, plate);
  barrel(2.605, 0.125, 0.02, 0x14151b);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const z = -0.35 + j * 0.233;
      etchedArc(
        carriage,
        [
          [s * 0.13, 0.964, z],
          [s * 0.406, 0.994, z],
          [s * 0.764, 0.946, z],
          [s * 0.844, 0.687, z],
          [s * 0.838, 0.274, z - 0.051],
        ],
        0.027,
        0xffe1ab,
        0.014,
      );
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.32 + j * 0.119;
      etchedArc(
        carriage,
        [
          [s * 0.051, y, -0.523],
          [s * 0.326, y + 0.037, -0.549],
          [s * 0.69, y - 0.016, -0.513],
        ],
        0.022,
      );
    }
  }
  // Recessed rear hatch, leather tabs and rivets on the gun cradle.
  for (const side of [-1, 1]) {
    box(carriage, edge, 0.47 * side, 0.49, -0.573, 0.128, 0.77, 0.057);
    for (const y of [0.205, 0.762])
      ball(carriage, 0xe4bc77, 0.47 * side, y, -0.612, 0.079, 0.079, 0.042);
    box(torso, 0x613732, side * 0.57, 1.075, -0.718, 0.129, 0.587, 0.07);
    box(torso, 0xeeb662, side * 0.57, 1.094, -0.761, 0.163, 0.147, 0.041);
    box(torso, 0x55313a, side * 0.57, 1.094, -0.785, 0.098, 0.074, 0.018);
  }
  for (let i = 0; i < 4; i++)
    box(carriage, edge, 0, 0.344 + i * 0.103, -0.577, 0.53, 0.047, 0.055);
  bake(carriage);
  carriage.scale.setScalar(0.84);

  for (let i = 0; i < 4; i++) {
    let y = 1.201 - i * 0.148;
    const depth = 1.11 - 0.12 * ((i - 1.5) / 1.5) ** 2;
    ball(torso, 0xffecd5, 0, y, -depth, 0.13, 0.127, 0.148);
    for (let s of [-1, 1])
      etchedArc(
        torso,
        [
          [0, y, -depth],
          [s * 0.311, y + 0.004, -depth + 0.031],
          [s * 0.562, y - 0.077, -0.843],
          [s * 0.602, y - 0.142, -0.603],
        ],
        0.027,
      );
  }
  bake(torso);
  root.pose = (t, run, lift = 0, bank = 0) => {
    // Transverse gallop: trailing hind, leading hind, trailing fore, leading fore.
    // Shoulder and pelvis compress separately, the saddle lags the ribcage.
    const phase = 0.807 * t,
      drive = run ? 1 - lift : 0;
    const fore = sin(phase - 0.22) * drive,
      hind = sin(phase - 2.837) * drive;
    const pitch = (hind - fore) * 0.082;
    const rise = 0.056 * cos(2 * phase - 0.71) * drive + 0.127;
    body.position.y = rise;
    torso.position.y = 0.035 * fore;
    torso.rotation.set(pitch, 0.045 * sin(phase), 0.062 * cos(phase));
    torso.scale.z = 1 + 0.061 * sin(phase - 0.513) * drive;
    head.position.y = 1.419 - pitch + 0.047 * cos(phase - 0.716);
    head.position.z = 1.094 + 0.11 * sin(phase - 0.65) * drive;
    head.rotation.set(
      -0.227 + 0.049 * cos(phase - 0.66) + pitch * 0.26,
      -bank * 0.187 + 0.065 * fore,
      0.034 * hind,
    );
    carriage.position.y = 1.469 + 0.059 * cos(2 * phase - 1.73) * drive;
    carriage.rotation.set(
      -0.138 - 0.105 * sin(phase - 0.943) * drive,
      0.035 * hind,
      0.071 * cos(phase - 1.08),
    );
    for (const leg of legs) {
      const { s, z } = leg;
      const a = phase / (2 * pi) - (z > 0 ? 0.408 : 0) - (s > 0 ? 0.133 : 0);
      const u = a - Math.floor(a),
        swing = Math.max(0, (u - 0.292) / 0.708);
      const toe = sin(pi * swing);
      leg.hip.position.y = 0.86 - pitch * z * 0.61;
      leg.hip.position.z = z * (0.617 + 0.058 * fore);
      const reach = u < 0.292 ? 1 - (2 * u) / 0.292 : -cos(pi * swing);
      const forward = 0.494 * drive * reach + lift * z * 0.393;
      const height =
        leg.hip.position.y +
        rise -
        0.109 -
        0.433 * drive * toe ** 1.4 -
        lift * 0.37;
      const dip = Math.max(
        0,
        height - Math.sqrt((leg.upper + leg.lower) ** 2 - forward * forward),
      );
      leg.hip.position.y -= dip * 0.79;
      solveLeg(
        leg,
        forward,
        height - dip * 0.79,
        0.577 * toe * drive + 0.29 * lift,
        z > 0 ? -1 : 1,
      );
    }
  };
  shade(root, 2.1);
  vinyl(root);
  return root;
}

// The Founding Titan's alternating rib banks walk along an arched spine.
function makeFounder() {
  const root = group(),
    spine = group(root),
    ribs = Array.from({ length: 10 }, () => group(root)),
    arms = [],
    skull = group(root, 0, 1.49, 1.47);
  const bone = 0xffefcf,
    shadowBone = 0xbb8969,
    hair = 0x251c2c;
  function curve(p, c, r, points, segments = 12) {
    const axis = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    const shape = new T.TubeGeometry(axis, segments, r, 8, false);
    mesh(p, shape, c, 0, 0, 0, 1, 1, 1);
  }
  for (let j = 0; j < 14; j++) {
    const u = j / 13,
      z = 2.95 * u - 1.58,
      y = 2.17 + 0.87 * sin(pi * (u + 0.055)) - 0.31 * u;
    ball(spine, shadowBone, 0, y - 0.055, z, 0.296, 0.35, 0.387);
    for (const side of [-1, 1]) {
      ball(spine, shadowBone, side * 0.138, y + 0.087, z, 0.138, 0.162, 0.173);
      ball(
        spine,
        bone,
        side * 0.155,
        y + 0.121,
        z + 0.032,
        0.121,
        0.155,
        0.134,
      );
    }
    ball(spine, bone, 0, y + 0.031, z, 0.407, 0.27, 0.329);
    spike(spine, bone, 0, y + 0.207, z, 0.172, 0.466, 0.207).rotation.x = -0.32;
    for (const s of [-1, 1]) {
      const w = s * (1.19 + 0.26 * sin(pi * u) - 0.3 * u);
      if (j < 10) {
        const bank = ribs[(j + (s > 0 ? 5 : 0)) % 10];
        curve(bank, j % 2 ? 0xf8ddb9 : bone, 0.059, [
          [0, y, z],
          [w * 0.51, y - 0.124, z - 0.07],
          [w * 0.87, y - 0.511, z - 0.092],
          [w, 1.12, z - 0.061],
          [w * 0.95, 0.093, z + 0.084],
        ]);
        spike(
          bank,
          bone,
          w * 0.95,
          0.097,
          z + 0.084,
          0.116,
          0.194,
          0.116,
        ).rotation.z = pi;
      } else {
        curve(spine, bone, 0.05, [
          [0, y, z],
          [w * 0.49, y - 0.142, z],
          [w * 0.61, y - 0.496, z],
          [w * 0.34, y - 0.77, z],
        ]);
      }
    }
  }
  for (let s of [-1, 1]) {
    const arm = group(root, s * 0.57, 2.02, 1.021);
    arms.push(arm);
    ball(arm, bone, 0, 0, 0, 0.352, 0.422, 0.367);
    curve(arm, bone, 0.066, [
      [0, 0, 0],
      [s * 0.521, -0.207, -0.128],
      [s * 1.19, -0.327, -0.241],
    ]);
    curve(arm, shadowBone, 0.019, [
      [0, 0.057, 0],
      [s * 0.33, 0.067, -0.096],
      [s * 1.19, -0.327, -0.241],
    ]);
    ball(arm, bone, s * 1.19, -0.327, -0.241, 0.19, 0.207, 0.202);
    for (let k of [-1, 1])
      curve(arm, bone, 0.037, [
        [s * 1.19, -0.327, -0.241],
        [s * (1.172 + k * 0.05), -0.934, -0.006],
        [s * 1.062, -1.408, 0.253],
      ]);
    ball(arm, bone, s * 1.062, -1.452, 0.253, 0.206, 0.212, 0.137);
    for (let j = -2; j <= 2; j++)
      curve(
        arm,
        bone,
        0.023,
        [
          [s * 1.062 + j * 0.041, -1.482, 0.253],
          [s * 1.05 + j * 0.058, -1.674, 0.294],
          [s * 1.013 + j * 0.05, -1.718, 0.367],
        ],
        5,
      );
    bake(arm);
  }
  const face = group(skull);
  titanFace(face, "founder");
  face.scale.setScalar(0.733);
  const locks = group(skull);
  for (let j = -5; j <= 5; j++) {
    let a = j * 0.108;
    curve(locks, j % 2 ? hair : 0x372939, 0.078, [
      [a * 0.86, 0.34, -0.089],
      [a, 0.044, -0.287],
      [a, -0.645, -0.229],
      [a * 1.077, -1.267 + 0.078 * cos(j), -0.465],
    ]);
  }
  bake(locks);
  bake(spine);
  ribs.forEach(bake);
  root.pose = (t, run, lift = 0, bank = 0) => {
    const phase = t * 0.592,
      f = sin(phase);
    spine.position.y = 0.044 * f;
    spine.rotation.z = 0.031 * cos(phase);
    skull.rotation.set(
      0.081 + 0.117 * sin(phase - 0.523) + lift * 0.154,
      -bank * 0.209,
      0.077 * cos(phase * 0.746),
    );
    skull.position.y = 1.476 + 0.081 * sin(phase - 0.81);
    locks.rotation.x = 0.131 * sin(phase - 1.68) + 0.325 * lift;
    locks.rotation.z = 0.102 * cos(phase - 1.54);
    ribs.forEach((r, i) => {
      const a = phase + i * pi * 0.6;
      r.position.z = 0.143 * cos(a);
      r.position.y = 0.217 * Math.max(0, sin(a)) ** 2 + 0.083 * lift;
      r.rotation.z = 0.029 * sin(a) + 0.066 * bank;
    });
    arms.forEach((arm, i) => {
      arm.rotation.set(
        0.348 * sin(phase * 0.7 + i * pi - 0.43),
        0.061 * f,
        (i ? 1 : -1) * (0.111 * cos(phase - 0.83) + 0.4 * lift),
      );
      arm.position.y = 2.02 + 0.058 * sin(phase - 0.682);
    });
  };
  // A fine contour keeps the ivory ribs readable on sunlit stone.
  const rim = new T.MeshBasicMaterial({ color: 0x593136, side: T.BackSide });
  for (const section of [spine, ...ribs]) {
    const shell = section.children[0].geometry.clone();
    const { position, normal } = shell.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(
        i,
        position.getX(i) + 0.018 * normal.getX(i),
        position.getY(i) + 0.018 * normal.getY(i),
        position.getZ(i) + 0.018 * normal.getZ(i),
      );
    }
    section.add(new T.Mesh(shell, rim));
  }
  shade(root, 3.15);
  vinyl(root);
  return root;
}
