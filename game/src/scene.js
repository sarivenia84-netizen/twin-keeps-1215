export const DIFFS_PER_NIGHT = 7;
export const SCENE_WIDTH = 760;
export const SCENE_HEIGHT = 560;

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

const CANAL_DIFFS = Object.freeze([
  Object.freeze({ id: "blue-window", label: "the last house's blue window", x: 692, y: 175, r: 31, prop: "windowColor", a: "#ffca6b", b: "#9fe3ff" }),
  Object.freeze({ id: "moon-colour", label: "the moon's silver light", x: 620, y: 78, r: 44, prop: "moonColor", a: "#f2d98c", b: "#dfe8ff" }),
  Object.freeze({ id: "missing-flag", label: "the boat's missing flag", x: 188, y: 425, r: 31, prop: "flag", a: true, b: false }),
  Object.freeze({ id: "missing-cat", label: "the dock's missing cat", x: 362, y: 494, r: 45, prop: "cat", a: true, b: false }),
  Object.freeze({ id: "dark-lamp", label: "the dark street lamp", x: 472, y: 268, r: 35, prop: "lampLit", a: true, b: false }),
  Object.freeze({ id: "green-door", label: "the second house's green door", x: 291, y: 328, r: 37, prop: "doorColor", a: "#b5443a", b: "#3f7a4e" }),
  Object.freeze({ id: "new-star", label: "the new star above the roofs", x: 130, y: 120, r: 24, prop: "extraStar", a: false, b: true }),
]);

const GARDEN_DIFFS = Object.freeze([
  Object.freeze({ id: "planet-ring", label: "the planet's new ring", x: 650, y: 78, r: 45, prop: "planetRing", a: false, b: true }),
  Object.freeze({ id: "constellation-star", label: "the constellation's new star", x: 335, y: 94, r: 27, prop: "gardenStar", a: false, b: true }),
  Object.freeze({ id: "missing-vane", label: "the greenhouse's missing weather vane", x: 180, y: 133, r: 34, prop: "weatherVane", a: true, b: false }),
  Object.freeze({ id: "garden-door", label: "the greenhouse's teal door", x: 192, y: 337, r: 39, prop: "gardenDoor", a: "#a55e4b", b: "#4f9a91" }),
  Object.freeze({ id: "dome-window", label: "the observatory's blue window", x: 545, y: 226, r: 38, prop: "domeColor", a: "#ffd27d", b: "#9fe3ff" }),
  Object.freeze({ id: "fountain-jet", label: "the fountain's still water", x: 375, y: 382, r: 45, prop: "fountainFlow", a: true, b: false }),
  Object.freeze({ id: "missing-owl", label: "the terrace's missing owl", x: 676, y: 443, r: 40, prop: "owl", a: true, b: false }),
]);

function freshKeptValues(differences) {
  return Object.fromEntries(differences.map((difference) => [difference.prop, difference.a]));
}

export const NIGHTS = Object.freeze([
  Object.freeze({
    id: "stillwater",
    name: "Stillwater Canal",
    shortName: "Stillwater",
    clearTitle: "THE CANAL IS QUIET",
    kind: "canal",
    seed: 20261215,
    oil: 3,
    differences: CANAL_DIFFS,
    kept: freshKeptValues(CANAL_DIFFS),
    palette: Object.freeze({ waterTop: "#292543", waterBottom: "#121a31", glint: "126, 200, 201" }),
  }),
  Object.freeze({
    id: "astronomers-garden",
    name: "The Astronomer's Garden",
    shortName: "Starfall Garden",
    clearTitle: "THE STARS ARE STILL",
    kind: "garden",
    seed: 424242,
    oil: 3,
    differences: GARDEN_DIFFS,
    kept: freshKeptValues(GARDEN_DIFFS),
    palette: Object.freeze({ waterTop: "#252b48", waterBottom: "#131a30", glint: "158, 196, 218" }),
  }),
]);

