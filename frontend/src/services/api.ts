import type {
  GenerationRequest,
  GeneratedVariation,
  GenreMeta,
  PitchExtractionResponse
} from '../types/music';

const API_BASE = '/api';

export async function fetchGenres(): Promise<GenreMeta[]> {
  try {
    const res = await fetch(`${API_BASE}/genres`);
    if (!res.ok) throw new Error('Failed to fetch genres');
    const data = await res.json();
    return data.genres;
  } catch (err) {
    console.error('Error fetching genres:', err);
    return [];
  }
}

export async function extractNotesFromAudio(
  audioBlob: Blob,
  tempoBpm: number = 100
): Promise<PitchExtractionResponse> {
  const formData = new FormData();
  formData.append('audio_file', audioBlob, 'recording.wav');
  formData.append('tempo_bpm', tempoBpm.toString());

  const res = await fetch(`${API_BASE}/record-to-melody`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({ detail: 'Extraction failed' }));
    throw new Error(errData.detail || 'Failed to extract melody from audio');
  }

  return res.json();
}

export async function generateMusic(
  request: GenerationRequest
): Promise<GeneratedVariation[]> {
  const res = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({ detail: 'Generation failed' }));
    throw new Error(errData.detail || 'Composition generation error');
  }

  const data = await res.json();
  return data.variations;
}

export function getMidiExportUrl(variationId: string): string {
  return `${API_BASE}/export/${variationId}`;
}
