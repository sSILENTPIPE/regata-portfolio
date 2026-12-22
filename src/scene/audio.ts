/**
 * Procedural ambience: no audio files to download.
 *   wind  = bandpassed noise, gain ∝ apparent wind
 *   water = lowpassed noise with slow swell LFO, gain ∝ boat speed
 *   chime = short sine blip when arriving at a zone
 * Created lazily on a user gesture (autoplay policy) and starts muted.
 */
export class Ambience {
  private ctx: AudioContext;
  private master: GainNode;
  private wind: GainNode;
  private water: GainNode;
  private windFilter: BiquadFilterNode;
  private rest?: ReturnType<typeof setTimeout>;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    const noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 3, this.ctx.sampleRate);
    const d = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brown-ish
      d[i] = last * 3.5;
    }
    const src = () => {
      const s = this.ctx.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      s.start(0, Math.random() * 2);
      return s;
    };

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 700;
    this.windFilter.Q.value = 0.6;
    this.wind = this.ctx.createGain();
    this.wind.gain.value = 0.2;
    src().connect(this.windFilter).connect(this.wind).connect(this.master);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    this.water = this.ctx.createGain();
    this.water.gain.value = 0.2;
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain).connect(this.water.gain);
    lfo.start();
    src().connect(lp).connect(this.water).connect(this.master);
  }

  setMuted(muted: boolean) {
    clearTimeout(this.rest);
    if (!muted && this.ctx.state !== "running") void this.ctx.resume();
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(muted ? 0 : 0.4, t, 0.25);
    if (muted) this.rest = setTimeout(() => void this.ctx.suspend(), 1500); // nothing to hear, nothing to work out
  }

  update(windSpeed: number, boatSpeed: number) {
    const t = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime(0.12 + windSpeed * 0.035, t, 0.5);
    this.windFilter.frequency.setTargetAtTime(500 + windSpeed * 60 + boatSpeed * 40, t, 0.5);
    this.water.gain.setTargetAtTime(0.15 + Math.min(1, boatSpeed / 6) * 0.45, t, 0.4);
  }

  chime(freq = 880) {
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.65);
  }

  dispose() {
    clearTimeout(this.rest);
    void this.ctx.close();
  }
}
