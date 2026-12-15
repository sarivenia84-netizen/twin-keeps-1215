import { DIFFS_PER_NIGHT, NIGHTS, paint, variantOf } from "./scene.js";

const canvases = [
  document.querySelector("#kept-canvas"),
  document.querySelector("#changed-canvas"),
];
const contexts = canvases.map((canvas) => canvas.getContext("2d"));
const levelLabel = document.querySelector("#level-label");
const nightCaption = document.querySelector("#night-caption");
const foundCounter = document.querySelector("#found-counter");
const oilDisplay = document.querySelector("#oil-display");
const scoreDisplay = document.querySelector("#score-display");
const hintButton = document.querySelector("#hint-button");
const status = document.querySelector("#status");
const overlay = document.querySelector("#overlay");
const overlayKicker = document.querySelector("#overlay-kicker");
const overlayTitle = document.querySelector("#overlay-title");
const overlayText = document.querySelector("#overlay-text");
const overlayAction = document.querySelector("#overlay-action");
const overlayFootnote = document.querySelector("#overlay-footnote");

const parameters = new URLSearchParams(window.location.search);
const demoParameter = parameters.get("demo");
const demoCount = demoParameter !== null && /^[0-7]$/.test(demoParameter)
  ? Number(demoParameter)
  : null;
const requestedNight = Number(parameters.get("night"));
const initialNightIndex = Number.isInteger(requestedNight) && requestedNight >= 1 && requestedNight <= NIGHTS.length
  ? requestedNight - 1
  : 0;

let nightIndex = initialNightIndex;
let found = new Set();
let oil = NIGHTS[initialNightIndex].oil;
let score = 0;
let lastBonus = 0;
let started = false;
let resolving = false;
let variants = [];
let hint = null;
let miss = null;
let audioContext = null;
const cursor = { x: 380, y: 280, side: 0 };

function setStatus(message) {
  status.textContent = message;
}

function updateHud() {
  const night = NIGHTS[nightIndex];
  levelLabel.textContent = `Night ${nightIndex + 1} / ${NIGHTS.length} · ${night.name}`;
  foundCounter.textContent = `${found.size} / ${DIFFS_PER_NIGHT} differences`;
  oilDisplay.textContent = `Oil × ${oil}`;
  scoreDisplay.textContent = score.toLocaleString("en-US");
  hintButton.disabled = !started || resolving || oil <= 0 || found.size === DIFFS_PER_NIGHT || !overlay.hidden;
}

function resetNight(index) {
  nightIndex = index;
  found = new Set();
  oil = NIGHTS[index].oil;
  hint = null;
  miss = null;
  resolving = false;
  cursor.x = 380;
  cursor.y = 280;
  cursor.side = 0;
  variants = [variantOf(NIGHTS[index], false), variantOf(NIGHTS[index], true)];
  updateHud();
}

function showOverlay(state) {
  overlay.hidden = false;
  overlay.dataset.state = state;

  if (state === "title") {
    overlayKicker.textContent = "The evening bell has sounded";
    overlayTitle.textContent = "TWIN KEEPS";
    overlayText.textContent = "Two canal scenes keep watch beneath the same moon. Seven details have changed between them. Find every change before moving to the next night.";
    overlayAction.textContent = "Begin the watch";
    overlayAction.dataset.action = "start";
    overlayFootnote.textContent = "Mouse or keyboard · Three seeded nights · Headphones welcome";
  } else if (state === "night-clear") {
    overlayKicker.textContent = `Night ${nightIndex + 1} complete`;
    overlayTitle.textContent = "THE KEEP IS QUIET";
    overlayText.textContent = `All seven changes found.\nLantern bonus: ${oil} oil × 50 = ${lastBonus} points.\nTotal score: ${score.toLocaleString("en-US")}`;
    overlayAction.textContent = `Begin night ${nightIndex + 2}`;
    overlayAction.dataset.action = "next";
    overlayFootnote.textContent = `${NIGHTS[nightIndex + 1].name} awaits · Your oil will be replenished`;
  } else {
    overlayKicker.textContent = "The watch is complete";
    overlayTitle.textContent = "DAWN OVER TWIN KEEPS";
    overlayText.textContent = `Three nights watched, and every change accounted for.\nTotal score: ${score.toLocaleString("en-US")}`;
    overlayAction.textContent = "Watch again";
    overlayAction.dataset.action = "restart";
    overlayFootnote.textContent = "The same seeded nights, a fresh chance to beat your score";
  }

  updateHud();
  window.setTimeout(() => overlayAction.focus({ preventScroll: true }), 0);
}

