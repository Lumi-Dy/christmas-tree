/**
 * Main Application Controller (ES Module)
 * Orchestrates 3D Vinyl Music Box ChristmasTreeScene, Last Christmas HolidayAudioEngine,
 * handwritten SVG calligraphy, Apple Liquid Glass interactive sheen, popover tracklist sheet,
 * tonearm + platter playback sync, and audio visualizer.
 */
import { HolidayAudioEngine } from './audio.js';
import { ChristmasTreeScene } from './scene.js';

const body = document.body;
const stageViewport = document.getElementById('stageViewport');
const sceneCanvas = document.getElementById('sceneCanvas');
const audioUnlockToast = document.getElementById('audioUnlockToast');
const introHint = document.getElementById('introHint');

// Calligraphy elements
const calligraphyLayer = document.getElementById('calligraphyLayer');
const handwriteRevealRect = document.getElementById('handwriteRevealRect');

// Apple Liquid Glass Player elements
const applePlayer = document.getElementById('applePlayer');
const liquidSheen = applePlayer.querySelector('.liquid-sheen');
const tracklistSheet = document.getElementById('tracklistSheet');
const queueBtn = document.getElementById('queueBtn');
const playbackStateLabel = document.getElementById('playbackStateLabel');
const trackTitleEl = document.getElementById('trackTitle');
const trackSubtitleEl = document.getElementById('trackSubtitle');
const likeBtn = document.getElementById('likeBtn');
const visualizerCanvas = document.getElementById('visualizerCanvas');
const visCtx = visualizerCanvas.getContext('2d');
const progressTrack = document.getElementById('progressTrack');
const progressFill = document.getElementById('progressFill');
const currentTimeEl = document.getElementById('currentTime');
const totalTimeEl = document.getElementById('totalTime');

const playPauseBtn = document.getElementById('playPauseBtn');
const iconPlay = document.getElementById('iconPlay');
const iconPause = document.getElementById('iconPause');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const loopBtn = document.getElementById('loopBtn');
const muteBtn = document.getElementById('muteBtn');
const iconVolOn = document.getElementById('iconVolOn');
const iconVolOff = document.getElementById('iconVolOff');
const volumeSlider = document.getElementById('volumeSlider');
const tracklistEl = document.getElementById('tracklist');

const snowToggleBtn = document.getElementById('snowToggleBtn');
const snowModeText = document.getElementById('snowModeText');
const replayBtn = document.getElementById('replayBtn');
const cleanModeBtn = document.getElementById('cleanModeBtn');
const cleanModeText = document.getElementById('cleanModeText');

// State
const audio = new HolidayAudioEngine();
let calligraphyRaf = null;
let isSeeking = false;
const likedTracks = new Set(['last-christmas']);
let shouldAutoStartMusic = false;
let snowCycleIdx = 0;
const SNOW_MODES = [
  { key: 'normal', label: '飘雪', active: true },
  { key: 'heavy', label: '瑞雪', active: true },
  { key: 'off', label: '静夜', active: false },
];

// =========================================================
// HANDWRITING SVG CALLIGRAPHY ANIMATION
// =========================================================
function resetCalligraphy() {
  if (calligraphyRaf) {
    cancelAnimationFrame(calligraphyRaf);
    calligraphyRaf = null;
  }
  calligraphyLayer.classList.remove('visible', 'writing');
  handwriteRevealRect.setAttribute('width', '0');
}

function startCalligraphy() {
  resetCalligraphy();
  void calligraphyLayer.offsetWidth;
  calligraphyLayer.classList.add('visible', 'writing');

  const startTime = performance.now();
  const duration = 2500;
  const totalW = 640;

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    handwriteRevealRect.setAttribute('width', (eased * totalW).toFixed(1));
    if (t < 1) {
      calligraphyRaf = requestAnimationFrame(step);
    } else {
      calligraphyRaf = null;
    }
  }
  calligraphyRaf = requestAnimationFrame(step);
}

