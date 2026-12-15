// TWIN KEEPS — a spot-the-difference night watch. Two canvases render the same
// seeded canal scene; seven properties differ. Original art, all canvas-drawn.

// ---------- seeded rng ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- audio (WebAudio, no files) ----------
let actx = null;
export function sound(kind) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    o.connect(g); g.connect(actx.destination);
    if (kind === 'found') { o.type = 'triangle'; o.frequency.setValueAtTime(660, t); o.frequency.exponentialRampToValueAtTime(990, t + 0.12); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.start(t); o.stop(t + 0.4); }
    else if (kind === 'wrong') { o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.start(t); o.stop(t + 0.22); }
    else if (kind === 'hint') { o.type = 'sine'; o.frequency.setValueAtTime(440, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.3); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.start(t); o.stop(t + 0.55); }
    else if (kind === 'win') { o.type = 'triangle'; [523, 659, 784, 1046].forEach((f, i) => { const oo = actx.createOscillator(), gg = actx.createGain(); oo.connect(gg); gg.connect(actx.destination); oo.type = 'triangle'; oo.frequency.setValueAtTime(f, t + i * 0.12); gg.gain.setValueAtTime(0.12, t + i * 0.12); gg.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.4); oo.start(t + i * 0.12); oo.stop(t + i * 0.12 + 0.45); }); }
  } catch (e) { /* audio unavailable */ }
}

// ---------- levels ----------
export const DIFFS_PER_NIGHT = 7;
export const NIGHTS = [
  { name: 'Night 1', seed: 20261215, oil: 3, moon: '#f2d98c', door: '#b5443a', windowLit: '#ffca6b', boatFlag: true, cat: true, lampLit: true, extraStar: false },
  { name: 'Night 2', seed: 777001, oil: 3, moon: '#f2d98c', door: '#3f7a4e', windowLit: '#ffca6b', boatFlag: true, cat: true, lampLit: true, extraStar: true },
  { name: 'Night 3', seed: 991133, oil: 2, moon: '#dfe8ff', door: '#b5443a', windowLit: '#9fe3ff', boatFlag: false, cat: false, lampLit: true, extraStar: false },
];
// each diff: id, label, x, y (scene coords shared by both canvases), and which property flips
export const DIFF_DEFS = [
  { id: 'window', label: 'a lit window changed colour', x: 688, y: 253, r: 26, prop: 'windowLit', a: '#ffca6b', b: '#9fe3ff' },
  { id: 'moon', label: 'the moon changed colour', x: 620, y: 78, r: 40, prop: 'moon', a: '#f2d98c', b: '#dfe8ff' },
  { id: 'flag', label: 'the boat lost its flag', x: 178, y: 442, r: 24, prop: 'boatFlag', a: true, b: false },
  { id: 'cat', label: 'the dock cat wandered off', x: 356, y: 500, r: 30, prop: 'cat', a: true, b: false },
  { id: 'lamp', label: 'the street lamp went dark', x: 472, y: 268, r: 26, prop: 'lampLit', a: true, b: false },
  { id: 'door', label: 'a door was repainted', x: 291, y: 328, r: 24, prop: 'door', a: '#b5443a', b: '#3f7a4e' },
  { id: 'star', label: 'a new star appeared', x: 130, y: 120, r: 22, prop: 'extraStar', a: false, b: true },
];

// variant: object with each diff prop set to a or b. base uses all-a; the right canvas flips each diff.
export function variantOf(base, flip) {
  const v = Object.assign({}, base);
  for (const d of DIFF_DEFS) v[d.prop] = flip ? d.b : d.a;
  return v;
}

// ---------- scene painter ----------
const W = 760, H = 560;

