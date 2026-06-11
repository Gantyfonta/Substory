/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private currentBgm: string | null = null;
  private musicIntervalId: any = null;
  private tempo: number = 135; // BPM

  init() {
    if (this.ctx) return;
    try {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopMusic();
    } else {
      if (this.currentBgm) {
        this.startMusic(this.currentBgm);
      }
    }
  }

  getMuted() {
    return this.isMuted;
  }

  private createOscillator(
    type: "sine" | "square" | "triangle" | "sawtooth",
    freq: number,
    duration: number,
    volume: number = 0.05
  ) {
    this.init();
    if (!this.ctx || this.isMuted) return null;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    // Exponential decay
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);

    return { osc, gainNode };
  }

  // --- Sound Effects ---

  playTextBeep(pitchRange: number = 0) {
    // Undertale speech sound
    // Slightly randomize pitch or use fixed depending on character
    const baseFreq = 90 + pitchRange * 25;
    this.createOscillator("square", baseFreq, 0.06, 0.03);
  }

  playSelect() {
    this.createOscillator("triangle", 440, 0.08, 0.06);
    setTimeout(() => {
      this.createOscillator("triangle", 660, 0.12, 0.06);
    }, 70);
  }

  playMove() {
    this.createOscillator("sine", 180, 0.06, 0.08);
  }

  playHurt() {
    // Low noise sweep
    const duration = 0.4;
    this.init();
    if (!this.ctx || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + duration);

    gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playSlash() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(1200, this.ctx.currentTime + 0.18);

    gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playHeal() {
    this.createOscillator("sine", 330, 0.1, 0.06);
    setTimeout(() => this.createOscillator("sine", 440, 0.1, 0.06), 80);
    setTimeout(() => this.createOscillator("sine", 550, 0.1, 0.06), 160);
    setTimeout(() => this.createOscillator("sine", 660, 0.2, 0.06), 240);
  }

  playShatter() {
    // Metal break sound (metallic clicks)
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        this.createOscillator("triangle", 800 + Math.random() * 600, 0.08, 0.05);
      }, i * 40);
    }
  }

  // --- Background Music Themes ---

  startMusic(type: string) {
    this.currentBgm = type;
    if (this.isMuted) return;

    this.stopMusic();
    this.init();
    if (!this.ctx) return;

    let tick = 0;

    // We synthesize simple ambient loops depending on the room theme
    const playNote = (freq: number, dur: number, vol: number, oscType: "sine" | "triangle" | "square" = "sine") => {
      if (!this.ctx || this.isMuted) return;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(vol * 0.4, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + dur);
    };

    let pagenotes: number[] = [];
    let oscTheme: "sine" | "triangle" | "square" = "sine";

    if (type === "ruins") {
      // Soft, nostalgic lullaby (Ruins)
      // A minor, G major, F major, E major chord progression
      const melody = [
        220, 261.63, 329.63, 440, // Am
        196, 246.94, 293.66, 392, // G
        174.61, 220, 261.63, 349.23, // F
        164.81, 207.65, 246.94, 329.63, // E
      ];
      this.tempo = 90;
      oscTheme = "triangle";

      this.musicIntervalId = setInterval(() => {
        const noteIndex = tick % melody.length;
        const rootNote = melody[noteIndex];
        playNote(rootNote, 0.8, 0.03, oscTheme);
        // Play soft high harmony every 4 beats
        if (tick % 4 === 0) {
          const harmonic = melody[(noteIndex + 3) % melody.length] * 1.5;
          playNote(harmonic, 1.2, 0.015, "sine");
        }
        tick++;
      }, (60 / this.tempo) * 1000);

    } else if (type === "battle") {
      // Aggressive retro 8-bit battle theme!
      // High tempo, square-wave minor bass walk
      const bassline = [
        110, 110, 220, 130.81, 130.81, 261.63,
        146.83, 146.83, 293.66, 164.81, 196, 220
      ];
      this.tempo = 140;
      oscTheme = "square";

      this.musicIntervalId = setInterval(() => {
        const noteIndex = tick % bassline.length;
        const bassFreq = bassline[noteIndex];

        // Bass slap
        playNote(bassFreq, 0.25, 0.02, "square");

        // Simple overlay melody
        if (tick % 4 === 0) {
          const melNote = bassFreq * 2.0;
          playNote(melNote, 0.3, 0.015, "triangle");
        }
        if (tick % 8 === 2) {
          playNote(bassFreq * 1.5, 0.15, 0.015, "square");
        }
        tick++;
      }, (60 / this.tempo) * 500); // eighth notes

    } else if (type === "waterfall") {
      // Mystical, echoey waterfall arpeggios
      const cascade = [261.63, 293.66, 349.23, 392, 440, 523.25, 587.33, 698.46];
      this.tempo = 120;
      oscTheme = "sine";

      this.musicIntervalId = setInterval(() => {
        const i = tick % cascade.length;
        const dir = Math.floor(tick / cascade.length) % 2 === 0;
        const note = dir ? cascade[i] : cascade[cascade.length - 1 - i];

        // Soft cascading wave sound
        playNote(note, 0.6, 0.02, "sine");

        if (tick % 16 === 0) {
          // Low tonic support
          playNote(130.81, 2.5, 0.02, "triangle");
        }
        tick++;
      }, (60 / this.tempo) * 250); // fast notes

    } else if (type === "core") {
      // Intense, synth-wave electronic drive
      const coreBass = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 196, 220];
      this.tempo = 135;
      oscTheme = "triangle";

      this.musicIntervalId = setInterval(() => {
        const noteIndex = tick % coreBass.length;
        playNote(coreBass[noteIndex], 0.3, 0.035, "triangle");

        if (tick % 8 === 4) {
          playNote(coreBass[noteIndex] * 2, 0.15, 0.015, "square");
        }
        if (tick % 16 === 8) {
          playNote(392, 0.8, 0.015, "sine");
        }
        tick++;
      }, (60 / this.tempo) * 500);
    }
  }

  stopMusic() {
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }
}

export const sound = new SoundEngine();