function hideOverlay() {
  overlay.hidden = true;
  updateHud();
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function playTone({ type, from, to = from, delay = 0, duration, volume }) {
  const audio = getAudioContext();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration * 0.72);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playChime() {
  playTone({ type: "triangle", from: 660, to: 990, duration: 0.34, volume: 0.13 });
}

function playBuzz() {
  playTone({ type: "sawtooth", from: 145, to: 82, duration: 0.26, volume: 0.075 });
}

function playArpeggio() {
  [523, 659, 784, 1046].forEach((frequency, index) => {
    playTone({
      type: "triangle",
      from: frequency,
      delay: index * 0.115,
      duration: 0.46,
      volume: 0.095,
    });
  });
}

function useHint() {
  if (!started || resolving || !overlay.hidden) return;
  if (oil <= 0) {
    setStatus("The lantern is dry. No hints remain on this night.");
    return;
  }

  const unfound = DIFF_DEFS.filter((difference) => !found.has(difference.id));
  if (unfound.length === 0) return;
  const target = unfound[0];
  oil -= 1;
  hint = { id: target.id, until: performance.now() + 2000 };
  setStatus("Spend the light wisely — a lantern ring marks one unfound change.");
  updateHud();
}

function completeNight() {
  resolving = true;
  lastBonus = oil * 50;
  score += lastBonus;
  updateHud();
  playArpeggio();
  setStatus(`Night clear — ${lastBonus} lantern-bonus points added to your score.`);

  window.setTimeout(() => {
    showOverlay(nightIndex === NIGHTS.length - 1 ? "end" : "night-clear");
  }, 700);
}

function markAt(x, y, side) {
  if (!started || resolving || !overlay.hidden) return;

  cursor.x = x;
  cursor.y = y;
  cursor.side = side;
  let nearest = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const difference of DIFF_DEFS) {
    const distance = Math.hypot(x - difference.x, y - difference.y);
    if (distance <= difference.r + 12 && distance < nearestDistance) {
      nearest = difference;
      nearestDistance = distance;
    }
  }

  if (nearest && found.has(nearest.id)) {
    setStatus(`Already logged: ${nearest.label}. Look for another change.`);
    return;
  }

  if (nearest) {
    found.add(nearest.id);
    score += 100;
    hint = null;
    miss = null;
    setStatus(`Found: ${nearest.label}. ${DIFFS_PER_NIGHT - found.size} still hiding.`);
    playChime();
    updateHud();
    if (found.size === DIFFS_PER_NIGHT) completeNight();
    return;
  }

  miss = { x, y, side, startedAt: performance.now(), until: performance.now() + 650 };
  setStatus("Nothing changed there. Compare the small details and try again.");
  playBuzz();
}

