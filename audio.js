/**
 * HolidayAudioEngine (ES Module)
 * Pure Web Audio API polyphonic synthesizer featuring a lush 80s Dream-Synth & Celesta
 * arrangement of "Last Christmas" (D Major, 108 BPM) + bonus winter tracks,
 * procedural concert-hall reverb, sleigh-bell shimmer, intro magic SFX, and FFT analyser.
 */

const NOTE_MAP = {};
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (let oct = 1; oct <= 7; oct++) {
  for (let i = 0; i < 12; i++) {
    const midi = (oct + 1) * 12 + i;
    NOTE_MAP[NAMES[i] + oct] = 440 * Math.pow(2, (midi - 69) / 12);
  }
}
const FLATS = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
for (let oct = 1; oct <= 7; oct++) {
  for (const [flat, sharp] of Object.entries(FLATS)) {
    NOTE_MAP[flat + oct] = NOTE_MAP[sharp + oct];
  }
}

function noteFreq(name) {
  return NOTE_MAP[name] || 0;
}

function buildTrack(config) {
  const secPerBeat = 60 / config.bpm;
  const events = [];
  let cursor = 0;

  for (const item of config.melody) {
    const [note, beats, vel = 0.74] = item;
    if (note) {
      events.push({
        time: cursor * secPerBeat,
        dur: beats * secPerBeat,
        note,
        vel,
        voice: config.leadVoice || 'celesta',
      });
    }
    cursor += beats;
  }

  const totalBeats = config.totalBeats || cursor;

  if (config.counter) {
    for (const c of config.counter) {
      const [startBeat, note, beats, vel = 0.36] = c;
      events.push({
        time: startBeat * secPerBeat,
        dur: beats * secPerBeat,
        note,
        vel,
        voice: 'musicbox',
      });
    }
  }

  if (config.chords) {
    for (const ch of config.chords) {
      const [startBeat, notes, beats, vel = 0.3] = ch;
      for (const n of notes) {
        events.push({
          time: startBeat * secPerBeat,
          dur: beats * secPerBeat,
          note: n,
          vel,
          voice: 'pad',
        });
      }
    }
  }

  if (config.bass) {
    for (const b of config.bass) {
      const [startBeat, note, beats, vel = 0.38, voice = 'harp'] = b;
      events.push({
        time: startBeat * secPerBeat,
        dur: beats * secPerBeat,
        note,
        vel,
        voice,
      });
    }
  }

  // Optional soft sleigh-bell / warm 80s pulse
  if (config.percussion) {
    for (const p of config.percussion) {
      const [startBeat, kind, vel = 0.22] = p;
      events.push({
        time: startBeat * secPerBeat,
        dur: 0.16,
        note: kind,
        vel,
        voice: 'perc',
      });
    }
  }

  events.sort((a, b) => a.time - b.time);

  return {
    id: config.id,
    title: config.title,
    cnTitle: config.cnTitle,
    subtitle: config.subtitle,
    duration: totalBeats * secPerBeat,
    events,
  };
}

