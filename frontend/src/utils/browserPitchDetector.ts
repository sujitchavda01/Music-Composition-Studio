import type { NoteItem } from '../types/music';

function hzToMidi(freq: number): number | null {
  if (freq < 65 || freq > 1000 || isNaN(freq)) return null;
  return Math.round(69 + 12 * Math.log2(freq / 440));
}

export function extractNotesFromAudioBuffer(
  audioBuffer: AudioBuffer,
  bpm: number = 100
): NoteItem[] {
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const frameSize = Math.floor(sampleRate * 0.04); // 40ms
  const hopSize = Math.floor(sampleRate * 0.01);   // 10ms
  const numFrames = Math.floor((channelData.length - frameSize) / hopSize);

  const framePitches: (number | null)[] = [];
  const frameTimes: number[] = [];

  for (let i = 0; i < numFrames; i++) {
    const start = i * hopSize;
    const time = start / sampleRate;
    frameTimes.push(time);

    // Slice and calculate autocorrelation
    let mean = 0;
    for (let j = 0; j < frameSize; j++) {
      mean += channelData[start + j];
    }
    mean /= frameSize;

    let energy = 0;
    for (let j = 0; j < frameSize; j++) {
      const diff = channelData[start + j] - mean;
      energy += diff * diff;
    }

    if (energy < 0.0001) {
      framePitches.push(null);
      continue;
    }

    // Lag search range for 65Hz to 1000Hz
    const minLag = Math.floor(sampleRate / 1000);
    const maxLag = Math.floor(sampleRate / 65);

    let bestLag = -1;
    let maxCorr = -1;

    for (let lag = minLag; lag <= maxLag; lag++) {
      let corr = 0;
      for (let j = 0; j < frameSize - lag; j++) {
        corr += (channelData[start + j] - mean) * (channelData[start + j + lag] - mean);
      }
      const normCorr = corr / energy;
      if (normCorr > maxCorr) {
        maxCorr = normCorr;
        bestLag = lag;
      }
    }

    if (maxCorr > 0.45 && bestLag > 0) {
      const freq = sampleRate / bestLag;
      const midi = hzToMidi(freq);
      framePitches.push(midi);
    } else {
      framePitches.push(null);
    }
  }

  // Smooth pitches with a 5-frame median window
  const smoothed: (number | null)[] = [];
  for (let i = 0; i < framePitches.length; i++) {
    const win = [];
    for (let k = Math.max(0, i - 2); k <= Math.min(framePitches.length - 1, i + 2); k++) {
      if (framePitches[k] !== null) win.push(framePitches[k]!);
    }
    if (win.length >= 3) {
      win.sort((a, b) => a - b);
      smoothed.push(win[Math.floor(win.length / 2)]);
    } else {
      smoothed.push(null);
    }
  }

  // Segment notes
  const rawNotes: { pitch: number; start: number; duration: number }[] = [];
  let currentPitch: number | null = null;
  let startTime = 0;

  for (let i = 0; i < smoothed.length; i++) {
    const p = smoothed[i];
    const t = frameTimes[i];

    if (p !== currentPitch) {
      if (currentPitch !== null) {
        const dur = t - startTime;
        if (dur >= 0.08) {
          rawNotes.push({ pitch: currentPitch, start: startTime, duration: dur });
        }
      }
      currentPitch = p;
      startTime = t;
    }
  }

  if (currentPitch !== null) {
    const totalDuration = channelData.length / sampleRate;
    const dur = totalDuration - startTime;
    if (dur >= 0.08) {
      rawNotes.push({ pitch: currentPitch, start: startTime, duration: dur });
    }
  }

  // Quantize to musical beats
  const secondsPerBeat = 60.0 / Math.max(40, bpm);
  const gridStep = 0.25; // 16th note grid

  return rawNotes.map((n) => {
    const startBeat = Math.round((n.start / secondsPerBeat) / gridStep) * gridStep;
    const durBeat = Math.max(gridStep, Math.round((n.duration / secondsPerBeat) / gridStep) * gridStep);
    return {
      pitch: n.pitch,
      duration: Number(durBeat.toFixed(2)),
      velocity: 0.85,
      start_time: Number(startBeat.toFixed(2)),
    };
  });
}
