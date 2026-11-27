"""
Surli - Markov Chain Melody Generator
Extends melodic seeds into genre-styled 16-32 bar melodies using genre-tagged
interval transition probabilities and rhythmic distributions.
"""

import json
import os
import random
import math
from typing import List, Dict, Optional
from backend.models.schemas import NoteItem, GenreType
from backend.generation.harmony.theory_engine import note_to_semitone, SCALES

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "genre_transitions.json")

class MarkovMelodyGenerator:
    def __init__(self, data_path: Optional[str] = None):
        path = data_path or DATA_PATH
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                self.genre_models = json.load(f)
        else:
            self.genre_models = {}

    def _sample_from_dist(self, dist: Dict[str, float], temperature: float = 1.0) -> str:
        """
        Samples a key from a discrete probability distribution using Boltzmann temperature scaling:
        P'(i) = (P(i) ^ (1/T)) / sum(P(j) ^ (1/T))
        T < 1.0: more conservative / repetitive
        T > 1.0: more exploratory / diverse, avoiding identical phrases across generations
        """
        keys = list(dist.keys())
        if not keys:
            return "0"

        temp = max(0.2, min(3.0, temperature))
        raw_weights = [max(1e-6, float(dist[k])) for k in keys]

        # Apply temperature exponent
        scaled_weights = [math.pow(w, 1.0 / temp) for w in raw_weights]
        total_w = sum(scaled_weights)
        if total_w <= 0:
            return random.choice(keys)

        norm_weights = [w / total_w for w in scaled_weights]
        return random.choices(keys, weights=norm_weights, k=1)[0]

    def generate_melody(
        self,
        genre: GenreType,
        key_root: str = "C",
        key_scale: str = "major",
        total_bars: int = 16,
        seed_notes: Optional[List[NoteItem]] = None,
        variation_index: int = 0
    ) -> List[NoteItem]:
        """
        Generate a full melody across total_bars.
        Preserves existing seed_notes and completes the melody using the genre's Markov model.
        variation_index introduces subtle temperature / branching differences for the 3 variations.
        """
        genre_data = self.genre_models.get(genre, self.genre_models.get("Lo-fi Hip-Hop", {}))
        transitions = genre_data.get("interval_transitions", {})
        dur_dist = genre_data.get("duration_probabilities", {"1.0": 0.5, "0.5": 0.5})
        rest_prob = genre_data.get("rest_probability", 0.1)
        octave_range = genre_data.get("octave_range", [60, 76])
        min_pitch, max_pitch = octave_range[0], octave_range[1]

        key_st = note_to_semitone(key_root)
        scale_intervals = SCALES.get(key_scale.lower(), SCALES["major"])
        scale_pcs = [(key_st + inter) % 12 for inter in scale_intervals]

        total_beats = total_bars * 4.0
        result_notes: List[NoteItem] = []

        # Temperature variation based on variation_index + random jitter
        base_temps = [1.02, 1.24, 1.38]
        current_temp = base_temps[variation_index % 3] + random.uniform(-0.08, 0.08)

        current_time = 0.0

        # Step 1: Incorporate seed notes if provided
        if seed_notes and len(seed_notes) > 0:
            sorted_seeds = sorted(seed_notes, key=lambda n: n.start_time)
            for s in sorted_seeds:
                if s.start_time < total_beats:
                    dur = min(s.duration, total_beats - s.start_time)
                    result_notes.append(NoteItem(
                        pitch=s.pitch,
                        duration=round(dur, 2),
                        velocity=round(s.velocity, 2),
                        start_time=round(s.start_time, 2)
                    ))
            last_seed = sorted_seeds[-1]
            current_time = last_seed.start_time + last_seed.duration
            last_pitch = last_seed.pitch
        else:
            # Pure generation: Select distinct starting degrees per variation
            tonic_mid = 60 + key_st
            while tonic_mid < min_pitch:
                tonic_mid += 12
            while tonic_mid > max_pitch:
                tonic_mid -= 12

            # Candidate scale degree offsets for variation starters
            if variation_index == 0:
                deg_choice = random.choice([0, scale_intervals[min(4, len(scale_intervals)-1)]])
            elif variation_index == 1:
                candidate_indices = [2, min(5, len(scale_intervals)-1)]
                deg_choice = scale_intervals[random.choice(candidate_indices)]
            else:
                deg_choice = random.choice([scale_intervals[min(4, len(scale_intervals)-1)], 12])

            last_pitch = tonic_mid + deg_choice
            if last_pitch > max_pitch:
                last_pitch -= 12
            elif last_pitch < min_pitch:
                last_pitch += 12

            current_time = 0.0

        # Step 2: Extend melody to total_beats
        while current_time < total_beats:
            # Determine duration with temperature sampling
            dur_str = self._sample_from_dist(dur_dist, temperature=current_temp)
            dur = float(dur_str)

            # Do not exceed remaining song length
            if current_time + dur > total_beats:
                dur = total_beats - current_time
                if dur <= 0.1:
                    break

            # Check for musical breath / rest
            # Never put a rest on bar 1 beat 1, nor on the final resolution beat
            is_final_bar = current_time >= (total_beats - 4.0)
            if random.random() < rest_prob and current_time > 4.0 and not is_final_bar:
                # Add rest (advance time without emitting note)
                current_time += dur
                continue

            # Compute next pitch via Markov interval transition
            last_pc = (last_pitch - key_st) % 12
            pc_str = str(last_pc)

            if pc_str in transitions:
                interval_dist = transitions[pc_str]
                interval_str = self._sample_from_dist(interval_dist, temperature=current_temp)
                interval = int(interval_str)
            else:
                # Fallback to nearest scale step
                interval = random.choice([-2, -1, 0, 1, 2, 4, 5])

            # Variation B personality: occasional expressive octave / 5th leap
            if variation_index == 1 and random.random() < 0.18 and abs(interval) < 3:
                interval += random.choice([-7, 7, 5, -5])

            next_pitch = last_pitch + interval

            # Keep within genre octave limits
            if next_pitch < min_pitch:
                next_pitch += 12
            elif next_pitch > max_pitch:
                next_pitch -= 12

            # Quantize / snap to key scale degrees
            next_pc = next_pitch % 12
            if next_pc not in scale_pcs:
                # Snap to closest scale pitch
                closest_pc = min(scale_pcs, key=lambda sc: min(abs(sc - next_pc), 12 - abs(sc - next_pc)))
                diff = closest_pc - next_pc
                if diff > 6:
                    diff -= 12
                elif diff < -6:
                    diff += 12
                next_pitch += diff

            # Compute natural velocity: downbeats (beat 1 and 3) stronger than offbeats
            beat_in_bar = current_time % 4.0
            if beat_in_bar == 0.0:
                base_vel = 0.88
            elif beat_in_bar == 2.0:
                base_vel = 0.82
            elif beat_in_bar in [1.0, 3.0]:
                base_vel = 0.78
            else:
                base_vel = 0.70

            # Add humanized microdynamics
            vel = max(0.4, min(0.98, base_vel + random.uniform(-0.05, 0.05)))

            # Seamless loop turnaround cadence on the final 2 beats of the piece
            if current_time >= total_beats - 2.0:
                # Resolve to Leading-Tone / 2nd / 5th degree that resolves onto Bar 1's starting note
                # (e.g., Ti -> Do, or Re -> Do, or Sol -> Do)
                leading_deg = random.choice([-1, 2, 7])
                turnaround_pitch = 60 + key_st + leading_deg
                while turnaround_pitch < min_pitch:
                    turnaround_pitch += 12
                while turnaround_pitch > max_pitch:
                    turnaround_pitch -= 12
                next_pitch = turnaround_pitch

            result_notes.append(NoteItem(
                pitch=int(next_pitch),
                duration=round(dur, 2),
                velocity=round(vel, 2),
                start_time=round(current_time, 2)
            ))

            last_pitch = next_pitch
            current_time += dur

        return result_notes
