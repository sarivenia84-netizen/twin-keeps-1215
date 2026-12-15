export const DIFFS_PER_NIGHT = 7;

export function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) | 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIFF_DEFS = Object.freeze([
  Object.freeze({
    id: "blue-window",
    label: "the last house's upper-right window",
    x: 692,
    y: 175,
    r: 31,
    prop: "windowColor",
    a: "#ffca6b",
    b: "#9fe3ff",
  }),
  Object.freeze({
    id: "moon-colour",
    label: "the moon's colour",
    x: 620,
    y: 78,
    r: 44,
    prop: "moonColor",
    a: "#f2d98c",
    b: "#dfe8ff",
  }),
  Object.freeze({
    id: "missing-flag",
    label: "the boat's flag",
    x: 188,
    y: 425,
    r: 31,
    prop: "flag",
    a: true,
    b: false,
  }),
  Object.freeze({
    id: "missing-cat",
    label: "the dock cat",
    x: 362,
    y: 494,
    r: 45,
    prop: "cat",
    a: true,
    b: false,
  }),
  Object.freeze({
    id: "dark-lamp",
    label: "the street lamp",
    x: 472,
    y: 268,
    r: 35,
    prop: "lampLit",
    a: true,
    b: false,
  }),
  Object.freeze({
    id: "green-door",
    label: "the second house's door",
    x: 291,
    y: 328,
    r: 37,
    prop: "doorColor",
    a: "#b5443a",
    b: "#3f7a4e",
  }),
  Object.freeze({
    id: "new-star",
    label: "the new star",
    x: 130,
    y: 120,
    r: 24,
    prop: "extraStar",
    a: false,
    b: true,
  }),
]);

function freshKeptValues() {
  return Object.fromEntries(DIFF_DEFS.map((difference) => [difference.prop, difference.a]));
}

export const NIGHTS = Object.freeze([
  Object.freeze({
    name: "Stillwater",
    seed: 20261215,
    oil: 3,
    kept: freshKeptValues(),
    palette: Object.freeze({ waterTop: "#292543", waterBottom: "#121a31", glint: "126, 200, 201" }),
  }),
  Object.freeze({
    name: "Violet Tide",
    seed: 777001,
    oil: 3,
    kept: freshKeptValues(),
    palette: Object.freeze({ waterTop: "#302442", waterBottom: "#18182f", glint: "178, 155, 211" }),
  }),
  Object.freeze({
    name: "Last Lantern",
    seed: 991133,
    oil: 2,
    kept: freshKeptValues(),
    palette: Object.freeze({ waterTop: "#203040", waterBottom: "#101c2d", glint: "112, 183, 190" }),
  }),
]);

export function variantOf(base, flip) {
  const night = typeof base === "number" ? NIGHTS[base] : base;
  if (!night) throw new Error("Unknown night");

  const variant = { ...(night.kept || night), palette: night.palette };
  if (flip) {
    for (const difference of DIFF_DEFS) variant[difference.prop] = difference.b;
  }
  return variant;
}

const HOUSES = [
  [40, 150, 210, "#6e5a8e", "#4a3a68"],
  [206, 170, 250, "#8e6e5a", "#684a3a"],
  [392, 140, 190, "#5a7d8e", "#3a5a68"],
  [548, 180, 240, "#7d8e5a", "#54683a"],
];

