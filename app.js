/* IronLog — offline gym tracker. All data lives in localStorage on this device. */
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 86400000;
const fmtNum = n => (Math.round(n * 10) / 10).toLocaleString();
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtShort = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtDur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const e1rm = (w, r) => (!w || !r) ? 0 : r === 1 ? w : w * (1 + r / 30); // Epley
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const startOfWeek = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; return d.getTime() - dow * DAY; };

/* ---------- exercise library ---------- */
const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Cardio'];
const BASE_EXERCISES = [
  ['bench', 'Bench Press', 'Chest', 'Barbell'], ['incline-bench', 'Incline Bench Press', 'Chest', 'Barbell'],
  ['db-bench', 'Dumbbell Bench Press', 'Chest', 'Dumbbell'], ['incline-db', 'Incline Dumbbell Press', 'Chest', 'Dumbbell'],
  ['db-fly', 'Dumbbell Fly', 'Chest', 'Dumbbell'], ['cable-fly', 'Cable Crossover', 'Chest', 'Cable'],
  ['pushup', 'Push-up', 'Chest', 'Bodyweight'], ['dips', 'Dips', 'Chest', 'Bodyweight'], ['pec-deck', 'Pec Deck', 'Chest', 'Machine'],
  ['deadlift', 'Deadlift', 'Back', 'Barbell'], ['row', 'Barbell Row', 'Back', 'Barbell'], ['db-row', 'Dumbbell Row', 'Back', 'Dumbbell'],
  ['pullup', 'Pull-up', 'Back', 'Bodyweight'], ['chinup', 'Chin-up', 'Back', 'Bodyweight'], ['lat-pulldown', 'Lat Pulldown', 'Back', 'Cable'],
  ['cable-row', 'Seated Cable Row', 'Back', 'Cable'], ['tbar-row', 'T-Bar Row', 'Back', 'Barbell'], ['shrug', 'Shrug', 'Back', 'Dumbbell'],
  ['ohp', 'Overhead Press', 'Shoulders', 'Barbell'], ['db-ohp', 'Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell'],
  ['lateral-raise', 'Lateral Raise', 'Shoulders', 'Dumbbell'], ['front-raise', 'Front Raise', 'Shoulders', 'Dumbbell'],
  ['face-pull', 'Face Pull', 'Shoulders', 'Cable'], ['rear-delt', 'Reverse Fly', 'Shoulders', 'Dumbbell'], ['arnold', 'Arnold Press', 'Shoulders', 'Dumbbell'],
  ['curl', 'Barbell Curl', 'Biceps', 'Barbell'], ['db-curl', 'Dumbbell Curl', 'Biceps', 'Dumbbell'], ['hammer', 'Hammer Curl', 'Biceps', 'Dumbbell'],
  ['preacher', 'Preacher Curl', 'Biceps', 'Machine'], ['cable-curl', 'Cable Curl', 'Biceps', 'Cable'],
  ['pushdown', 'Triceps Pushdown', 'Triceps', 'Cable'], ['skull', 'Skull Crusher', 'Triceps', 'Barbell'],
  ['oh-ext', 'Overhead Triceps Extension', 'Triceps', 'Dumbbell'], ['cgbp', 'Close-Grip Bench Press', 'Triceps', 'Barbell'],
  ['squat', 'Back Squat', 'Legs', 'Barbell'], ['front-squat', 'Front Squat', 'Legs', 'Barbell'], ['leg-press', 'Leg Press', 'Legs', 'Machine'],
  ['lunge', 'Walking Lunge', 'Legs', 'Dumbbell'], ['bss', 'Bulgarian Split Squat', 'Legs', 'Dumbbell'], ['leg-ext', 'Leg Extension', 'Legs', 'Machine'],
  ['leg-curl', 'Leg Curl', 'Legs', 'Machine'], ['rdl', 'Romanian Deadlift', 'Legs', 'Barbell'], ['calf', 'Standing Calf Raise', 'Legs', 'Machine'],
  ['goblet', 'Goblet Squat', 'Legs', 'Dumbbell'], ['hip-thrust', 'Hip Thrust', 'Glutes', 'Barbell'], ['glute-bridge', 'Glute Bridge', 'Glutes', 'Bodyweight'],
  ['cable-kick', 'Cable Kickback', 'Glutes', 'Cable'], ['plank', 'Plank (seconds)', 'Core', 'Bodyweight'], ['crunch', 'Crunch', 'Core', 'Bodyweight'],
  ['hanging-raise', 'Hanging Leg Raise', 'Core', 'Bodyweight'], ['cable-crunch', 'Cable Crunch', 'Core', 'Cable'], ['ab-wheel', 'Ab Wheel Rollout', 'Core', 'Bodyweight'],
  ['russian-twist', 'Russian Twist', 'Core', 'Bodyweight'], ['run', 'Treadmill Run (minutes)', 'Cardio', 'Machine'],
  ['bike', 'Stationary Bike (minutes)', 'Cardio', 'Machine'], ['row-erg', 'Rowing Machine (minutes)', 'Cardio', 'Machine'],
  ['jump-rope', 'Jump Rope (minutes)', 'Cardio', 'Bodyweight'], ['kb-swing', 'Kettlebell Swing', 'Glutes', 'Kettlebell'],
].map(([id, name, muscle, equip]) => ({ id, name, muscle, equip }));

const PRESET_TEMPLATES = [
  { id: 'p-push', name: 'Push Day', preset: true, exercises: [['bench', 4, 6], ['ohp', 3, 8], ['incline-db', 3, 10], ['lateral-raise', 3, 15], ['pushdown', 3, 12]] },
  { id: 'p-pull', name: 'Pull Day', preset: true, exercises: [['deadlift', 3, 5], ['pullup', 3, 8], ['row', 3, 8], ['face-pull', 3, 15], ['db-curl', 3, 12]] },
  { id: 'p-legs', name: 'Leg Day', preset: true, exercises: [['squat', 4, 6], ['rdl', 3, 8], ['leg-press', 3, 12], ['leg-curl', 3, 12], ['calf', 4, 15]] },
  { id: 'p-full-a', name: 'Full Body A', preset: true, exercises: [['squat', 3, 5], ['bench', 3, 5], ['row', 3, 8], ['plank', 3, 45]] },
  { id: 'p-full-b', name: 'Full Body B', preset: true, exercises: [['deadlift', 3, 5], ['ohp', 3, 5], ['lat-pulldown', 3, 10], ['hanging-raise', 3, 12]] },
  { id: 'p-upper', name: 'Upper Body', preset: true, exercises: [['bench', 4, 8], ['cable-row', 4, 10], ['db-ohp', 3, 10], ['lat-pulldown', 3, 12], ['hammer', 3, 12], ['oh-ext', 3, 12]] },
  { id: 'p-lower', name: 'Lower Body', preset: true, exercises: [['front-squat', 4, 8], ['hip-thrust', 3, 10], ['bss', 3, 10], ['leg-ext', 3, 15], ['calf', 3, 15]] },
].map(t => ({ ...t, exercises: t.exercises.map(([exId, sets, reps]) => ({ exId, sets, reps })) }));

/* ---------- state ---------- */
const KEY = 'ironlog.v1';
const DEFAULTS = { settings: { unit: 'kg', rest: 90, weeklyGoal: 3, theme: 'auto', sound: true }, workouts: [], templates: [], customExercises: [], bodyweight: [], active: null };
let S = load();
function load() {
  try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw) return { ...DEFAULTS, ...raw, settings: { ...DEFAULTS.settings, ...raw.settings } }; } catch (e) { }
  return structuredClone(DEFAULTS);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save — storage full or blocked'); } }