// =========================================================
// BUILD "LAST CHRISTMAS" (D Major, 108 BPM, 72 beats ≈ 40s)
// Progression: D (8b) -> Bm7 (8b) -> Em7 (8b) -> A7 (8b)
// =========================================================
function createLastChristmasTrack() {
  const melody = [
    // --- Iconic 8-beat Dreamy Bell Intro Hook (beats 0..8, over D -> A sparkle) ---
    ['F#5', 1.0, 0.56], ['E5', 0.5, 0.5], ['D5', 1.5, 0.54], ['A4', 1.0, 0.48],
    ['F#5', 1.0, 0.58], ['G5', 0.5, 0.52], ['F#5', 1.0, 0.56], ['E5', 1.5, 0.54],

    // --- CHORUS 1 (beats 8..40) ---
    // Bars 1-2 (D, beats 8..16): "Last Christmas, I gave you my heart"
    ['F#5', 1.5, 0.84], ['F#5', 0.5, 0.74], ['E5', 1.5, 0.78], ['B4', 0.5, 0.68],
    ['F#5', 0.5, 0.78], ['F#5', 0.5, 0.78], ['G5', 0.5, 0.84], ['E5', 2.0, 0.82], ['C#5', 0.5, 0.68],

    // Bars 3-4 (Bm7, beats 16..24): "But the very next day, you gave it away"
    ['D5', 0.5, 0.72], ['E5', 0.5, 0.76], ['E5', 0.5, 0.76], ['F#5', 0.5, 0.8],
    ['D5', 1.5, 0.78], ['C#5', 0.5, 0.7], ['D5', 0.5, 0.76], ['C#5', 0.5, 0.72],
    ['B4', 2.5, 0.78], [null, 0.5],

    // Bars 5-6 (Em7, beats 24..32): "This year, to save me from tears"
    ['G5', 1.5, 0.86], ['F#5', 0.5, 0.78], ['E5', 1.5, 0.8], ['D5', 0.5, 0.72],
    ['E5', 0.5, 0.78], ['F#5', 0.5, 0.82], ['E5', 0.5, 0.76], ['D5', 2.0, 0.8], [null, 0.5],

    // Bars 7-8 (A7, beats 32..40): "I'll give it to someone special"
    ['C#5', 0.5, 0.72], ['E5', 0.5, 0.78], ['E5', 0.5, 0.78], ['F#5', 0.5, 0.82],
    ['E5', 0.5, 0.78], ['D5', 0.5, 0.76], ['C#5', 1.0, 0.78], ['D5', 3.0, 0.84], [null, 1.0],

    // --- CHORUS 2 / HIGH SPARKLE REPRISE (beats 40..72) ---
    // Bars 9-10 (D, beats 40..48): "Last Christmas, I gave you my heart"
    ['F#5', 1.5, 0.88], ['F#5', 0.5, 0.78], ['E5', 1.5, 0.82], ['B4', 0.5, 0.72],
    ['F#5', 0.5, 0.82], ['F#5', 0.5, 0.82], ['G5', 0.5, 0.88], ['E5', 2.0, 0.84], ['C#5', 0.5, 0.72],

    // Bars 11-12 (Bm7, beats 48..56): "But the very next day, you gave it away"
    ['D5', 0.5, 0.76], ['E5', 0.5, 0.8], ['E5', 0.5, 0.8], ['F#5', 0.5, 0.84],
    ['D5', 1.5, 0.8], ['C#5', 0.5, 0.74], ['D5', 0.5, 0.78], ['C#5', 0.5, 0.74],
    ['B4', 2.5, 0.8], [null, 0.5],

    // Bars 13-14 (Em7, beats 56..64): "This year, to save me from tears"
    ['G5', 1.5, 0.88], ['F#5', 0.5, 0.8], ['E5', 1.5, 0.82], ['D5', 0.5, 0.74],
    ['E5', 0.5, 0.8], ['F#5', 0.5, 0.84], ['E5', 0.5, 0.78], ['D5', 2.0, 0.82], [null, 0.5],

    // Bars 15-16 (A7 -> D resolve, beats 64..72): "I'll give it to someone special (special!)"
    ['C#5', 0.5, 0.74], ['E5', 0.5, 0.8], ['E5', 0.5, 0.8], ['F#5', 0.5, 0.86],
    ['E5', 0.5, 0.82], ['D5', 0.5, 0.8], ['C#5', 1.0, 0.82], ['D5', 3.5, 0.88], [null, 0.5],
  ];

  // Warm lush Juno-style 80s poly-synth chords
  const chords = [
    // Intro (8 beats)
    [0, ['D3', 'A3', 'E4', 'F#4'], 4, 0.28],
    [4, ['D3', 'A3', 'D4', 'F#4'], 4, 0.28],
    // Cycle 1 (beats 8..40)
    [8, ['D3', 'A3', 'D4', 'F#4'], 8, 0.31],
    [16, ['B2', 'F#3', 'A3', 'D4'], 8, 0.31],
    [24, ['E3', 'B3', 'D4', 'G4'], 8, 0.31],
    [32, ['A2', 'E3', 'G3', 'C#4'], 8, 0.32],
    // Cycle 2 (beats 40..72)
    [40, ['D3', 'A3', 'D4', 'F#4'], 8, 0.33],
    [48, ['B2', 'F#3', 'A3', 'D4'], 8, 0.33],
    [56, ['E3', 'B3', 'D4', 'G4'], 8, 0.33],
    [64, ['A2', 'E3', 'G3', 'C#4'], 4, 0.33],
    [68, ['D3', 'A3', 'D4', 'F#4'], 4, 0.35],
  ];

  // Signature nostalgic 80s pulsing synth-bass line
  const bass = [];
  const bassProgression = [
    { start: 0, root: 'D2', fifth: 'A2', len: 8 },
    { start: 8, root: 'D2', fifth: 'A2', len: 8 },
    { start: 16, root: 'B1', fifth: 'F#2', len: 8 },
    { start: 24, root: 'E2', fifth: 'B2', len: 8 },
    { start: 32, root: 'A1', fifth: 'E2', len: 8 },
    { start: 40, root: 'D2', fifth: 'A2', len: 8 },
    { start: 48, root: 'B1', fifth: 'F#2', len: 8 },
    { start: 56, root: 'E2', fifth: 'B2', len: 8 },
    { start: 64, root: 'A1', fifth: 'E2', len: 4 },
    { start: 68, root: 'D2', fifth: 'A2', len: 4 },
  ];
  for (const seg of bassProgression) {
    for (let b = 0; b < seg.len; b += 2) {
      bass.push([seg.start + b, seg.root, 1.35, 0.42, 'synthbass']);
      bass.push([seg.start + b + 1.5, seg.fifth, 0.5, 0.28, 'synthbass']);
    }
  }

  // Sparkling high music-box arpeggio counter-melody during Chorus 2
  const counter = [
    [40, 'A5', 1.0, 0.28], [42, 'F#5', 1.0, 0.24], [44, 'A5', 1.0, 0.28], [46, 'D6', 1.5, 0.3],
    [48, 'F#5', 1.0, 0.26], [50, 'D5', 1.0, 0.24], [52, 'A5', 1.0, 0.28], [54, 'F#5', 1.5, 0.26],
    [56, 'B5', 1.0, 0.28], [58, 'G5', 1.0, 0.24], [60, 'B5', 1.0, 0.28], [62, 'E6', 1.5, 0.3],
    [64, 'A5', 1.0, 0.28], [66, 'G5', 1.0, 0.26], [68, 'F#5', 1.5, 0.3], [70, 'A5', 2.0, 0.32],
  ];

  // Gentle 80s soft kick + crisp sleigh-bell shimmer pulse
  const percussion = [];
  for (let beat = 0; beat < 72; beat += 1) {
    // Soft sleigh-bell shimmer on eighth notes
    percussion.push([beat, 'sleigh', beat % 2 === 0 ? 0.16 : 0.11]);
    percussion.push([beat + 0.5, 'sleigh', 0.09]);
    // Gentle warm LinnDrum-style pulse after intro
    if (beat >= 8) {
      if (beat % 4 === 0 || beat % 4 === 2.5) {
        percussion.push([beat, 'kick', 0.24]);
      }
      if (beat % 4 === 2) {
        percussion.push([beat, 'kick', 0.18]);
      }
    }
  }

  return buildTrack({
    id: 'last-christmas',
    title: 'Last Christmas',
    cnTitle: '去年圣诞',
    subtitle: '去年圣诞 · Dreamy 80s Synth & Celesta',
    bpm: 108,
    totalBeats: 72,
    leadVoice: 'synthbell',
    melody,
    counter,
    chords,
    bass,
    percussion,
  });
}