// =========================================================
// 3D VINYL MUSIC BOX SCENE SETUP
// =========================================================
const scene = new ChristmasTreeScene(sceneCanvas, {
  onBoxOpen() {
    introHint.classList.add('hidden');
    audio.playBoxOpenSfx();
  },
  onSpiralStart() {
    audio.playSpiralSparkleSfx();
  },
  onStarIgnite() {
    audio.playStarIgniteSfx();
  },
  onLightsStart() {
    if (audio.unlocked && !audio.isPlaying) {
      audio.play();
    } else {
      shouldAutoStartMusic = true;
    }
  },
  onCalligraphyStart() {
    startCalligraphy();
  },
  onAlbumMorph() {
    body.classList.remove('mode-stage');
    body.classList.add('mode-album');
    if (audio.unlocked && !audio.isPlaying) {
      audio.play();
    }
  },
});

// =========================================================
// AUDIO UNLOCKING & PLAYBACK STATE SYNC (WITH 3D TONEARM!)
// =========================================================
async function ensureAudioUnlocked(autoPlayIfReady = true) {
  const ok = await audio.unlock();
  if (ok) {
    audioUnlockToast.classList.add('hidden');
    if (
      autoPlayIfReady &&
      (shouldAutoStartMusic || body.classList.contains('mode-album')) &&
      !audio.isPlaying
    ) {
      audio.play();
    }
  }
  return ok;
}

audio.onUnlock = () => {
  audioUnlockToast.classList.add('hidden');
};

audio.onPlayStateChange = (playing) => {
  body.classList.toggle('is-playing', playing);
  scene.setPlaying(playing);
  iconPlay.style.display = playing ? 'none' : 'block';
  iconPause.style.display = playing ? 'block' : 'none';
  playbackStateLabel.textContent = playing ? 'PLAYING' : 'PAUSED';
  renderTracklist();
};

audio.onTrackChange = (track) => {
  updateTrackUI(track);
  renderTracklist();
};

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function updateTrackUI(track) {
  trackTitleEl.textContent = track.title;
  trackSubtitleEl.textContent = track.subtitle;
  totalTimeEl.textContent = formatTime(track.duration);
  likeBtn.classList.toggle('liked', likedTracks.has(track.id));
}

function renderTracklist() {
  const current = audio.getCurrentTrack();
  tracklistEl.innerHTML = '';
  audio.tracks.forEach((tr, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'track-item' + (tr.id === current.id ? ' active' : '');
    btn.setAttribute('role', 'listitem');
    btn.innerHTML = `
      <span class="track-item-left">
        <span class="track-index">${tr.id === current.id && audio.isPlaying ? '♪' : `0${idx + 1}`}</span>
        <span>
          <span class="track-item-name">${tr.title}</span>
          <span class="track-item-cn">${tr.cnTitle}</span>
        </span>
      </span>
      <span class="track-item-dur">${formatTime(tr.duration)}</span>
    `;
    btn.addEventListener('click', () => {
      ensureAudioUnlocked(false).then(() => {
        audio.selectTrack(idx, true);
      });
    });
    tracklistEl.appendChild(btn);
  });
}

// =========================================================
// LIVE LIQUID GLASS WAVEFORM VISUALIZER & PROGRESS LOOP
// =========================================================
const BAR_COUNT = 16;
const smoothBars = new Float32Array(BAR_COUNT);