export function paint(ctx, v, seed) {
  const rnd = mulberry32(seed);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, '#141230'); sky.addColorStop(1, '#3c2f5e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 380);
  // stars
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W, y = rnd() * 300, s = rnd() * 1.6 + 0.4;
    ctx.fillStyle = 'rgba(244,234,216,' + (0.25 + rnd() * 0.6).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  // the tell-tale star (diff)
  if (v.extraStar) {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(130, 120, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,122,.25)';
    ctx.beginPath(); ctx.arc(130, 120, 11, 0, Math.PI * 2); ctx.fill();
  }
  // moon
  ctx.fillStyle = v.moon;
  ctx.beginPath(); ctx.arc(620, 78, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.beginPath(); ctx.arc(606, 70, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(630, 90, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(242,217,140,0.08)';
  ctx.beginPath(); ctx.arc(620, 78, 58, 0, Math.PI * 2); ctx.fill();
  // far hills
  ctx.fillStyle = '#241d3e';
  ctx.beginPath(); ctx.moveTo(0, 320);
  ctx.quadraticCurveTo(180, 260, 380, 318);
  ctx.quadraticCurveTo(560, 250, 760, 316);
  ctx.lineTo(W, 380); ctx.lineTo(0, 380); ctx.closePath(); ctx.fill();

  // water
  const wat = ctx.createLinearGradient(0, 380, 0, H);
  wat.addColorStop(0, '#1b2440'); wat.addColorStop(1, '#10182c');
  ctx.fillStyle = wat; ctx.fillRect(0, 380, W, H - 380);
  // moon & lamp reflections
  ctx.fillStyle = 'rgba(242,217,140,0.14)';
  for (let i = 0; i < 5; i++) ctx.fillRect(600 + (i % 2) * 14, 392 + i * 22, 36 - i * 4, 6);
  ctx.fillStyle = 'rgba(255,202,107,0.16)';
  for (let i = 0; i < 4; i++) ctx.fillRect(436 + (i % 2) * 10, 396 + i * 24, 22 - i * 3, 5);
  ctx.strokeStyle = 'rgba(126,200,201,0.10)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const y = 395 + i * 26 + rnd() * 8; ctx.beginPath(); ctx.moveTo(rnd() * 200, y); ctx.lineTo(rnd() * 160 + 480, y); ctx.stroke(); }

  // quay / dock
  ctx.fillStyle = '#4c4066'; ctx.fillRect(0, 356, W, 26);
  ctx.fillStyle = '#5d5079'; ctx.fillRect(0, 356, W, 6);
  for (let x = 20; x < W; x += 44) { ctx.fillStyle = 'rgba(26,22,38,0.45)'; ctx.fillRect(x, 364, 22, 3); }

  // houses row
  const houses = [
    { x: 40, w: 150, h: 210, body: '#6e5a8e', roof: '#4a3a68' },
    { x: 206, w: 170, h: 250, body: '#8e6e5a', roof: '#684a3a' },
    { x: 392, w: 140, h: 190, body: '#5a7d8e', roof: '#3a5a68' },
    { x: 548, w: 180, h: 240, body: '#7d8e5a', roof: '#54683a' },
  ];
  for (const hs of houses) {
    const top = 356 - hs.h;
    ctx.fillStyle = hs.body; ctx.fillRect(hs.x, top, hs.w, hs.h);
    // roof
    ctx.fillStyle = hs.roof;
    ctx.beginPath(); ctx.moveTo(hs.x - 10, top); ctx.lineTo(hs.x + hs.w / 2, top - 34); ctx.lineTo(hs.x + hs.w + 10, top); ctx.closePath(); ctx.fill();
    // chimney
    ctx.fillStyle = hs.roof; ctx.fillRect(hs.x + hs.w - 40, top - 62, 18, 34);
    ctx.fillStyle = 'rgba(200,200,220,0.25)';
    ctx.beginPath(); ctx.arc(hs.x + hs.w - 31, top - 74, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hs.x + hs.w - 27, top - 88, 6, 0, Math.PI * 2); ctx.fill();
    // windows (2 rows)
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const wx = hs.x + 20 + c * ((hs.w - 60) / 2) - 14;
      const wy = top + 34 + r * 84;
      const lit = (r + c + hs.x) % 3 !== 0;
      ctx.fillStyle = lit ? (hs.x === 548 && r === 1 && c === 2 ? v.windowLit : '#ffca6b') : '#2a2440';
      ctx.fillRect(wx, wy, 28, 38);
      ctx.strokeStyle = 'rgba(26,22,38,0.8)'; ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, 28, 38);
      ctx.beginPath(); ctx.moveTo(wx + 14, wy); ctx.lineTo(wx + 14, wy + 38); ctx.stroke();
      if (lit) { ctx.fillStyle = 'rgba(255,202,107,0.10)'; ctx.fillRect(wx - 5, wy - 5, 38, 48); }
    }
    // door
    const isDoorHouse = hs.x === 206;
    ctx.fillStyle = isDoorHouse ? v.door : '#3a3452';
    ctx.fillRect(hs.x + hs.w / 2 - 18, 356 - 56, 36, 56);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(hs.x + hs.w / 2 + 10, 356 - 28, 3, 0, Math.PI * 2); ctx.fill();
  }

  // street lamp (diff: lit or dark)
  ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(452, 356); ctx.lineTo(452, 280); ctx.stroke();
  ctx.strokeStyle = '#2a2440'; ctx.beginPath(); ctx.moveTo(452, 280); ctx.quadraticCurveTo(452, 262, 470, 262); ctx.stroke();
  if (v.lampLit) {
    ctx.fillStyle = '#ffca6b';
    ctx.beginPath(); ctx.arc(472, 268, 12, 0, Math.PI * 2); ctx.fill();
    const glow = ctx.createRadialGradient(472, 268, 4, 472, 268, 46);
    glow.addColorStop(0, 'rgba(255,202,107,0.55)'); glow.addColorStop(1, 'rgba(255,202,107,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(472, 268, 46, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#4a4460';
    ctx.beginPath(); ctx.arc(472, 268, 12, 0, Math.PI * 2); ctx.fill();
  }

  // boat (diff: flag)
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.moveTo(100, 470); ctx.lineTo(240, 470); ctx.lineTo(220, 500); ctx.lineTo(120, 500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e5a44'; ctx.fillRect(158, 432, 8, 38);
  if (v.boatFlag) {
    ctx.fillStyle = '#e8a13d';
    ctx.beginPath(); ctx.moveTo(166, 432); ctx.lineTo(200, 442); ctx.lineTo(166, 452); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(100, 502, 140, 4);

  // cat on the dock (diff: present or absent)
  if (v.cat) {
    ctx.fillStyle = '#2a2440';
    ctx.beginPath(); ctx.ellipse(356, 502, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(378, 490, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(371, 483); ctx.lineTo(374, 474); ctx.lineTo(378, 483); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(380, 483); ctx.lineTo(384, 474); ctx.lineTo(386, 483); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(336, 500); ctx.quadraticCurveTo(324, 494, 328, 484); ctx.stroke();
    ctx.fillStyle = '#7ec8c9';
    ctx.beginPath(); ctx.arc(381, 488, 2, 0, Math.PI * 2); ctx.fill();
  }

  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 480);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,6,16,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