const TRACKS = [
  createLastChristmasTrack(),

  // Bonus Track 2: Silent Night
  buildTrack({
    id: 'silent-night',
    title: 'Silent Night',
    cnTitle: '星夜圣歌',
    subtitle: '星夜圣歌 · Music Box & Warm Strings',
    bpm: 102,
    leadVoice: 'musicbox',
    melody: [
      ['G4', 1.5, 0.72], ['A4', 0.5, 0.65], ['G4', 1, 0.68], ['E4', 3, 0.7],
      ['G4', 1.5, 0.74], ['A4', 0.5, 0.66], ['G4', 1, 0.7], ['E4', 3, 0.68],
      ['D5', 2, 0.78], ['D5', 1, 0.7], ['B4', 3, 0.74],
      ['C5', 2, 0.78], ['C5', 1, 0.7], ['G4', 3, 0.72],
      ['A4', 2, 0.74], ['A4', 1, 0.68], ['C5', 1.5, 0.78], ['B4', 0.5, 0.7], ['A4', 1, 0.72],
      ['G4', 1.5, 0.74], ['A4', 0.5, 0.66], ['G4', 1, 0.68], ['E4', 3, 0.7],
      ['A4', 2, 0.76], ['A4', 1, 0.7], ['C5', 1.5, 0.8], ['B4', 0.5, 0.72], ['A4', 1, 0.74],
      ['G4', 1.5, 0.75], ['A4', 0.5, 0.68], ['G4', 1, 0.7], ['E4', 3, 0.7],
      ['D5', 2, 0.8], ['D5', 1, 0.74], ['F5', 1.5, 0.84], ['D5', 0.5, 0.74], ['B4', 1, 0.74],
      ['C5', 3, 0.82], ['E5', 3, 0.84],
      ['C5', 1, 0.74], ['G4', 1, 0.68], ['E4', 1, 0.66], ['G4', 1.5, 0.72], ['F4', 0.5, 0.66], ['D4', 1, 0.66],
      ['C4', 4.5, 0.72], [null, 1.5],
    ],
    chords: [
      [0, ['C3', 'G3', 'E4'], 6, 0.3],
      [6, ['C3', 'G3', 'E4'], 6, 0.3],
      [12, ['G2', 'D3', 'B3'], 6, 0.32],
      [18, ['C3', 'G3', 'E4'], 6, 0.3],
      [24, ['F2', 'C3', 'A3'], 6, 0.32],
      [30, ['C3', 'G3', 'E4'], 6, 0.3],
      [36, ['F2', 'C3', 'A3'], 6, 0.32],
      [42, ['C3', 'G3', 'E4'], 6, 0.3],
      [48, ['G2', 'D3', 'F3', 'B3'], 6, 0.34],
      [54, ['C3', 'G3', 'E4'], 6, 0.34],
      [60, ['C3', 'G3'], 3, 0.3],
      [63, ['G2', 'D3', 'F3'], 3, 0.3],
      [66, ['C3', 'E3', 'G3', 'C4'], 6, 0.34],
    ],
    bass: [
      [0, 'C3', 3], [3, 'G3', 3], [6, 'C3', 3], [9, 'G3', 3],
      [12, 'G2', 3], [15, 'D3', 3], [18, 'C3', 3], [21, 'G3', 3],
      [24, 'F2', 3], [27, 'C3', 3], [30, 'C3', 3], [33, 'G3', 3],
      [36, 'F2', 3], [39, 'C3', 3], [42, 'C3', 3], [45, 'G3', 3],
      [48, 'G2', 3], [51, 'D3', 3], [54, 'C3', 3], [57, 'G3', 3],
      [60, 'C3', 3], [63, 'G2', 3], [66, 'C3', 5],
    ],
  }),

  // Bonus Track 3: We Wish You a Merry Christmas
  buildTrack({
    id: 'merry-christmas',
    title: 'We Wish You a Merry Christmas',
    cnTitle: '圣诞星光序曲',
    subtitle: '圣诞星光序曲 · Celesta & Harp',
    bpm: 132,
    leadVoice: 'celesta',
    melody: [
      ['D4', 1, 0.68],
      ['G4', 1, 0.78], ['G4', 0.5, 0.72], ['A4', 0.5, 0.74], ['G4', 0.5, 0.72], ['F#4', 0.5, 0.7],
      ['E4', 1, 0.76], ['E4', 1, 0.72], ['E4', 1, 0.74],
      ['A4', 1, 0.8], ['A4', 0.5, 0.74], ['B4', 0.5, 0.76], ['A4', 0.5, 0.74], ['G4', 0.5, 0.72],
      ['F#4', 1, 0.76], ['D4', 1, 0.7], ['D4', 1, 0.72],
      ['B4', 1, 0.82], ['B4', 0.5, 0.76], ['C5', 0.5, 0.8], ['B4', 0.5, 0.76], ['A4', 0.5, 0.74],
      ['G4', 1, 0.78], ['E4', 1, 0.72], ['D4', 0.5, 0.68], ['D4', 0.5, 0.7],
      ['E4', 1, 0.76], ['A4', 1, 0.8], ['F#4', 1, 0.76], ['G4', 2, 0.84],
      ['D4', 1, 0.7], ['G4', 1, 0.78], ['G4', 1, 0.76], ['G4', 1, 0.78], ['F#4', 2, 0.76],
      ['F#4', 1, 0.72], ['G4', 1, 0.78], ['F#4', 1, 0.74], ['E4', 1, 0.74], ['D4', 2, 0.76],
      ['A4', 1, 0.78], ['B4', 1, 0.82], ['A4', 1, 0.78], ['G4', 1, 0.76],
      ['D5', 1, 0.86], ['D4', 1, 0.72], ['D4', 0.5, 0.7], ['D4', 0.5, 0.72],
      ['E4', 1, 0.78], ['A4', 1, 0.82], ['F#4', 1, 0.78], ['G4', 3.5, 0.86], [null, 0.5],
    ],
    chords: [
      [1, ['G2', 'D3', 'B3'], 3, 0.3],
      [4, ['C3', 'G3', 'E4'], 3, 0.3],
      [7, ['A2', 'E3', 'C#4'], 3, 0.3],
      [10, ['D3', 'A3', 'F#4'], 3, 0.32],
      [13, ['B2', 'F#3', 'D4'], 3, 0.3],
      [16, ['E3', 'B3', 'G4'], 3, 0.3],
      [19, ['C3', 'E3', 'A3'], 1.5, 0.3],
      [20.5, ['D3', 'A3', 'F#4'], 1.5, 0.3],
      [22, ['G2', 'D3', 'B3'], 3, 0.34],
      [25, ['G2', 'D3', 'B3'], 3, 0.3],
      [28, ['D3', 'A3', 'F#4'], 3, 0.3],
      [31, ['E3', 'B3', 'G4'], 3, 0.3],
      [34, ['D3', 'A3', 'F#4'], 3, 0.3],
      [37, ['G2', 'D3', 'B3'], 3, 0.32],
      [40, ['D3', 'A3', 'F#4'], 3, 0.32],
      [43, ['C3', 'E3', 'A3'], 1.5, 0.3],
      [44.5, ['D3', 'A3', 'F#4'], 1.5, 0.32],
      [46, ['G2', 'D3', 'B3', 'G4'], 4, 0.36],
    ],
    bass: [
      [1, 'G3', 1.5], [4, 'C3', 1.5], [7, 'A2', 1.5], [10, 'D3', 1.5],
      [13, 'B2', 1.5], [16, 'E3', 1.5], [19, 'C3', 1.5], [22, 'G2', 2],
      [25, 'G3', 1.5], [28, 'D3', 1.5], [31, 'E3', 1.5], [34, 'D3', 1.5],
      [37, 'G3', 1.5], [40, 'D3', 1.5], [43, 'C3', 1.5], [46, 'G2', 3],
    ],
  }),
];