function uiLoop(now) {
  const energy = audio.getEnergy();
  scene.setAudioEnergy(energy);

  const track = audio.getCurrentTrack();
  const cur = audio.getCurrentTime();
  if (!isSeeking && track.duration > 0) {
    const pct = Math.min(100, (cur / track.duration) * 100);
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
    currentTimeEl.textContent = formatTime(cur);
  }

  const bins = audio.getFrequencyBins(BAR_COUNT);
  const vw = visualizerCanvas.width;
  const vh = visualizerCanvas.height;
  visCtx.clearRect(0, 0, vw, vh);

  const gap = 3.5;
  const barW = (vw - gap * (BAR_COUNT - 1)) / BAR_COUNT;
  const tSec = now * 0.001;

  for (let i = 0; i < BAR_COUNT; i++) {
    const idle = 0.14 + 0.06 * Math.sin(tSec * 2.3 + i * 0.48);
    const target = audio.isPlaying
      ? Math.max(0.16, Math.pow(bins[i], 0.85) * 0.94 + idle * 0.4)
      : idle;
    smoothBars[i] += (target - smoothBars[i]) * 0.24;

    const h = Math.max(4, smoothBars[i] * (vh - 4));
    const x = i * (barW + gap);
    const y = (vh - h) * 0.5;

    const grad = visCtx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(255, 252, 240, 0.96)');
    grad.addColorStop(0.55, 'rgba(255, 224, 148, 0.9)');
    grad.addColorStop(1, 'rgba(240, 186, 86, 0.78)');

    visCtx.fillStyle = grad;
    visCtx.beginPath();
    visCtx.roundRect(x, y, barW, h, barW * 0.5);
    visCtx.fill();
  }

  requestAnimationFrame(uiLoop);
}

// =========================================================
// INTERACTIONS: 3D STAGE, FBO FORCE FIELD & LIQUID GLASS SHEEN
// =========================================================
audioUnlockToast.addEventListener('click', () => {
  ensureAudioUnlocked(true);
  scene.triggerImmediateOpen();
});

stageViewport.addEventListener('click', () => {
  ensureAudioUnlocked(true);
  if (body.classList.contains('mode-stage')) {
    scene.triggerImmediateOpen();
  }
  // Close tracklist sheet if clicking outside on the 3D stage
  if (tracklistSheet.classList.contains('open')) {
    setTracklistOpen(false);
  }
});

let lastSparkleTime = 0;
stageViewport.addEventListener('pointermove', (e) => {
  const rect = stageViewport.getBoundingClientRect();
  const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
  scene.setPointer(nx, ny, true);

  const now = performance.now();
  if (now - lastSparkleTime > 48) {
    lastSparkleTime = now;
    scene.spawnCursorSparkle(e.clientX, e.clientY);
  }
});

stageViewport.addEventListener('pointerleave', () => {
  scene.setPointer(0, 0, false);
});

// Cursor-following specular refraction sheen isolated to .liquid-sheen (zero subtree style invalidation)
applePlayer.addEventListener('pointermove', (e) => {
  if (!liquidSheen) return;
  const rect = applePlayer.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
  const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
  liquidSheen.style.setProperty('--mx', `${mx.toFixed(1)}%`);
  liquidSheen.style.setProperty('--my', `${my.toFixed(1)}%`);
});

applePlayer.addEventListener('pointerleave', () => {
  if (!liquidSheen) return;
  liquidSheen.style.setProperty('--mx', '50%');
  liquidSheen.style.setProperty('--my', '12%');
});

// Tracklist Sheet Popover
function setTracklistOpen(open) {
  tracklistSheet.classList.toggle('open', open);
  tracklistSheet.setAttribute('aria-hidden', String(!open));
  queueBtn.classList.toggle('active', open);
}

queueBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setTracklistOpen(!tracklistSheet.classList.contains('open'));
});

// Transport & Player Controls
playPauseBtn.addEventListener('click', async () => {
  await ensureAudioUnlocked(false);
  audio.togglePlay();
});

prevBtn.addEventListener('click', async () => {
  await ensureAudioUnlocked(false);
  audio.prevTrack();
});

nextBtn.addEventListener('click', async () => {
  await ensureAudioUnlocked(false);
  audio.nextTrack();
});

loopBtn.addEventListener('click', () => {
  const looping = audio.toggleLoop();
  loopBtn.classList.toggle('active', looping);
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  iconVolOn.style.display = muted ? 'none' : 'block';
  iconVolOff.style.display = muted ? 'block' : 'none';
});

