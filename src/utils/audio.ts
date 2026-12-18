// Tiny WebAudio synthesizer — all SFX generated at runtime, no asset files.
class Sfx {
  private ctx: AudioContext | null = null;

  resume(): void {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      /* audio unavailable — game runs silent */
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0): void {
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* ignore */
    }
  }

  click(): void { this.tone(720, 0.06, 'square', 0.08); }
  coin(): void { this.tone(1180, 0.07, 'triangle', 0.12); this.tone(1560, 0.09, 'triangle', 0.1, 0, 0.06); }
  hit(): void { this.tone(190, 0.08, 'sawtooth', 0.1, -70); }
  build(): void { this.tone(320, 0.1, 'square', 0.1); this.tone(480, 0.12, 'square', 0.09, 0, 0.09); }
  ready(): void { this.tone(520, 0.09, 'square', 0.09); this.tone(784, 0.12, 'square', 0.09, 0, 0.08); }
  boom(): void { this.tone(95, 0.35, 'sawtooth', 0.22, -55); this.tone(60, 0.4, 'square', 0.16, -25, 0.03); }
  night(): void { this.tone(150, 0.9, 'sine', 0.14, -45); this.tone(226, 0.7, 'sine', 0.08, -60, 0.15); }
  dawn(): void { this.tone(392, 0.25, 'sine', 0.1); this.tone(523, 0.3, 'sine', 0.1, 0, 0.18); }
}

export const sfx = new Sfx();