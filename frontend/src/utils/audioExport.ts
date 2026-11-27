import * as Tone from 'tone';
import type { GeneratedVariation, MixerTrackState, GenreType } from '../types/music';

// Helper to map MIDI number to frequency string
function midiToNoteName(midi: number): string {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const oct = Math.floor(midi / 12) - 1;
  const name = notes[midi % 12];
  return `${name}${oct}`;
}

/**
 * Encodes a standard Web Audio AudioBuffer into a 16-bit PCM Stereo WAV Blob.
 */
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const out = new DataView(new ArrayBuffer(length));
  const channels: Float32Array[] = [];
  const sampleRate = buffer.sampleRate;
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    out.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    out.setUint32(pos, data, true);
    pos += 4;
  }

  // 1. RIFF chunk descriptor
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8);  // file length - 8
  setUint32(0x45564157); // "WAVE"

  // 2. fmt sub-chunk
  setUint32(0x20746d66); // "fmt "
  setUint32(16);         // Subchunk1Size (16 for PCM)
  setUint16(1);          // AudioFormat (1 for PCM)
  setUint16(numOfChan);
  setUint32(sampleRate);
  setUint32(sampleRate * 2 * numOfChan); // ByteRate
  setUint16(numOfChan * 2);              // BlockAlign
  setUint16(16);                         // BitsPerSample (16 bits)

  // 3. data sub-chunk
  setUint32(0x61746164); // "data"
  setUint32(length - pos - 4); // Subchunk2Size

  for (let i = 0; i < numOfChan; i++) {
    channels.push(buffer.getChannelData(i));
  }

  // Calculate peak across all channels to normalize safely with -1.0 dBFS headroom
  let peak = 0;
  for (let i = 0; i < numOfChan; i++) {
    const data = channels[i];
    for (let j = 0; j < data.length; j++) {
      const val = Math.abs(data[j]);
      if (!isNaN(val) && val > peak) {
        peak = val;
      }
    }
  }
  const normFactor = peak > 0.0001 ? Math.min(1.0, 0.89 / peak) : 1.0;

  // Interleave channels & convert float samples to 16-bit signed integers
  while (offset < buffer.length) {
    for (let i = 0; i < numOfChan; i++) {
      let sample = channels[i][offset];
      if (isNaN(sample)) sample = 0;
      sample = sample * normFactor;
      sample = Math.max(-1, Math.min(1, sample));
      const intSample = sample < 0 ? Math.floor(sample * 32768) : Math.min(32767, Math.floor(sample * 32767));
      out.setInt16(pos, intSample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([out.buffer], { type: 'audio/wav' });
}

/**
 * Creates offline synthesis instances matching the genre & variation sound design.
 */
function createOfflineGenreSynths(genre: GenreType, variationType: string = 'foundation') {
  let melodySynth: Tone.PolySynth;
  let chordsSynth: Tone.PolySynth;
  let bassSynth: Tone.MonoSynth;

  if (genre === 'Indian Lo-Fi' || genre === 'Indian Raga Fusion') {
    if (variationType === 'foundation') {
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.012, decay: 0.65, sustain: 0.25, release: 0.7 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.08, decay: 1.2, sustain: 0.6, release: 0.9 },
      });
      // Precision Bass: Warm Upright / Sub Bass
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 0.5, sustain: 0.55, release: 0.6 },
        filter: { Q: 1.2, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.012, decay: 0.3, sustain: 0.3, release: 0.5, baseFrequency: 85, octaves: 2 },
      });
    } else if (variationType === 'expressive') {
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.035, decay: 0.9, sustain: 0.65, release: 0.8 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.05, decay: 1.4, sustain: 0.5, release: 1.2 },
      });
      // Precision Bass: Warm Upright / Sub Bass
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 0.5, sustain: 0.55, release: 0.6 },
        filter: { Q: 1.2, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.012, decay: 0.3, sustain: 0.3, release: 0.5, baseFrequency: 85, octaves: 2 },
      });
    } else {
      // Variation C: Catchy Lead Hook, Lush Keys, and Booming 808 Sub-Bass
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.008, decay: 0.45, sustain: 0.35, release: 0.3 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.02, decay: 0.8, sustain: 0.5, release: 0.6 },
      });
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.008, decay: 1.4, sustain: 0.75, release: 1.2 },
        filter: { Q: 1.0, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.008, decay: 0.4, sustain: 0.5, release: 0.8, baseFrequency: 65, octaves: 1.4 },
      });
    }
  } else if (genre === 'Rock Anthem') {
    melodySynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.01, decay: 0.35, sustain: 0.6, release: 0.35 },
    });
    chordsSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 0.6, sustain: 0.7, release: 0.5 },
    });
    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.012, decay: 0.4, sustain: 0.65, release: 0.35 },
      filter: { Q: 2.0, type: 'lowpass', rolloff: -24 },
      filterEnvelope: { attack: 0.01, decay: 0.25, sustain: 0.4, release: 0.35, baseFrequency: 110, octaves: 2.2 },
    });
  } else if (genre === 'Peaceful Ambient') {
    // MEDITATIVE BANSURI FLUTE & SITAR / SAROD ACOUSTIC PLUCKS (Lord Krishna Meditation)
    if (variationType === 'foundation') {
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.08, decay: 1.4, sustain: 0.75, release: 1.6 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 1.8, sustain: 0.45, release: 2.2 },
      });
    } else if (variationType === 'expressive') {
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.09, decay: 1.6, sustain: 0.8, release: 1.8 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.03, decay: 2.0, sustain: 0.5, release: 2.5 },
      });
    } else {
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.12, decay: 1.8, sustain: 0.85, release: 2.0 },
      });
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.25, decay: 2.8, sustain: 0.8, release: 3.0 },
      });
    }
    // Tanpura Sub-Drone (Root-Fifth meditative grounding)
    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.12, decay: 1.5, sustain: 0.85, release: 2.0 },
      filter: { Q: 1.0, type: 'lowpass', rolloff: -24 },
      filterEnvelope: { attack: 0.05, decay: 0.8, sustain: 0.6, release: 1.5, baseFrequency: 60, octaves: 1.2 },
    });
  } else if (genre === 'Acoustic Folk') {
    // AUTHENTIC ACOUSTIC FINGERPICKED GUITAR (Crisp plectrum attack & warm wooden body resonance)
    melodySynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.0,
      modulationIndex: 2.8,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 1.9, sustain: 0.05, release: 0.8 },
      modulation: { type: 'triangle' },
      modulationEnvelope: { attack: 0.002, decay: 0.1, sustain: 0.02, release: 0.25 },
    });
    // Warm Acoustic Wood Guitar & Piano Chords
    chordsSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1.0,
      modulationIndex: 1.6,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.018, decay: 2.2, sustain: 0.08, release: 1.0 },
      modulation: { type: 'triangle' },
      modulationEnvelope: { attack: 0.005, decay: 0.25, sustain: 0.03, release: 0.4 },
    });
    // Warm Acoustic Upright Bass
    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 0.6, sustain: 0.5, release: 0.55 },
      filter: { Q: 1.2, type: 'lowpass', rolloff: -24 },
      filterEnvelope: { attack: 0.01, decay: 0.3, sustain: 0.3, release: 0.45, baseFrequency: 85, octaves: 2 },
    });
  } else {
    // AUTHENTIC CONCERT GRAND PIANO (Felt-wrapped hammer strike, resonant soundboard & natural acoustic string decay)
    melodySynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2.0,
      modulationIndex: 3.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.005, decay: 2.6, sustain: 0.08, release: 1.2 },
      modulation: { type: 'triangle' },
      modulationEnvelope: { attack: 0.002, decay: 0.22, sustain: 0.02, release: 0.35 },
    });
    // LUSH ACOUSTIC CHORDS (Warm grand piano soundboard resonance & felt damping)
    chordsSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1.0,
      modulationIndex: 1.8,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.015, decay: 2.8, sustain: 0.12, release: 1.4 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.005, decay: 0.35, sustain: 0.04, release: 0.45 },
    });
    // Precision Acoustic Upright / Contrabass
    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 0.8, sustain: 0.4, release: 0.7 },
      filter: { Q: 1.4, type: 'lowpass', rolloff: -24 },
      filterEnvelope: { attack: 0.01, decay: 0.35, sustain: 0.25, release: 0.5, baseFrequency: 75, octaves: 1.8 },
    });
  }

  melodySynth.maxPolyphony = 8;
  chordsSynth.maxPolyphony = 8;

  const kickSynth = new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 4.6,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.35, sustain: 0.01, release: 0.3 },
  });
  const snareSynth = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.008, decay: 0.16, sustain: 0.0 },
  });
  const hihatSynth = new Tone.MetalSynth({
    envelope: { attack: 0.008, decay: 0.06, release: 0.02 },
    harmonicity: 5.1,
    modulationIndex: 28,
    resonance: 3800,
    octaves: 1.4,
  });

  const tablaDayan = new Tone.MembraneSynth({
    pitchDecay: 0.02,
    octaves: 2.2,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.008, decay: 0.18, sustain: 0.05, release: 0.2 },
  });
  const tablaBayan = new Tone.MembraneSynth({
    pitchDecay: 0.07,
    octaves: 4.0,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.008, decay: 0.35, sustain: 0.08, release: 0.3 },
  });

  // Authentic Dholak & Darbuka
  const dholakChanti = new Tone.MembraneSynth({
    pitchDecay: 0.015,
    octaves: 2.6,
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.005, decay: 0.12, sustain: 0.02, release: 0.15 },
  });
  const dholakDhama = new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 3.2,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.008, decay: 0.28, sustain: 0.05, release: 0.25 },
  });
  const darbukaDoom = new Tone.MembraneSynth({
    pitchDecay: 0.04,
    octaves: 3.0,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.006, decay: 0.26, sustain: 0.04, release: 0.22 },
  });
  const darbukaTak = new Tone.MembraneSynth({
    pitchDecay: 0.012,
    octaves: 3.5,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.004, decay: 0.09, sustain: 0.0, release: 0.08 },
  });
  const darbukaSlap = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.003, decay: 0.07, sustain: 0.0 },
  });

  // Authentic 808 Trap Kit (The Humma Song style):
  const trapKick = new Tone.MembraneSynth({
    pitchDecay: 0.09,
    octaves: 5.0,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.65, sustain: 0.08, release: 0.45 },
  });
  const trapClap = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.005, decay: 0.14, sustain: 0.0 },
  });
  const trapHat = new Tone.MetalSynth({
    envelope: { attack: 0.003, decay: 0.035, release: 0.015 },
    harmonicity: 5.6,
    modulationIndex: 30,
    resonance: 5200,
    octaves: 1.2,
  });
  const trapOpenHat = new Tone.MetalSynth({
    envelope: { attack: 0.005, decay: 0.22, release: 0.08 },
    harmonicity: 5.2,
    modulationIndex: 26,
    resonance: 4600,
    octaves: 1.4,
  });

  return {
    melodySynth,
    chordsSynth,
    bassSynth,
    kickSynth,
    snareSynth,
    hihatSynth,
    tablaDayan,
    tablaBayan,
    dholakChanti,
    dholakDhama,
    darbukaDoom,
    darbukaTak,
    darbukaSlap,
    trapKick,
    trapClap,
    trapHat,
    trapOpenHat,
  };
}