const allExercises = () => [...BASE_EXERCISES, ...S.customExercises];
const exById = id => allExercises().find(e => e.id === id) || { id, name: 'Unknown exercise', muscle: 'Other', equip: '' };
const allTemplates = () => [...S.templates, ...PRESET_TEMPLATES];
const unit = () => S.settings.unit;
const doneSets = ex => ex.sets.filter(s => s.done && (+s.r > 0));
const workoutVolume = w => w.exercises.reduce((a, ex) => a + doneSets(ex).reduce((b, s) => b + (+s.w || 0) * (+s.r || 0), 0), 0);
const sortedWorkouts = () => [...S.workouts].sort((a, b) => b.start - a.start);

function lastSetsFor(exId, excludeId) {
  for (const w of sortedWorkouts()) {
    if (w.id === excludeId) continue;
    const ex = w.exercises.find(e => e.exId === exId);
    if (ex && doneSets(ex).length) return doneSets(ex);
  }
  return null;
}
function exerciseHistory(exId) { // oldest → newest
  const out = [];
  for (const w of [...S.workouts].sort((a, b) => a.start - b.start)) {
    const sets = w.exercises.filter(e => e.exId === exId).flatMap(doneSets);
    if (!sets.length) continue;
    const best = sets.reduce((m, s) => e1rm(+s.w, +s.r) > e1rm(+m.w, +m.r) ? s : m, sets[0]);
    out.push({ t: w.start, wid: w.id, sets, best, e1rm: e1rm(+best.w, +best.r), maxW: Math.max(...sets.map(s => +s.w || 0)), vol: sets.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0) });
  }
  return out;
}
function allPRs() { // list of {exId, t, e1rm, set}
  const prs = [];
  const exIds = new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId)));
  for (const id of exIds) {
    let best = 0;
    for (const h of exerciseHistory(id)) if (h.e1rm > best + 0.01) { if (best > 0) prs.push({ exId: id, t: h.t, e1rm: h.e1rm, set: h.best, wid: h.wid }); best = h.e1rm; }
  }
  return prs.sort((a, b) => b.t - a.t);
}
function weekStreak() {
  const weeks = new Set(S.workouts.map(w => startOfWeek(w.start)));
  let wk = startOfWeek(Date.now()), n = 0;
  if (!weeks.has(wk)) wk -= 7 * DAY; // current week not done yet shouldn't break the streak
  while (weeks.has(wk)) { n++; wk -= 7 * DAY; }
  return n;
}

/* ---------- UI primitives ---------- */
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2200); }
function openModal(html) { $('#modal-card').innerHTML = html; $('#modal').classList.remove('hidden'); document.body.style.overflow = 'hidden'; const f = $('#modal-card [autofocus]'); if (f) f.focus(); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modal-card').innerHTML = ''; document.body.style.overflow = ''; modalCtx = null; }
let modalCtx = null;
function applyTheme() { const t = S.settings.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- charts (canvas, no deps) ---------- */
function setupCanvas(c) {
  const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  c.width = w * dpr; c.height = h * dpr; const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); return { ctx, w, h };
}
function lineChart(c, pts, label = '') {
  if (!c) return; const { ctx, w, h } = setupCanvas(c);
  const muted = cssVar('--muted'), border = cssVar('--border'), accent = cssVar('--accent'), surface = cssVar('--surface');
  ctx.font = '11px system-ui'; ctx.fillStyle = muted;
  if (pts.length < 1) { ctx.textAlign = 'center'; ctx.fillText('No data yet', w / 2, h / 2); return; }
  const pad = { l: 40, r: 12, t: 12, b: 24 };
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= DAY; x1 += DAY; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const span = (y1 - y0) || Math.max(1, y1 * 0.1); y0 -= span * 0.15; y1 += span * 0.15;
  const X = x => pad.l + (x - x0) / (x1 - x0) * (w - pad.l - pad.r), Y = y => pad.t + (1 - (y - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3, y = Y(v); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke(); ctx.fillText(fmtNum(v), pad.l - 6, y); }
  ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(fmtShort(x0), pad.l, h - pad.b + 7); ctx.textAlign = 'right'; ctx.fillText(fmtShort(x1), w - pad.r, h - pad.b + 7);
  const g = ctx.createLinearGradient(0, pad.t, 0, h - pad.b); g.addColorStop(0, accent + '55'); g.addColorStop(1, accent + '00');
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y)));
  ctx.lineTo(X(pts[pts.length - 1].x), h - pad.b); ctx.lineTo(X(pts[0].x), h - pad.b); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))); ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  for (const p of pts) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3.5, 0, 7); ctx.fillStyle = surface; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke(); }
  const last = pts[pts.length - 1]; ctx.fillStyle = accent; ctx.font = '700 12px system-ui'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.fillText(fmtNum(last.y) + (label ? ' ' + label : ''), Math.min(X(last.x) + 4, w - pad.r), Y(last.y) - 6);
}
function barChart(c, bars) {
  if (!c) return; const { ctx, w, h } = setupCanvas(c);
  const muted = cssVar('--muted'), accent = cssVar('--accent'), soft = cssVar('--surface-2');
  const pad = { l: 8, r: 8, t: 18, b: 22 }, max = Math.max(1, ...bars.map(b => b.v));
  const bw = (w - pad.l - pad.r) / bars.length;
  ctx.font = '10px system-ui'; ctx.textAlign = 'center';
  bars.forEach((b, i) => {
    const x = pad.l + i * bw + bw * 0.18, bh = (h - pad.t - pad.b) * b.v / max, y = h - pad.b - bh;
    ctx.fillStyle = soft; ctx.fillRect(x, pad.t, bw * 0.64, h - pad.t - pad.b);
    ctx.fillStyle = i === bars.length - 1 ? accent : accent + 'aa'; ctx.fillRect(x, y, bw * 0.64, bh);
    ctx.fillStyle = muted; ctx.textBaseline = 'top'; if (bw > 34 || (bars.length - 1 - i) % 2 === 0) ctx.fillText(b.label, x + bw * 0.32, h - pad.b + 6);
    if (b.v && bars.length <= 12 && bw > 26) { ctx.textBaseline = 'bottom'; ctx.fillText(b.v >= 1000 ? (b.v / 1000).toFixed(1) + 'k' : Math.round(b.v), x + bw * 0.32, y - 2); }
  });
}
function ring(pct, label) {
  const r = 40, c = 2 * Math.PI * r, p = Math.min(1, pct);
  return `<svg class="ring" viewBox="0 0 96 96"><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="10"/>
  <circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 48 48)"/>
  <text x="48" y="54" text-anchor="middle" font-size="18" font-weight="800" fill="var(--text)">${label}</text></svg>`;
}

/* ---------- rest timer ---------- */
let rest = { end: 0, total: 0, iv: null };
let audioCtx;
function beep(times = 3) {
  if (!S.settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination); const t = audioCtx.currentTime + i * 0.25; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.start(t); o.stop(t + 0.2); }
  } catch (e) { }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function startRest(sec = S.settings.rest) {
  if (!sec) return; rest.total = sec; rest.end = Date.now() + sec * 1000; $('#restbar').classList.remove('hidden');
  clearInterval(rest.iv); rest.iv = setInterval(tickRest, 250); tickRest();
}
function tickRest() {
  const left = (rest.end - Date.now()) / 1000;
  if (left <= 0) { stopRest(); beep(); toast('Rest over — next set! 💪'); return; }
  $('#rest-time').textContent = clock(Math.ceil(left)); $('#rest-fill').style.width = (100 - left / rest.total * 100) + '%';
}
function stopRest() { clearInterval(rest.iv); rest.iv = null; $('#restbar').classList.add('hidden'); }

