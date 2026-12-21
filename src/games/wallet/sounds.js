// A plucked harp, made on the spot with Web Audio: no sound files to fetch.
let ctx = null;

const audio = () => {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

const pluck = (freq, at = 0, duration = 0.55, vol = 0.14) => {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  gain.connect(c.destination);
  [['triangle', freq], ['sine', freq * 2]].forEach(([type, f]) => {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  });
};

export const sounds = {
  found: (primary) =>
    (primary ? [392, 493.88, 587.33, 783.99, 987.77] : [392, 493.88, 587.33]).forEach((f, i) =>
      pluck(f, i * 0.075, 0.7, primary ? 0.16 : 0.12),
    ),
  victory: () => [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => pluck(f, i * 0.08, 1.1, 0.16)),
  miss: () => pluck(130, 0, 0.12, 0.08),
  hint: () => {
    pluck(523.25, 0, 0.35, 0.09);
    pluck(659.25, 0.09, 0.45, 0.09);
  },
};