export function variantOf(base, flip) {
  const night = typeof base === "number" ? NIGHTS[base] : base;
  if (!night) throw new Error("Unknown night");

  const variant = {
    ...night.kept,
    kind: night.kind,
    palette: night.palette,
  };
  if (flip) {
    for (const difference of night.differences) variant[difference.prop] = difference.b;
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
  ctx.fillStyle = "#251e3f";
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
  ctx.fillStyle = "rgba(244, 234, 216, 0.05)";
  ctx.fillRect(0, 358, 760, 2);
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

function paintGardenStars(ctx, random, extraStar) {
  for (let index = 0; index < 72; index += 1) {
    const x = 12 + random() * 736;
    const y = 12 + random() * 300;
    const radius = 0.5 + random() * 1.45;
    const alpha = 0.25 + random() * 0.65;
    ellipse(ctx, x, y, radius, radius, `rgba(237, 235, 220, ${alpha})`);
    if (index % 13 === 0) {
      ctx.strokeStyle = `rgba(158, 214, 218, ${alpha * 0.42})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
  }

  const points = [[279, 70], [303, 130], [367, 132], [389, 80]];
  ctx.strokeStyle = "rgba(158, 196, 218, 0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
  for (const [x, y] of points) ellipse(ctx, x, y, 2.1, 2.1, "rgba(244, 234, 216, 0.78)");

  if (extraStar) {
    ctx.save();
    ctx.strokeStyle = "rgba(158, 196, 218, 0.34)";
    ctx.beginPath();
    ctx.moveTo(303, 130);
    ctx.lineTo(335, 94);
    ctx.lineTo(389, 80);
    ctx.stroke();
    ctx.shadowColor = "rgba(232, 183, 104, 0.9)";
    ctx.shadowBlur = 15;
    ctx.strokeStyle = "#f6dfaa";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(326, 94);
    ctx.lineTo(344, 94);
    ctx.moveTo(335, 85);
    ctx.lineTo(335, 103);
    ctx.stroke();
    ellipse(ctx, 335, 94, 3.2, 3.2, "#fff7df");
    ctx.restore();
  }
}

function paintPlanet(ctx, ringed) {
  const halo = ctx.createRadialGradient(650, 78, 10, 650, 78, 74);
  halo.addColorStop(0, "rgba(177, 157, 211, 0.2)");
  halo.addColorStop(1, "rgba(177, 157, 211, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(570, -2, 160, 160);

  if (ringed) {
    ctx.save();
    ctx.strokeStyle = "rgba(232, 183, 104, 0.72)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(650, 78, 48, 14, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(244, 234, 216, 0.36)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(650, 78, 53, 17, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const planet = ctx.createRadialGradient(640, 66, 2, 650, 78, 27);
  planet.addColorStop(0, "#d8c6dc");
  planet.addColorStop(0.55, "#9b87b7");
  planet.addColorStop(1, "#514a78");
  ellipse(ctx, 650, 78, 25, 25, planet);
  ctx.strokeStyle = "rgba(68, 55, 93, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(650, 75, 20, 0.2, 2.5);
  ctx.stroke();

  if (ringed) {
    ctx.strokeStyle = "rgba(246, 211, 143, 0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(650, 78, 48, 14, -0.28, 0.05, Math.PI - 0.05);
    ctx.stroke();
  }
}

function paintGardenHills(ctx) {
  ctx.fillStyle = "#252543";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(0, 320);
  ctx.quadraticCurveTo(100, 265, 220, 344);
  ctx.quadraticCurveTo(350, 254, 486, 340);
  ctx.quadraticCurveTo(625, 268, 760, 326);
  ctx.lineTo(760, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1c2239";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(0, 355);
  ctx.quadraticCurveTo(120, 309, 260, 371);
  ctx.quadraticCurveTo(420, 310, 566, 366);
  ctx.quadraticCurveTo(680, 321, 760, 354);
  ctx.lineTo(760, 390);
  ctx.closePath();
  ctx.fill();

  for (const [x, y, height] of [[24, 366, 66], [324, 372, 51], [714, 365, 72], [742, 373, 48]]) {
    ctx.fillStyle = "#182034";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 22, y - height * 0.45, x, y - height);
    ctx.quadraticCurveTo(x + 22, y - height * 0.45, x, y);
    ctx.fill();
  }
}

function paintTerrace(ctx) {
  const floor = ctx.createLinearGradient(0, 390, 0, 560);
  floor.addColorStop(0, "#35364e");
  floor.addColorStop(1, "#20263a");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 390, 760, 170);

  ctx.strokeStyle = "rgba(184, 191, 203, 0.09)";
  ctx.lineWidth = 1;
  for (const y of [419, 456, 503, 554]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(760, y);
    ctx.stroke();
  }
  for (let x = -120; x <= 880; x += 100) {
    ctx.beginPath();
    ctx.moveTo(380 + (x - 380) * 0.18, 390);
    ctx.lineTo(x, 560);
    ctx.stroke();
  }

  ctx.fillStyle = "#424459";
  ctx.fillRect(0, 438, 304, 10);
  ctx.fillRect(452, 438, 308, 10);
  ctx.fillStyle = "rgba(222, 214, 202, 0.15)";
  ctx.fillRect(0, 438, 304, 2);
  ctx.fillRect(452, 438, 308, 2);
  ctx.fillStyle = "#303449";
  ctx.fillRect(0, 466, 304, 8);
  ctx.fillRect(452, 466, 308, 8);

  for (const x of [20, 100, 180, 260, 472, 552, 632, 712]) {
    ctx.fillStyle = "#3b3e53";
    ctx.fillRect(x, 443, 18, 55);
    ctx.fillStyle = "#505267";
    ctx.fillRect(x - 4, 438, 26, 7);
    ctx.fillRect(x - 3, 493, 24, 6);
    ctx.strokeStyle = "rgba(223, 215, 204, 0.1)";
    ctx.beginPath();
    ctx.moveTo(x + 4, 449);
    ctx.lineTo(x + 4, 490);
    ctx.stroke();
  }
}

function paintGreenhouse(ctx, v) {
  ctx.save();
  ctx.shadowColor = "rgba(7, 10, 24, 0.35)";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#253b45";
  ctx.fillRect(62, 248, 236, 144);
  ctx.restore();

  const glass = ctx.createLinearGradient(65, 180, 295, 390);
  glass.addColorStop(0, "rgba(112, 155, 159, 0.44)");
  glass.addColorStop(0.55, "rgba(54, 91, 99, 0.68)");
  glass.addColorStop(1, "rgba(32, 57, 67, 0.88)");
  ctx.fillStyle = glass;
  ctx.fillRect(65, 250, 230, 140);
  ctx.beginPath();
  ctx.moveTo(56, 250);
  ctx.lineTo(180, 176);
  ctx.lineTo(304, 250);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(199, 225, 216, 0.1)";
  ctx.lineWidth = 7;
  for (const x of [92, 133, 238, 274]) {
    ctx.beginPath();
    ctx.moveTo(x, 255);
    ctx.lineTo(x + 33, 384);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(20, 34, 43, 0.72)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = 102 + i * 18;
    const height = 23 + (i % 4) * 8;
    ctx.beginPath();
    ctx.moveTo(x, 388);
    ctx.quadraticCurveTo(x - 9, 388 - height * 0.55, x + 2, 388 - height);
    ctx.stroke();
    ellipse(ctx, x - 3, 376 - height * 0.45, 8, 3, "rgba(71, 112, 91, 0.6)");
    ellipse(ctx, x + 5, 365 - height * 0.35, 7, 3, "rgba(86, 128, 99, 0.55)");
  }

  ctx.strokeStyle = "#293c48";
  ctx.lineWidth = 5;
  ctx.strokeRect(65, 250, 230, 140);
  ctx.beginPath();
  ctx.moveTo(56, 250);
  ctx.lineTo(180, 176);
  ctx.lineTo(304, 250);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (const x of [111, 157, 203, 249]) {
    ctx.beginPath();
    ctx.moveTo(x, 250);
    ctx.lineTo(x, 390);
    ctx.stroke();
  }
  for (const y of [286, 326, 366]) {
    ctx.beginPath();
    ctx.moveTo(65, y);
    ctx.lineTo(295, y);
    ctx.stroke();
  }
  for (const x of [124, 180, 236]) {
    ctx.beginPath();
    ctx.moveTo(180, 176);
    ctx.lineTo(x, 250);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(87, 224);
  ctx.lineTo(273, 224);
  ctx.stroke();

  ctx.fillStyle = v.gardenDoor;
  ctx.fillRect(170, 303, 44, 87);
  ctx.strokeStyle = "#24333f";
  ctx.lineWidth = 4;
  ctx.strokeRect(170, 303, 44, 87);
  ctx.lineWidth = 2;
  ctx.strokeRect(177, 311, 30, 41);
  ctx.beginPath();
  ctx.moveTo(192, 304);
  ctx.lineTo(192, 388);
  ctx.stroke();
  ellipse(ctx, 204, 363, 2.4, 2.4, "#e8b768");
  ctx.fillStyle = "#313849";
  ctx.fillRect(61, 389, 238, 12);
  ctx.fillStyle = "rgba(227, 216, 194, 0.13)";
  ctx.fillRect(61, 389, 238, 2);

  ctx.strokeStyle = "#29333f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(180, 177);
  ctx.lineTo(180, 143);
  ctx.stroke();
  if (v.weatherVane) {
    ctx.beginPath();
    ctx.moveTo(180, 144);
    ctx.lineTo(180, 121);
    ctx.stroke();
    ctx.fillStyle = "#d5a55f";
    ctx.beginPath();
    ctx.moveTo(151, 132);
    ctx.lineTo(207, 132);
    ctx.lineTo(198, 124);
    ctx.lineTo(216, 132);
    ctx.lineTo(198, 140);
    ctx.lineTo(207, 132);
    ctx.lineTo(151, 132);
    ctx.lineTo(158, 125);
    ctx.lineTo(158, 139);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 180, 132, 4, 4, "#f0cc88");
  }
}

function paintObservatory(ctx, v) {
  const wall = ctx.createLinearGradient(440, 0, 650, 0);
  wall.addColorStop(0, "#3d4559");
  wall.addColorStop(0.5, "#596175");
  wall.addColorStop(1, "#363f54");
  ctx.fillStyle = wall;
  ctx.fillRect(440, 253, 210, 139);
  ctx.strokeStyle = "rgba(216, 215, 207, 0.09)";
  ctx.lineWidth = 1;
  for (let y = 278; y < 390; y += 23) {
    ctx.beginPath();
    ctx.moveTo(440, y);
    ctx.lineTo(650, y);
    ctx.stroke();
    for (let x = 440 + ((y / 23) % 2) * 20; x < 650; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 23);
      ctx.stroke();
    }
  }

  const dome = ctx.createLinearGradient(458, 170, 624, 265);
  dome.addColorStop(0, "#81909c");
  dome.addColorStop(0.45, "#596c7d");
  dome.addColorStop(1, "#34495d");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.moveTo(448, 256);
  ctx.arc(545, 256, 97, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#2c3a4b";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = "rgba(211, 222, 218, 0.18)";
  ctx.lineWidth = 2;
  for (const offset of [-55, 0, 55]) {
    ctx.beginPath();
    ctx.moveTo(545 + offset, 161 + Math.abs(offset) * 0.42);
    ctx.quadraticCurveTo(545 + offset * 1.55, 215, 545 + offset * 1.68, 255);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(545, 256, 73, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = "#303e50";
  ctx.fillRect(440, 251, 210, 13);
  ctx.fillStyle = "rgba(221, 218, 199, 0.17)";
  ctx.fillRect(440, 251, 210, 2);
  ctx.fillStyle = "#344154";
  ctx.fillRect(435, 388, 220, 12);
  ctx.fillStyle = "rgba(221, 218, 199, 0.12)";
  ctx.fillRect(435, 388, 220, 2);

  ctx.save();
  ctx.shadowColor = rgba(v.domeColor, 0.55);
  ctx.shadowBlur = 16;
  ctx.fillStyle = v.domeColor;
  ctx.beginPath();
  ctx.moveTo(528, 248);
  ctx.lineTo(528, 217);
  ctx.quadraticCurveTo(528, 202, 545, 202);
  ctx.quadraticCurveTo(562, 202, 562, 217);
  ctx.lineTo(562, 248);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#293849";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(545, 204);
  ctx.lineTo(545, 247);
  ctx.moveTo(529, 226);
  ctx.lineTo(561, 226);
  ctx.stroke();

  for (const x of [474, 592]) {
    ctx.fillStyle = "#252e42";
    ctx.fillRect(x, 298, 28, 47);
    ctx.strokeStyle = "#687083";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 298, 28, 47);
    ctx.beginPath();
    ctx.moveTo(x + 14, 299);
    ctx.lineTo(x + 14, 344);
    ctx.moveTo(x + 1, 321);
    ctx.lineTo(x + 27, 321);
    ctx.stroke();
  }

  ctx.strokeStyle = "#2d3a49";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(545, 159);
  ctx.lineTo(545, 146);
  ctx.stroke();
  ellipse(ctx, 545, 143, 5, 5, "#d2a965");
}

function paintFountain(ctx, flowing) {
  if (flowing) {
    ctx.save();
    ctx.strokeStyle = "rgba(158, 214, 218, 0.7)";
    ctx.shadowColor = "rgba(126, 200, 201, 0.55)";
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(375, 414);
    ctx.quadraticCurveTo(371, 374, 375, 349);
    ctx.moveTo(375, 385);
    ctx.quadraticCurveTo(343, 363, 346, 414);
    ctx.moveTo(375, 385);
    ctx.quadraticCurveTo(407, 363, 404, 414);
    ctx.stroke();
    for (const [x, y] of [[346, 397], [404, 397], [375, 361]]) ellipse(ctx, x, y, 2, 3, "rgba(205, 235, 230, 0.65)");
    ctx.restore();
  }

  ctx.fillStyle = "#68697a";
  ctx.beginPath();
  ctx.moveTo(369, 408);
  ctx.lineTo(381, 408);
  ctx.lineTo(386, 447);
  ctx.lineTo(364, 447);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 375, 413, 42, 10, "#777888");
  ellipse(ctx, 375, 410, 39, 7, flowing ? "#416b78" : "#303f55");
  ctx.fillStyle = "#555b70";
  ctx.fillRect(354, 439, 42, 10);
  ellipse(ctx, 375, 449, 67, 17, "#30394d");
  ctx.fillStyle = "#626577";
  ctx.beginPath();
  ctx.ellipse(375, 444, 67, 16, 0, 0, Math.PI);
  ctx.lineTo(308, 444);
  ctx.fill();
  ellipse(ctx, 375, 443, 61, 11, flowing ? "#385c6c" : "#303d51");
  ctx.strokeStyle = "rgba(158, 214, 218, 0.28)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(375, 443, 45, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function paintOwl(ctx) {
  ctx.save();
  ctx.strokeStyle = "#202337";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(669, 459);
  ctx.lineTo(668, 467);
  ctx.moveTo(682, 459);
  ctx.lineTo(683, 467);
  ctx.stroke();
  ellipse(ctx, 676, 444, 19, 24, "#25283b");
  ctx.fillStyle = "#25283b";
  ctx.beginPath();
  ctx.moveTo(660, 429);
  ctx.lineTo(661, 412);
  ctx.lineTo(672, 423);
  ctx.lineTo(685, 412);
  ctx.lineTo(692, 430);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 669, 435, 8, 9, "#49465a");
  ellipse(ctx, 683, 435, 8, 9, "#49465a");
  ellipse(ctx, 669, 435, 3.3, 3.3, "#e8b768");
  ellipse(ctx, 683, 435, 3.3, 3.3, "#e8b768");
  ellipse(ctx, 669, 435, 1.2, 2.1, "#171b2b");
  ellipse(ctx, 683, 435, 1.2, 2.1, "#171b2b");
  ctx.fillStyle = "#c18c58";
  ctx.beginPath();
  ctx.moveTo(672, 443);
  ctx.lineTo(680, 443);
  ctx.lineTo(676, 449);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(150, 145, 160, 0.25)";
  ctx.lineWidth = 1;
  for (const y of [451, 456, 461]) {
    ctx.beginPath();
    ctx.moveTo(667, y);
    ctx.lineTo(671, y + 2);
    ctx.moveTo(685, y);
    ctx.lineTo(681, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintGarden(ctx, v, seed) {
  const random = mulberry32(seed);
  ctx.save();
  ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  const sky = ctx.createLinearGradient(0, 0, 0, 390);
  sky.addColorStop(0, "#11152f");
  sky.addColorStop(0.58, "#292b4b");
  sky.addColorStop(1, "#50415f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_WIDTH, 390);

  ctx.fillStyle = "rgba(177, 157, 211, 0.035)";
  ellipse(ctx, 90, 98, 112, 17, "rgba(177, 157, 211, 0.055)");
  ellipse(ctx, 432, 146, 93, 13, "rgba(177, 157, 211, 0.045)");
  paintGardenStars(ctx, random, v.gardenStar);
  paintPlanet(ctx, v.planetRing);
  paintGardenHills(ctx);
  paintTerrace(ctx);
  paintGreenhouse(ctx, v);
  paintObservatory(ctx, v);
  paintFountain(ctx, v.fountainFlow);
  if (v.owl) paintOwl(ctx);

  for (const [x, y] of [[43, 515], [715, 523]]) {
    ctx.fillStyle = "#614c50";
    ctx.beginPath();
    ctx.moveTo(x - 19, y);
    ctx.lineTo(x + 19, y);
    ctx.lineTo(x + 14, y + 31);
    ctx.lineTo(x - 14, y + 31);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#273f3d";
    ctx.lineWidth = 4;
    for (const offset of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + offset * 1.8, y - 30, x + offset, y - 46 - Math.abs(offset));
      ctx.stroke();
      ellipse(ctx, x + offset, y - 43 - Math.abs(offset), 5, 5, offset === 0 ? "#c78e83" : "#9c82ad");
    }
  }

  for (let index = 0; index < 12; index += 1) {
    const x = 18 + random() * 724;
    const y = 278 + random() * 238;
    const alpha = 0.2 + random() * 0.38;
    ellipse(ctx, x, y, 1.4, 1.4, `rgba(232, 183, 104, ${alpha})`);
  }
  ctx.restore();
}

export function paint(ctx, v, seed) {
  if (v.kind === "garden") {
    paintGarden(ctx, v, seed);
    return;
  }
  paintCanal(ctx, v, seed);
}

function paintCanal(ctx, v, seed) {
  const random = mulberry32(seed);
  const palette = v.palette || NIGHTS[0].palette;

  ctx.save();
  ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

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
