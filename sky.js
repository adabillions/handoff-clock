// The changing light is illustrative, keyed to the first city’s local hour.
function paintSky(hour) {
  const canvas = document.getElementById("sky"),
    ctx = canvas.getContext("2d"),
    rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1),
    w = rect.width,
    h = rect.height;
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  ctx.scale(dpr, dpr);
  let seed = 237;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const light = clamp(Math.min(hour - 3, 21 - hour) / 3),
    day = clamp(Math.min(hour - 7, 16 - hour) / 3);
  const blend = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
  const col = (a, b, c) => "rgb(" + blend(blend(a, b, light), c, day) + ")";
  const gradient = (x1, y1, x2, y2, colors) => {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach(([k, c]) => g.addColorStop(k, c));
    return g;
  };
  const box = (x, y, W, H, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, W, H);
  };
  const circle = (x, y, r, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const top = col([10, 9, 35], [29, 24, 71], [15, 48, 98]),
    middle = col([34, 29, 90], [102, 76, 153], [65, 118, 182]),
    low = col([128, 123, 185], [255, 157, 134], [255, 196, 171]);
  box(
    0,
    0,
    w,
    h,
    gradient(0, 0, 0, h, [
      [0, top],
      [0.49, middle],
      [0.715, low],
      [0.79, col([185, 193, 246], [255, 210, 145], [255, 238, 216])],
      [1, "#15142d"],
    ]),
  );
  const x = w * (0.52 + 0.205 * Math.sin(((hour - 12) * Math.PI) / 12)),
    y = h * (0.714 - 0.016 * day),
    r = Math.min(h * 0.093, w * 0.073),
    lake = 0.816 * h;
  const radial = ctx.createRadialGradient(x, y + 35, 0, x, y + 35, w * 0.55);
  radial.addColorStop(0, light > 0.45 ? "#ffaa7080" : "#6f87ff66");
  radial.addColorStop(1, "#9672ff00");
  box(0, 0, w, h, radial);
  for (let j = 0; j < w * 0.25; j++) {
    const X = rand() * w,
      Y = rand() * h * 0.64,
      R = 0.2 + rand() ** 5 * 1.12;
    ctx.globalAlpha = (0.22 + rand() * 0.66) * (1 - day * 0.85);
    circle(X, Y, R, "#fff");
    if (j % 33 === 0) {
      box(X - 0.4, Y - 4, 0.8, 8, "#fff");
      box(X - 3, Y - 0.4, 6, 0.8, "#fff");
    }
  }
  ctx.globalAlpha = 1;
  const sun = light > 0.45;
  for (let j = 0; j < 80; j++) {
    let X = rand() * w,
      Y = h * (0.55 + rand() * 0.18),
      W = w * (0.025 + rand() * 0.16);
    ctx.fillStyle = gradient(X - W, Y, X + W, Y, [
      [0, "#ffffff00"],
      [0.5, sun ? "#ffc0b421" : "#b0bcff11"],
      [1, "#ffffff00"],
    ]);
    ctx.beginPath();
    ctx.ellipse(X, Y, W, rand() ** 2 * h * 0.008, -0.018, 0, Math.PI * 2);
    ctx.fill();
  }
  let g = ctx.createRadialGradient(x, y, 0.3 * r, x, y, r * 5);
  g.addColorStop(0, sun ? "#ffefba" : "#e7eeff");
  g.addColorStop(0.38, sun ? "#ffac556b" : "#b09eff65");
  g.addColorStop(1, sun ? "#f6905a00" : "#adb9ff00");
  box(x - r * 5, y - r * 5, 10 * r, 10 * r, g);
  circle(x, y, r, sun ? "#fff5b2" : "#eeefff");
  if (!sun) {
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2,
        R = rand() * r * 0.82;
      circle(x + Math.cos(a) * R, y + Math.sin(a) * R, r * rand() * 0.16, "#6573ac18");
    }
  }
  const pine = (X, Y, size, c) => {
    ctx.fillStyle = c;
    box(X - size * 0.022, Y - size * 0.95, size * 0.044, size, c);
    for (let j = 0; j < 6; j++) {
      const s = size * (0.055 + 0.018 * j),
        b = Y - size * (0.98 - j * 0.121);
      ctx.beginPath();
      ctx.moveTo(X, b - size * 0.06);
      ctx.lineTo(X - s, b + size * 0.29);
      ctx.lineTo(X, b + size * 0.24);
      ctx.lineTo(X + s, b + size * 0.3);
      ctx.fill();
    }
  };
  const ridge = (pts, color, trees = 0) => {
    const array = [],
      seg = w / (pts.length - 1),
      a = rand() * 23;
    for (let i = 0; i <= w + 2; i += 1.25) {
      const j = Math.min(pts.length - 2, Math.floor(i / seg)),
        t = i / seg - j;
      const v = pts[j] * (1 - t) + pts[j + 1] * t;
      const Y = h * v + Math.sin(i * 0.058 + a) * h * 0.006 + Math.sin(i * 0.18 + a) * h * 0.002 + rand() * 2;
      array.push([i, Y]);
    }
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [X, Y] of array) ctx.lineTo(X, Y);
    ctx.lineTo(w, h);
    ctx.fillStyle = color;
    ctx.fill();
    if (trees)
      for (const [X, Y] of array)
        if (rand() > 0.26)
          pine(X, Y + 2, trees * (rand() ** 3 + 0.24) * Math.max(0.25, Math.abs(X / w - 0.52) * 2), color);
  };
  box(
    0,
    0.2 * h,
    w,
    0.53 * h,
    gradient(0, 0.2 * h, 0, 0.73 * h, [
      [0, "#16082f00"],
      [0.74, "#1a0d4042"],
      [1, "#16082f00"],
    ]),
  );
  const mountain = col([78, 78, 153], [198, 116, 141], [131, 131, 187]);
  ridge(
    [
      0.6, 0.66, 0.57, 0.67, 0.62, 0.71, 0.69, 0.75, 0.71, 0.76, 0.735, 0.78, 0.73, 0.72, 0.67, 0.61, 0.65,
      0.54, 0.56,
    ],
    mountain,
  );
  ridge(
    [
      0.66, 0.58, 0.65, 0.705, 0.65, 0.716, 0.76, 0.73, 0.8, 0.773, 0.8, 0.78, 0.735, 0.7, 0.75, 0.645, 0.63,
      0.55,
    ],
    col([55, 52, 119], [139, 81, 138], [85, 101, 168]),
  );
  ridge(
    [0.66, 0.68, 0.748, 0.706, 0.764, 0.793, 0.8, 0.82, 0.86, 0.837, 0.8, 0.79, 0.73, 0.764, 0.69, 0.66],
    col([45, 39, 102], [93, 62, 126], [56, 69, 139]),
    6,
  );
  box(
    0,
    lake,
    w,
    h - lake,
    gradient(0, lake, 0, h, [
      [0, col([96, 101, 181], [215, 132, 161], [122, 151, 212])],
      [0.58, "#554780"],
      [1, "#17142e"],
    ]),
  );
  const reflection = gradient(0, lake, w, lake, [
    [0, "#20184740"],
    [x / w - 0.16, "#ffbd9b00"],
    [x / w, sun ? "#ffdd97cc" : "#d9e2ffbf"],
    [x / w + 0.16, "#ffbd9b00"],
    [1, "#22194440"],
  ]);
  box(0, lake, w, h - lake, reflection);
  for (let j = 0; j < w * 1.2; j++) {
    const t = rand(),
      X = rand() * w;
    box(X, lake + t * (h - lake), rand() * (3 + 35 * t), rand() * 1.2, j % 2 ? "#ffccda40" : "#45286933");
    if (j % 10 === 0)
      box(
        x + (rand() - 0.5) * r * (1 + 3 * t) - 8,
        lake + t * h * 0.16,
        rand() * r * 0.7,
        rand() * 1.7,
        sun ? "#fff8c886" : "#ffffff77",
      );
  }
  ridge(
    [0.64, 0.74, 0.744, 0.806, 0.817, 0.859, 0.958, 1, 1.05, 0.911, 0.855, 0.847, 0.809, 0.733, 0.72, 0.65],
    "#36285c",
    19,
  );
  ridge(
    [0.742, 0.746, 0.821, 0.843, 0.893, 0.897, 1.01, 1.06, 1.08, 0.92, 0.911, 0.85, 0.764, 0.72],
    "#231c44",
    32,
  );
  ridge(
    [0.752, 0.86, 0.883, 0.925, 0.95, 0.97, 1.04, 1.04, 1.04, 0.98, 0.931, 0.899, 0.83, 0.75],
    "#141329",
    Math.min(78, w * 0.076),
  );
  box(
    0,
    h * 0.89,
    w,
    h * 0.11,
    gradient(0, h * 0.89, 0, h, [
      [0, "#14132900"],
      [1, "#141329"],
    ]),
  );
  // Three birds above the pass
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = "#3e284b";
  for (let j = 0; j < 3; j++) {
    const X = w * 0.35 + j * 19,
      Y = h * 0.64 + Math.sin(j * 2.3) * 8,
      S = 5 + j;
    ctx.beginPath();
    ctx.moveTo(X - S, Y - 2);
    ctx.quadraticCurveTo(X - 2, Y - 2, X, Y + 2);
    ctx.quadraticCurveTo(X + 2, Y - 3, X + S, Y - 4);
    ctx.stroke();
  }
}
