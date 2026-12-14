// Pitidos de 8 bits generados con Web Audio.
let audio;
let muted = false;

const TUNES = {
  step: [[110, 0.03]],
  talk: [[440, 0.06], [660, 0.06]],
  clue: [[660, 0.08], [880, 0.08], [1320, 0.14]],
  win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]],
  lose: [[330, 0.18], [262, 0.18], [196, 0.4]],
};

export function play(name) {
  if (muted) return;
  audio ??= new AudioContext();
  let at = audio.currentTime;
  for (const [frequency, length] of TUNES[name]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(name === 'step' ? 0.015 : 0.05, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
    at += length;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
