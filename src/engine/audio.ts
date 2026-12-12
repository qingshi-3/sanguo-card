/**
 * 程序化古风音效引擎（零外部音频文件依赖，确保 TapTap H5 小游戏秒开与离线稳定）
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.14,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, gainVal = 0.12, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  playTap() {
    this.tone(520, 0.06, 'triangle', 0.08, 0, 340);
  }

  playPackTear() {
    // 锦缎撕裂 + 金封弹开
    this.noiseBurst(0.24, 2400, 0.18, 0);
    this.noiseBurst(0.16, 4200, 0.12, 0.08);
    this.tone(260, 0.18, 'sine', 0.12, 0.05, 580);
  }

  playCardReveal(isSSR: boolean, isHolo: boolean) {
    if (isHolo) {
      // 古风五声编钟爆鸣和弦
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        this.tone(n, 0.65, 'triangle', 0.14, idx * 0.055);
        this.tone(n * 2, 0.45, 'sine', 0.05, idx * 0.055 + 0.02);
      });
      this.tone(130.8, 0.55, 'sawtooth', 0.08, 0, 98);
    } else if (isSSR) {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        this.tone(n, 0.48, 'triangle', 0.13, idx * 0.06);
      });
    } else {
      this.tone(587.33, 0.16, 'triangle', 0.1, 0, 740);
    }
  }

  playCoin() {
    this.tone(987.77, 0.12, 'sine', 0.1, 0);
    this.tone(1318.5, 0.18, 'sine', 0.11, 0.06);
  }

  playSealStamp() {
    // 玉玺重盖
    this.tone(140, 0.22, 'sine', 0.22, 0, 52);
    this.noiseBurst(0.1, 900, 0.14, 0);
  }

  playClash() {
    // 战区 Boss 撞击刀鸣
    this.noiseBurst(0.15, 1800, 0.16, 0);
    this.tone(180, 0.2, 'sawtooth', 0.13, 0, 70);
    this.tone(1200, 0.18, 'triangle', 0.08, 0.02, 480);
  }
}

export const sound = new SoundEngine();
