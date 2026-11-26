import { Runner, vocabulary } from './engine.js';
import { createScene } from './scene.js';

const el = (id) => document.getElementById(id);
const stage = el('stage');
const scene = createScene(el('world'));
const controls = el('touch');
const labels = el('gate-labels');
const prompt = el('prompt');
const start = el('start');
const saveForm = el('submit-score');
const saveButton = el('save');
const saveStatus = el('save-status');
const number = Intl.NumberFormat('id-ID');
const storageKey = 'lari-lughah-progress-v1';
const defaults = { best: 0, correct: 0, questions: 0, nickname: '', sound: false };

function restore() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    return { ...defaults, ...value };
  } catch {
    return { ...defaults };
  }
}

const progress = restore();
function store() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // The game can continue when storage is unavailable.
  }
}

function showProgress() {
  el('best').textContent = number.format(progress.best);
  el('practice').textContent = `${number.format(progress.correct)} dari ${number.format(progress.questions)} jawaban benar di perangkat ini.`;
}

for (const [arabic, meaning] of vocabulary) {
  const li = document.createElement('li');
  const word = document.createElement('b');
  word.lang = 'ar';
  word.dir = 'rtl';
  word.textContent = arabic;
  li.append(meaning, word);
  el('words').append(li);
}
showProgress();
el('nickname').value = progress.nickname;

let runner = new Runner();
let state = 'ready';
let runId = '';
let onlineRanks = false;
let activeGate;
let feedback = '';
let feedbackTime = 0;
let saved = false;
let audio;
let lastTime;
let frame;

function setAudioButton() {
  el('sound').setAttribute('aria-pressed', String(progress.sound));
  el('sound').title = progress.sound ? 'Matikan suara' : 'Aktifkan suara';
}

function beep(notes) {
  if (!progress.sound || !audio || audio.state !== 'running') return;
  for (const [index, frequency] of notes.entries()) {
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const time = audio.currentTime + index * 0.09;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.08, time);
    volume.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.14);
  }
}

async function unlockAudio() {
  if (!progress.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    await audio.resume();
  } catch {
    // Sound is optional.
  }
}
setAudioButton();
el('sound').addEventListener('click', async () => {
  progress.sound = !progress.sound;
  store();
  setAudioButton();
  await unlockAudio();
  beep([659]);
});

function updateHud() {
  el('score').textContent = number.format(runner.score);
  el('coins').textContent = number.format(runner.coins);
  const gate = runner.gate;
  if (gate !== activeGate) {
    activeGate = gate;
    if (gate) {
      for (const [index, label] of [...labels.children].entries()) label.textContent = gate.words[index][0];
    }
  }
  const text = gate ? `Mana bahasa Arab untuk “${gate.answer[1]}”?` : feedbackTime > 0 ? feedback : '';
  if (prompt.textContent !== text) prompt.textContent = text;
  prompt.hidden = !text;
  labels.hidden = !gate;
}

function draw(time = performance.now()) {
  scene.draw(runner, time / 1000, state === 'running');
}

function loop(time) {
  if (state !== 'running') return;
  const dt = lastTime === undefined ? 0 : Math.min(0.04, (time - lastTime) / 1000);
  lastTime = time;
  feedbackTime -= dt;
  for (const event of runner.step(dt)) {
    if (event.type === 'coin') beep([790]);
    if (event.type === 'answer') {
      feedback = event.correct ? 'Benar! +100 poin' : `Jawaban yang benar: ${event.word[0]}`;
      feedbackTime = 2.5;
      beep(event.correct ? [660, 880, 990] : [360, 280]);
    }
    if (event.type === 'crash') {
      finish(event.obstacle);
      draw(time);
      return;
    }
  }
  updateHud();
  draw(time);
  frame = requestAnimationFrame(loop);
}

function play() {
  unlockAudio();
  state = 'running';
  lastTime = undefined;
  el('screen').hidden = true;
  saveForm.hidden = true;
  el('hud').hidden = false;
  controls.hidden = false;
  updateHud();
  frame = requestAnimationFrame(loop);
}

function overlay(kicker, title, copy, button) {
  el('screen-kicker').textContent = kicker;
  el('screen-title').textContent = title;
  el('screen-copy').textContent = copy;
  start.textContent = button;
  el('screen').hidden = false;
  el('hud').hidden = true;
  controls.hidden = true;
  prompt.hidden = true;
  labels.hidden = true;
  start.focus({ preventScroll: true });
}

function pause() {
  if (state !== 'running') return;
  state = 'paused';
  cancelAnimationFrame(frame);
  overlay('DIJEDA', 'Istirahat dulu', 'Lanjutkan dari posisi terakhir.', '▶  Lanjutkan');
}

function finish(obstacle) {
  state = 'ended';
  beep([250, 155]);
  const newBest = runner.score > progress.best;
  progress.best = Math.max(progress.best, runner.score);
  progress.correct += runner.correct;
  progress.questions += runner.questions;
  store();
  showProgress();
  const hint = obstacle === 'crate' ? 'Lompati peti atau pindah jalur.' : 'Merunduk saat ada palang atau pindah jalur.';
  overlay(newBest ? 'REKOR BARU' : 'LARI SELESAI', `${number.format(runner.score)} poin`,
    `${runner.coins} koin · ${runner.correct}/${runner.questions} jawaban benar. ${hint}`, '↻  Main lagi');
  saveForm.hidden = !onlineRanks || !runId;
}

