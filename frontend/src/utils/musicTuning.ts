import type { GeneratedVariation } from '../types/music';

export const CHROMATIC_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const ENHARMONIC_MAP: Record<string, string> = {
  'Db': 'C#',
  'D#': 'Eb',
  'Gb': 'F#',
  'G#': 'Ab',
  'A#': 'Bb',
};

export function normalizeKey(key: string): string {
  const clean = key.trim();
  return ENHARMONIC_MAP[clean] || clean;
}

export function getKeyIndex(key: string): number {
  const norm = normalizeKey(key);
  const idx = CHROMATIC_KEYS.indexOf(norm);
  return idx >= 0 ? idx : 0;
}

/**
 * Calculates the shortest semitone interval (-6 to +5) between two key roots.
 */
export function getKeyDistance(fromKey: string, toKey: string): number {
  const fromIdx = getKeyIndex(fromKey);
  const toIdx = getKeyIndex(toKey);
  let diff = (toIdx - fromIdx) % 12;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  return diff;
}

/**
 * Transposes a chord name like "Cmaj7" or "F#m" by a semitone delta.
 */
export function transposeChordName(chordName: string, delta: number): string {
  if (!chordName) return '';
  const match = chordName.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chordName;

  const [, oldRoot, suffix] = match;
  const oldIdx = getKeyIndex(oldRoot);
  const newIdx = (oldIdx + delta + 120) % 12;
  const newRoot = CHROMATIC_KEYS[newIdx];
  return `${newRoot}${suffix}`;
}

/**
 * Transposes an entire GeneratedVariation by a semitone delta (or to a target key root).
 */
export function transposeVariation(
  variation: GeneratedVariation,
  semitones: number,
  targetKeyRoot?: string
): GeneratedVariation {
  if (semitones === 0 && !targetKeyRoot) return variation;

  // Extract current key root (e.g. from "C Major" -> "C")
  const keyParts = variation.key.split(' ');
  const currentRoot = keyParts[0] || 'C';
  const scaleName = keyParts.slice(1).join(' ');

  let delta = semitones;
  let newRoot = targetKeyRoot;

  if (targetKeyRoot && !semitones) {
    delta = getKeyDistance(currentRoot, targetKeyRoot);
  } else if (!targetKeyRoot && semitones) {
    const curIdx = getKeyIndex(currentRoot);
    const newIdx = (curIdx + semitones + 120) % 12;
    newRoot = CHROMATIC_KEYS[newIdx];
  }

  if (delta === 0) return variation;

  const finalRoot = newRoot || CHROMATIC_KEYS[(getKeyIndex(currentRoot) + delta + 120) % 12];
  const newKeyString = scaleName ? `${finalRoot} ${scaleName}` : finalRoot;

  const transposedMelody = variation.melody.map((n) => ({
    ...n,
    pitch: Math.max(21, Math.min(108, n.pitch + delta)),
  }));

  const transposedChords = variation.chords.map((c) => {
    const newPitches = c.midi_pitches.map((p) => Math.max(21, Math.min(108, p + delta)));
    const cRootIdx = getKeyIndex(c.root);
    const newCRoot = CHROMATIC_KEYS[(cRootIdx + delta + 120) % 12];
    const newCName = transposeChordName(c.name, delta);
    return {
      ...c,
      root: newCRoot,
      name: newCName,
      midi_pitches: newPitches,
    };
  });

  const transposedBass = variation.bass
    ? variation.bass.map((b) => ({
        ...b,
        pitch: Math.max(21, Math.min(108, b.pitch + delta)),
      }))
    : undefined;

  return {
    ...variation,
    key: newKeyString,
    melody: transposedMelody,
    chords: transposedChords,
    bass: transposedBass,
  };
}

/**
 * Updates the BPM of a GeneratedVariation.
 */
export function retuneVariationBpm(
  variation: GeneratedVariation,
  newBpm: number
): GeneratedVariation {
  const clampedBpm = Math.max(40, Math.min(240, Math.round(newBpm)));
  return {
    ...variation,
    tempo_bpm: clampedBpm,
  };
}

/**
 * Asynchronously notifies the backend to re-export the multi-track MIDI file
 * with the new key and BPM so that .mid downloads reflect the tuning changes.
 */
export async function syncRetunedMidi(variation: GeneratedVariation): Promise<void> {
  try {
    await fetch('/api/update-midi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(variation),
    });
  } catch (err) {
    console.warn('Failed to sync updated MIDI to backend:', err);
  }
}