/* ---------- workout lifecycle ---------- */
function startWorkout(fromTemplate, name) {
  if (S.active && !confirm('You have a workout in progress. Discard it and start a new one?')) return;
  const w = { id: uid(), name: name || (fromTemplate ? fromTemplate.name : defaultName()), start: Date.now(), notes: '', templateId: fromTemplate?.id || null, exercises: [] };
  if (fromTemplate) for (const te of fromTemplate.exercises) w.exercises.push(makeEx(te.exId, te.sets, te.reps));
  S.active = w; save(); route = 'train'; location.hash = '#/train'; render(); window.scrollTo(0, 0);
}
function defaultName() { const h = new Date().getHours(); return h < 12 ? 'Morning Workout' : h < 17 ? 'Afternoon Workout' : 'Evening Workout'; }
function makeEx(exId, nSets = 3, reps = '') {
  const prev = lastSetsFor(exId);
  const sets = Array.from({ length: nSets }, (_, i) => { const p = prev?.[i] || prev?.[prev.length - 1]; return { w: p ? p.w : '', r: p ? p.r : (reps || ''), done: false }; });
  return { exId, sets, note: '' };
}
function finishWorkout() {
  const w = S.active; if (!w) return;
  const hasDone = w.exercises.some(e => doneSets(e).length);
  if (!hasDone) { if (confirm('No sets are checked off. Discard this workout?')) { S.active = null; save(); stopRest(); render(); } return; }
  // keep only completed sets
  w.exercises = w.exercises.map(e => ({ ...e, sets: doneSets(e) })).filter(e => e.sets.length);
  w.end = Date.now();
  const before = new Map(); for (const e of w.exercises) { const h = exerciseHistory(e.exId); before.set(e.exId, h.length ? Math.max(...h.map(x => x.e1rm)) : 0); }
  S.workouts.push(w); S.active = null; save(); stopRest();
  const prs = w.exercises.filter(e => { const b = Math.max(...e.sets.map(s => e1rm(+s.w, +s.r))); return before.get(e.exId) > 0 && b > before.get(e.exId) + 0.01; });
  route = 'history'; location.hash = '#/history'; render();
  openModal(`<div class="empty"><div class="big">🏆</div><h2>Workout complete!</h2>
    <p>${esc(w.name)} · ${fmtDur(w.end - w.start)} · ${fmtNum(workoutVolume(w))} ${unit()} lifted · ${w.exercises.reduce((a, e) => a + e.sets.length, 0)} sets</p>
    ${prs.length ? `<p><strong>New personal records:</strong><br>${prs.map(e => '🔥 ' + esc(exById(e.exId).name)).join('<br>')}</p>` : ''}
    <button class="btn primary block" data-action="modal-close">Nice</button></div>`);
}

