export type GenreType =
  | '60s Motown'
  | 'Lo-fi Hip-Hop'
  | 'Epic Film Score'
  | 'Jazz Ballad'
  | 'Synthwave'
  | 'Acoustic Folk'
  | 'Indian Raga Fusion'
  | 'Indian Lo-Fi'
  | 'Rock Anthem'
  | 'Peaceful Ambient';

export interface NoteItem {
  pitch: number;      // MIDI note number (e.g. 60 = C4)
  duration: number;   // Duration in beats (e.g. 1.0 = quarter note)
  velocity: number;   // 0.0 to 1.0
  start_time: number; // Offset in beats from start
}

export type EmotionType =
  | 'Hopeful'
  | 'Peaceful'
  | 'Mystical'
  | 'Energetic'
  | 'Melancholic'
  | 'Doubtful'
  | 'Tense'
  | 'Triumphant';

export interface EmotionalMarker {
  id: string;
  position: number;    // 0.0 to 1.0
  emotion: EmotionType;
  intensity: number;   // 0.0 to 1.0
}

export interface TensionPoint {
  bar: number;
  beat: number;
  tension: number;     // 0.0 to 1.0
  emotion_label?: string;
}

export interface ChordItem {
  name: string;
  root: string;
  chord_type: string;
  bar: number;
  beat: number;
  duration: number;
  midi_pitches: number[];
  tension: number;
}

export interface GeneratedVariation {
  id: string;
  title: string;
  genre: GenreType;
  tempo_bpm: number;
  key: string;
  melody: NoteItem[];
  chords: ChordItem[];
  bass?: NoteItem[];
  instrument_profile?: Record<string, string>;
  variation_type?: string;
  percussion_kit?: PercussionKitType;
  tension_curve: TensionPoint[];
  midi_url: string;
  bars: number;
}

export interface GenreMeta {
  id: GenreType;
  name: GenreType;
  bpm: number;
  scale: string;
  vibe: string;
  instrument: string;
  color: string;
  description: string;
}

export interface GenerationRequest {
  input_mode: 'hum' | 'piano_roll' | 'pure';
  genre: GenreType;
  tempo_bpm: number;
  key_root: string;
  key_scale: string;
  total_bars: number;
  emotional_arc: EmotionalMarker[];
  seed_notes: NoteItem[];
}

export interface PitchExtractionResponse {
  success: boolean;
  detected_notes: NoteItem[];
  sample_rate: number;
  duration_seconds: number;
  message?: string;
}

export type PercussionKitType = 'tabla' | 'dholak' | 'darbuka' | 'studio' | 'trap808';

export interface MixerTrackState {
  melodyVolume: number; // in dB (-60 to +6)
  melodyMuted: boolean;
  melodySolo: boolean;
  chordsVolume: number; // in dB (-60 to +6)
  chordsMuted: boolean;
  chordsSolo: boolean;
  bassVolume: number;   // in dB (-60 to +6)
  bassMuted: boolean;
  bassSolo: boolean;
  drumsVolume: number;  // in dB (-60 to +6)
  drumsMuted: boolean;
  drumsSolo: boolean;
  masterVolume: number; // in dB
  percussionKit: PercussionKitType;
  isLoopEnabled: boolean;
}

export const DEFAULT_MIXER_VOLUMES = {
  melodyVolume: 0,
  chordsVolume: -4,
  bassVolume: -3,
  drumsVolume: -1, // High-punch beat head & transients
  masterVolume: -3,
} as const;

export type ThemeId = 'midnight' | 'raga-gold' | 'cyber-dusk' | 'peaceful-emerald';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  badge: string;
  primaryColor: string;
  accentGradient: string;
}