function rgba(hex, alpha) {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

function ellipse(ctx, x, y, radiusX, radiusY, colour) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

function paintStars(ctx, random, extraStar) {
  for (let index = 0; index < 60; index += 1) {
    const x = 10 + random() * 740;
    const y = 12 + random() * 306;
    const radius = 0.55 + random() * 1.35;
    const alpha = 0.28 + random() * 0.62;
    ctx.fillStyle = `rgba(244, 234, 216, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (index % 11 === 0) {
      ctx.strokeStyle = `rgba(244, 234, 216, ${alpha * 0.45})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
  }

  if (extraStar) {
    const glow = ctx.createRadialGradient(130, 120, 0, 130, 120, 25);
    glow.addColorStop(0, "rgba(244, 234, 216, 0.65)");
    glow.addColorStop(0.25, "rgba(232, 161, 61, 0.2)");
    glow.addColorStop(1, "rgba(232, 161, 61, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(104, 94, 52, 52);
    ctx.strokeStyle = "#f4ead8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(121, 120);
    ctx.lineTo(139, 120);
    ctx.moveTo(130, 111);
    ctx.lineTo(130, 129);
    ctx.stroke();
    ellipse(ctx, 130, 120, 3.1, 3.1, "#fff7df");
  }
}

function paintMoon(ctx, colour) {
  const halo = ctx.createRadialGradient(620, 78, 30, 620, 78, 104);
  halo.addColorStop(0, rgba(colour, 0.24));
  halo.addColorStop(0.45, rgba(colour, 0.08));
  halo.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(512, -30, 216, 216);

  ctx.save();
  ctx.shadowColor = rgba(colour, 0.45);
  ctx.shadowBlur = 22;
  ellipse(ctx, 620, 78, 38, 38, colour);
  ctx.restore();

  ellipse(ctx, 607, 65, 8, 6, "rgba(77, 67, 106, 0.2)");
  ellipse(ctx, 632, 91, 10, 8, "rgba(77, 67, 106, 0.17)");
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(620, 78, 36, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
}

function paintHills(ctx) {
  ctx.fillStyle = "#241d3e";
  ctx.beginPath();
  ctx.moveTo(0, 346);
  ctx.lineTo(0, 308);
  ctx.quadraticCurveTo(78, 261, 158, 319);
  ctx.quadraticCurveTo(237, 267, 326, 325);
  ctx.quadraticCurveTo(410, 250, 514, 321);
  ctx.quadraticCurveTo(636, 255, 760, 315);
  ctx.lineTo(760, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();
}

function paintWater(ctx, random, palette, lampLit) {
  const water = ctx.createLinearGradient(0, 380, 0, 560);
  water.addColorStop(0, palette.waterTop);
  water.addColorStop(1, palette.waterBottom);
  ctx.fillStyle = water;
  ctx.fillRect(0, 380, 760, 180);

  for (let index = 0; index < 48; index += 1) {
    const x = random() * 760;
    const y = 388 + random() * 164;
    const length = 12 + random() * 66;
    const alpha = 0.035 + random() * 0.13;
    ctx.strokeStyle = `rgba(${palette.glint}, ${alpha})`;
    ctx.lineWidth = 0.8 + random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + length * 0.25, y - 2, x + length * 0.65, y + 2, x + length, y);
    ctx.stroke();
  }

  for (let index = 0; index < 14; index += 1) {
    const y = 390 + index * 11;
    const width = Math.max(10, 64 - index * 2.7);
    const drift = Math.sin(index * 2.17) * 13;
    ctx.strokeStyle = `rgba(242, 217, 140, ${0.19 - index * 0.009})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(620 + drift - width / 2, y);
    ctx.quadraticCurveTo(620 + drift, y + 2, 620 + drift + width / 2, y);
    ctx.stroke();
  }

  if (lampLit) {
    for (let index = 0; index < 11; index += 1) {
      const y = 388 + index * 12;
      const width = 15 + index * 3.3;
      const drift = Math.cos(index * 1.7) * 7;
      ctx.strokeStyle = `rgba(232, 161, 61, ${0.2 - index * 0.012})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(472 + drift - width / 2, y);
      ctx.lineTo(472 + drift + width / 2, y);
      ctx.stroke();
    }
  }
}

function paintDock(ctx) {
  ctx.fillStyle = "#4c4066";
  ctx.fillRect(0, 356, 760, 26);
  ctx.fillStyle = "rgba(244, 234, 216, 0.13)";
  ctx.fillRect(0, 356, 760, 2);
  ctx.fillStyle = "rgba(20, 16, 35, 0.38)";
  ctx.fillRect(0, 379, 760, 3);
  ctx.strokeStyle = "rgba(26, 22, 38, 0.55)";
  ctx.lineWidth = 2;
  for (let x = 24; x < 760; x += 76) {
    ctx.beginPath();
    ctx.moveTo(x, 357);
    ctx.lineTo(x - 5, 381);
    ctx.stroke();
  }
}

function paintWindow(ctx, x, y, lit, colour) {
  ctx.save();
  if (lit) {
    ctx.shadowColor = rgba(colour, 0.7);
    ctx.shadowBlur = 15;
  }
  ctx.fillStyle = lit ? colour : "#2a2440";
  ctx.fillRect(x, y, 28, 38);
  ctx.restore();

  ctx.strokeStyle = "#392e48";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, 28, 38);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 1);
  ctx.lineTo(x + 14, y + 37);
  ctx.moveTo(x + 1, y + 19);
  ctx.lineTo(x + 27, y + 19);
  ctx.stroke();
  ctx.fillStyle = "rgba(25, 20, 38, 0.6)";
  ctx.fillRect(x - 3, y + 38, 34, 4);
}