function drawFoundRings(ctx, now) {
  DIFF_DEFS.forEach((difference, index) => {
    if (!found.has(difference.id)) return;
    const pulse = Math.sin(now / 230 + index * 0.8) * 2.2;
    const radius = Math.max(21, difference.r * 0.84) + pulse;

    ctx.save();
    ctx.strokeStyle = "#7ec8c9";
    ctx.shadowColor = "rgba(126, 200, 201, 0.8)";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(difference.x, difference.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(difference.x, difference.y, radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
}

function drawHintRing(ctx, now) {
  if (!hint || now >= hint.until) return;
  const difference = DIFF_DEFS.find((item) => item.id === hint.id);
  if (!difference) return;
  const pulse = 4 + Math.sin(now / 90) * 4;

  ctx.save();
  ctx.globalAlpha = 0.62 + Math.sin(now / 100) * 0.25;
  ctx.strokeStyle = "#e8a13d";
  ctx.shadowColor = "rgba(232, 161, 61, 0.75)";
  ctx.shadowBlur = 16;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -now / 55;
  ctx.beginPath();
  ctx.arc(difference.x, difference.y, difference.r + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMiss(ctx, now, side) {
  if (!miss || miss.side !== side || now >= miss.until) return;
  const progress = (now - miss.startedAt) / (miss.until - miss.startedAt);
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = "#ef7167";
  ctx.shadowColor = "rgba(239, 113, 103, 0.65)";
  ctx.shadowBlur = 10;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(miss.x, miss.y, 17 + progress * 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(miss.x - 7, miss.y - 7);
  ctx.lineTo(miss.x + 7, miss.y + 7);
  ctx.moveTo(miss.x + 7, miss.y - 7);
  ctx.lineTo(miss.x - 7, miss.y + 7);
  ctx.stroke();
  ctx.restore();
}

function drawCursor(ctx, now) {
  const { x, y } = cursor;
  ctx.save();
  ctx.strokeStyle = "#e8a13d";
  ctx.fillStyle = "rgba(232, 161, 61, 0.15)";
  ctx.shadowColor = "rgba(232, 161, 61, 0.65)";
  ctx.shadowBlur = 9;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -now / 90;
  ctx.beginPath();
  ctx.arc(x, y, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - 21, 7, Math.PI, 0);
  ctx.moveTo(x - 9, y - 15);
  ctx.lineTo(x - 9, y + 13);
  ctx.moveTo(x + 9, y - 15);
  ctx.lineTo(x + 9, y + 13);
  ctx.stroke();
  ellipseForCursor(ctx, x, y + 2);
  ctx.restore();
}

function ellipseForCursor(ctx, x, y) {
  ctx.fillStyle = "#e8a13d";
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 6, y + 1, x, y + 6);
  ctx.quadraticCurveTo(x - 6, y + 1, x, y - 6);
  ctx.fill();
}

function render(now) {
  for (let side = 0; side < 2; side += 1) {
    const ctx = contexts[side];
    paint(ctx, variants[side], NIGHTS[nightIndex].seed);
    drawFoundRings(ctx, now);
    drawHintRing(ctx, now);
    drawMiss(ctx, now, side);
    if (started && !resolving && overlay.hidden && cursor.side === side) drawCursor(ctx, now);
  }

  if (hint && now >= hint.until) hint = null;
  if (miss && now >= miss.until) miss = null;
  window.requestAnimationFrame(render);
}

overlayAction.addEventListener("click", () => {
  getAudioContext();
  const action = overlayAction.dataset.action;

  if (action === "next") {
    resetNight(nightIndex + 1);
    started = true;
    hideOverlay();
    setStatus(`Night ${nightIndex + 1}: ${NIGHTS[nightIndex].name}. Seven new changes are waiting.`);
  } else {
    if (action === "restart") {
      score = 0;
      resetNight(0);
    }
    started = true;
    hideOverlay();
    setStatus("Night 1: find all seven changes. Click either scene, or use arrows and Enter.");
  }
  canvases[0].focus({ preventScroll: true });
});

hintButton.addEventListener("click", useHint);

canvases.forEach((canvas, side) => {
  canvas.addEventListener("click", (event) => {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * (canvas.width / bounds.width);
    const y = (event.clientY - bounds.top) * (canvas.height / bounds.height);
    canvas.focus({ preventScroll: true });
    markAt(x, y, side);
  });
});

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "h" && started && !resolving && overlay.hidden) {
    event.preventDefault();
    useHint();
    return;
  }

  if (!started || resolving || !overlay.hidden) return;
  const moves = {
    ArrowLeft: [-24, 0],
    ArrowRight: [24, 0],
    ArrowUp: [0, -24],
    ArrowDown: [0, 24],
  };

  if (moves[event.key]) {
    event.preventDefault();
    const [deltaX, deltaY] = moves[event.key];
    cursor.x = Math.max(24, Math.min(736, cursor.x + deltaX));
    cursor.y = Math.max(24, Math.min(536, cursor.y + deltaY));
  } else if (event.key === "Enter") {
    event.preventDefault();
    markAt(cursor.x, cursor.y, cursor.side);
  }
});

resetNight(0);
if (demoCount !== null) {
  started = true;
  for (const difference of DIFF_DEFS.slice(0, demoCount)) found.add(difference.id);
  score = demoCount * 100;
  hideOverlay();
  setStatus(demoCount === DIFFS_PER_NIGHT
    ? "All seven differences found — the night watch is complete."
    : `Demo watch: ${demoCount} of ${DIFFS_PER_NIGHT} differences marked.`);
  updateHud();
} else {
  showOverlay("title");
}
window.requestAnimationFrame(render);
