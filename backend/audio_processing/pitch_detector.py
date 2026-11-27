"""
Surli - Audio Processing & Pitch Extraction
Uses YIN algorithm and autocorrelation to extract musical notes from sung audio.
"""

import io
import math
import numpy as np
import soundfile as sf
from typing import List, Tuple, Optional
from backend.models.schemas import NoteItem, PitchExtractionResult

def hz_to_midi(freq: float) -> Optional[int]:
    if freq <= 20.0 or freq >= 4000.0 or np.isnan(freq):
        return None
    midi_num = 69.0 + 12.0 * math.log2(freq / 440.0)
    return int(round(midi_num))

class HumPitchExtractor:
    def __init__(self, sample_rate: int = 22050):
        self.sample_rate = sample_rate

    def detect_pitch_autocorr(self, frame: np.ndarray, sr: int) -> Tuple[float, float]:
        """
        Normalized autocorrelation pitch detector for a single audio frame.
        Returns (frequency_hz, confidence).
        """
        # Windowing
        frame = frame - np.mean(frame)
        energy = np.sum(frame ** 2)
        if energy < 1e-4:
            return 0.0, 0.0

        # Autocorrelation via FFT
        n = len(frame)
        fft_size = 1 << (2 * n - 1).bit_length()
        f_frame = np.fft.rfft(frame, n=fft_size)
        corr = np.fft.irfft(f_frame * np.conj(f_frame))[:n]

        if corr[0] <= 1e-6:
            return 0.0, 0.0

        norm_corr = corr / corr[0]

        # Hum voice range: roughly 65 Hz (C2) to 1000 Hz (B5)
        min_lag = int(sr / 1000.0)
        max_lag = int(sr / 65.0)

        if max_lag >= n:
            max_lag = n - 1

        if min_lag >= max_lag:
            return 0.0, 0.0

        search_slice = norm_corr[min_lag:max_lag]
        peak_idx = np.argmax(search_slice) + min_lag
        confidence = float(norm_corr[peak_idx])

        # Parabolic interpolation around peak for fine frequency estimation
        if 0 < peak_idx < len(norm_corr) - 1:
            alpha = norm_corr[peak_idx - 1]
            beta = norm_corr[peak_idx]
            gamma = norm_corr[peak_idx + 1]
            denom = 2.0 * (2.0 * beta - alpha - gamma)
            if abs(denom) > 1e-6:
                delta = (alpha - gamma) / denom
                best_lag = peak_idx + delta
            else:
                best_lag = float(peak_idx)
        else:
            best_lag = float(peak_idx)

        freq = sr / best_lag if best_lag > 0 else 0.0
        return float(freq), confidence

    def extract_notes_from_audio(
        self,
        audio_bytes: bytes,
        tempo_bpm: int = 100
    ) -> PitchExtractionResult:
        """
        Processes audio bytes and returns segmented NoteItem list.
        """
        data = None
        sr = 22050

        # Attempt 1: soundfile
        try:
            bio = io.BytesIO(audio_bytes)
            data, sr = sf.read(bio)
        except Exception:
            pass

        # Attempt 2: scipy.io.wavfile
        if data is None:
            try:
                import scipy.io.wavfile as swav
                bio = io.BytesIO(audio_bytes)
                sr, raw_data = swav.read(bio)
                if raw_data.dtype == np.int16:
                    data = raw_data.astype(np.float32) / 32768.0
                elif raw_data.dtype == np.int32:
                    data = raw_data.astype(np.float32) / 2147483648.0
                else:
                    data = raw_data.astype(np.float32)
            except Exception:
                pass

        # Attempt 3: stdlib wave module
        if data is None:
            try:
                import wave
                bio = io.BytesIO(audio_bytes)
                with wave.open(bio, 'rb') as wf:
                    sr = wf.getframerate()
                    n_frames = wf.getnframes()
                    raw_bytes = wf.readframes(n_frames)
                    sampwidth = wf.getsampwidth()
                    if sampwidth == 2:
                        data = np.frombuffer(raw_bytes, dtype=np.int16).astype(np.float32) / 32768.0
                    elif sampwidth == 4:
                        data = np.frombuffer(raw_bytes, dtype=np.int32).astype(np.float32) / 2147483648.0
            except Exception:
                pass

        # Attempt 4: torchaudio
        if data is None:
            try:
                import torchaudio
                import torch
                bio = io.BytesIO(audio_bytes)
                waveform, sr = torchaudio.load(bio)
                data = waveform.squeeze().cpu().numpy()
            except Exception:
                pass

        if data is None:
            return PitchExtractionResult(
                success=False,
                detected_notes=[],
                sample_rate=0,
                duration_seconds=0.0,
                message="Could not decode audio format. Please record via the browser microphone or upload a standard WAV file."
            )

        # Convert to mono if stereo
        if len(data.shape) > 1:
            data = np.mean(data, axis=1)

        total_samples = len(data)
        duration_sec = total_samples / float(sr)

        if duration_sec < 0.5:
            return PitchExtractionResult(
                success=False,
                detected_notes=[],
                sample_rate=sr,
                duration_seconds=duration_sec,
                message="Recording is too short (less than 0.5 seconds). Please hum for 3-10 seconds."
            )

        # Check overall volume level (RMS)
        rms = np.sqrt(np.mean(data ** 2))
        if rms < 0.01:
            return PitchExtractionResult(
                success=False,
                detected_notes=[],
                sample_rate=sr,
                duration_seconds=duration_sec,
                message="Audio signal too quiet. Please hum or sing clearly closer to your microphone."
            )

        # Frame parameters
        frame_size = int(sr * 0.04) # 40 ms frames
        hop_size = int(sr * 0.01)   # 10 ms hop (75% overlap)
        num_frames = (total_samples - frame_size) // hop_size

        frame_pitches: List[Optional[int]] = []
        frame_times: List[float] = []

        for f_idx in range(max(0, num_frames)):
            start = f_idx * hop_size
            frame = data[start:start + frame_size]
            t = start / float(sr)

            freq, conf = self.detect_pitch_autocorr(frame, sr)
            midi = hz_to_midi(freq) if conf >= 0.45 else None

            # Filter out human voice outlier pitches (keep between MIDI 36 / C2 and 84 / C6)
            if midi is not None and (midi < 36 or midi > 84):
                midi = None

            frame_pitches.append(midi)
            frame_times.append(t)

        # Median filter to eliminate single-frame octave glips and jitter
        smoothed_pitches: List[Optional[int]] = []
        win_rad = 2
        for i in range(len(frame_pitches)):
            window = [p for p in frame_pitches[max(0, i-win_rad):min(len(frame_pitches), i+win_rad+1)] if p is not None]
            if len(window) >= 3:
                smoothed_pitches.append(int(round(float(np.median(window)))))
            else:
                smoothed_pitches.append(None)

        # Segment into continuous note events
        raw_notes = []
        current_pitch = None
        start_t = 0.0

        for i, p in enumerate(smoothed_pitches):
            t = frame_times[i]
            if p != current_pitch:
                if current_pitch is not None:
                    dur_sec = t - start_t
                    # Keep notes lasting at least 80 ms
                    if dur_sec >= 0.08:
                        raw_notes.append((current_pitch, start_t, dur_sec))
                current_pitch = p
                start_t = t

        if current_pitch is not None:
            dur_sec = duration_sec - start_t
            if dur_sec >= 0.08:
                raw_notes.append((current_pitch, start_t, dur_sec))

        if not raw_notes:
            return PitchExtractionResult(
                success=False,
                detected_notes=[],
                sample_rate=sr,
                duration_seconds=duration_sec,
                message="No clear pitched humming detected. Please hum a distinct melody without background noise."
            )

        # Quantize to musical beats based on tempo_bpm (seconds_per_beat = 60.0 / tempo_bpm)
        seconds_per_beat = 60.0 / max(40, tempo_bpm)
        grid_step = 0.25 # 16th note grid in beats

        detected_notes: List[NoteItem] = []
        for pitch, s_t, d_s in raw_notes:
            start_beat = s_t / seconds_per_beat
            dur_beat = d_s / seconds_per_beat

            # Quantize start and duration to 16th notes
            q_start = round(start_beat / grid_step) * grid_step
            q_dur = max(grid_step, round(dur_beat / grid_step) * grid_step)

            detected_notes.append(NoteItem(
                pitch=pitch,
                duration=round(q_dur, 2),
                velocity=0.85,
                start_time=round(q_start, 2)
            ))

        return PitchExtractionResult(
            success=True,
            detected_notes=detected_notes,
            sample_rate=sr,
            duration_seconds=duration_sec,
            message=f"Successfully extracted {len(detected_notes)} notes from humming!"
        )
