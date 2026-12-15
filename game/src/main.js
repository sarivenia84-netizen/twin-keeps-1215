// TWIN KEEPS — main loop: title overlay, click/keyboard marking, hints, counters.
import { paint, DIFF_DEFS, DIFFS_PER_NIGHT, NIGHTS, variantOf, sound } from './scene.js';

const left = document.getElementById('left');
const right = document.getElementById('right');
const lctx = left.getContext('2d');
const rctx = right.getContext('2d');
const counterEl = document.getElementById('counter');
const oilEl = document.getElementById('oil');
const levelEl = document.getElementById('level-label');
const msgEl = document.getElementById('msg');
const overlay = document.getElementById('overlay');
const ovTitle = document.getElementById('ov-title');
const ovText = document.getElementById('ov-text');
const ovBtn = document.getElementById('ov-btn');
const hintBtn = document.getElementById('hint-btn');

const found = new Set();          // diff ids found this night
let nightIdx = 0;
let oil = 3;
let wrongFlash = 0;
let hintFlashId = null;
let hintUntil = 0;
let lantern = { x: 380, y: 280 }; // keyboard cursor (scene coords)
let started = false;
let totalScore = 0;

function baseOf(n) {
  const b = {};
  for (const d of DIFF_DEFS) b[d.prop] = NIGHTS[n][d.prop];
  return b;
}
// Each right-hand property is the opposite of its kept state, so all seven
// registered differences are visible on every night.
function flippedOf(n) {
  const base = baseOf(n);
  const f = {};
  for (const d of DIFF_DEFS) f[d.prop] = base[d.prop] === d.a ? d.b : d.a;
  return f;
}
function mulberryLite(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function draw() {
  const n = NIGHTS[nightIdx];
  const base = baseOf(nightIdx);
  const flip = flippedOf(nightIdx);
  // base variant uses the night's kept state and the right canvas flips each diff.
  paint(lctx, base, n.seed);
  paint(rctx, flip, n.seed);
  // markers
  const t = performance.now();
  for (const d of DIFF_DEFS) {
    if (found.has(d.id)) ringBoth(d.x, d.y, d.r, '#7ec8c9', t);
    else if (hintFlashId === d.id && t < hintUntil) ringBoth(d.x, d.y, d.r, '#ffd97a', t);
  }
  // lantern cursor on both
  lanternRing(lctx, lantern.x, lantern.y);
  lanternRing(rctx, lantern.x, lantern.y);
  if (wrongFlash > 0) {
    wrongFlash--;
    lctx.strokeStyle = 'rgba(220,80,80,0.8)'; lctx.lineWidth = 2;
    lctx.beginPath(); lctx.arc(W2(lantern.x), lantern.y, 14, 0, Math.PI * 2); lctx.stroke();
  }
  requestAnimationFrame(draw);
}
function W2(x) { return x; }
function ringBoth(x, y, r, color, t) {
  const pulse = 3 + Math.sin(t / 200) * 2;
  for (const ctx of [lctx, rctx]) {
    ctx.strokeStyle = color; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y, r + pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function lanternRing(ctx, x, y) {
  ctx.strokeStyle = 'rgba(232,161,61,0.9)'; ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
}

function hitDiff(x, y) {
  for (const d of DIFF_DEFS) {
    const dx = x - d.x, dy = y - d.y;
    if (dx * dx + dy * dy <= (d.r + 12) * (d.r + 12)) return d;
  }
  return null;
}

function canvasToScene(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function tryMark(x, y) {
  lantern = { x, y };
  const d = hitDiff(x, y);
  if (!d) { wrongFlash = 6; sound('wrong'); msg('Nothing changed there.'); return; }
  if (found.has(d.id)) { msg('Already marked.'); return; }
  found.add(d.id);
  totalScore += 100;
  sound('found');
  msg(d.label.charAt(0).toUpperCase() + d.label.slice(1) + ' — found!');
  updateHud();
  if (found.size === DIFFS_PER_NIGHT) nightClear();
}

function nightClear() {
  totalScore += oil * 50;
  sound('win');
  if (nightIdx < NIGHTS.length - 1) {
    showOverlay(`Night ${nightIdx + 1} cleared!`, `You spotted every change before the lamp ran low. Oil bonus +${oil * 50}.<br>Next: ${NIGHTS[nightIdx + 1].name} — new keeps, new changes.`, 'Begin the next watch', () => {
      nightIdx++; oil = NIGHTS[nightIdx].oil; found.clear(); hintFlashId = null;
      updateHud(); hideOverlay();
    });
  } else {
    showOverlay('The watch is over', `You kept every night true. Final score: ${totalScore}.<br>Thanks for watching over the keeps.`, 'Watch again', () => {
      nightIdx = 0; oil = NIGHTS[0].oil; found.clear(); totalScore = 0;
      updateHud(); hideOverlay();
    });
  }
}

function useHint() {
  if (oil <= 0 || started === false) return;
  const unfound = DIFF_DEFS.filter(d => !found.has(d.id));
  if (!unfound.length) return;
  const d = unfound[Math.floor(Math.random() * unfound.length)];
  oil--; hintFlashId = d.id; hintUntil = performance.now() + 2200;
  sound('hint'); msg('The oil lamp flares… look at what glimmers.');
  updateHud();
}

function updateHud() {
  counterEl.textContent = `${found.size} / ${DIFFS_PER_NIGHT} differences`;
  oilEl.textContent = 'Oil × ' + oil;
  levelEl.textContent = NIGHTS[nightIdx].name;
  hintBtn.disabled = oil <= 0;
}

function msg(text) { msgEl.textContent = text; }
function showOverlay(title, text, btn, cb) {
  ovTitle.textContent = title; ovText.innerHTML = text; ovBtn.textContent = btn;
  overlay.classList.remove('hidden');
  ovBtn.onclick = () => { cb(); };
}
function hideOverlay() { overlay.classList.add('hidden'); }

left.addEventListener('click', e => { if (!overlay.classList.contains('hidden')) return; const p = canvasToScene(e, left); tryMark(p.x, p.y); });
right.addEventListener('click', e => { if (!overlay.classList.contains('hidden')) return; const p = canvasToScene(e, right); tryMark(p.x, p.y); });
hintBtn.addEventListener('click', useHint);
window.addEventListener('keydown', e => {
  if (!overlay.classList.contains('hidden')) return;
  const step = 24;
  if (e.key === 'ArrowLeft') lantern.x = Math.max(16, lantern.x - step);
  else if (e.key === 'ArrowRight') lantern.x = Math.min(744, lantern.x + step);
  else if (e.key === 'ArrowUp') lantern.y = Math.max(16, lantern.y - step);
  else if (e.key === 'ArrowDown') lantern.y = Math.min(544, lantern.y + step);
  else if (e.key === 'Enter') tryMark(lantern.x, lantern.y);
  else if (e.key === 'h' || e.key === 'H') useHint();
  else return;
  e.preventDefault();
});

ovBtn.onclick = () => {
  started = true;
  hideOverlay();
  updateHud();
};

const demoN = parseInt(new URLSearchParams(location.search).get('demo') || '0', 10);
if (demoN > 0) {
  started = true;
  overlay.classList.add('hidden');
  const pool = DIFF_DEFS.slice();
  const n = Math.min(demoN, pool.length);
  for (let i = 0; i < n; i++) {
    const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    found.add(d.id);
  }
}
updateHud();
requestAnimationFrame(draw);
