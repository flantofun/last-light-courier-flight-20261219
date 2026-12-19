// sound.js — WebAudio synthesis only: engine hum that follows the throttle,
// a post-horn toot for deliveries, wind, and the sad trombone of the sea.

export function createSound() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    engine(throttle, speed, on) {
      if (!ctx || muted) return;
      const target = on ? 0.028 + throttle * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 74 + speed * 0.12, ctx.currentTime, 0.12);
    },
    event(name) {
      if (muted) return;
      if (name === 'delivery') { tone(659, 0.16, 'triangle', 0.18); tone(880, 0.24, 'triangle', 0.18, null, 0.11); }
      else if (name === 'perfect') { [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.26, 'triangle', 0.18, null, i * 0.09)); }
      else if (name === 'fuel') { tone(440, 0.14, 'square', 0.07); tone(660, 0.2, 'square', 0.07, null, 0.1); }
      else if (name === 'stall') tone(196, 0.4, 'square', 0.1, 147);
      else if (name === 'gear') tone(330, 0.12, 'square', 0.08, 220);
      else if (name === 'engine-off') tone(392, 0.5, 'sine', 0.12, 131);
      else if (name === 'engine-on') tone(131, 0.5, 'sine', 0.12, 392);
      else if (name === 'scrape') tone(98, 0.35, 'sawtooth', 0.16, 65);
      else if (name === 'crash') { tone(220, 0.9, 'sawtooth', 0.2, 55); tone(147, 1.1, 'triangle', 0.16, 73, 0.25); }
      else if (name === 'landed') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.17, null, i * 0.14)); }
    },
  };
}
