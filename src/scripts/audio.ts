/* Synthesised ambience: ocean swell + altitude wind + a muffled interior. No audio files. */

export function createAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode, windGain: GainNode, seaFilter: BiquadFilterNode, windFilter: BiquadFilterNode;
  let on = false;

  const noise = (c: AudioContext, brown: boolean) => {
    const len = c.sampleRate * 6;
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) {
          last = (last + 0.02 * w) / 1.02;
          d[i] = last * 3.2;
        } else d[i] = w * 0.5;
      }
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  };

  function init() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // sea
    const sea = noise(ctx, true);
    seaFilter = ctx.createBiquadFilter();
    seaFilter.type = 'lowpass';
    seaFilter.frequency.value = 700;
    const swell = ctx.createGain();
    swell.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.085;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 0.35;
    lfo.connect(lfoAmt).connect(swell.gain);
    sea.connect(seaFilter).connect(swell).connect(master);

    // wind
    const wind = noise(ctx, false);
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 800;
    windFilter.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    const wlfo = ctx.createOscillator();
    wlfo.frequency.value = 0.21;
    const wlfoAmt = ctx.createGain();
    wlfoAmt.gain.value = 300;
    wlfo.connect(wlfoAmt).connect(windFilter.frequency);
    wind.connect(windFilter).connect(windGain).connect(master);

    sea.start();
    wind.start();
    lfo.start();
    wlfo.start();
  }

  return {
    get on() { return on; },
    toggle() {
      if (!ctx) init();
      on = !on;
      ctx!.resume();
      master.gain.setTargetAtTime(on ? 0.55 : 0, ctx!.currentTime, 0.4);
      return on;
    },
    update(altitude: number, inside: number) {
      if (!ctx || !on) return;
      const t = ctx.currentTime;
      const a = Math.min(1, Math.max(0, altitude / 120));
      windGain.gain.setTargetAtTime((0.05 + a * 0.3) * (1 - inside), t, 0.3);
      seaFilter.frequency.setTargetAtTime(220 + (1 - inside) * 600 - a * 200, t, 0.3);
    },
  };
}
