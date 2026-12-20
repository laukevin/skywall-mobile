// The eye shapes are authored in ink. Cutting an aperture in the colour
// texture lets the same cornea shader fit a squint, a round eye or a sliver.
function cutEye(c, shape, rim, width) {
  const p = new Path2D(shape);
  c.save();
  c.fillStyle = "#fff8eb";
  c.fill(p);
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "rgba(0,0,0,.68)";
  c.fill(p);
  c.restore();
  c.strokeStyle = rim;
  c.lineWidth = width;
  c.stroke(p);
}
function enamelFace(canvas, type) {
  // Atlas dimensions, iris position and radii, pigment, reflected lower rim.
  const [w, h, x, y, rx, ry, color, bounce, pupil] = {
    attack: [516 * pi, 800, 113, 14, 44, 44, 0x0dbe83, 0x86ffb0, 0.51],
    armored: [516 * pi, 800, 113, 14, 36, 29, 0xd79b32, 0xffe7a3, 0.48],
    colossal: [516 * pi, 800, 118, 13, 43, 45, 0x627294, 0xc0eafa, 0.57],
    founder: [516 * pi, 800, 113, 18, 29, 34, 0xe36818, 0xffbe23, 0.36],
    grinner: [1280, 640, 66, -4, 19, 20, 0x774427, 0xffbd65, 0.635],
    cart: [540 * pi, 1024, 122, -53, 42, 39, 0x8d4935, 0xff9a35, 0.58],
    beast: [540 * pi, 1024, 117, 24, 54, 52, 0xc36b1a, 0xffc735, 0.51],
  }[type];
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.71 });
  mat.onBeforeCompile = (shader) => {
    trackSkylight(shader);
    Object.assign(shader.uniforms, {
      socket: { value: new T.Vector4(x / w, y / h, rx / w, ry / h) },
      tint: { value: new T.Color(color) },
      sparkle: { value: new T.Color(bounce) },
      pupilSize: { value: pupil },
    });
    shader.fragmentShader =
      polishedIris +
      `
      uniform vec4 socket;
      uniform vec3 tint,sparkle;
      uniform float pupilSize;
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec2 face=vec2(vMapUv.x-.5,.5-vMapUv.y);
      vec2 q=(vec2(abs(face.x),face.y)-socket.xy)/socket.zw;
      q.x*=sign(face.x);
      vec2 pixel=fwidth(q);
      float edgeAA=clamp(max(pixel.x,pixel.y)*.48,.015,.27);
      float opening=1.-smoothstep(.35,.96,diffuseColor.a);
      vec3 V=normalize(vViewPosition);
      float key=dot(normal,normalize(vec3(-.6,.53,.7)));
      vec3 halfTone=mix(vec3(.57,.37,.41),vec3(1.1,1.02,.98),smoothstep(-.23,.21,key));
      vec3 paint=diffuseColor.rgb;
      outgoingLight=mix(outgoingLight,paint*halfTone,.56);
      float rim=pow(1.-clamp(dot(V,normal),0.,1.),2.7);
      outgoingLight+=vec3(.13,.21,.33)*rim*sqrt(paint.r);
      float spec=max(0.,dot(normal,normalize(vec3(-.33,.45,1.))));
      outgoingLight+=vec3(.18,.112,.075)*paint*pow(spec,23.);
      if(opening>0.){
        vec3 lens=glassEye(q,tint,sparkle,pupilSize,edgeAA,smoothstep(-.83,.16,q.y));
        outgoingLight=mix(outgoingLight,lens,opening);
      }
      #include <opaque_fragment>
      gl_FragColor.a=.25;
    `,
      );
  };
  return mat;
}

