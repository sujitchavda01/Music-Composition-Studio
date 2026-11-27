import { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';
import type { GeneratedVariation, MixerTrackState, GenreType, PercussionKitType } from '../types/music';
import { renderVariationToWav } from '../utils/audioExport';

import { DEFAULT_MIXER_VOLUMES } from '../types/music';

// Helper to map MIDI number to frequency string
function midiToNoteName(midi: number): string {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const oct = Math.floor(midi / 12) - 1;
  const name = notes[midi % 12];
  return `${name}${oct}`;
}

export function useToneAudio() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeVariationId, setActiveVariationId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [isAudioReady, setIsAudioReady] = useState<boolean>(false);

  // Subtle UI Sound Effects (SFX) state
  const [isSfxEnabled, setIsSfxEnabled] = useState<boolean>(true);

  // 4-Channel DAW Mixer Track State with Solo & Volume Reset
  const [mixer, setMixer] = useState<MixerTrackState>({
    melodyVolume: DEFAULT_MIXER_VOLUMES.melodyVolume,
    melodyMuted: false,
    melodySolo: false,
    chordsVolume: DEFAULT_MIXER_VOLUMES.chordsVolume,
    chordsMuted: false,
    chordsSolo: false,
    bassVolume: DEFAULT_MIXER_VOLUMES.bassVolume,
    bassMuted: false,
    bassSolo: false,
    drumsVolume: DEFAULT_MIXER_VOLUMES.drumsVolume,
    drumsMuted: false,
    drumsSolo: false,
    masterVolume: DEFAULT_MIXER_VOLUMES.masterVolume,
    percussionKit: 'tabla',
    isLoopEnabled: true,
  });

  // Tone.js node references
  const melodySynthRef = useRef<Tone.PolySynth | null>(null);
  const chordsSynthRef = useRef<Tone.PolySynth | null>(null);
  const bassSynthRef = useRef<Tone.MonoSynth | null>(null);
  const kickSynthRef = useRef<Tone.MembraneSynth | null>(null);
  const snareSynthRef = useRef<Tone.NoiseSynth | null>(null);
  const hihatSynthRef = useRef<Tone.MetalSynth | null>(null);
  // Ethnic Percussion Synths
  const tablaDayanRef = useRef<Tone.MembraneSynth | null>(null);
  const tablaBayanRef = useRef<Tone.MembraneSynth | null>(null);
  const dholakChantiRef = useRef<Tone.MembraneSynth | null>(null);
  const dholakDhamaRef = useRef<Tone.MembraneSynth | null>(null);
  const darbukaDoomRef = useRef<Tone.MembraneSynth | null>(null);
  const darbukaTakRef = useRef<Tone.MembraneSynth | null>(null);
  const darbukaSlapRef = useRef<Tone.NoiseSynth | null>(null);
  // Authentic 808 Trap Kit Synths
  const trapKickRef = useRef<Tone.MembraneSynth | null>(null);
  const trapClapRef = useRef<Tone.NoiseSynth | null>(null);
  const trapHatRef = useRef<Tone.MetalSynth | null>(null);
  const trapOpenHatRef = useRef<Tone.MetalSynth | null>(null);

  // Channel volume strips
  const melodyVolNodeRef = useRef<Tone.Volume | null>(null);
  const chordsVolNodeRef = useRef<Tone.Volume | null>(null);
  const bassVolNodeRef = useRef<Tone.Volume | null>(null);
  const drumsVolNodeRef = useRef<Tone.Volume | null>(null);

  // Master Studio Bus Chain (Anti-clipping & Zero-crackling)
  const masterBusVolRef = useRef<Tone.Volume | null>(null);
  const masterCompressorRef = useRef<Tone.Compressor | null>(null);
  const masterLimiterRef = useRef<Tone.Limiter | null>(null);
  const reverbRef = useRef<Tone.Freeverb | null>(null);
  const chorusRef = useRef<Tone.Chorus | null>(null);

  // SFX Synth
  const sfxSynthRef = useRef<Tone.Synth | null>(null);

  const currentPartRef = useRef<Tone.Part | null>(null);
  const scheduledEventsRef = useRef<number[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const currentVariationRef = useRef<GeneratedVariation | null>(null);

  // Ensure AudioContext is running on user gesture with anti-glitch latency settings
  const ensureAudioContext = useCallback(async () => {
    try {
      Tone.getContext().latencyHint = 'playback';
      Tone.getContext().lookAhead = 0.2;
    } catch {
      // ignore context setup errors
    }
    const rawCtx = Tone.getContext().rawContext as AudioContext | undefined;
    if (rawCtx && rawCtx.state === 'suspended') {
      try {
        await rawCtx.resume();
      } catch {
        // ignore
      }
    }
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    setIsAudioReady(true);
  }, []);

  // Initialize Master Studio Effects & Channel Strips
  useEffect(() => {
    const initAudioNodes = () => {
      try {
        // Use playback latencyHint to eliminate buffer underruns and audio pops on Windows
        try {
          Tone.getContext().latencyHint = 'playback';
          Tone.getContext().lookAhead = 0.2;
        } catch {
          // ignore
        }

        // 1. Master Output Limiter at -1.0 dBFS to prevent DAC inter-sample clipping
        const limiter = new Tone.Limiter(-1.0).toDestination();
        masterLimiterRef.current = limiter;

        // 2. Master Bus Headroom Volume at stable -3.0 dB
        const masterBus = new Tone.Volume(-3.0).connect(limiter);
        masterBusVolRef.current = masterBus;

        // 3. Studio Bus Compressor (Soft-knee glue, transparent dynamic control)
        const compressor = new Tone.Compressor({
          threshold: -18,
          ratio: 2.5,
          knee: 10,
          attack: 0.03,
          release: 0.25,
        }).connect(masterBus);
        masterCompressorRef.current = compressor;

        // 4. Studio Algorithmic Reverb & Stereo Chorus (Parallel wet sends to compressor)
        const reverb = new Tone.Freeverb({
          roomSize: 0.35,
          dampening: 3500,
          wet: 0.12,
        }).connect(compressor);
        reverbRef.current = reverb;

        const chorus = new Tone.Chorus({
          frequency: 1.8,
          delayTime: 3.5,
          depth: 0.35,
          wet: 0.10,
        }).connect(compressor);
        chorus.start();
        chorusRef.current = chorus;

        // 5. Channel Volume Strips
        melodyVolNodeRef.current = new Tone.Volume(-2).connect(compressor);
        melodyVolNodeRef.current.connect(chorus);

        chordsVolNodeRef.current = new Tone.Volume(-4).connect(compressor);
        chordsVolNodeRef.current.connect(reverb);

        bassVolNodeRef.current = new Tone.Volume(-2).connect(compressor);
        drumsVolNodeRef.current = new Tone.Volume(-1).connect(compressor);

        // 6. Subtle UI SFX Synth (isolated directly to limiter with dedicated volume)
        const sfxVolNode = new Tone.Volume(-14).connect(limiter);
        const sfxSynth = new Tone.Synth({
          oscillator: { type: 'sine' },
          envelope: { attack: 0.008, decay: 0.08, sustain: 0.0, release: 0.06 },
        }).connect(sfxVolNode);
        sfxSynthRef.current = sfxSynth;
      } catch (e) {
        console.error('Audio node setup error:', e);
      }
    };

    initAudioNodes();

    return () => {
      stopPlayback();
      melodySynthRef.current?.dispose();
      chordsSynthRef.current?.dispose();
      bassSynthRef.current?.dispose();
      kickSynthRef.current?.dispose();
      snareSynthRef.current?.dispose();
      hihatSynthRef.current?.dispose();
      tablaDayanRef.current?.dispose();
      tablaBayanRef.current?.dispose();
      dholakChantiRef.current?.dispose();
      dholakDhamaRef.current?.dispose();
      darbukaDoomRef.current?.dispose();
      darbukaTakRef.current?.dispose();
      darbukaSlapRef.current?.dispose();
      trapKickRef.current?.dispose();
      trapClapRef.current?.dispose();
      trapHatRef.current?.dispose();
      trapOpenHatRef.current?.dispose();
      melodyVolNodeRef.current?.dispose();
      chordsVolNodeRef.current?.dispose();
      bassVolNodeRef.current?.dispose();
      drumsVolNodeRef.current?.dispose();
      sfxSynthRef.current?.dispose();
      reverbRef.current?.dispose();
      chorusRef.current?.dispose();
      masterCompressorRef.current?.dispose();
      masterBusVolRef.current?.dispose();
      masterLimiterRef.current?.dispose();
    };
  }, []);

  // UI SFX Trigger
  const playSfx = useCallback((type: 'click' | 'preset' | 'success') => {
    if (!isSfxEnabled || !sfxSynthRef.current) return;
    try {
      const now = Tone.now();
      if (type === 'click') {
        sfxSynthRef.current.triggerAttackRelease('A5', '64n', now, 0.25);
      } else if (type === 'preset') {
        sfxSynthRef.current.triggerAttackRelease('D5', '32n', now, 0.35);
        sfxSynthRef.current.triggerAttackRelease('A5', '32n', now + 0.06, 0.45);
      } else if (type === 'success') {
        sfxSynthRef.current.triggerAttackRelease('E5', '16n', now, 0.4);
        sfxSynthRef.current.triggerAttackRelease('G#5', '16n', now + 0.09, 0.5);
        sfxSynthRef.current.triggerAttackRelease('B5', '8n', now + 0.18, 0.6);
      }
    } catch {
      // ignore audio context errors
    }
  }, [isSfxEnabled]);

  const toggleSfx = useCallback(() => {
    setIsSfxEnabled((prev) => !prev);
  }, []);

  // Multi-tier Genre, Instrument & Variation-specific sound design factory
  const createGenreSynths = useCallback((genre: GenreType, variationType: string = 'foundation') => {
    // Clean up previous synths
    melodySynthRef.current?.dispose();
    chordsSynthRef.current?.dispose();
    bassSynthRef.current?.dispose();
    kickSynthRef.current?.dispose();
    snareSynthRef.current?.dispose();
    hihatSynthRef.current?.dispose();
    tablaDayanRef.current?.dispose();
    tablaBayanRef.current?.dispose();
    dholakChantiRef.current?.dispose();
    dholakDhamaRef.current?.dispose();
    darbukaDoomRef.current?.dispose();
    darbukaTakRef.current?.dispose();
    darbukaSlapRef.current?.dispose();
    trapKickRef.current?.dispose();
    trapClapRef.current?.dispose();
    trapHatRef.current?.dispose();
    trapOpenHatRef.current?.dispose();

    let melodySynth: Tone.PolySynth;
    let chordsSynth: Tone.PolySynth;
    let bassSynth: Tone.MonoSynth;

    // 1. INSTRUMENT SOUND PROFILES (Flute, Guitar, Piano, Harmonium, Violin/Strings, Bass)
    if (genre === 'Indian Lo-Fi' || genre === 'Indian Raga Fusion') {
      // BANSURI FLUTE & HARMONIUM & STRINGS
      if (variationType === 'foundation') {
        // Warm Sitar / Plucked Sarod
        melodySynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.012, decay: 0.65, sustain: 0.25, release: 0.7 },
        });
        // Harmonium dual-reed drone pad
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
        // Bansuri Flute: smooth breath attack and romantic vibrato
        melodySynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.035, decay: 0.9, sustain: 0.65, release: 0.8 },
        });
        // Shimmering Chorus Keys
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
      // GUITAR & POWER STRINGS
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.35, sustain: 0.6, release: 0.35 },
      });
      // Electric Guitar Power Chords
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 0.6, sustain: 0.7, release: 0.5 },
      });
      // Driving Precision Bass Guitar
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.012, decay: 0.4, sustain: 0.65, release: 0.35 },
        filter: { Q: 2.0, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.01, decay: 0.25, sustain: 0.4, release: 0.35, baseFrequency: 110, octaves: 2.2 },
      });

    } else if (genre === 'Peaceful Ambient') {
      // MEDITATIVE BANSURI FLUTE & SITAR / SAROD ACOUSTIC PLUCKS (Lord Krishna Meditation)
      if (variationType === 'foundation') {
        // Serene Bansuri Bamboo Flute (Soft breath attack, warm sine harmonic, gentle vibrato)
        melodySynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.08, decay: 1.4, sustain: 0.75, release: 1.6 },
        });
        // Acoustic Sitar / Tanpura Plucked Harps
        chordsSynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.015, decay: 1.8, sustain: 0.45, release: 2.2 },
        });
      } else if (variationType === 'expressive') {
        // Breathy Bansuri Flute with extended glide release
        melodySynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.09, decay: 1.6, sustain: 0.8, release: 1.8 },
        });
        // Shimmering Acoustic Harp / Swarmandal Pluck
        chordsSynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.03, decay: 2.0, sustain: 0.5, release: 2.5 },
        });
      } else {
        // Lyrical Bansuri & Sarangi Meditation Duet
        melodySynth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.12, decay: 1.8, sustain: 0.85, release: 2.0 },
        });
        // Tranquil Ambient Strings & Tanpura Pad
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
      // AUTHENTIC ACOUSTIC FINGERPICKED GUITAR (Warm body resonance & crisp attack)
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.012, decay: 1.2, sustain: 0.15, release: 0.4 },
      });
      // Warm Acoustic Wood Guitar & Piano Chords
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.018, decay: 1.6, sustain: 0.18, release: 0.5 },
      });
      // Warm Acoustic Upright Bass
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 0.6, sustain: 0.5, release: 0.45 },
        filter: { Q: 1.2, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.01, decay: 0.3, sustain: 0.3, release: 0.4, baseFrequency: 85, octaves: 2 },
      });

    } else {
      // AUTHENTIC CONCERT GRAND PIANO (Resonant soundboard & natural acoustic string decay)
      melodySynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 1.8, sustain: 0.2, release: 0.5 },
      });
      // LUSH ACOUSTIC CHORDS (Warm grand piano soundboard resonance & felt damping)
      chordsSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.02, decay: 2.2, sustain: 0.25, release: 0.6 },
      });
      // Precision Acoustic Upright / Contrabass
      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.015, decay: 0.8, sustain: 0.4, release: 0.5 },
        filter: { Q: 1.4, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.01, decay: 0.35, sustain: 0.25, release: 0.4, baseFrequency: 75, octaves: 1.8 },
      });
    }

    melodySynth.maxPolyphony = 6;
    chordsSynth.maxPolyphony = 6;
    melodySynth.volume.value = -8;
    chordsSynth.volume.value = -12;

    // 2. STUDIO DRUMS & AUTHENTIC TABLA
    // Standard studio kit with anti-click attacks and punchy transient head
    const kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 4.0,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.005, decay: 0.28, sustain: 0.0, release: 0.2 },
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

    // Authentic Indian Tabla:
    // Dayan (Right Treble Drum): High tuned metallic ping (Na / Tin / Tun)
    const tablaDayan = new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.18, sustain: 0.05, release: 0.2 },
    });
    // Bayan (Left Bass Drum): Deep resonant sliding bass (Ge / Ghe / Dha)
    const tablaBayan = new Tone.MembraneSynth({
      pitchDecay: 0.07,
      octaves: 4.0,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.35, sustain: 0.08, release: 0.3 },
    });

    // Authentic Folk Dholak:
    // Chanti (Treble head): snappy, high-tension rim slap (Ta / Ti / Tin)
    const dholakChanti = new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 2.6,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.005, decay: 0.12, sustain: 0.02, release: 0.15 },
    });
    // Dhama (Bass head): deep rounded thump with resonant decay (Dha / Dhin)
    const dholakDhama = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 3.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.28, sustain: 0.05, release: 0.25 },
    });

    // Authentic Mediterranean & Middle-Eastern Darbuka:
    // Doom: deep punchy center stroke bass
    const darbukaDoom = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 3.0,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.006, decay: 0.26, sustain: 0.04, release: 0.22 },
    });
    // Tak: sharp high metallic rim strike
    const darbukaTak = new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 3.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 0.09, sustain: 0.0, release: 0.08 },
    });
    // Slap / Ka: crisp muted edge finger strike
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

    // Connect instruments to respective channel strips
    if (melodyVolNodeRef.current) melodySynth.connect(melodyVolNodeRef.current);
    if (chordsVolNodeRef.current) chordsSynth.connect(chordsVolNodeRef.current);
    if (bassVolNodeRef.current) bassSynth.connect(bassVolNodeRef.current);
    if (drumsVolNodeRef.current) {
      kickSynth.connect(drumsVolNodeRef.current);
      snareSynth.connect(drumsVolNodeRef.current);
      hihatSynth.connect(drumsVolNodeRef.current);
      tablaDayan.connect(drumsVolNodeRef.current);
      tablaBayan.connect(drumsVolNodeRef.current);
      dholakChanti.connect(drumsVolNodeRef.current);
      dholakDhama.connect(drumsVolNodeRef.current);
      darbukaDoom.connect(drumsVolNodeRef.current);
      darbukaTak.connect(drumsVolNodeRef.current);
      darbukaSlap.connect(drumsVolNodeRef.current);
      trapKick.connect(drumsVolNodeRef.current);
      trapClap.connect(drumsVolNodeRef.current);
      trapHat.connect(drumsVolNodeRef.current);
      trapOpenHat.connect(drumsVolNodeRef.current);
    }

    melodySynthRef.current = melodySynth;
    chordsSynthRef.current = chordsSynth;
    bassSynthRef.current = bassSynth;
    kickSynthRef.current = kickSynth;
    snareSynthRef.current = snareSynth;
    hihatSynthRef.current = hihatSynth;
    tablaDayanRef.current = tablaDayan;
    tablaBayanRef.current = tablaBayan;
    dholakChantiRef.current = dholakChanti;
    dholakDhamaRef.current = dholakDhama;
    darbukaDoomRef.current = darbukaDoom;
    darbukaTakRef.current = darbukaTak;
    darbukaSlapRef.current = darbukaSlap;
    trapKickRef.current = trapKick;
    trapClapRef.current = trapClap;
    trapHatRef.current = trapHat;
    trapOpenHatRef.current = trapOpenHat;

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
  }, []);

  // Helper to recompute effective volume accounting for Mute and Solo states
  const applyEffectiveVolumes = useCallback((m: MixerTrackState) => {
    const hasAnySolo = m.melodySolo || m.chordsSolo || m.bassSolo || m.drumsSolo;

    // Use -80 dB instead of -Infinity to prevent Web Audio AudioParam NaN interpolation explosions
    const melGain = (hasAnySolo ? m.melodySolo : !m.melodyMuted) ? m.melodyVolume : -80;
    const chdGain = (hasAnySolo ? m.chordsSolo : !m.chordsMuted) ? m.chordsVolume : -80;
    const basGain = (hasAnySolo ? m.bassSolo : !m.bassMuted) ? m.bassVolume : -80;
    const drmGain = (hasAnySolo ? m.drumsSolo : !m.drumsMuted) ? m.drumsVolume : -80;

    if (melodyVolNodeRef.current) melodyVolNodeRef.current.volume.rampTo(melGain, 0.04);
    if (chordsVolNodeRef.current) chordsVolNodeRef.current.volume.rampTo(chdGain, 0.04);
    if (bassVolNodeRef.current) bassVolNodeRef.current.volume.rampTo(basGain, 0.04);
    if (drumsVolNodeRef.current) drumsVolNodeRef.current.volume.rampTo(drmGain, 0.04);
  }, []);

  // Real-time volume controls
  const setMelodyVolume = useCallback((vol: number) => {
    setMixer((prev) => {
      const updated = { ...prev, melodyVolume: vol };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const setChordsVolume = useCallback((vol: number) => {
    setMixer((prev) => {
      const updated = { ...prev, chordsVolume: vol };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const setBassVolume = useCallback((vol: number) => {
    setMixer((prev) => {
      const updated = { ...prev, bassVolume: vol };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const setDrumsVolume = useCallback((vol: number) => {
    setMixer((prev) => {
      const updated = { ...prev, drumsVolume: vol };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  // Real-time mute toggles
  const toggleMelodyMute = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, melodyMuted: !prev.melodyMuted };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleChordsMute = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, chordsMuted: !prev.chordsMuted };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleBassMute = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, bassMuted: !prev.bassMuted };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleDrumsMute = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, drumsMuted: !prev.drumsMuted };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  // Solo / Separate Track toggles (isolates single track)
  const toggleMelodySolo = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, melodySolo: !prev.melodySolo };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleChordsSolo = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, chordsSolo: !prev.chordsSolo };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleBassSolo = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, bassSolo: !prev.bassSolo };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const toggleDrumsSolo = useCallback(() => {
    setMixer((prev) => {
      const updated = { ...prev, drumsSolo: !prev.drumsSolo };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  // 1-Click Volume Reset per channel or all
  const resetChannelVolume = useCallback((channel: 'melody' | 'chords' | 'bass' | 'drums') => {
    setMixer((prev) => {
      const defKey = `${channel}Volume` as keyof typeof DEFAULT_MIXER_VOLUMES;
      const updated = { ...prev, [defKey]: DEFAULT_MIXER_VOLUMES[defKey] };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  const resetAllVolumes = useCallback(() => {
    setMixer((prev) => {
      const updated: MixerTrackState = {
        ...prev,
        melodyVolume: DEFAULT_MIXER_VOLUMES.melodyVolume,
        chordsVolume: DEFAULT_MIXER_VOLUMES.chordsVolume,
        bassVolume: DEFAULT_MIXER_VOLUMES.bassVolume,
        drumsVolume: DEFAULT_MIXER_VOLUMES.drumsVolume,
        melodyMuted: false,
        melodySolo: false,
        chordsMuted: false,
        chordsSolo: false,
        bassMuted: false,
        bassSolo: false,
        drumsMuted: false,
        drumsSolo: false,
      };
      applyEffectiveVolumes(updated);
      return updated;
    });
  }, [applyEffectiveVolumes]);

  // Select Percussion Kit: Tabla / Dholak / Darbuka / Studio / Trap 808
  const setPercussionKit = useCallback((kit: PercussionKitType) => {
    setMixer((prev) => ({ ...prev, percussionKit: kit }));
  }, []);

  // Toggle Seamless Loop Mode
  const toggleLoopMode = useCallback(() => {
    setMixer((prev) => ({ ...prev, isLoopEnabled: !prev.isLoopEnabled }));
  }, []);

  // Stop playback cleanly with anti-click gain ramp
  const stopPlayback = useCallback(() => {
    isPlayingRef.current = false;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    try {
      if (currentPartRef.current) {
        currentPartRef.current.stop();
        currentPartRef.current.dispose();
        currentPartRef.current = null;
      }

      // Clear scheduled events on transport
      scheduledEventsRef.current.forEach((id) => Tone.getTransport().clear(id));
      scheduledEventsRef.current = [];

      Tone.getTransport().stop();
      Tone.getTransport().position = 0;
      Tone.getTransport().cancel(0);

      // Release active synth notes cleanly
      melodySynthRef.current?.releaseAll();
      chordsSynthRef.current?.releaseAll();
      bassSynthRef.current?.triggerRelease();
    } catch (e) {
      console.warn('Playback stop cleanup exception:', e);
    }

    setIsPlaying(false);
    setActiveVariationId(null);
    setPlaybackProgress(0);
    setCurrentBeat(0);
    currentVariationRef.current = null;
  }, []);

  // Play a specific variation exclusively
  const playVariation = useCallback(async (variation: GeneratedVariation, forceRestart: boolean = false) => {
    await ensureAudioContext();

    // If currently playing THIS variation and not a forced re-tune, toggle stop
    if (isPlaying && activeVariationId === variation.id && !forceRestart) {
      stopPlayback();
      return;
    }

    // Cleanly stop any existing playback
    stopPlayback();

    currentVariationRef.current = variation;
    setActiveVariationId(variation.id);
    setIsPlaying(true);

    const variationType = variation.variation_type || 'foundation';
    const { melodySynth, chordsSynth, bassSynth, kickSynth, snareSynth, hihatSynth, tablaDayan, tablaBayan } =
      createGenreSynths(variation.genre, variationType);

    // Set BPM
    Tone.getTransport().bpm.value = variation.tempo_bpm;

    const totalBeats = variation.bars * 4;
    const secondsPerBeat = 60.0 / variation.tempo_bpm;
    const totalDurationSeconds = totalBeats * secondsPerBeat;

    interface TimelineEvent {
      time: number;
      type:
        | 'melody'
        | 'chord'
        | 'bass'
        | 'kick'
        | 'snare'
        | 'hihat'
        | 'tabla_dayan'
        | 'tabla_bayan'
        | 'dholak_chanti'
        | 'dholak_dhama'
        | 'darbuka_doom'
        | 'darbuka_tak'
        | 'darbuka_slap'
        | 'trap_kick'
        | 'trap_clap'
        | 'trap_hat'
        | 'trap_open_hat';
      notes: string[];
      duration: number;
      velocity: number;
    }

    const events: TimelineEvent[] = [];

    // 1. Melody notes
    variation.melody.forEach((n) => {
      events.push({
        time: n.start_time * secondsPerBeat,
        type: 'melody',
        notes: [midiToNoteName(n.pitch)],
        duration: Math.max(0.08, n.duration * secondsPerBeat * 0.94),
        velocity: Math.min(1.0, Math.max(0.2, n.velocity)),
      });
    });

    // 2. Chords
    variation.chords.forEach((c) => {
      const startBeat = (c.bar - 1) * 4.0 + (c.beat - 1.0);
      events.push({
        time: startBeat * secondsPerBeat,
        type: 'chord',
        notes: c.midi_pitches.map(midiToNoteName),
        duration: Math.max(0.15, c.duration * secondsPerBeat * 0.95),
        velocity: 0.7,
      });
    });

    // 3. Precision Bassline
    if (variation.bass && variation.bass.length > 0) {
      variation.bass.forEach((b) => {
        events.push({
          time: b.start_time * secondsPerBeat,
          type: 'bass',
          notes: [midiToNoteName(b.pitch)],
          duration: Math.max(0.1, b.duration * secondsPerBeat * 0.94),
          velocity: b.velocity,
        });
      });
    } else {
      variation.chords.forEach((c) => {
        const startBeat = (c.bar - 1) * 4.0 + (c.beat - 1.0);
        const rootMidi = c.midi_pitches.length > 0 ? c.midi_pitches[0] - 12 : 36;
        events.push({
          time: startBeat * secondsPerBeat,
          type: 'bass',
          notes: [midiToNoteName(rootMidi)],
          duration: Math.max(0.1, c.duration * secondsPerBeat * 0.92),
          velocity: 0.8,
        });
      });
    }

    // 4. Multi-ethnic Percussion & Trap Beats: Tabla, Dholak, Darbuka, Trap 808, or Studio Kit
    const kit = mixer.percussionKit || variation.percussion_kit || (
      variation.variation_type === 'modern_trap' || (variation.title && variation.title.toLowerCase().includes('trap'))
        ? 'trap808'
        : (variation.variation_type === 'expressive' && (variation.genre === 'Indian Lo-Fi' || variation.genre === 'Indian Raga Fusion')
          ? 'dholak'
          : (variation.genre === 'Indian Lo-Fi' || variation.genre === 'Indian Raga Fusion'
            ? 'tabla'
            : (variation.genre === 'Rock Anthem' ? 'studio' : (variation.genre === 'Peaceful Ambient' ? 'ambient' : 'studio'))))
    );

    for (let b = 0; b < variation.bars; b++) {
      const barStartBeat = b * 4.0;
      const g = variation.genre;

      if (kit === 'trap808') {
        // AUTHENTIC BOLLYWOOD TRAP BEAT (The Humma Song style):
        // 1. Booming 808 Sub Kicks (syncopated)
        const trapKicks = b % 2 === 0 ? [0.0, 1.75, 2.5] : [0.0, 2.25, 3.25];
        trapKicks.forEach((kb) => {
          events.push({
            time: (barStartBeat + kb) * secondsPerBeat,
            type: 'trap_kick',
            notes: ['C1'],
            duration: 0.35,
            velocity: 0.98,
          });
        });

        // 2. Snappy 808 Trap Claps / Snares on beats 1.0 & 3.0
        [1.0, 3.0].forEach((cb) => {
          events.push({
            time: (barStartBeat + cb) * secondsPerBeat,
            type: 'trap_clap',
            notes: [],
            duration: 0.14,
            velocity: 0.94,
          });
        });

        // 3. Fast Rolling Trap Hi-Hats: 16th notes with 32nd-note ratchet rolls
        [0.0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25].forEach((hb) => {
          events.push({
            time: (barStartBeat + hb) * secondsPerBeat,
            type: 'trap_hat',
            notes: [],
            duration: 0.04,
            velocity: [0.0, 1.0, 2.0, 3.0].includes(hb) ? 0.88 : 0.65,
          });
        });

        // 32nd-note trap rolls on beat 3.5
        [3.5, 3.625, 3.75, 3.875].forEach((rb) => {
          events.push({
            time: (barStartBeat + rb) * secondsPerBeat,
            type: 'trap_hat',
            notes: [],
            duration: 0.025,
            velocity: 0.82,
          });
        });

        // 4. Open Hi-Hat sizzles on offbeats
        [0.5, 2.5].forEach((ob) => {
          events.push({
            time: (barStartBeat + ob) * secondsPerBeat,
            type: 'trap_open_hat',
            notes: [],
            duration: 0.2,
            velocity: 0.75,
          });
        });

      } else if (kit === 'tabla') {
        // AUTHENTIC TABLA THEKA (Keherwa / Dadra inspired rhythm)
        // Bayan bass 'Dha / Ghe' on beat 0 and 2
        [0.0, 2.0].forEach((tb) => {
          events.push({
            time: (barStartBeat + tb) * secondsPerBeat,
            type: 'tabla_bayan',
            notes: ['C1'],
            duration: 0.25,
            velocity: 0.85,
          });
        });
        // Dayan treble 'Na / Tin' on 0.5, 1.0, 2.5, 3.0
        [0.5, 1.0, 2.5, 3.0].forEach((td) => {
          events.push({
            time: (barStartBeat + td) * secondsPerBeat,
            type: 'tabla_dayan',
            notes: ['D3'],
            duration: 0.15,
            velocity: [1.0, 3.0].includes(td) ? 0.8 : 0.6,
          });
        });
        // Soft shaker / ghungroo pulse
        [0.0, 1.0, 2.0, 3.0].forEach((sh) => {
          events.push({
            time: (barStartBeat + sh) * secondsPerBeat,
            type: 'hihat',
            notes: [],
            duration: 0.05,
            velocity: 0.35,
          });
        });

      } else if (kit === 'dholak') {
        // AUTHENTIC FOLK DHOLAK THEKA (Bhangra / Qawwali 8-beat swing)
        // Dhama Bass hits on beats 0, 1.5, 2.0
        [0.0, 1.5, 2.0].forEach((db) => {
          events.push({
            time: (barStartBeat + db) * secondsPerBeat,
            type: 'dholak_dhama',
            notes: ['D1'],
            duration: 0.22,
            velocity: db === 0.0 ? 0.9 : 0.75,
          });
        });
        // Chanti Treble sharp slaps on 0.5, 1.0, 2.5, 3.0, 3.5
        [0.5, 1.0, 2.5, 3.0, 3.5].forEach((dc) => {
          events.push({
            time: (barStartBeat + dc) * secondsPerBeat,
            type: 'dholak_chanti',
            notes: ['A3'],
            duration: 0.12,
            velocity: [1.0, 3.0].includes(dc) ? 0.88 : 0.65,
          });
        });

      } else if (kit === 'darbuka') {
        // AUTHENTIC MEDITERRANEAN DARBUKA (Maqsum rhythm: Doom Tak .. Tak Doom Tak ..)
        // Doom: beats 0.0, 2.0
        [0.0, 2.0].forEach((db) => {
          events.push({
            time: (barStartBeat + db) * secondsPerBeat,
            type: 'darbuka_doom',
            notes: ['D2'],
            duration: 0.25,
            velocity: 0.92,
          });
        });
        // Tak: crisp rim strikes on beats 1.0, 3.0
        [1.0, 3.0].forEach((tk) => {
          events.push({
            time: (barStartBeat + tk) * secondsPerBeat,
            type: 'darbuka_tak',
            notes: ['E4'],
            duration: 0.08,
            velocity: 0.85,
          });
        });
        // Slap / Ka: syncopated fills on 0.5, 1.5, 2.5, 3.5
        [0.5, 1.5, 2.5, 3.5].forEach((sl) => {
          events.push({
            time: (barStartBeat + sl) * secondsPerBeat,
            type: 'darbuka_slap',
            notes: [],
            duration: 0.06,
            velocity: 0.55,
          });
        });

      } else if (g === 'Rock Anthem') {
        // Driving rock kick & snare
        const kicks = b % 2 === 0 ? [0.0, 2.0] : [0.0, 1.5, 2.0];
        kicks.forEach((kb) => {
          events.push({
            time: (barStartBeat + kb) * secondsPerBeat,
            type: 'kick',
            notes: [],
            duration: 0.25,
            velocity: 0.92,
          });
        });
        [1.0, 3.0].forEach((sb) => {
          events.push({
            time: (barStartBeat + sb) * secondsPerBeat,
            type: 'snare',
            notes: [],
            duration: 0.18,
            velocity: 0.88,
          });
        });
        [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5].forEach((hb) => {
          events.push({
            time: (barStartBeat + hb) * secondsPerBeat,
            type: 'hihat',
            notes: [],
            duration: 0.06,
            velocity: [0.0, 1.0, 2.0, 3.0].includes(hb) ? 0.72 : 0.5,
          });
        });

      } else if (g === 'Lo-fi Hip-Hop') {
        // Swung lo-fi kick & snare
        [0.0, 2.25].forEach((kb) => {
          events.push({
            time: (barStartBeat + kb) * secondsPerBeat,
            type: 'kick',
            notes: [],
            duration: 0.25,
            velocity: 0.82,
          });
        });
        [1.0, 3.0].forEach((sb) => {
          events.push({
            time: (barStartBeat + sb) * secondsPerBeat,
            type: 'snare',
            notes: [],
            duration: 0.16,
            velocity: 0.76,
          });
        });
        [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5].forEach((hb) => {
          events.push({
            time: (barStartBeat + hb) * secondsPerBeat,
            type: 'hihat',
            notes: [],
            duration: 0.06,
            velocity: [0.0, 2.0].includes(hb) ? 0.6 : 0.38,
          });
        });

      } else if (g === 'Peaceful Ambient') {
        // Serene temple bells / chime accents on downbeat, zero harsh drums
        [0.0].forEach((hb) => {
          events.push({
            time: (barStartBeat + hb) * secondsPerBeat,
            type: 'hihat',
            notes: [],
            duration: 0.12,
            velocity: 0.18,
          });
        });
      } else {
        // Default studio groove
        [0.0, 2.0].forEach((kb) => {
          events.push({
            time: (barStartBeat + kb) * secondsPerBeat,
            type: 'kick',
            notes: [],
            duration: 0.25,
            velocity: 0.75,
          });
        });
        [1.0, 3.0].forEach((sb) => {
          events.push({
            time: (barStartBeat + sb) * secondsPerBeat,
            type: 'snare',
            notes: [],
            duration: 0.16,
            velocity: 0.7,
          });
        });
        [0.0, 1.0, 2.0, 3.0].forEach((hb) => {
          events.push({
            time: (barStartBeat + hb) * secondsPerBeat,
            type: 'hihat',
            notes: [],
            duration: 0.06,
            velocity: 0.5,
          });
        });
      }
    }

    // Sort chronologically
    events.sort((a, b) => a.time - b.time);

    // Clean up any previously active Part
    if (currentPartRef.current) {
      currentPartRef.current.stop();
      currentPartRef.current.dispose();
      currentPartRef.current = null;
    }
    scheduledEventsRef.current.forEach((id) => Tone.getTransport().clear(id));
    scheduledEventsRef.current = [];

    const isLooping = mixer.isLoopEnabled;

    // Use Tone.Part for loop-safe and sample-accurate scheduling
    const part = new Tone.Part<TimelineEvent>((time, evt) => {
      try {
        if (evt.type === 'melody') {
          melodySynth.triggerAttackRelease(evt.notes[0], evt.duration, time, evt.velocity);
        } else if (evt.type === 'chord') {
          chordsSynth.triggerAttackRelease(evt.notes, evt.duration, time, evt.velocity);
        } else if (evt.type === 'bass') {
          bassSynth.triggerAttackRelease(evt.notes[0], evt.duration, time, evt.velocity);
        } else if (evt.type === 'kick') {
          kickSynth.triggerAttackRelease('C1', '8n', time, evt.velocity);
        } else if (evt.type === 'snare') {
          snareSynth.triggerAttackRelease('8n', time, evt.velocity);
        } else if (evt.type === 'hihat') {
          hihatSynth.triggerAttackRelease('32n', time, evt.velocity);
        } else if (evt.type === 'tabla_bayan') {
          tablaBayan.triggerAttackRelease(evt.notes[0], '8n', time, evt.velocity);
        } else if (evt.type === 'tabla_dayan') {
          tablaDayan.triggerAttackRelease(evt.notes[0], '16n', time, evt.velocity);
        } else if (evt.type === 'dholak_dhama') {
          dholakDhamaRef.current?.triggerAttackRelease(evt.notes[0], '8n', time, evt.velocity);
        } else if (evt.type === 'dholak_chanti') {
          dholakChantiRef.current?.triggerAttackRelease(evt.notes[0], '16n', time, evt.velocity);
        } else if (evt.type === 'darbuka_doom') {
          darbukaDoomRef.current?.triggerAttackRelease(evt.notes[0], '8n', time, evt.velocity);
        } else if (evt.type === 'darbuka_tak') {
          darbukaTakRef.current?.triggerAttackRelease(evt.notes[0], '16n', time, evt.velocity);
        } else if (evt.type === 'darbuka_slap') {
          darbukaSlapRef.current?.triggerAttackRelease('32n', time, evt.velocity);
        } else if (evt.type === 'trap_kick') {
          trapKickRef.current?.triggerAttackRelease('C1', '8n', time, evt.velocity);
        } else if (evt.type === 'trap_clap') {
          trapClapRef.current?.triggerAttackRelease('16n', time, evt.velocity);
        } else if (evt.type === 'trap_hat') {
          trapHatRef.current?.triggerAttackRelease('32n', time, evt.velocity);
        } else if (evt.type === 'trap_open_hat') {
          trapOpenHatRef.current?.triggerAttackRelease('16n', time, evt.velocity);
        }
      } catch {
        // Prevent unhandled audio exceptions
      }
    }, events);

    part.loop = isLooping;
    part.loopStart = 0;
    part.loopEnd = totalDurationSeconds;
    part.start(0);
    currentPartRef.current = part;

    // Configure Seamless Looping on Tone.Transport
    Tone.getTransport().loop = isLooping;
    Tone.getTransport().loopStart = 0;
    Tone.getTransport().loopEnd = totalDurationSeconds;

    if (!isLooping) {
      // Schedule stop event if not looping
      const stopId = Tone.getTransport().schedule(() => {
        stopPlayback();
      }, totalDurationSeconds);
      scheduledEventsRef.current.push(stopId);
    }

    // Apply mixer channel states (solo & mute) before starting
    applyEffectiveVolumes(mixer);

    // Cancel any previous animation frame
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    // Set playing ref immediately
    isPlayingRef.current = true;

    // Start transport cleanly
    Tone.getTransport().position = 0;
    Tone.getTransport().start();

    // High-precision playhead animation loop synced to transport time and performance.now()
    const startPerfMs = performance.now();
    let lastRenderMs = 0;

    const updatePlayhead = (nowMs: number) => {
      if (!isPlayingRef.current) return;

      // Throttle state updates to ~60fps (every 16ms)
      if (nowMs - lastRenderMs >= 16) {
        lastRenderMs = nowMs;

        // Use Tone.getTransport().seconds with performance.now() fallback
        const transportSecs = Tone.getTransport().seconds;
        const elapsedFallback = (nowMs - startPerfMs) / 1000.0;
        const currentSecs = transportSecs > 0 ? transportSecs : elapsedFallback;

        const loopTime = isLooping ? (currentSecs % totalDurationSeconds) : currentSecs;
        const progress = Math.max(0, Math.min(1.0, loopTime / totalDurationSeconds));
        const beat = (loopTime / secondsPerBeat) % totalBeats;

        setPlaybackProgress(progress);
        setCurrentBeat(beat);

        if (!isLooping && currentSecs >= totalDurationSeconds) {
          stopPlayback();
          return;
        }
      }

      if (isPlayingRef.current) {
        animFrameRef.current = requestAnimationFrame(updatePlayhead);
      }
    };

    animFrameRef.current = requestAnimationFrame(updatePlayhead);
  }, [ensureAudioContext, isPlaying, activeVariationId, stopPlayback, createGenreSynths, mixer, applyEffectiveVolumes]);

  // Tab visibility backgrounding
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isPlaying) {
        stopPlayback();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isPlaying, stopPlayback]);

  // Audio WAV Exporting state
  const [isExportingAudio, setIsExportingAudio] = useState<Record<string, boolean>>({});

  const exportVariationAudio = useCallback(
    async (variation: GeneratedVariation) => {
      setIsExportingAudio((prev) => ({ ...prev, [variation.id]: true }));
      const cleanTitle = variation.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      const downloadFilename = `surli_${cleanTitle}_${variation.id}.wav`;

      const triggerDownload = (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = downloadFilename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 60000);
        playSfx('success');
      };

      try {
        // Attempt 1: High-fidelity client-side offline audio render (preserves custom mixer & percussion kit)
        try {
          await ensureAudioContext();
          const blob = await renderVariationToWav(variation, mixer);
          if (blob && blob.size > 1000) {
            triggerDownload(blob);
            return;
          }
        } catch (clientErr) {
          console.warn('Client-side offline WAV render failed, falling back to server export:', clientErr);
        }

        // Attempt 2: Server-side synthesized 16-bit 44.1kHz WAV export
        const response = await fetch(`/api/export-wav/${variation.id}`);
        if (!response.ok) {
          throw new Error(`Server audio export failed (HTTP ${response.status})`);
        }
        const serverBlob = await response.blob();
        triggerDownload(serverBlob);
      } catch (err: any) {
        console.error('Failed to export audio:', err);
        alert(`Could not download audio: ${err?.message || 'Audio export failed'}. Please try downloading the MIDI file as a backup.`);
      } finally {
        setIsExportingAudio((prev) => ({ ...prev, [variation.id]: false }));
      }
    },
    [ensureAudioContext, mixer, playSfx]
  );

  // Audio Stem Exporting state
  const [isExportingStem, setIsExportingStem] = useState<Record<string, string | boolean>>({});

  const exportVariationStem = useCallback(
    async (variation: GeneratedVariation, stem: 'melody' | 'chords' | 'bass' | 'drums') => {
      setIsExportingStem((prev) => ({ ...prev, [variation.id]: stem }));
      const cleanTitle = variation.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      const stemLabels: Record<string, string> = {
        melody: 'melody_lead',
        chords: 'chords_harmony',
        bass: 'bass_sub',
        drums: 'drums_beat',
      };
      const downloadFilename = `surli_${cleanTitle}_stem_${stemLabels[stem] || stem}_${variation.id}.wav`;

      const triggerDownload = (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = downloadFilename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 60000);
        playSfx('success');
      };

      try {
        // Attempt 1: High-fidelity client-side offline audio render of isolated stem
        try {
          await ensureAudioContext();
          const blob = await renderVariationToWav(variation, mixer, stem);
          if (blob && blob.size > 1000) {
            triggerDownload(blob);
            return;
          }
        } catch (clientErr) {
          console.warn(`Client offline stem render failed for ${stem}, falling back to server export:`, clientErr);
        }

        // Attempt 2: Server-side synthesized stem WAV export
        const response = await fetch(`/api/export-stem/${variation.id}/${stem}`);
        if (!response.ok) {
          throw new Error(`Server stem export failed (HTTP ${response.status})`);
        }
        const serverBlob = await response.blob();
        triggerDownload(serverBlob);
      } catch (err: any) {
        console.error(`Failed to export ${stem} stem:`, err);
        alert(`Could not download ${stem} stem: ${err?.message || 'Stem export failed'}.`);
      } finally {
        setIsExportingStem((prev) => ({ ...prev, [variation.id]: false }));
      }
    },
    [ensureAudioContext, mixer, playSfx]
  );

  const exportAllStems = useCallback(
    async (variation: GeneratedVariation) => {
      setIsExportingStem((prev) => ({ ...prev, [variation.id]: 'all' }));
      const stems: ('melody' | 'chords' | 'bass' | 'drums')[] = ['melody', 'chords', 'bass', 'drums'];
      try {
        for (const stem of stems) {
          await exportVariationStem(variation, stem);
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      } finally {
        setIsExportingStem((prev) => ({ ...prev, [variation.id]: false }));
      }
    },
    [exportVariationStem]
  );

  return {
    isPlaying,
    activeVariationId,
    playbackProgress,
    currentBeat,
    mixer,
    isAudioReady,
    ensureAudioContext,
    playVariation,
    stopPlayback,
    setMelodyVolume,
    setChordsVolume,
    setBassVolume,
    setDrumsVolume,
    toggleMelodyMute,
    toggleChordsMute,
    toggleBassMute,
    toggleDrumsMute,
    // Solo Track Listening
    toggleMelodySolo,
    toggleChordsSolo,
    toggleBassSolo,
    toggleDrumsSolo,
    // Volume Reset
    resetChannelVolume,
    resetAllVolumes,
    // Percussion Kit & Loop Control
    setPercussionKit,
    toggleLoopMode,
    // UI SFX
    isSfxEnabled,
    toggleSfx,
    playSfx,
    // Audio WAV Export (Full Merged Mix)
    exportVariationAudio,
    isExportingAudio,
    // Audio Stem WAV Export (Separate Tracks & All Stems)
    exportVariationStem,
    exportAllStems,
    isExportingStem,
  };
}