function paintHouse(ctx, house, houseIndex, variant, seed) {
  const [x, width, height, body, roof] = house;
  const top = 356 - height;
  const center = x + width / 2;
  const chimneyX = x + width * 0.73 - 10;

  ctx.fillStyle = "rgba(203, 193, 216, 0.1)";
  for (let puff = 0; puff < 3; puff += 1) {
    const drift = (houseIndex % 2 === 0 ? 1 : -1) * puff * 6;
    ctx.beginPath();
    ctx.arc(chimneyX + 10 + drift, top - 51 - puff * 15, 8 + puff * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = roof;
  ctx.fillRect(chimneyX, top - 42, 20, 54);
  ctx.fillStyle = "rgba(244, 234, 216, 0.12)";
  ctx.fillRect(chimneyX - 2, top - 44, 24, 4);

  ctx.fillStyle = body;
  ctx.fillRect(x, top, width, height);
  const wallShade = ctx.createLinearGradient(x, 0, x + width, 0);
  wallShade.addColorStop(0, "rgba(20, 15, 34, 0.17)");
  wallShade.addColorStop(0.5, "rgba(255, 255, 255, 0.025)");
  wallShade.addColorStop(1, "rgba(20, 15, 34, 0.2)");
  ctx.fillStyle = wallShade;
  ctx.fillRect(x, top, width, height);

  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 10, top + 5);
  ctx.lineTo(center, top - 58);
  ctx.lineTo(x + width + 10, top + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 234, 216, 0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, top + 3);
  ctx.lineTo(center, top - 55);
  ctx.lineTo(x + width + 8, top + 3);
  ctx.stroke();

  const columnStep = (width - 72) / 2;
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const windowX = x + 22 + column * columnStep;
      const windowY = top + 40 + row * 56;
      const target = houseIndex === 3 && row === 0 && column === 2;
      const lit = target || ((seed + houseIndex * 11 + row * 5 + column * 3) % 7) > 2;
      paintWindow(ctx, windowX, windowY, lit, target ? variant.windowColor : "#ffca6b");
    }
  }

  const doorX = center - 19;
  ctx.fillStyle = houseIndex === 1 ? variant.doorColor : "#3a3049";
  ctx.fillRect(doorX, 300, 38, 56);
  ctx.strokeStyle = "rgba(28, 21, 37, 0.65)";
  ctx.lineWidth = 3;
  ctx.strokeRect(doorX, 300, 38, 56);
  ctx.strokeStyle = "rgba(244, 234, 216, 0.1)";
  ctx.lineWidth = 1;
  ctx.strokeRect(doorX + 6, 307, 26, 42);
  ellipse(ctx, center + 10, 329, 2.5, 2.5, "#e8a13d");
  ctx.fillStyle = "#332a43";
  ctx.fillRect(doorX - 5, 354, 48, 4);
}