/**
 * Renders a full generated composition variation into a high-fidelity WAV audio Blob
 * using Tone.Offline and the exact studio sound design.
 */
export async function renderVariationToWav(
  variation: GeneratedVariation,
  mixer: MixerTrackState,
  stemOnly?: 'melody' | 'chords' | 'bass' | 'drums'
): Promise<Blob> {
  const totalBeats = variation.bars * 4;
  const secondsPerBeat = 60.0 / variation.tempo_bpm;
  const musicDuration = totalBeats * secondsPerBeat;
  // Add 1.0s decay ring-out tail for natural acoustic ending
  const totalRenderDuration = musicDuration + 1.0;

  const toneBuffer = await Tone.Offline(async () => {
    // 1. Master Output Limiter
    const limiter = new Tone.Limiter(-0.5).toDestination();

    // 2. Master Headroom Attenuation
    const masterBus = new Tone.Volume(-3).connect(limiter);

    // 3. Studio Compressor (Soft-knee)
    const compressor = new Tone.Compressor({
      threshold: -20,
      ratio: 2.6,
      knee: 10,
      attack: 0.02,
      release: 0.25,
    }).connect(masterBus);

    // 4. Clean Master Lowpass Filter (eliminates aliasing above 14kHz, 100% offline safe)
    const masterFilter = new Tone.Filter({
      frequency: 14000,
      type: 'lowpass',
      rolloff: -12,
    }).connect(compressor);

    // 5. Channel Volume Strips based on Solo, Mute states, and Stem Isolation
    // IMPORTANT: Avoid -Infinity which throws non-finite AudioParam exceptions in some Web Audio implementations. Use -96 dB.
    const hasAnySolo = mixer.melodySolo || mixer.chordsSolo || mixer.bassSolo || mixer.drumsSolo;
    let melGain = (hasAnySolo ? mixer.melodySolo : !mixer.melodyMuted) ? mixer.melodyVolume : -96;
    let chdGain = (hasAnySolo ? mixer.chordsSolo : !mixer.chordsMuted) ? mixer.chordsVolume : -96;
    let basGain = (hasAnySolo ? mixer.bassSolo : !mixer.bassMuted) ? mixer.bassVolume : -96;
    let drmGain = (hasAnySolo ? mixer.drumsSolo : !mixer.drumsMuted) ? mixer.drumsVolume : -96;

    // Stem isolation: mute all other tracks down to -96 dB (digital silence)
    if (stemOnly) {
      melGain = stemOnly === 'melody' ? (mixer.melodyVolume ?? 0) : -96;
      chdGain = stemOnly === 'chords' ? (mixer.chordsVolume ?? -4) : -96;
      basGain = stemOnly === 'bass' ? (mixer.bassVolume ?? -3) : -96;
      drmGain = stemOnly === 'drums' ? (mixer.drumsVolume ?? -1) : -96;
    }

    const melodyVol = new Tone.Volume(melGain).connect(masterFilter);
    const chordsVol = new Tone.Volume(chdGain).connect(masterFilter);
    const bassVol = new Tone.Volume(basGain).connect(compressor);
    const drumsVol = new Tone.Volume(drmGain).connect(compressor);

    // 6. Connect Synths
    const variationType = variation.variation_type || 'foundation';
    const {
      melodySynth,
      chordsSynth,
      bassSynth,
      kickSynth,
      snareSynth,
      hihatSynth,
      tablaDayan,
      tablaBayan,
      dholakChanti,
      dholakDhama,
      darbukaDoom,
      darbukaTak,
      darbukaSlap,
      trapKick,
      trapClap,
      trapHat,
      trapOpenHat,
    } = createOfflineGenreSynths(variation.genre, variationType);

    melodySynth.connect(melodyVol);
    chordsSynth.connect(chordsVol);
    bassSynth.connect(bassVol);
    kickSynth.connect(drumsVol);
    snareSynth.connect(drumsVol);
    hihatSynth.connect(drumsVol);
    tablaDayan.connect(drumsVol);
    tablaBayan.connect(drumsVol);
    dholakChanti.connect(drumsVol);
    dholakDhama.connect(drumsVol);
    darbukaDoom.connect(drumsVol);
    darbukaTak.connect(drumsVol);
    darbukaSlap.connect(drumsVol);
    trapKick.connect(drumsVol);
    trapClap.connect(drumsVol);
    trapHat.connect(drumsVol);
    trapOpenHat.connect(drumsVol);

    // 7. Schedule Melody notes
    variation.melody.forEach((n) => {
      const time = n.start_time * secondsPerBeat;
      const noteName = midiToNoteName(n.pitch);
      const dur = Math.max(0.08, n.duration * secondsPerBeat * 0.94);
      const vel = Math.min(1.0, Math.max(0.2, n.velocity));
      melodySynth.triggerAttackRelease(noteName, dur, time, vel);
    });

    // 8. Schedule Chords
    variation.chords.forEach((c) => {
      const startBeat = (c.bar - 1) * 4.0 + (c.beat - 1.0);
      const time = startBeat * secondsPerBeat;
      const notes = c.midi_pitches.map(midiToNoteName);
      const dur = Math.max(0.15, c.duration * secondsPerBeat * 0.95);
      chordsSynth.triggerAttackRelease(notes, dur, time, 0.7);
    });

    // 9. Schedule Bassline
    if (variation.bass && variation.bass.length > 0) {
      variation.bass.forEach((b) => {
        const time = b.start_time * secondsPerBeat;
        const noteName = midiToNoteName(b.pitch);
        const dur = Math.max(0.1, b.duration * secondsPerBeat * 0.94);
        bassSynth.triggerAttackRelease(noteName, dur, time, b.velocity);
      });
    } else {
      variation.chords.forEach((c) => {
        const startBeat = (c.bar - 1) * 4.0 + (c.beat - 1.0);
        const time = startBeat * secondsPerBeat;
        const rootMidi = c.midi_pitches.length > 0 ? c.midi_pitches[0] - 12 : 36;
        const dur = Math.max(0.1, c.duration * secondsPerBeat * 0.92);
        bassSynth.triggerAttackRelease(midiToNoteName(rootMidi), dur, time, 0.8);
      });
    }

    // 10. Schedule Multi-Ethnic & Trap Percussion automatically per variation
    const kit = variation.percussion_kit || (
      variation.variation_type === 'modern_trap' || (variation.title && variation.title.toLowerCase().includes('trap'))
        ? 'trap808'
        : (variation.variation_type === 'expressive' && (variation.genre === 'Indian Lo-Fi' || variation.genre === 'Indian Raga Fusion')
          ? 'dholak'
          : (variation.genre === 'Indian Lo-Fi' || variation.genre === 'Indian Raga Fusion'
            ? 'tabla'
            : (variation.genre === 'Rock Anthem' ? 'studio' : 'studio')))
    );

    for (let b = 0; b < variation.bars; b++) {
      const barStartBeat = b * 4.0;
      const g = variation.genre;

      if (kit === 'trap808') {
        // AUTHENTIC BOLLYWOOD TRAP BEAT (The Humma Song style):
        // 1. Booming 808 Sub Kicks (syncopated)
        const trapKicks = b % 2 === 0 ? [0.0, 1.75, 2.5] : [0.0, 2.25, 3.25];
        trapKicks.forEach((kb) => {
          const time = (barStartBeat + kb) * secondsPerBeat;
          trapKick.triggerAttackRelease('C1', '8n', time, 0.98);
        });

        // 2. Snappy 808 Trap Claps / Snares on beats 1.0 & 3.0
        [1.0, 3.0].forEach((cb) => {
          const time = (barStartBeat + cb) * secondsPerBeat;
          trapClap.triggerAttackRelease('16n', time, 0.94);
        });

        // 3. Fast Rolling Trap Hi-Hats: 16th notes with 32nd-note ratchet rolls
        [0.0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25].forEach((hb) => {
          const time = (barStartBeat + hb) * secondsPerBeat;
          trapHat.triggerAttackRelease('32n', time, [0.0, 1.0, 2.0, 3.0].includes(hb) ? 0.88 : 0.65);
        });

        // 32nd-note trap rolls on beat 3.5
        [3.5, 3.625, 3.75, 3.875].forEach((rb) => {
          const time = (barStartBeat + rb) * secondsPerBeat;
          trapHat.triggerAttackRelease('32n', time, 0.82);
        });

        // 4. Open Hi-Hat sizzles on offbeats
        [0.5, 2.5].forEach((ob) => {
          const time = (barStartBeat + ob) * secondsPerBeat;
          trapOpenHat.triggerAttackRelease('16n', time, 0.75);
        });

      } else if (kit === 'tabla') {
        [0.0, 2.0].forEach((tb) => {
          const time = (barStartBeat + tb) * secondsPerBeat;
          tablaBayan.triggerAttackRelease('C1', '8n', time, 0.85);
        });
        [0.5, 1.0, 2.5, 3.0].forEach((td) => {
          const time = (barStartBeat + td) * secondsPerBeat;
          tablaDayan.triggerAttackRelease('D3', '16n', time, [1.0, 3.0].includes(td) ? 0.8 : 0.6);
        });
        [0.0, 1.0, 2.0, 3.0].forEach((sh) => {
          const time = (barStartBeat + sh) * secondsPerBeat;
          hihatSynth.triggerAttackRelease('32n', time, 0.35);
        });
      } else if (kit === 'dholak') {
        [0.0, 1.5, 2.0].forEach((db) => {
          const time = (barStartBeat + db) * secondsPerBeat;
          dholakDhama.triggerAttackRelease('D1', '8n', time, db === 0.0 ? 0.9 : 0.75);
        });
        [0.5, 1.0, 2.5, 3.0, 3.5].forEach((dc) => {
          const time = (barStartBeat + dc) * secondsPerBeat;
          dholakChanti.triggerAttackRelease('A3', '16n', time, [1.0, 3.0].includes(dc) ? 0.88 : 0.65);
        });
      } else if (kit === 'darbuka') {
        [0.0, 2.0].forEach((db) => {
          const time = (barStartBeat + db) * secondsPerBeat;
          darbukaDoom.triggerAttackRelease('D2', '8n', time, 0.92);
        });
        [1.0, 3.0].forEach((tk) => {
          const time = (barStartBeat + tk) * secondsPerBeat;
          darbukaTak.triggerAttackRelease('E4', '16n', time, 0.85);
        });
        [0.5, 1.5, 2.5, 3.5].forEach((sl) => {
          const time = (barStartBeat + sl) * secondsPerBeat;
          darbukaSlap.triggerAttackRelease('32n', time, 0.55);
        });
      } else if (g === 'Rock Anthem') {
        const kicks = b % 2 === 0 ? [0.0, 2.0] : [0.0, 1.5, 2.0];
        kicks.forEach((kb) => {
          const time = (barStartBeat + kb) * secondsPerBeat;
          kickSynth.triggerAttackRelease('C1', '8n', time, 0.92);
        });
        [1.0, 3.0].forEach((sb) => {
          const time = (barStartBeat + sb) * secondsPerBeat;
          snareSynth.triggerAttackRelease('8n', time, 0.88);
        });
        [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5].forEach((hb) => {
          const time = (barStartBeat + hb) * secondsPerBeat;
          hihatSynth.triggerAttackRelease('32n', time, [0.0, 1.0, 2.0, 3.0].includes(hb) ? 0.72 : 0.5);
        });
      } else if (g === 'Lo-fi Hip-Hop') {
        [0.0, 2.25].forEach((kb) => {
          const time = (barStartBeat + kb) * secondsPerBeat;
          kickSynth.triggerAttackRelease('C1', '8n', time, 0.82);
        });
        [1.0, 3.0].forEach((sb) => {
          const time = (barStartBeat + sb) * secondsPerBeat;
          snareSynth.triggerAttackRelease('8n', time, 0.76);
        });
        [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5].forEach((hb) => {
          const time = (barStartBeat + hb) * secondsPerBeat;
          hihatSynth.triggerAttackRelease('32n', time, [0.0, 2.0].includes(hb) ? 0.6 : 0.38);
        });
      } else if (g === 'Peaceful Ambient') {
        // Serene temple bells / chime accents on downbeat, zero harsh drums
        [0.0].forEach((hb) => {
          const time = (barStartBeat + hb) * secondsPerBeat;
          hihatSynth.triggerAttackRelease('32n', time, 0.18);
        });
      } else {
        [0.0, 2.0].forEach((kb) => {
          const time = (barStartBeat + kb) * secondsPerBeat;
          kickSynth.triggerAttackRelease('C1', '8n', time, 0.75);
        });
        [1.0, 3.0].forEach((sb) => {
          const time = (barStartBeat + sb) * secondsPerBeat;
          snareSynth.triggerAttackRelease('8n', time, 0.7);
        });
        [0.0, 1.0, 2.0, 3.0].forEach((hb) => {
          const time = (barStartBeat + hb) * secondsPerBeat;
          hihatSynth.triggerAttackRelease('32n', time, 0.5);
        });
      }
    }
  }, totalRenderDuration);

  // Convert ToneAudioBuffer to native AudioBuffer and then to WAV Blob
  const rawAudioBuffer = toneBuffer.get();
  if (!rawAudioBuffer) {
    throw new Error('Failed to retrieve rendered audio buffer from Tone.Offline');
  }

  return audioBufferToWav(rawAudioBuffer);
}