/* ---------- exercise picker ---------- */
function openPicker(onPick, multi = false) {
  modalCtx = { onPick, multi, q: '', m: 'All', picked: new Set() };
  renderPicker();
}
function renderPicker() {
  const c = modalCtx; const q = c.q.toLowerCase();
  const list = allExercises().filter(e => (c.m === 'All' || e.muscle === c.m) && e.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  const html = `<div class="row between"><h2>Add exercise${c.multi ? 's' : ''}</h2><button class="del-x" data-action="modal-close" aria-label="Close">✕</button></div>
    <input id="picker-q" placeholder="Search exercises…" value="${esc(c.q)}" autocomplete="off">
    <div class="chips" style="margin-top:10px">${['All', ...MUSCLES].map(m => `<button class="chip ${c.m === m ? 'on' : ''}" data-action="picker-muscle" data-m="${m}">${m}</button>`).join('')}</div>
    <div id="picker-list">${list.map(e => `<div class="list-item" data-action="picker-pick" data-id="${esc(e.id)}">
      <div class="avatar">${esc(e.name[0])}</div><div class="grow"><div><strong>${esc(e.name)}</strong></div><div class="small muted">${esc(e.muscle)} · ${esc(e.equip)}</div></div>
      <span class="${c.picked.has(e.id) ? 'badge pr' : 'chev'}">${c.picked.has(e.id) ? '✓ Added' : '+'}</span></div>`).join('') || '<p class="empty">No matches. Create a custom exercise under More → Exercises.</p>'}</div>
    ${c.multi ? `<div style="position:sticky;bottom:0;padding-top:10px;background:var(--surface)"><button class="btn primary block" data-action="picker-done">Add ${c.picked.size || ''} selected</button></div>` : ''}`;
  const hadFocus = document.activeElement?.id === 'picker-q';
  $('#modal-card').innerHTML = html; $('#modal').classList.remove('hidden'); document.body.style.overflow = 'hidden';
  if (hadFocus || !c.rendered) { const i = $('#picker-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  c.rendered = true;
}

/* ---------- views ---------- */
const views = {};
let route = 'home', routeArg = null, intervalTimer = null, elapsedIv = null;

views.home = () => {
  const now = Date.now(), wkStart = startOfWeek(now);
  const thisWeek = S.workouts.filter(w => w.start >= wkStart);
  const goal = S.settings.weeklyGoal;
  const volWeek = thisWeek.reduce((a, w) => a + workoutVolume(w), 0);
  const last = sortedWorkouts()[0];
  const prs = allPRs().slice(0, 5);
  const bw = [...S.bodyweight].sort((a, b) => b.t - a.t)[0];
  const hello = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const days = Array.from({ length: 7 }, (_, i) => { const d0 = wkStart + i * DAY; const did = S.workouts.some(w => w.start >= d0 && w.start < d0 + DAY); return `<div style="text-align:center;flex:1"><div class="small muted">${'MTWTFSS'[i]}</div><div style="margin:4px auto 0;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;${did ? 'background:var(--accent);color:#fff' : d0 <= now && now < d0 + DAY ? 'border:2px solid var(--accent)' : 'background:var(--surface-2)'}">${did ? '✓' : new Date(d0).getDate()}</div></div>`; }).join('');
  return `
    <h1>${hello} 👋</h1>
    ${S.active ? `<a href="#/train" class="card row" style="text-decoration:none;border-color:var(--accent)"><div class="avatar">▶</div><div class="grow"><strong>${esc(S.active.name)}</strong><div class="small muted">In progress · <span data-elapsed>${clock((now - S.active.start) / 1000)}</span></div></div><span class="btn primary sm">Resume</span></a>` : ''}
    <div class="card row">
      ${ring(thisWeek.length / goal, `${thisWeek.length}/${goal}`)}
      <div class="grow"><h3>Weekly goal</h3><div class="muted small">${thisWeek.length >= goal ? 'Goal smashed this week. 🔥' : `${goal - thisWeek.length} more workout${goal - thisWeek.length > 1 ? 's' : ''} to hit your goal.`}</div>
      <div class="row" style="margin-top:10px;gap:2px">${days}</div></div>
    </div>
    <div class="grid-stats">
      <div class="stat"><div class="label">Week streak</div><div class="value">${weekStreak()} <small>wks</small></div></div>
      <div class="stat"><div class="label">Workouts</div><div class="value">${S.workouts.length}</div></div>
      <div class="stat"><div class="label">Volume (wk)</div><div class="value">${volWeek >= 10000 ? fmtNum(volWeek / 1000) + '<small>k</small>' : fmtNum(volWeek)} <small>${unit()}</small></div></div>
      <div class="stat"><div class="label">Body weight</div><div class="value">${bw ? fmtNum(bw.w) + ` <small>${unit()}</small>` : '—'}</div></div>
    </div>
    ${!S.active ? `<div class="btn-row"><button class="btn primary" data-action="start-empty">＋ Start empty workout</button><a class="btn" href="#/train">Choose routine</a></div>` : ''}
    <h2>Quick start</h2>
    <div class="chips">${allTemplates().slice(0, 8).map(t => `<button class="chip" data-action="start-template" data-id="${t.id}">${esc(t.name)}</button>`).join('')}</div>
    ${last ? `<h2>Last workout</h2>${workoutCard(last, false)}` : `<div class="card empty"><div class="big">🏋️</div><p>No workouts yet. Start one above — your history, PRs and charts will appear here.</p></div>`}
    ${prs.length ? `<h2>Recent PRs</h2><div class="card tight">${prs.map(p => `<div class="list-item" data-action="ex-detail" data-id="${esc(p.exId)}"><div class="avatar">🏆</div><div class="grow"><strong>${esc(exById(p.exId).name)}</strong><div class="small muted">${fmtShort(p.t)} · ${fmtNum(+p.set.w)} ${unit()} × ${p.set.r}</div></div><span class="badge pr">e1RM ${fmtNum(p.e1rm)}</span></div>`).join('')}</div>` : ''}
  `;
};

views.train = () => {
  const w = S.active;
  if (!w) {
    return `<h1>Start a workout</h1>
      <button class="btn primary block" data-action="start-empty">＋ Start empty workout</button>
      <h2>My routines</h2>
      ${S.templates.length ? S.templates.map(templateCard).join('') : `<div class="card muted small">No custom routines yet. <a href="#/templates">Create one</a> or save a finished workout as a routine from History.</div>`}
      <h2>Programs</h2>${PRESET_TEMPLATES.map(templateCard).join('')}`;
  }
  const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0), done = w.exercises.reduce((a, e) => a + doneSets(e).length, 0);
  return `
    <div class="workout-head">
      <div class="row"><input class="title grow" data-field="wname" value="${esc(w.name)}" aria-label="Workout name"><span class="timer-big" data-elapsed>${clock((Date.now() - w.start) / 1000)}</span></div>
      <div class="row between small muted"><span>${done}/${totalSets} sets · ${fmtNum(workoutVolume(w))} ${unit()}</span>
      <span class="row" style="gap:6px"><button class="btn sm" data-action="rest-start">⏱ Rest</button><button class="btn good sm" data-action="finish">Finish</button></span></div>
    </div>
    ${w.exercises.map((ex, i) => {
      const e = exById(ex.exId), prev = lastSetsFor(ex.exId, w.id);
      return `<div class="card ex-card">
        <h3><a href="#" data-action="ex-detail" data-id="${esc(ex.exId)}">${esc(e.name)}</a>
          <span class="row" style="gap:2px"><button class="del-x" data-action="ex-move" data-i="${i}" data-d="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>↑</button><button class="del-x" data-action="ex-move" data-i="${i}" data-d="1" aria-label="Move down" ${i === w.exercises.length - 1 ? 'disabled' : ''}>↓</button><button class="del-x" data-action="ex-remove" data-i="${i}" aria-label="Remove exercise">🗑</button></span></h3>
        <input class="small" data-field="exnote" data-i="${i}" placeholder="Note (seat height, grip, cues…)" value="${esc(ex.note)}" style="padding:6px 9px">
        <table class="sets"><thead><tr><th>Set</th><th>Previous</th><th>${unit()}</th><th>Reps</th><th>✓</th><th></th></tr></thead><tbody>
        ${ex.sets.map((s, j) => `<tr class="${s.done ? 'done' : ''}">
          <td class="setnum">${j + 1}</td>
          <td class="prev">${prev?.[j] ? `${fmtNum(+prev[j].w)}×${prev[j].r}` : '—'}</td>
          <td><input type="number" inputmode="decimal" step="any" min="0" data-field="w" data-i="${i}" data-j="${j}" value="${esc(s.w)}" placeholder="0"></td>
          <td><input type="number" inputmode="numeric" min="0" data-field="r" data-i="${i}" data-j="${j}" value="${esc(s.r)}" placeholder="0"></td>
          <td><button class="check" data-action="set-toggle" data-i="${i}" data-j="${j}" aria-label="Mark set done">✓</button></td>
          <td><button class="del-x" data-action="set-remove" data-i="${i}" data-j="${j}" aria-label="Remove set">×</button></td></tr>`).join('')}
        </tbody></table>
        <button class="btn ghost sm block" data-action="set-add" data-i="${i}" style="margin-top:6px">＋ Add set</button>
      </div>`;
    }).join('')}
    <button class="btn primary block" data-action="ex-add">＋ Add exercises</button>
    <label class="field" style="margin-top:14px">Workout notes<textarea data-field="wnotes" rows="2" placeholder="How did it feel?">${esc(w.notes)}</textarea></label>
    <div class="btn-row" style="margin-top:14px"><button class="btn danger" data-action="discard">Discard</button><button class="btn good" data-action="finish">Finish workout</button></div>`;
};

function templateCard(t) {
  return `<div class="card"><div class="row between"><h3>${esc(t.name)}</h3><span class="row" style="gap:6px">${t.preset ? '' : `<button class="btn sm" data-action="tpl-edit" data-id="${t.id}">Edit</button>`}<button class="btn primary sm" data-action="start-template" data-id="${t.id}">Start</button></span></div>
    <div class="small muted">${t.exercises.map(e => `${esc(exById(e.exId).name)} ${e.sets}×${e.reps}`).join(' · ')}</div></div>`;
}
function workoutCard(w, full = true) {
  const sets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
  return `<div class="card"><div class="row between"><div><h3>${esc(w.name)}</h3><div class="small muted">${fmtDate(w.start)} · ${fmtDur((w.end || w.start) - w.start)} · ${sets} sets · ${fmtNum(workoutVolume(w))} ${unit()}</div></div></div>
    <table class="simple small" style="margin-top:8px"><tbody>${w.exercises.map(e => { const b = e.sets.reduce((m, s) => e1rm(+s.w, +s.r) > e1rm(+m.w, +m.r) ? s : m, e.sets[0]); return `<tr><td>${e.sets.length} × ${esc(exById(e.exId).name)}</td><td class="muted" style="text-align:right">${b ? `best ${fmtNum(+b.w)} ${unit()} × ${b.r}` : ''}</td></tr>`; }).join('')}</tbody></table>
    ${w.notes ? `<p class="small muted">📝 ${esc(w.notes)}</p>` : ''}
    ${full ? `<div class="btn-row" style="margin-top:10px"><button class="btn sm" data-action="w-repeat" data-id="${w.id}">↻ Repeat</button><button class="btn sm" data-action="w-totemplate" data-id="${w.id}">Save as routine</button><button class="btn sm danger" data-action="w-delete" data-id="${w.id}">Delete</button></div>` : ''}</div>`;
}

views.history = () => {
  const ws = sortedWorkouts();
  if (!ws.length) return `<h1>History</h1><div class="card empty"><div class="big">📅</div><p>Finished workouts will show up here.</p><button class="btn primary" data-action="start-empty">Start a workout</button></div>`;
  let html = '<h1>History</h1>', month = '';
  for (const w of ws) { const m = new Date(w.start).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); if (m !== month) { month = m; const n = ws.filter(x => new Date(x.start).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) === m).length; html += `<h2>${m} <span class="muted small">· ${n} workout${n > 1 ? 's' : ''}</span></h2>`; } html += workoutCard(w); }
  return html;
};