function paintLamp(ctx, lit) {
  if (lit) {
    const glow = ctx.createRadialGradient(472, 268, 2, 472, 268, 76);
    glow.addColorStop(0, "rgba(255, 202, 107, 0.5)");
    glow.addColorStop(0.25, "rgba(232, 161, 61, 0.18)");
    glow.addColorStop(1, "rgba(232, 161, 61, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(394, 190, 156, 156);
  }

  ctx.strokeStyle = "#292237";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(452, 356);
  ctx.lineTo(452, 279);
  ctx.quadraticCurveTo(451, 248, 472, 249);
  ctx.quadraticCurveTo(481, 250, 472, 257);
  ctx.stroke();
  ctx.lineCap = "butt";

  ctx.fillStyle = "#292237";
  ctx.beginPath();
  ctx.moveTo(460, 258);
  ctx.lineTo(484, 258);
  ctx.lineTo(479, 282);
  ctx.lineTo(465, 282);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit ? "#ffca6b" : "#2a2440";
  ctx.beginPath();
  ctx.moveTo(465, 262);
  ctx.lineTo(479, 262);
  ctx.lineTo(476, 277);
  ctx.lineTo(468, 277);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#292237";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(457, 257);
  ctx.lineTo(487, 257);
  ctx.moveTo(472, 258);
  ctx.lineTo(472, 281);
  ctx.stroke();
  ellipse(ctx, 472, 284, 4, 3, "#292237");
  ctx.fillStyle = "#292237";
  ctx.fillRect(443, 352, 18, 5);
}

function paintBoat(ctx, flag) {
  ctx.strokeStyle = "rgba(126, 200, 201, 0.13)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(113, 510);
  ctx.quadraticCurveTo(167, 516, 230, 508);
  ctx.stroke();

  ctx.strokeStyle = "#2b2338";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(170, 411);
  ctx.lineTo(170, 478);
  ctx.stroke();

  ctx.fillStyle = "rgba(244, 234, 216, 0.68)";
  ctx.beginPath();
  ctx.moveTo(165, 429);
  ctx.lineTo(165, 468);
  ctx.lineTo(129, 468);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(59, 46, 66, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  if (flag) {
    ctx.save();
    ctx.shadowColor = "rgba(232, 161, 61, 0.45)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#e8a13d";
    ctx.beginPath();
    ctx.moveTo(173, 413);
    ctx.lineTo(209, 425);
    ctx.lineTo(173, 438);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "#382c45";
  ctx.beginPath();
  ctx.moveTo(100, 473);
  ctx.lineTo(240, 473);
  ctx.lineTo(221, 496);
  ctx.quadraticCurveTo(170, 509, 119, 496);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8e6e5a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(100, 473);
  ctx.lineTo(240, 473);
  ctx.stroke();
  ctx.strokeStyle = "rgba(244, 234, 216, 0.13)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(126, 488);
  ctx.quadraticCurveTo(172, 497, 215, 487);
  ctx.stroke();
}

function paintCat(ctx) {
  ctx.fillStyle = "#4c4066";
  ctx.fillRect(310, 511, 116, 14);
  ctx.fillStyle = "rgba(244, 234, 216, 0.12)";
  ctx.fillRect(310, 511, 116, 2);
  ctx.strokeStyle = "rgba(25, 20, 38, 0.5)";
  ctx.lineWidth = 2;
  for (let x = 334; x < 426; x += 29) {
    ctx.beginPath();
    ctx.moveTo(x, 512);
    ctx.lineTo(x - 3, 524);
    ctx.stroke();
  }

  ctx.strokeStyle = "#211b31";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(339, 501);
  ctx.bezierCurveTo(313, 499, 312, 472, 331, 475);
  ctx.stroke();
  ctx.lineCap = "butt";

  ellipse(ctx, 356, 501, 25, 14, "#211b31");
  ellipse(ctx, 377, 486, 14, 13, "#211b31");
  ctx.fillStyle = "#211b31";
  ctx.beginPath();
  ctx.moveTo(366, 478);
  ctx.lineTo(368, 464);
  ctx.lineTo(377, 475);
  ctx.moveTo(379, 474);
  ctx.lineTo(389, 465);
  ctx.lineTo(389, 481);
  ctx.fill();
  ellipse(ctx, 382, 484, 3.2, 2.4, "#7ec8c9");
  ellipse(ctx, 383, 484, 0.8, 1.8, "#16252d");
}

export function paint(ctx, v, seed) {
  const random = mulberry32(seed);
  const palette = v.palette || NIGHTS[0].palette;

  ctx.save();
  ctx.clearRect(0, 0, 760, 560);

  const sky = ctx.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, "#141230");
  sky.addColorStop(1, "#3c2f5e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 760, 380);

  paintStars(ctx, random, v.extraStar);
  paintMoon(ctx, v.moonColor);
  paintHills(ctx);
  paintWater(ctx, random, palette, v.lampLit);
  paintDock(ctx);

  HOUSES.forEach((house, index) => paintHouse(ctx, house, index, v, seed));
  paintLamp(ctx, v.lampLit);
  paintBoat(ctx, v.flag);
  if (v.cat) paintCat(ctx);
  else {
    ctx.fillStyle = "#4c4066";
    ctx.fillRect(310, 511, 116, 14);
    ctx.fillStyle = "rgba(244, 234, 216, 0.12)";
    ctx.fillRect(310, 511, 116, 2);
    ctx.strokeStyle = "rgba(25, 20, 38, 0.5)";
    ctx.lineWidth = 2;
    for (let x = 334; x < 426; x += 29) {
      ctx.beginPath();
      ctx.moveTo(x, 512);
      ctx.lineTo(x - 3, 524);
      ctx.stroke();
    }
  }

  ctx.restore();
}