volumeSlider.addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  audio.setVolume(v);
  if (v > 0 && audio.isMuted) {
    audio.setMuted(false);
    iconVolOn.style.display = 'block';
    iconVolOff.style.display = 'none';
  }
});

likeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const id = audio.getCurrentTrack().id;
  if (likedTracks.has(id)) likedTracks.delete(id);
  else likedTracks.add(id);
  likeBtn.classList.toggle('liked', likedTracks.has(id));
});

function seekFromPointer(clientX) {
  const rect = progressTrack.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  const track = audio.getCurrentTrack();
  const targetSec = ratio * track.duration;
  progressFill.style.width = `${(ratio * 100).toFixed(2)}%`;
  currentTimeEl.textContent = formatTime(targetSec);
  audio.seek(targetSec);
}

progressTrack.addEventListener('pointerdown', (e) => {
  isSeeking = true;
  progressTrack.classList.add('seeking');
  progressTrack.setPointerCapture(e.pointerId);
  seekFromPointer(e.clientX);
});

progressTrack.addEventListener('pointermove', (e) => {
  if (!isSeeking) return;
  seekFromPointer(e.clientX);
});

progressTrack.addEventListener('pointerup', (e) => {
  if (!isSeeking) return;
  isSeeking = false;
  progressTrack.classList.remove('seeking');
  progressTrack.releasePointerCapture(e.pointerId);
});

// Top HUD controls
snowToggleBtn.addEventListener('click', () => {
  snowCycleIdx = (snowCycleIdx + 1) % SNOW_MODES.length;
  const mode = SNOW_MODES[snowCycleIdx];
  scene.setSnowMode(mode.key);
  snowModeText.textContent = mode.label;
  snowToggleBtn.classList.toggle('active', mode.active);
});

cleanModeBtn.addEventListener('click', () => {
  const isClean = body.classList.toggle('mode-clean');
  cleanModeBtn.classList.toggle('active', isClean);
  cleanModeText.textContent = isClean ? '显示' : '纯净';
  if (isClean) setTracklistOpen(false);
});

function replaySequence() {
  shouldAutoStartMusic = false;
  setTracklistOpen(false);
  body.classList.remove('mode-album', 'mode-clean');
  body.classList.add('mode-stage');
  cleanModeBtn.classList.remove('active');
  cleanModeText.textContent = '纯净';
  introHint.classList.remove('hidden');
  resetCalligraphy();
  if (audio.isPlaying) {
    audio.pause();
    audio.seek(0);
  }
  scene.setPlaying(false);
  playbackStateLabel.textContent = 'MUSIC BOX';
  scene.replay();
}

replayBtn.addEventListener('click', () => {
  ensureAudioUnlocked(false);
  replaySequence();
});

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    ensureAudioUnlocked(false).then(() => audio.togglePlay());
  } else if (e.key === 'r' || e.key === 'R') {
    replaySequence();
  } else if (e.code === 'ArrowRight') {
    ensureAudioUnlocked(false).then(() => audio.nextTrack());
  } else if (e.code === 'ArrowLeft') {
    ensureAudioUnlocked(false).then(() => audio.prevTrack());
  } else if (e.code === 'Escape') {
    if (tracklistSheet.classList.contains('open')) {
      setTracklistOpen(false);
    } else if (body.classList.contains('mode-clean')) {
      body.classList.remove('mode-clean');
      cleanModeBtn.classList.remove('active');
      cleanModeText.textContent = '纯净';
    }
  }
});

// Global audio unlock on non-player clicks so Play button never double-toggles
window.addEventListener(
  'pointerdown',
  (e) => {
    if (e.target && e.target.closest('.player-dock-wrap, .top-hud')) return;
    if (!audio.unlocked) {
      ensureAudioUnlocked(true);
    }
  },
  { passive: true }
);

// Bootstrap
updateTrackUI(audio.getCurrentTrack());
renderTracklist();
scene.start();
requestAnimationFrame(uiLoop);