views.progress = () => {
  const used = [...new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId)))].map(exById).sort((a, b) => a.name.localeCompare(b.name));
  if (!routeArg || !used.find(e => e.id === routeArg)) routeArg = used[0]?.id || null;
  const h = routeArg ? exerciseHistory(routeArg) : [];
  const cutoff = Date.now() - 30 * DAY, muscleSets = {};
  for (const w of S.workouts.filter(w => w.start >= cutoff)) for (const e of w.exercises) { const m = exById(e.exId).muscle; muscleSets[m] = (muscleSets[m] || 0) + e.sets.length; }
  const maxM = Math.max(1, ...Object.values(muscleSets));
  const best = h.length ? h.reduce((m, x) => x.e1rm > m.e1rm ? x : m) : null;
  return `<h1>Progress</h1>
    <div class="card"><div class="row between"><h3>Weekly volume</h3><span class="small muted">last 12 weeks · ${unit()}</span></div><canvas class="chart" id="c-vol"></canvas></div>
    <div class="card">
      <div class="row between wrap"><h3>Strength</h3>
      ${used.length ? `<select data-field="progress-ex" style="width:auto;max-width:60%">${used.map(e => `<option value="${esc(e.id)}" ${e.id === routeArg ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>` : ''}</div>
      ${used.length ? `<p class="small muted" style="margin:4px 0">Estimated 1-rep max per session (Epley).</p><canvas class="chart" id="c-ex"></canvas>
      <div class="grid-stats" style="margin:10px 0 0"><div class="stat"><div class="label">Best e1RM</div><div class="value">${fmtNum(best.e1rm)}</div></div><div class="stat"><div class="label">Heaviest</div><div class="value">${fmtNum(Math.max(...h.map(x => x.maxW)))}</div></div><div class="stat"><div class="label">Sessions</div><div class="value">${h.length}</div></div><div class="stat"><div class="label">Best set</div><div class="value" style="font-size:18px">${fmtNum(+best.best.w)}×${best.best.r}</div></div></div>` : '<p class="empty">Log a workout to see strength trends.</p>'}
    </div>
    <div class="card"><h3>Sets per muscle · last 30 days</h3>
      ${Object.keys(muscleSets).length ? Object.entries(muscleSets).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<div class="row" style="margin:8px 0"><span style="width:84px" class="small">${m}</span><div class="bar-track"><div class="bar-h" style="width:${n / maxM * 100}%"></div></div><span class="small num" style="width:28px;text-align:right">${n}</span></div>`).join('') : '<p class="small muted">No sets in the last 30 days.</p>'}
    </div>
    <div class="card"><div class="row between"><h3>Body weight</h3><a class="btn sm" href="#/body">Log</a></div><canvas class="chart" id="c-bw"></canvas></div>`;
};
function afterProgress() {
  const wk = startOfWeek(Date.now()); const bars = [];
  for (let i = 11; i >= 0; i--) { const s = wk - i * 7 * DAY; bars.push({ label: new Date(s).getDate() + '/' + (new Date(s).getMonth() + 1), v: S.workouts.filter(w => w.start >= s && w.start < s + 7 * DAY).reduce((a, w) => a + workoutVolume(w), 0) }); }
  barChart($('#c-vol'), bars);
  if (routeArg) lineChart($('#c-ex'), exerciseHistory(routeArg).map(x => ({ x: x.t, y: Math.round(x.e1rm * 10) / 10 })), unit());
  lineChart($('#c-bw'), [...S.bodyweight].sort((a, b) => a.t - b.t).map(b => ({ x: b.t, y: +b.w })), unit());
}

views.more = () => `<h1>More</h1><div class="card tight">
  ${[['exercises', '📚', 'Exercise library', `${allExercises().length} exercises, history & custom moves`], ['templates', '📋', 'Routines', 'Build and edit your workout plans'], ['body', '⚖️', 'Body tracking', 'Weight & body-fat log with trend'], ['tools', '🧮', 'Gym tools', '1RM calculator, plate loader, interval timer'], ['settings', '⚙️', 'Settings', 'Units, rest timer, goal, backup']]
    .map(([r, i, t, d]) => `<a class="list-item" href="#/${r}"><div class="avatar">${i}</div><div class="grow"><strong>${t}</strong><div class="small muted">${d}</div></div><span class="chev">›</span></a>`).join('')}</div>
  <p class="small muted" style="text-align:center">IronLog stores everything on this device. Back up from Settings.</p>`;

let exFilter = { q: '', m: 'All' };
views.exercises = () => {
  const q = exFilter.q.toLowerCase();
  const list = allExercises().filter(e => (exFilter.m === 'All' || e.muscle === exFilter.m) && e.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  return `<h1>Exercise library</h1>
    <div class="row"><input data-field="ex-q" placeholder="Search…" value="${esc(exFilter.q)}"><button class="btn primary" data-action="ex-custom" style="white-space:nowrap">＋ Custom</button></div>
    <div class="chips" style="margin-top:10px">${['All', ...MUSCLES].map(m => `<button class="chip ${exFilter.m === m ? 'on' : ''}" data-action="exlib-muscle" data-m="${m}">${m}</button>`).join('')}</div>
    <div class="card tight" id="exlib-list">${list.map(e => { const h = exerciseHistory(e.id); return `<div class="list-item" data-action="ex-detail" data-id="${esc(e.id)}"><div class="avatar">${esc(e.name[0])}</div><div class="grow"><strong>${esc(e.name)}</strong> ${e.custom ? '<span class="badge">custom</span>' : ''}<div class="small muted">${esc(e.muscle)} · ${esc(e.equip)}${h.length ? ` · ${h.length} sessions` : ''}</div></div><span class="chev">›</span></div>`; }).join('') || '<p class="empty">No matches.</p>'}</div>`;
};
function showExDetail(id) {
  const e = exById(id), h = exerciseHistory(id);
  const best = h.length ? h.reduce((m, x) => x.e1rm > m.e1rm ? x : m) : null;
  openModal(`<div class="row between"><h2>${esc(e.name)}</h2><button class="del-x" data-action="modal-close">✕</button></div>
    <p class="muted small" style="margin-top:-6px">${esc(e.muscle)} · ${esc(e.equip)}</p>
    ${h.length ? `<div class="grid-stats"><div class="stat"><div class="label">Best e1RM</div><div class="value">${fmtNum(best.e1rm)}</div></div><div class="stat"><div class="label">Heaviest</div><div class="value">${fmtNum(Math.max(...h.map(x => x.maxW)))}</div></div><div class="stat"><div class="label">Best set</div><div class="value" style="font-size:18px">${fmtNum(+best.best.w)}×${best.best.r}</div></div><div class="stat"><div class="label">Sessions</div><div class="value">${h.length}</div></div></div>
    <canvas class="chart" id="c-exm"></canvas><h3 style="margin-top:14px">Recent sessions</h3>
    <table class="simple small"><tbody>${[...h].reverse().slice(0, 10).map(x => `<tr><td>${fmtShort(x.t)}</td><td>${x.sets.map(s => `${fmtNum(+s.w)}×${s.r}`).join(', ')}</td></tr>`).join('')}</tbody></table>`
      : '<p class="empty">No history yet for this exercise.</p>'}
    ${e.custom ? `<button class="btn danger block" style="margin-top:12px" data-action="ex-delete-custom" data-id="${esc(e.id)}">Delete custom exercise</button>` : ''}`);
  if (h.length) requestAnimationFrame(() => lineChart($('#c-exm'), h.map(x => ({ x: x.t, y: Math.round(x.e1rm * 10) / 10 })), unit()));
}

views.templates = () => `<h1>Routines</h1><button class="btn primary block" data-action="tpl-new">＋ New routine</button>
  <h2>My routines</h2>${S.templates.length ? S.templates.map(templateCard).join('') : '<p class="muted small">None yet.</p>'}
  <h2>Built-in programs</h2>${PRESET_TEMPLATES.map(templateCard).join('')}`;
function editTemplate(t) {
  modalCtx = { tpl: structuredClone(t || { id: uid(), name: '', exercises: [] }), isNew: !t };
  renderTplEditor();
}
function renderTplEditor() {
  const t = modalCtx.tpl;
  openModal(`<div class="row between"><h2>${modalCtx.isNew ? 'New' : 'Edit'} routine</h2><button class="del-x" data-action="modal-close">✕</button></div>
    <label class="field">Name<input data-field="tpl-name" value="${esc(t.name)}" placeholder="e.g. Push Day" ${modalCtx.isNew ? 'autofocus' : ''}></label>
    <div style="margin-top:12px">${t.exercises.map((e, i) => `<div class="row" style="margin-bottom:8px"><span class="grow small"><strong>${esc(exById(e.exId).name)}</strong></span>
      <input type="number" min="1" style="width:56px" data-field="tpl-sets" data-i="${i}" value="${e.sets}" aria-label="Sets"><span class="muted">×</span>
      <input type="number" min="1" style="width:56px" data-field="tpl-reps" data-i="${i}" value="${e.reps}" aria-label="Reps">
      <button class="del-x" data-action="tpl-rm" data-i="${i}">×</button></div>`).join('') || '<p class="small muted">No exercises yet.</p>'}</div>
    <button class="btn block" data-action="tpl-addex">＋ Add exercises</button>
    <div class="btn-row" style="margin-top:12px">${modalCtx.isNew ? '' : '<button class="btn danger" data-action="tpl-delete">Delete</button>'}<button class="btn primary" data-action="tpl-save">Save routine</button></div>`);
}

views.body = () => {
  const list = [...S.bodyweight].sort((a, b) => b.t - a.t);
  const first = list[list.length - 1], last = list[0];
  return `<h1>Body tracking</h1>
    <div class="card"><div class="form-grid">
      <label class="field">Date<input type="date" id="bw-date" value="${todayISO()}"></label>
      <label class="field">Weight (${unit()})<input type="number" step="0.1" inputmode="decimal" id="bw-w" placeholder="${last ? last.w : '75'}"></label>
      <label class="field">Body fat % (optional)<input type="number" step="0.1" inputmode="decimal" id="bw-bf" placeholder="—"></label>
      <div style="display:flex;align-items:flex-end"><button class="btn primary block" data-action="bw-add">Log entry</button></div></div></div>
    ${list.length > 1 ? `<div class="grid-stats"><div class="stat"><div class="label">Current</div><div class="value">${fmtNum(last.w)}</div></div><div class="stat"><div class="label">Change</div><div class="value">${last.w - first.w > 0 ? '+' : ''}${fmtNum(last.w - first.w)}</div></div><div class="stat"><div class="label">Lowest</div><div class="value">${fmtNum(Math.min(...list.map(x => x.w)))}</div></div><div class="stat"><div class="label">Highest</div><div class="value">${fmtNum(Math.max(...list.map(x => x.w)))}</div></div></div>` : ''}
    <div class="card"><h3>Trend</h3><canvas class="chart" id="c-bw2"></canvas></div>
    ${list.length ? `<div class="card tight"><table class="simple"><thead><tr><th>Date</th><th>Weight</th><th>BF%</th><th></th></tr></thead><tbody>${list.map(b => `<tr><td>${fmtDate(b.t)}</td><td class="num">${fmtNum(b.w)} ${unit()}</td><td class="num">${b.bf ? fmtNum(b.bf) + '%' : '—'}</td><td style="text-align:right"><button class="del-x" data-action="bw-del" data-id="${b.id}">×</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
};

let tool = { orm: { w: 100, r: 5 }, plate: { target: 100 }, iv: { work: 40, rest: 20, rounds: 8 } };
views.tools = () => {
  const est = e1rm(+tool.orm.w, +tool.orm.r);
  return `<h1>Gym tools</h1>
  <div class="card"><h3>1-rep max calculator</h3><div class="form-grid">
    <label class="field">Weight (${unit()})<input type="number" step="any" data-field="orm-w" value="${tool.orm.w}"></label>
    <label class="field">Reps<input type="number" min="1" max="30" data-field="orm-r" value="${tool.orm.r}"></label></div>
    <div id="orm-out">${ormTable(est)}</div></div>
  <div class="card"><h3>Plate calculator</h3>
    <label class="field">Target weight (${unit()}) — bar ${unit() === 'kg' ? 20 : 45} ${unit()}<input type="number" step="any" data-field="plate-t" value="${tool.plate.target}"></label>
    <div id="plate-out">${plateViz(+tool.plate.target)}</div></div>
  <div class="card"><h3>Interval timer (HIIT / Tabata)</h3>
    <div class="form-grid" style="grid-template-columns:repeat(3,1fr)">
      <label class="field">Work (s)<input type="number" min="1" data-field="iv-work" value="${tool.iv.work}"></label>
      <label class="field">Rest (s)<input type="number" min="0" data-field="iv-rest" value="${tool.iv.rest}"></label>
      <label class="field">Rounds<input type="number" min="1" data-field="iv-rounds" value="${tool.iv.rounds}"></label></div>
    <div id="iv-phase" class="muted" style="text-align:center;margin-top:12px;font-weight:700;text-transform:uppercase">Ready</div>
    <div id="iv-time" class="big-timer">${clock(tool.iv.work)}</div>
    <div class="btn-row"><button class="btn primary" data-action="iv-start" id="iv-btn">Start</button><button class="btn" data-action="iv-reset">Reset</button></div></div>`;
};
function ormTable(est) {
  if (!est) return '<p class="muted small">Enter weight and reps.</p>';
  return `<div class="stat" style="margin:10px 0"><div class="label">Estimated 1RM</div><div class="value">${fmtNum(est)} <small>${unit()}</small></div></div>
    <table class="simple small"><thead><tr><th>%</th><th>Weight</th><th>≈ Reps</th></tr></thead><tbody>${[95, 90, 85, 80, 75, 70, 65, 60].map(p => `<tr><td>${p}%</td><td class="num">${fmtNum(est * p / 100)} ${unit()}</td><td>${Math.max(1, Math.round(30 * (100 / p - 1)))}</td></tr>`).join('')}</tbody></table>`;
}
function plateViz(target) {
  const kg = unit() === 'kg', bar = kg ? 20 : 45, plates = kg ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
  const colors = kg ? { 25: '#dc2626', 20: '#2563eb', 15: '#ca8a04', 10: '#16a34a', 5: '#64748b', 2.5: '#1f2937', 1.25: '#9ca3af' } : { 45: '#2563eb', 35: '#ca8a04', 25: '#16a34a', 10: '#64748b', 5: '#1f2937', 2.5: '#9ca3af' };
  if (!target || target < bar) return `<p class="muted small">Enter at least the bar weight (${bar} ${unit()}).</p>`;
  let side = (target - bar) / 2; const used = [];
  for (const p of plates) while (side >= p - 1e-9) { used.push(p); side -= p; }
  const max = plates[0];
  const viz = used.map(p => `<div class="plate" style="background:${colors[p]};height:${40 + 60 * p / max}px;width:${p >= 10 ? 18 : 12}px">${p}</div>`);
  return `<div class="plates">${[...viz].reverse().join('')}<div class="bar-stub"></div>${viz.join('')}</div>
    <p style="text-align:center" class="small"><strong>Each side:</strong> ${used.length ? used.join(' + ') : 'no plates'} ${unit()}${side > 0.01 ? ` <span class="muted">(${fmtNum(side * 2)} ${unit()} can't be made)</span>` : ''}</p>`;
}
function runInterval() {
  if (intervalTimer) { clearInterval(intervalTimer.iv); intervalTimer = null; $('#iv-btn').textContent = 'Resume'; return; }
  const st = window._ivState || { round: 1, phase: 'work', left: +tool.iv.work };
  window._ivState = st; $('#iv-btn').textContent = 'Pause';
  let lastTick = Date.now();
  const paint = () => { $('#iv-time').textContent = clock(Math.ceil(st.left)); $('#iv-phase').textContent = st.phase === 'done' ? 'Done! 🎉' : `${st.phase === 'work' ? '🔥 Work' : '😮‍💨 Rest'} · round ${st.round}/${tool.iv.rounds}`; $('#iv-phase').style.color = st.phase === 'work' ? 'var(--accent)' : 'var(--good)'; };
  intervalTimer = { iv: setInterval(() => {
    const now = Date.now(); st.left -= (now - lastTick) / 1000; lastTick = now;
    if (st.left <= 0) {
      if (st.phase === 'work' && +tool.iv.rest > 0) { st.phase = 'rest'; st.left = +tool.iv.rest; beep(1); }
      else if (st.round < +tool.iv.rounds) { st.round++; st.phase = 'work'; st.left = +tool.iv.work; beep(2); }
      else { st.phase = 'done'; st.left = 0; beep(3); clearInterval(intervalTimer.iv); intervalTimer = null; window._ivState = null; $('#iv-btn').textContent = 'Start'; }
    }
    if ($('#iv-time')) paint();
  }, 200) };
  paint();
}

views.settings = () => `<h1>Settings</h1>
  <div class="card stack">
    <label class="field">Weight unit<select data-field="set-unit"><option value="kg" ${unit() === 'kg' ? 'selected' : ''}>Kilograms (kg)</option><option value="lb" ${unit() === 'lb' ? 'selected' : ''}>Pounds (lb)</option></select></label>
    <label class="field">Default rest timer (seconds, 0 = off)<input type="number" min="0" step="15" data-field="set-rest" value="${S.settings.rest}"></label>
    <label class="field">Weekly workout goal<input type="number" min="1" max="14" data-field="set-goal" value="${S.settings.weeklyGoal}"></label>
    <label class="field">Theme<select data-field="set-theme">${['auto', 'light', 'dark'].map(t => `<option value="${t}" ${S.settings.theme === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></label>
    <label class="row" style="font-weight:600"><input type="checkbox" data-field="set-sound" ${S.settings.sound ? 'checked' : ''} style="width:auto"> Beep & vibrate when timers end</label>
  </div>
  <div class="card"><h3>Backup</h3><p class="small muted">Your data is stored only in this browser. Export a backup file to move it to another device.</p>
    <div class="btn-row"><button class="btn" data-action="export">⬇ Export backup</button><label class="btn">⬆ Import backup<input type="file" accept=".json,application/json" data-field="import" hidden></label></div></div>
  <div class="card"><h3>Demo data</h3><p class="small muted">Fill the app with 8 weeks of sample workouts to explore the charts.</p><button class="btn" data-action="demo">Load demo data</button></div>
  <div class="card"><h3>Danger zone</h3><button class="btn danger block" data-action="reset">Erase all data</button></div>
  <p class="small muted" style="text-align:center">IronLog v1.0 · works offline · install it from your browser's "Add to Home Screen".</p>`;

/* ---------- render / routing ---------- */
function parseRoute() { const [r, arg] = (location.hash.replace(/^#\/?/, '') || 'home').split('/'); route = views[r] ? r : 'home'; if (arg) routeArg = decodeURIComponent(arg); }
function render() {
  $('#view').innerHTML = views[route]();
  $$('.tabbar a').forEach(a => { const t = a.dataset.tab; a.classList.toggle('active', t === route || (t === 'more' && ['exercises', 'templates', 'body', 'tools', 'settings'].includes(route))); a.classList.toggle('live', t === 'train' && !!S.active); });
  $('#topbar-extra').textContent = S.active && route !== 'train' ? '● Workout in progress' : '';
  if (route === 'progress') requestAnimationFrame(afterProgress);
  if (route === 'body') requestAnimationFrame(() => lineChart($('#c-bw2'), [...S.bodyweight].sort((a, b) => a.t - b.t).map(b => ({ x: b.t, y: +b.w })), unit()));
}
window.addEventListener('hashchange', () => { const prev = route; parseRoute(); if (prev === 'tools' && route !== 'tools' && intervalTimer) { clearInterval(intervalTimer.iv); intervalTimer = null; window._ivState = null; } render(); window.scrollTo(0, 0); });
elapsedIv = setInterval(() => { if (S.active) $$('[data-elapsed]').forEach(el => el.textContent = clock((Date.now() - S.active.start) / 1000)); }, 1000);
window.addEventListener('resize', () => { if (route === 'progress' || route === 'body') render(); });

/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]'); if (!el) return;
  const a = el.dataset.action, d = el.dataset, w = S.active;
  if (el.tagName === 'A') ev.preventDefault();
  switch (a) {
    case 'modal-close': closeModal(); break;
    case 'start-empty': startWorkout(null); break;
    case 'start-template': startWorkout(allTemplates().find(t => t.id === d.id)); break;
    case 'finish': finishWorkout(); break;
    case 'discard': if (confirm('Discard this workout? Nothing will be saved.')) { S.active = null; save(); stopRest(); render(); } break;
    case 'set-toggle': { const s = w.exercises[d.i].sets[d.j]; s.done = !s.done; if (s.done && !s.r) { s.done = false; toast('Enter reps first'); break; } save(); render(); if (s.done) startRest(); break; }
    case 'set-add': { const ex = w.exercises[d.i], l = ex.sets[ex.sets.length - 1]; ex.sets.push({ w: l ? l.w : '', r: l ? l.r : '', done: false }); save(); render(); break; }
    case 'set-remove': w.exercises[d.i].sets.splice(d.j, 1); save(); render(); break;
    case 'ex-remove': if (confirm(`Remove ${exById(w.exercises[d.i].exId).name}?`)) { w.exercises.splice(d.i, 1); save(); render(); } break;
    case 'ex-move': { const i = +d.i, j = i + +d.d; if (j < 0 || j >= w.exercises.length) break; [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]; save(); render(); break; }
    case 'ex-add': openPicker(ids => { ids.forEach(id => S.active.exercises.push(makeEx(id))); save(); render(); }, true); break;
    case 'picker-muscle': modalCtx.m = d.m; renderPicker(); break;
    case 'picker-pick': if (modalCtx.multi) { modalCtx.picked.has(d.id) ? modalCtx.picked.delete(d.id) : modalCtx.picked.add(d.id); renderPicker(); } else { const cb = modalCtx.onPick; closeModal(); cb([d.id]); } break;
    case 'picker-done': { const cb = modalCtx.onPick, ids = [...modalCtx.picked]; const back = modalCtx.back; closeModal(); if (back) { modalCtx = back; ids.forEach(id => modalCtx.tpl.exercises.push({ exId: id, sets: 3, reps: 10 })); renderTplEditor(); } else cb(ids); break; }
    case 'rest-start': startRest(); break;
    case 'rest-adjust': rest.end += +d.delta * 1000; rest.total = Math.max(rest.total + +d.delta, 1); tickRest(); break;
    case 'rest-skip': stopRest(); break;
    case 'ex-detail': showExDetail(d.id); break;
    case 'exlib-muscle': exFilter.m = d.m; render(); break;
    case 'ex-custom': openModal(`<div class="row between"><h2>Custom exercise</h2><button class="del-x" data-action="modal-close">✕</button></div>
      <div class="stack"><label class="field">Name<input id="cx-name" autofocus placeholder="e.g. Landmine Press"></label>
      <label class="field">Muscle group<select id="cx-m">${MUSCLES.map(m => `<option>${m}</option>`).join('')}</select></label>
      <label class="field">Equipment<select id="cx-e">${['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell', 'Band', 'Other'].map(m => `<option>${m}</option>`).join('')}</select></label>
      <button class="btn primary block" data-action="ex-custom-save">Save</button></div>`); break;
    case 'ex-custom-save': { const name = $('#cx-name').value.trim(); if (!name) { toast('Give it a name'); break; } S.customExercises.push({ id: 'c-' + uid(), name, muscle: $('#cx-m').value, equip: $('#cx-e').value, custom: true }); save(); closeModal(); render(); toast('Exercise added'); break; }
    case 'ex-delete-custom': if (confirm('Delete this exercise? Logged sets stay in your history.')) { S.customExercises = S.customExercises.filter(e => e.id !== d.id); save(); closeModal(); render(); } break;
    case 'w-delete': if (confirm('Delete this workout permanently?')) { S.workouts = S.workouts.filter(x => x.id !== d.id); save(); render(); toast('Workout deleted'); } break;
    case 'w-repeat': { const src = S.workouts.find(x => x.id === d.id); startWorkout({ name: src.name, exercises: src.exercises.map(e => ({ exId: e.exId, sets: e.sets.length, reps: e.sets[0]?.r || 10 })) }); break; }
    case 'w-totemplate': { const src = S.workouts.find(x => x.id === d.id); S.templates.push({ id: uid(), name: src.name, exercises: src.exercises.map(e => ({ exId: e.exId, sets: e.sets.length, reps: +e.sets[0]?.r || 10 })) }); save(); toast('Saved to My routines'); break; }
    case 'tpl-new': editTemplate(null); break;
    case 'tpl-edit': editTemplate(S.templates.find(t => t.id === d.id)); break;
    case 'tpl-rm': modalCtx.tpl.exercises.splice(d.i, 1); renderTplEditor(); break;
    case 'tpl-addex': { const back = modalCtx; openPicker(null, true); modalCtx.back = back; break; }
    case 'tpl-save': { const t = modalCtx.tpl; t.name = t.name.trim() || 'My Routine'; if (!t.exercises.length) { toast('Add at least one exercise'); break; } const i = S.templates.findIndex(x => x.id === t.id); i >= 0 ? S.templates[i] = t : S.templates.unshift(t); save(); closeModal(); render(); toast('Routine saved'); break; }
    case 'tpl-delete': if (confirm('Delete this routine?')) { S.templates = S.templates.filter(x => x.id !== modalCtx.tpl.id); save(); closeModal(); render(); } break;
    case 'bw-add': { const v = parseFloat($('#bw-w').value); if (!(v > 0)) { toast('Enter your weight'); break; } const bf = parseFloat($('#bw-bf').value); const t = new Date($('#bw-date').value + 'T12:00').getTime() || Date.now(); S.bodyweight.push({ id: uid(), t, w: v, bf: bf > 0 ? bf : null }); save(); render(); toast('Logged'); break; }
    case 'bw-del': S.bodyweight = S.bodyweight.filter(b => b.id !== d.id); save(); render(); break;
    case 'iv-start': runInterval(); break;
    case 'iv-reset': if (intervalTimer) clearInterval(intervalTimer.iv); intervalTimer = null; window._ivState = null; render(); break;
    case 'export': { const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = `ironlog-backup-${todayISO()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); break; }
    case 'demo': if (S.workouts.length && !confirm('Add demo workouts on top of your existing data?')) break; loadDemo(); render(); toast('Demo data loaded'); break;
    case 'reset': if (confirm('Erase ALL workouts, routines and settings? This cannot be undone.')) { S = structuredClone(DEFAULTS); save(); stopRest(); applyTheme(); render(); toast('All data erased'); } break;
  }
});
document.addEventListener('input', ev => {
  const el = ev.target, f = el.dataset.field; if (!f) return; const d = el.dataset;
  switch (f) {
    case 'w': case 'r': S.active.exercises[d.i].sets[d.j][f] = el.value; save(); { const h = $('.workout-head .small span'); if (h) { const w = S.active; h.textContent = `${w.exercises.reduce((a, e) => a + doneSets(e).length, 0)}/${w.exercises.reduce((a, e) => a + e.sets.length, 0)} sets · ${fmtNum(workoutVolume(w))} ${unit()}`; } } break;
    case 'wname': S.active.name = el.value; save(); break;
    case 'wnotes': S.active.notes = el.value; save(); break;
    case 'exnote': S.active.exercises[d.i].note = el.value; save(); break;
    case 'picker-q-unused': break;
    case 'ex-q': { exFilter.q = el.value; const pos = el.selectionStart; render(); const i = $('[data-field="ex-q"]'); i.focus(); i.setSelectionRange(pos, pos); break; }
    case 'tpl-name': modalCtx.tpl.name = el.value; break;
    case 'tpl-sets': modalCtx.tpl.exercises[d.i].sets = Math.max(1, parseInt(el.value) || 1); break;
    case 'tpl-reps': modalCtx.tpl.exercises[d.i].reps = Math.max(1, parseInt(el.value) || 1); break;
    case 'orm-w': tool.orm.w = el.value; $('#orm-out').innerHTML = ormTable(e1rm(+tool.orm.w, +tool.orm.r)); break;
    case 'orm-r': tool.orm.r = el.value; $('#orm-out').innerHTML = ormTable(e1rm(+tool.orm.w, +tool.orm.r)); break;
    case 'plate-t': tool.plate.target = el.value; $('#plate-out').innerHTML = plateViz(+el.value); break;
    case 'iv-work': case 'iv-rest': case 'iv-rounds': tool.iv[f.slice(3)] = Math.max(f === 'iv-rest' ? 0 : 1, parseInt(el.value) || 0); break;
  }
  if (el.id === 'picker-q') { modalCtx.q = el.value; renderPicker(); }
});
document.addEventListener('change', ev => {
  const el = ev.target, f = el.dataset.field; if (!f) return;
  switch (f) {
    case 'progress-ex': routeArg = el.value; render(); break;
    case 'set-unit': S.settings.unit = el.value; save(); toast('Unit changed (existing numbers are not converted)'); break;
    case 'set-rest': S.settings.rest = Math.max(0, parseInt(el.value) || 0); save(); break;
    case 'set-goal': S.settings.weeklyGoal = Math.min(14, Math.max(1, parseInt(el.value) || 3)); save(); break;
    case 'set-theme': S.settings.theme = el.value; save(); applyTheme(); render(); break;
    case 'set-sound': S.settings.sound = el.checked; save(); break;
    case 'import': { const file = el.files[0]; if (!file) break; file.text().then(txt => { const data = JSON.parse(txt); if (!Array.isArray(data.workouts)) throw new Error('bad'); if (!confirm(`Replace current data with backup (${data.workouts.length} workouts)?`)) return; S = { ...structuredClone(DEFAULTS), ...data, settings: { ...DEFAULTS.settings, ...data.settings } }; save(); applyTheme(); render(); toast('Backup restored'); }).catch(() => toast('That file is not a valid IronLog backup')); break; }
  }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal(); });

/* ---------- demo data ---------- */
function loadDemo() {
  const kg = unit() === 'kg', k = kg ? 1 : 2.2, round = v => Math.round(v / (kg ? 2.5 : 5)) * (kg ? 2.5 : 5);
  const plan = [
    ['Push Day', [['bench', 60], ['ohp', 40], ['incline-db', 22], ['lateral-raise', 8], ['pushdown', 25]]],
    ['Pull Day', [['deadlift', 100], ['pullup', 0], ['row', 55], ['face-pull', 20], ['db-curl', 12]]],
    ['Leg Day', [['squat', 80], ['rdl', 70], ['leg-press', 140], ['leg-curl', 35], ['calf', 60]]],
  ];
  const start = Date.now() - 56 * DAY; let n = 0;
  for (let day = 0; day < 56; day++) {
    if (![0, 2, 4].includes(day % 7)) continue;
    const [name, exs] = plan[n % 3], prog = 1 + Math.floor(n / 3) * 0.025, t = start + day * DAY + 18 * 3600000;
    S.workouts.push({ id: uid(), name, start: t, end: t + (55 + Math.random() * 20) * 60000, notes: '', exercises: exs.map(([exId, base]) => ({ exId, note: '', sets: Array.from({ length: 3 }, (_, i) => ({ w: base ? round(base * prog * k) : 0, r: base ? [8, 8, 7][i] - (n % 2) : 8 + (n % 3), done: true })) })) });
    n++;
  }
  for (let i = 0; i < 9; i++) S.bodyweight.push({ id: uid(), t: start + i * 7 * DAY, w: Math.round((82 - i * 0.35 + (Math.random() - .5) * .6) * k * 10) / 10, bf: null });
  save();
}

/* ---------- boot ---------- */
applyTheme(); parseRoute(); render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