start.addEventListener('click', () => {
  if (state === 'paused') {
    play();
    return;
  }
  runner = new Runner();
  runId = crypto.randomUUID?.() || '';
  saved = false;
  saveButton.disabled = false;
  saveStatus.textContent = '';
  feedback = '';
  feedbackTime = 0;
  activeGate = undefined;
  play();
});
el('pause').addEventListener('click', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
const keys = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump',
  w: 'jump', ' ': 'jump', ArrowDown: 'slide', s: 'slide' };
document.addEventListener('keydown', (event) => {
  if (state !== 'running' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape') {
    pause();
    return;
  }
  if (event.defaultPrevented || event.target.closest('input, [role="tab"]')) return;
  if (event.key === ' ' && event.target.closest('button, a')) return;
  const move = keys[event.key.toLowerCase()] || keys[event.key];
  if (move) {
    event.preventDefault();
    if (!event.repeat) runner.move(move);
  }
});
controls.addEventListener('click', (event) => {
  const direction = event.target.closest('button')?.dataset.move;
  if (state === 'running' && direction) runner.move(direction);
});

let swipe;
stage.addEventListener('pointerdown', (event) => {
  if (state !== 'running' || !event.isPrimary || event.target.closest('button')) return;
  swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
  stage.setPointerCapture(event.pointerId);
});
function handleSwipe(event) {
  if (!swipe || swipe.id !== event.pointerId || state !== 'running') return;
  const x = event.clientX - swipe.x;
  const y = event.clientY - swipe.y;
  if (Math.max(Math.abs(x), Math.abs(y)) < 25) return;
  runner.move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'slide' : 'jump'));
  swipe = undefined;
}
stage.addEventListener('pointermove', handleSwipe);
stage.addEventListener('pointerup', (event) => {
  handleSwipe(event);
  if (swipe?.id === event.pointerId) swipe = undefined;
});
stage.addEventListener('pointercancel', (event) => {
  if (swipe?.id === event.pointerId) swipe = undefined;
});

const tabs = [...document.querySelectorAll('[role="tab"]')];
function activateTab(index) {
  for (const [i, tab] of tabs.entries()) {
    const active = i === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    el(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if (tabs[index].id === 'tab-rank') loadRank();
}
for (const [i, tab] of tabs.entries()) {
  tab.addEventListener('click', () => activateTab(i));
  tab.addEventListener('keydown', (event) => {
    const indices = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1 };
    const next = indices[event.key];
    if (next === undefined) return;
    event.preventDefault();
    activateTab(next);
    tabs[next].focus();
  });
}

let rankRequest = 0;
async function loadRank() {
  const id = ++rankRequest;
  const list = el('rank');
  const status = el('rank-status');
  status.textContent = 'Memuat skor…';
  try {
    const response = await fetch('./api/leaderboard', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error();
    const { entries } = await response.json();
    if (id !== rankRequest) return;
    onlineRanks = true;
    list.replaceChildren();
    for (const [index, entry] of entries.entries()) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const score = document.createElement('b');
      name.textContent = `${index + 1}. ${entry.nickname}`;
      score.textContent = number.format(entry.score);
      li.append(name, score);
      list.append(li);
    }
    status.textContent = entries.length ? '10 skor tertinggi' : 'Belum ada skor yang dikirim.';
  } catch {
    if (id !== rankRequest) return;
    onlineRanks = false;
    list.replaceChildren();
    status.textContent = 'Papan skor online belum tersedia. Kamu tetap bisa bermain dan menyimpan rekor di perangkat ini.';
  }
  if (state === 'ended' && !saved && runId) saveForm.hidden = !onlineRanks;
}
el('refresh').addEventListener('click', loadRank);

saveForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saved || saveButton.disabled || state !== 'ended') return;
  const nickname = el('nickname').value.normalize('NFC').trim();
  if (!/^[\p{L}\p{M}\p{N} _-]{2,20}$/u.test(nickname)) {
    saveStatus.textContent = 'Masukkan 2–20 huruf, angka, spasi, tanda hubung, atau garis bawah.';
    return;
  }
  const id = runId;
  saveButton.disabled = true;
  saveStatus.textContent = 'Mengirim…';
  try {
    const response = await fetch('./api/leaderboard', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: id, nickname, score: runner.score }), signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error();
    progress.nickname = nickname;
    store();
    if (runId === id) {
      saved = true;
      saveStatus.textContent = 'Skor berhasil dikirim.';
    }
    loadRank();
  } catch {
    if (runId === id) {
      saveStatus.textContent = 'Pengiriman gagal. Coba lagi saat online.';
      saveButton.disabled = false;
    }
  }
});

new ResizeObserver(() => {
  scene.resize();
  draw();
}).observe(stage);
loadRank();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

let installPrompt;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  el('install').hidden = false;
});
el('install').addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = undefined;
  el('install').hidden = true;
});
window.addEventListener('appinstalled', () => {
  el('install').hidden = true;
});
