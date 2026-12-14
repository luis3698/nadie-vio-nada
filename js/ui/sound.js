// Música y efectos de 8 bits generados con Web Audio.
const KEY = 'nadie-vio-nada-volumen';
const SEMITONES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

export const frequency = (note) => {
  const [, name, octave] = note.match(/^([A-G]#?)(\d)$/);
  return 440 * 2 ** ((SEMITONES[name] - 9) / 12 + (Number(octave) - 4));
};

const bars = (text) => text.split(' ');

// Un bucle por caso. '-' es silencio; step son los segundos de cada nota.
export const TRACKS = {
  1: { step: 0.22, wave: 'square', // feria: bambuco alegre
    melody: bars('E5 G5 A5 G5 E5 - D5 E5 C5 E5 G5 E5 D5 - G4 -'),
    bass: bars('C3 - G3 - C3 - G3 - A2 - E3 - G2 - D3 -') },
  2: { step: 0.32, wave: 'triangle', // finca al amanecer
    melody: bars('A4 - C5 E5 - D5 C5 - B4 - G4 B4 - A4 - -'),
    bass: bars('A2 - - E3 A2 - - E3 G2 - - D3 A2 - - -') },
  3: { step: 0.26, wave: 'square', // intriga de concurso
    melody: bars('D5 - F5 D5 A4 - C5 - A#4 - D5 A#4 G4 - A4 -'),
    bass: bars('D3 D3 - D3 F3 - A2 - A#2 A#2 - A#2 G2 - A2 -') },
  4: { step: 0.42, wave: 'sine', // niebla
    melody: bars('E4 - - G4 - F#4 - - D4 - - E4 - B3 - -'),
    bass: bars('E2 - - - - - - - C2 - - - B1 - - -') },
  5: { step: 0.36, wave: 'triangle', // tormenta
    melody: bars('C4 - D#4 - G4 - F#4 - C4 - D#4 - G#4 - G4 -'),
    bass: bars('C2 C2 - - C2 - - - G#1 G#1 - - G1 - G1 -') },
};

export const parseVolume = (saved) => {
  const n = saved === null || saved === '' ? NaN : Number(saved);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 60;
};

const EFFECTS = {
  step: [[110, 0.03]],
  talk: [[440, 0.06], [660, 0.06]],
  clue: [[660, 0.08], [880, 0.08], [1320, 0.14]],
  win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]],
  lose: [[330, 0.18], [262, 0.18], [196, 0.4]],
};

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let audio;
let master;
let muted = false;
let volume = parseVolume(read());
let timer = null;

function context() {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    apply();
  }
  return audio;
}

function apply() {
  if (master) master.gain.value = muted ? 0 : volume / 60;
}

function tone(freq, at, length, level, wave) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + length);
}

export function play(name) {
  if (muted) return;
  let at = context().currentTime;
  for (const [freq, length] of EFFECTS[name]) {
    tone(freq, at, length, name === 'step' ? 0.015 : 0.05, 'square');
    at += length;
  }
}

export function stopMusic() {
  clearInterval(timer);
  timer = null;
}

export function startMusic(caseId) {
  stopMusic();
  const track = TRACKS[caseId];
  let next = context().currentTime + 0.1;
  let i = 0;
  // Se programan las notas con un poco de antelación para que no tartamudee.
  timer = setInterval(() => {
    if (next < audio.currentTime) next = audio.currentTime;
    while (next < audio.currentTime + 0.3) {
      const k = i++ % track.melody.length;
      if (track.melody[k] !== '-') tone(frequency(track.melody[k]), next, track.step * 1.4, 0.018, track.wave);
      if (track.bass[k] !== '-') tone(frequency(track.bass[k]), next, track.step * 1.8, 0.03, 'triangle');
      next += track.step;
    }
  }, 100);
}

export const getVolume = () => volume;

export function setVolume(value) {
  volume = parseVolume(value);
  try { localStorage.setItem(KEY, volume); } catch { /* sin almacenamiento */ }
  apply();
}

export function toggleMute() {
  muted = !muted;
  apply();
  return muted;
}