export class HolidayAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.convolver = null;
    this.noiseBuffer = null;
    this.freqData = null;

    this.tracks = TRACKS;
    this.trackIndex = 0; // Starts on "Last Christmas"
    this.isPlaying = false;
    this.isLooping = true;
    this.isMuted = false;
    this.volume = 0.74;
    this.unlocked = false;

    this.playStartCtxTime = 0;
    this.pausedAt = 0;
    this.nextEventIdx = 0;
    this.schedulerTimer = null;

    this.onTrackChange = null;
    this.onPlayStateChange = null;
    this.onUnlock = null;
  }

  initContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.isMuted ? 0 : this.volume;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 9800;
    warmthFilter.Q.value = 0.5;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);

    // Procedural stereo hall reverb + short sleigh-bell noise buffer
    const convolver = ctx.createConvolver();
    convolver.buffer = this._createReverbImpulse(ctx, 2.4, 2.7);
    this.noiseBuffer = this._createNoiseBuffer(ctx, 0.2);

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;
    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.8;

    this.bus = ctx.createGain();
    this.bus.connect(dryGain);
    this.bus.connect(convolver);
    convolver.connect(wetGain);

    dryGain.connect(warmthFilter);
    wetGain.connect(warmthFilter);
    warmthFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterGain = masterGain;
    this.analyser = analyser;
    this.convolver = convolver;

    return ctx;
  }

  _createReverbImpulse(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.52;
      }
    }
    return impulse;
  }

  _createNoiseBuffer(ctx, duration) {
    const length = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  async unlock() {
    const ctx = this.initContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (_) {
        return false;
      }
    }
    if (!this.unlocked && ctx.state === 'running') {
      this.unlocked = true;
      if (this.onUnlock) this.onUnlock();
    }
    return ctx.state === 'running';
  }

  getCurrentTrack() {
    return this.tracks[this.trackIndex];
  }

  getCurrentTime() {
    const track = this.getCurrentTrack();
    if (!this.isPlaying || !this.ctx) {
      return Math.min(this.pausedAt, track.duration);
    }
    const elapsed = this.ctx.currentTime - this.playStartCtxTime;
    return Math.max(0, Math.min(elapsed, track.duration));
  }

  async play() {
    const ok = await this.unlock();
    if (!ok || !this.ctx) return false;
    if (this.isPlaying) return true;

    const track = this.getCurrentTrack();
    if (this.pausedAt >= track.duration - 0.05) {
      this.pausedAt = 0;
    }

    this.isPlaying = true;
    this.playStartCtxTime = this.ctx.currentTime - this.pausedAt;
    this.nextEventIdx = this._findEventIndexAt(this.pausedAt);

    this._startScheduler();
    if (this.onPlayStateChange) this.onPlayStateChange(true);
    return true;
  }

  pause() {
    if (!this.isPlaying) return;
    this.pausedAt = this.getCurrentTime();
    this.isPlaying = false;
    this._stopScheduler();
    if (this.onPlayStateChange) this.onPlayStateChange(false);
  }

  async togglePlay() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.play();
  }

  seek(seconds) {
    const track = this.getCurrentTrack();
    const clamped = Math.max(0, Math.min(seconds, track.duration));
    this.pausedAt = clamped;
    if (this.isPlaying && this.ctx) {
      this.playStartCtxTime = this.ctx.currentTime - clamped;
      this.nextEventIdx = this._findEventIndexAt(clamped);
    }
  }

  selectTrack(index, autoplay = true) {
    const safeIndex = ((index % this.tracks.length) + this.tracks.length) % this.tracks.length;
    this.trackIndex = safeIndex;
    this.pausedAt = 0;
    this.nextEventIdx = 0;

    if (this.isPlaying && this.ctx) {
      this.playStartCtxTime = this.ctx.currentTime;
    }

    if (this.onTrackChange) this.onTrackChange(this.getCurrentTrack(), this.trackIndex);
    if (autoplay && !this.isPlaying) {
      this.play();
    }
  }

  nextTrack() {
    this.selectTrack(this.trackIndex + 1, true);
  }

  prevTrack() {
    if (this.getCurrentTime() > 3) {
      this.seek(0);
    } else {
      this.selectTrack(this.trackIndex - 1, true);
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  toggleLoop() {
    this.isLooping = !this.isLooping;
    return this.isLooping;
  }

  _findEventIndexAt(timeSec) {
    const events = this.getCurrentTrack().events;
    for (let i = 0; i < events.length; i++) {
      if (events[i].time >= timeSec - 0.02) return i;
    }
    return events.length;
  }

  _startScheduler() {
    this._stopScheduler();
    this.schedulerTimer = window.setInterval(() => this._scheduleTick(), 45);
    this._scheduleTick();
  }

  _stopScheduler() {
    if (this.schedulerTimer) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  _scheduleTick() {
    if (!this.isPlaying || !this.ctx) return;
    const track = this.getCurrentTrack();
    const now = this.ctx.currentTime;
    const lookahead = 0.16;
    const songTime = now - this.playStartCtxTime;

    while (
      this.nextEventIdx < track.events.length &&
      track.events[this.nextEventIdx].time <= songTime + lookahead
    ) {
      const ev = track.events[this.nextEventIdx];
      const when = Math.max(now, this.playStartCtxTime + ev.time);
      this._triggerNote(ev.note, when, ev.dur, ev.vel, ev.voice);
      this.nextEventIdx++;
    }

    if (songTime >= track.duration) {
      if (this.isLooping) {
        this.playStartCtxTime = now;
        this.pausedAt = 0;
        this.nextEventIdx = 0;
      } else {
        this.nextTrack();
      }
    }
  }

  _triggerNote(noteName, when, dur, vel, voice) {
    if (!this.ctx || !this.bus) return;
    const ctx = this.ctx;

    if (voice === 'perc') {
      if (noteName === 'sleigh' && this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(6800, when);
        bp.Q.value = 4.2;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(vel * 0.24, when + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.095);

        src.connect(bp).connect(g).connect(this.bus);
        src.start(when);
        src.stop(when + 0.11);
      } else if (noteName === 'kick') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, when);
        osc.frequency.exponentialRampToValueAtTime(46, when + 0.11);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(vel * 0.34, when + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.19);
        osc.connect(g).connect(this.bus);
        osc.start(when);
        osc.stop(when + 0.22);
      }
      return;
    }

    const freq = noteFreq(noteName);
    if (!freq) return;

    if (voice === 'synthbell') {
      // Classic dreamy 80s DX7 electric-bell + celesta warmth for Last Christmas
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.003, when);

      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4200, when);
      filter.frequency.exponentialRampToValueAtTime(1600, when + Math.max(0.4, dur));

      const gMain = ctx.createGain();
      const gBell = ctx.createGain();
      const release = Math.min(1.5, Math.max(0.55, dur * 0.95));
      const peak = vel * 0.24;

      gMain.gain.setValueAtTime(0.0001, when);
      gMain.gain.linearRampToValueAtTime(peak, when + 0.012);
      gMain.gain.setValueAtTime(peak * 0.72, when + Math.max(0.05, dur * 0.65));
      gMain.gain.exponentialRampToValueAtTime(0.0001, when + dur + release * 0.65);

      gBell.gain.setValueAtTime(0.0001, when);
      gBell.gain.linearRampToValueAtTime(peak * 0.24, when + 0.005);
      gBell.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gMain).connect(this.bus);
      osc3.connect(gBell).connect(this.bus);

      osc1.start(when);
      osc2.start(when);
      osc3.start(when);
      osc1.stop(when + dur + release + 0.05);
      osc2.stop(when + dur + release + 0.05);
      osc3.stop(when + 0.28);
    } else if (voice === 'synthbass') {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, when);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, when);
      filter.frequency.exponentialRampToValueAtTime(190, when + Math.max(0.25, dur));

      const peak = vel * 0.22;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.14);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain).connect(this.bus);

      osc.start(when);
      sub.start(when);
      osc.stop(when + dur + 0.18);
      sub.stop(when + dur + 0.18);
    } else if (voice === 'musicbox' || voice === 'celesta') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, when);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, when);

      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * (voice === 'musicbox' ? 3 : 4), when);

      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      const g3 = ctx.createGain();

      const tail = Math.min(2.5, Math.max(1.1, dur * 1.4));
      const peak = vel * (voice === 'musicbox' ? 0.23 : 0.21);

      g1.gain.setValueAtTime(0.0001, when);
      g1.gain.linearRampToValueAtTime(peak, when + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0001, when + tail);

      g2.gain.setValueAtTime(0.0001, when);
      g2.gain.linearRampToValueAtTime(peak * 0.25, when + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, when + tail * 0.52);

      g3.gain.setValueAtTime(0.0001, when);
      g3.gain.linearRampToValueAtTime(peak * 0.13, when + 0.004);
      g3.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);

      osc1.connect(g1).connect(this.bus);
      osc2.connect(g2).connect(this.bus);
      osc3.connect(g3).connect(this.bus);

      osc1.start(when);
      osc2.start(when);
      osc3.start(when);
      osc1.stop(when + tail + 0.05);
      osc2.stop(when + tail + 0.05);
      osc3.stop(when + 0.28);
    } else if (voice === 'harp') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, when);
      filter.frequency.exponentialRampToValueAtTime(420, when + Math.max(0.8, dur));

      const peak = vel * 0.2;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(1.0, dur * 1.15));

      osc.connect(filter).connect(gain).connect(this.bus);
      osc.start(when);
      osc.stop(when + Math.max(1.1, dur * 1.2));
    } else {
      // Warm detuned chorus pad
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(freq * 0.998, when);
      oscB.frequency.setValueAtTime(freq * 1.002, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, when);

      const peak = vel * 0.13;
      const attack = Math.min(0.32, dur * 0.25);
      const release = 0.65;

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + attack);
      gain.gain.setValueAtTime(peak * 0.85, when + Math.max(attack, dur - 0.1));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur + release);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain).connect(this.bus);

      oscA.start(when);
      oscB.start(when);
      oscA.stop(when + dur + release + 0.05);
      oscB.stop(when + dur + release + 0.05);
    }
  }

  // =========================================================
  // CINEMATIC INTRO MAGIC SFX (Tuned to D Major for Last Christmas!)
  // =========================================================
  playBoxOpenSfx() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    ['D5', 'A5', 'C#6', 'E6'].forEach((n, idx) => {
      this._triggerNote(n, now + idx * 0.055, 1.4, 0.5, 'musicbox');
    });
  }

  playSpiralSparkleSfx() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6'].forEach((n, idx) => {
      this._triggerNote(n, now + idx * 0.34, 1.1, 0.32 + idx * 0.025, 'musicbox');
    });
  }

  playStarIgniteSfx() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    ['D4', 'A4', 'C#5', 'E5', 'F#5', 'A5', 'D6'].forEach((n, idx) => {
      this._triggerNote(n, now + idx * 0.035, 2.4, 0.56, 'celesta');
    });
  }

  // =========================================================
  // REAL-TIME AUDIO ANALYSIS FOR VISUALIZER & 3D PARTICLE PULSE
  // =========================================================
  getFrequencyBins(count = 32) {
    const bins = new Float32Array(count);
    if (!this.analyser || !this.freqData || !this.isPlaying) {
      return bins;
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const half = Math.ceil(count / 2);
    const minBin = 1;
    const maxBin = Math.min(this.freqData.length - 1, 24);
    for (let i = 0; i < count; i++) {
      const distFromCenter = Math.abs(i - (count - 1) * 0.5) / Math.max(1, half);
      const binFloat = minBin + distFromCenter * (maxBin - minBin);
      const b0 = Math.floor(binFloat);
      const b1 = Math.min(maxBin, b0 + 1);
      const frac = binFloat - b0;
      const val = (this.freqData[b0] * (1 - frac) + this.freqData[b1] * frac) / 255;
      bins[i] = Math.min(1, val * (0.88 + distFromCenter * 0.55));
    }
    return bins;
  }

  getEnergy() {
    if (!this.analyser || !this.freqData || !this.isPlaying) return 0;
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    const len = Math.min(28, this.freqData.length);
    for (let i = 0; i < len; i++) sum += this.freqData[i];
    return Math.min(1, sum / (len * 180));
  }
}