// Warm ink on a continuous muzzle. The UVs follow the turn around the
// temples, with the seam hidden at the nape, clear of both eye apertures.
const muzzlePaint = new Map();
function paintMuzzle(kind) {
  if (muzzlePaint.has(kind)) return muzzlePaint.get(kind);
  const ape = kind === "beast",
    canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.translate(768, 512);
  c.scale(768 / (270 * pi), 1);
  c.lineJoin = "round";
  c.lineCap = "round";
  function mark(d, fill, line, w = 3) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function band(a, b, ...colors) {
    const ramp = c.createLinearGradient(0, a, 0, b);
    colors.forEach((v, i) => ramp.addColorStop(i / (colors.length - 1), v));
    return ramp;
  }
  function soft(x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const r = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, color);
    r.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = r;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const ink = "#26151f",
    ridge = "#994f3d",
    fur = "#46262a";
  c.fillStyle = ape
    ? band(-260, 330, "#884a34", "#ecaa63", "#ffcb87", "#9e4832")
    : band(-291, 453, "#99573f", "#ffdcac", "#ffe7bb", "#efaf86", "#9b5239");
  c.fillRect(-850, -512, 1700, 1024);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    if (ape) {
      mark(
        "M-1 -176Q66 -211 122 -161L166 -177L229 -112L272 -8L242 106L206 69L233 168L187 114L164 186L193 144L137 234L106 220L72 275L58 254L-1 315V512H862V-523H-1Z",
        fur,
      );
      for (let j = 0; j < 15; j++) {
        const x = 109 + j * 12;
        mark(
          `M${x} ${-164 + 3 * j}q50 31 46 105l-11 -39l-12 7Z`,
          j % 2 ? "#6e3830" : "#361d24",
        );
      }
      soft(128, 33, 172, 142, "#7c3827cd");
      mark(
        "M22 3 Q53 -56 179 -69L231 -94L201 -51L236 -58Q235 53 173 91Q83 115 35 62Z",
        band(-66, 102, "#2c1920", "#4d2a2b", "#ae6135"),
        ink,
        4,
      );
      mark("M36 53Q91 122 182 63 Q136 117 68 96L102 90Z", "#71332c");
      mark("M23 6 Q82 -12 205 -37L218 -57Q107 -38 44 -19L28 -48Z", "#29151c");
      mark(
        "M29 -15Q117 -82 215 -90L188 -57L226 -73L185 -32L66 -11L27 11Z",
        fur,
        ink,
        6,
      );
      mark("M76 -36Q118 -69 191 -74L139 -51L184 -57L111 -34Z", "#8a503b");
      cutEye(c, "M41 7Q102 2 194 -26 Q188 67 122 74 Q57 82 41 7Z", ink, 6);
      mark(
        "M38 14Q47 64 102 86 M184 45L219 28 M56 -48L31 -93 M13 -34L6 -72",
        null,
        ridge,
        4,
      );
      soft(57, 157, 121, 81, "#ffe59eb2");
      mark("M153 109 Q205 161 155 206 Q194 149 153 109", ridge);
      for (let j = 0; j < 3; j++)
        soft(71 + 24 * j, 138 + 15 * (j % 2), 5, 5, "#683227ed");
      for (let j = 0; j < 14; j++) {
        const x = j * 16;
        mark(
          `M${x} ${215 - 0.0009 * x * x}l11 31 22 -39 -13 75Z`,
          j % 2 ? "#6c3832" : "#42212a",
        );
      }
    } else {
      mark(
        "M-2 -256Q112 -311 239 -167L305 -31L367 -97L441 47L862 98V-525H-2Z",
        "#231720",
      );
      soft(117, -48, 128, 74, "#884332bf");
      soft(175, 107, 115, 100, "#f5875355");
      mark(
        "M37 -47Q77 -87 181 -84L230 -97Q203 -14 117 -10Q54 -15 37 -47Z",
        "#a65b44",
      );
      mark(
        "M21 -73Q39 -153 116 -166L72 -130L153 -168L53 -100L228 -136Q99 -107 21 -73",
        "#bd6d4766",
      );
      mark(
        "M26 -67 Q53 -82 151 -117Q208 -133 241 -106Q187 -120 119 -81Q66 -54 26 -67",
        ink,
      );
      mark("M38 -41Q99 -4 184 -27Q132 3 81 -11L102 0Z", "#98563f");
      mark(
        "M42 -21Q87 4 155 -6 M51 -10L72 7 M28 -65 L17 -95 M65 -112L41 -103",
        null,
        ridge,
        3.5,
      );
      for (let j = 0; j < 5; j++)
        mark(
          `M${147 + 12 * j} ${-81 + j * 1.1}l${13 + j * 2} ${-16 + j} -9 20Z`,
          ink,
        );
      cutEye(
        c,
        "M41 -47Q114 -106 205 -67 Q161 -8 91 -22 Q56 -28 41 -47Z",
        ink,
        5,
      );
      // Cleft and paired planes down the length of the Cart's muzzle.
      mark("M2 99 Q29 173 15 234 L1 257Z", "#9f534547");
      soft(35, 173, 24, 98, "#fff2cbe3");
      mark("M26 16L56 25L91 74L58 59Z", "#ae674452");
      mark("M-2 111 L-1 232L9 247", null, "#a568443b", 4);
      mark("M156 238Q219 206 249 139Q243 205 203 245Z", "#a3604857");
      mark(
        "M204 212Q272 159 234 100M216 225Q240 212 249 191",
        null,
        "#95544195",
        3.8,
      );
      mark("M46 364Q98 346 201 267Q124 387 46 364", "#8b3e33");
    }
    c.restore();
  }
  const ny = ape ? 103 : 74;
  c.save();
  c.translate(0, ny);
  c.scale(ape ? 1.11 : 1, 1);
  soft(0, 13, 77, 62, "#72322997");
  mark(
    "M-51 -5Q-29 -25 0 -33 Q29 -25 51 -5L38 12Q21 33 0 33Q-21 33 -38 12Z",
    band(-33, 32, "#98573a", "#54281f", "#773c2c"),
    "#693329",
    3,
  );
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    mark("M9 16Q7 -19 20 -17 Q41 -7 27 4L13 15Z", ink);
    mark("M8 -26Q32 -22 43 -6L21 -18Z", "#ffc39094");
    c.restore();
  }
  soft(-9, -23, 17, 6, "#fff0c1e4");
  c.restore();

  c.save();
  c.translate(0, ape ? 187 : 302);
  if (ape) c.scale(0.73, 0.76);
  mark(
    "M-239 -53Q-159 -8 -64 -32Q0 -22 59 -32Q137 -17 239 -53Q155 68 0 63Q-161 64 -239 -53Z",
    band(-51, 71, "#632622", "#220f19", "#874233"),
    ink,
    4,
  );
  for (let i = -8; i <= 8; i++) {
    let x = i * 25.5;
    const t = i / 9;
    c.save();
    c.translate(x, 15 - 45 * t * t);
    c.rotate(-0.32 * t);
    for (let sign of [-1, 1]) {
      c.save();
      c.scale(0.99, sign * (1 - 0.61 * t * t));
      const len = ape && Math.abs(i) === 5 && sign === -1 ? 59 : 35;
      mark(
        `M-11 2Q-2 -1 11 2L12 ${len - 11} Q4 ${len + 10} -11 ${len - 3}Z`,
        band(0, len, "#fffbe4", "#ffe7be", "#c58d6d"),
        "#734339",
        2,
      );
      c.restore();
    }
    c.restore();
  }
  mark("M-105 60Q0 77 104 60Q-5 86 -105 60", "#ffe7b79c");
  c.restore();
  const material = enamelFace(canvas, kind);
  muzzlePaint.set(kind, material);
  return material;
}
