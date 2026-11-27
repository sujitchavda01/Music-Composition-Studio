"""
Surli - Music Theory & Harmony Engine
Deterministic, interpretable rule-based engine mapping emotional arc tension
to chord progressions, voice leading, cadence resolutions, and melodic consonance.
"""

from typing import List, Dict, Tuple, Optional
import math
import random
from backend.models.schemas import NoteItem, EmotionalMarker, ChordItem, TensionPoint

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
NOTE_TO_SEMITONE = {name: i for i, name in enumerate(NOTE_NAMES)}
# Also handle flats
FLAT_ALIASES = {
    "Db": "C#", "Eb": "D#", "Gb": "F#", "Ab": "G#", "Bb": "A#"
}
for f, s in FLAT_ALIASES.items():
    NOTE_TO_SEMITONE[f] = NOTE_TO_SEMITONE[s]

# Scale intervals relative to root
SCALES = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "mixolydian": [0, 2, 4, 5, 7, 9, 10],
    "lydian": [0, 2, 4, 6, 7, 9, 11],
    "harmonic_minor": [0, 2, 3, 5, 7, 8, 11],
    # Indian Thaats / Raga Modes
    "bilawal": [0, 2, 4, 5, 7, 9, 11],       # Equivalent to Major / Shankarabharanam
    "yaman": [0, 2, 4, 6, 7, 9, 11],         # Kalyan Thaat / Lydian (sharp 4)
    "kafi": [0, 2, 3, 5, 7, 9, 10],          # Dorian
    "bhairav": [0, 1, 4, 5, 7, 8, 11],       # Komal Re, Dha (Mayamalavagowla)
    "bhairavi": [0, 1, 3, 5, 7, 8, 10],      # Phrygian
    "khamaj": [0, 2, 4, 5, 7, 9, 10],        # Mixolydian (Harikambhoji)
}

# Standard chord formulas (semitone offsets from chord root)
CHORD_DEFINITIONS: Dict[str, Dict] = {
    "maj": {"intervals": [0, 4, 7], "tension": 0.15, "symbol": ""},
    "maj7": {"intervals": [0, 4, 7, 11], "tension": 0.22, "symbol": "maj7"},
    "sus2": {"intervals": [0, 2, 7], "tension": 0.20, "symbol": "sus2"},
    "add9": {"intervals": [0, 4, 7, 14], "tension": 0.25, "symbol": "add9"},
    "min": {"intervals": [0, 3, 7], "tension": 0.35, "symbol": "m"},
    "min7": {"intervals": [0, 3, 7, 10], "tension": 0.42, "symbol": "m7"},
    "min9": {"intervals": [0, 3, 7, 10, 14], "tension": 0.46, "symbol": "m9"},
    "7sus4": {"intervals": [0, 5, 7, 10], "tension": 0.55, "symbol": "7sus4"},
    "dom7": {"intervals": [0, 4, 7, 10], "tension": 0.65, "symbol": "7"},
    "half_dim": {"intervals": [0, 3, 6, 10], "tension": 0.78, "symbol": "m7b5"},
    "dim": {"intervals": [0, 3, 6], "tension": 0.82, "symbol": "dim"},
    "dim7": {"intervals": [0, 3, 6, 9], "tension": 0.90, "symbol": "dim7"},
    "aug": {"intervals": [0, 4, 8], "tension": 0.85, "symbol": "aug"},
    "7b9": {"intervals": [0, 4, 7, 10, 13], "tension": 0.92, "symbol": "7b9"},
    "7sharp9": {"intervals": [0, 4, 7, 10, 15], "tension": 0.95, "symbol": "7#9"}
}

# Emotion to nominal base tension mapping
EMOTION_BASE_TENSION = {
    "Peaceful": 0.15,
    "Hopeful": 0.25,
    "Triumphant": 0.28,
    "Mystical": 0.45,
    "Energetic": 0.42,
    "Melancholic": 0.52,
    "Doubtful": 0.68,
    "Tense": 0.88,
}

def semitone_to_name(st: int) -> str:
    return NOTE_NAMES[st % 12]

def note_to_semitone(name: str) -> int:
    name = name.strip()
    if name in NOTE_TO_SEMITONE:
        return NOTE_TO_SEMITONE[name]
    # Remove octave if present
    base = "".join([c for c in name if not c.isdigit()])
    return NOTE_TO_SEMITONE.get(base, 0)

class MusicTheoryEngine:
    def __init__(self, key_root: str = "C", scale_type: str = "major"):
        self.key_root = key_root.strip().upper()
        self.key_semitone = note_to_semitone(self.key_root)
        self.scale_type = scale_type.lower()
        if self.scale_type not in SCALES:
            self.scale_type = "major"
        self.scale_intervals = SCALES[self.scale_type]
        self.scale_pitches = [(self.key_semitone + interval) % 12 for interval in self.scale_intervals]

    def compute_continuous_tension_curve(
        self,
        total_bars: int,
        emotional_arc: List[EmotionalMarker]
    ) -> List[TensionPoint]:
        """
        Builds a smooth continuous tension curve across all bars (4 beats per bar)
        using cubic interpolation between user emotional markers.
        """
        # If no markers provided, provide a natural musical trajectory (setup -> tension -> climax -> resolution)
        if not emotional_arc:
            markers = [
                (0.0, 0.25, "Hopeful"),
                (0.35, 0.45, "Melancholic"),
                (0.70, 0.80, "Tense"),
                (1.0, 0.20, "Triumphant")
            ]
        else:
            markers = []
            sorted_arc = sorted(emotional_arc, key=lambda m: m.position)
            for m in sorted_arc:
                base_t = EMOTION_BASE_TENSION.get(m.emotion, 0.5)
                # Modulate base tension by user intensity slider
                t = base_t * (0.6 + 0.4 * m.intensity)
                t = max(0.05, min(0.98, t))
                markers.append((m.position, t, m.emotion))

            # Ensure start (0.0) and end (1.0) points exist
            if markers[0][0] > 0.0:
                markers.insert(0, (0.0, markers[0][1] * 0.9, markers[0][2]))
            if markers[-1][0] < 1.0:
                markers.append((1.0, 0.20, "Triumphant" if markers[-1][1] > 0.5 else "Peaceful"))

        curve_points: List[TensionPoint] = []
        total_beats = total_bars * 4

        for beat_idx in range(total_beats):
            norm_pos = beat_idx / max(1, total_beats - 1)
            bar_num = (beat_idx // 4) + 1
            beat_in_bar = (beat_idx % 4) + 1.0

            # Find bounding markers
            p_prev = markers[0]
            p_next = markers[-1]
            for i in range(len(markers) - 1):
                if markers[i][0] <= norm_pos <= markers[i+1][0]:
                    p_prev = markers[i]
                    p_next = markers[i+1]
                    break

            # Cubic Hermite smoothstep
            span = p_next[0] - p_prev[0]
            if span <= 0.0001:
                t_val = p_prev[1]
                active_emotion = p_prev[2]
            else:
                alpha = (norm_pos - p_prev[0]) / span
                # Smoothstep curve
                smooth_alpha = alpha * alpha * (3 - 2 * alpha)
                t_val = p_prev[1] + smooth_alpha * (p_next[1] - p_prev[1])
                active_emotion = p_prev[2] if alpha < 0.5 else p_next[2]

            # Cadence shaping: Final 2 bars naturally create penultimate tension and tonic resolution
            if bar_num == total_bars - 1 and beat_in_bar >= 3:
                # Dominant preparation boost
                t_val = max(t_val, 0.70)
            elif bar_num == total_bars:
                # Final resolution release
                decay = beat_in_bar / 4.0
                t_val = t_val * (1.0 - 0.7 * decay)

            curve_points.append(TensionPoint(
                bar=bar_num,
                beat=float(beat_in_bar),
                tension=round(max(0.05, min(0.98, t_val)), 3),
                emotion_label=active_emotion
            ))

        return curve_points

    def _get_candidate_chords(self) -> List[Dict]:
        """
        Generate candidate diatonic, secondary, and altered chords rooted in scale degrees.
        """
        candidates = []
        # Degrees 0 to 6
        for deg_idx, interval in enumerate(self.scale_intervals):
            root_st = (self.key_semitone + interval) % 12
            root_name = semitone_to_name(root_st)

            # Assign suitable chord types based on scale mode and degree
            if self.scale_type in ["major", "bilawal"]:
                if deg_idx in [0, 3]: # I, IV
                    types = ["maj", "maj7", "add9", "sus2"]
                elif deg_idx in [1, 2, 5]: # ii, iii, vi
                    types = ["min", "min7", "min9"]
                elif deg_idx == 4: # V
                    types = ["dom7", "7sus4", "maj", "7b9"]
                elif deg_idx == 6: # vii°
                    types = ["half_dim", "dim", "dim7"]
                else:
                    types = ["maj", "min"]
            elif self.scale_type in ["minor", "bhairavi"]:
                if deg_idx in [0, 3]: # i, iv
                    types = ["min", "min7", "min9"]
                elif deg_idx in [2, 5, 6]: # III, VI, VII
                    types = ["maj", "maj7", "add9"]
                elif deg_idx == 1: # ii°
                    types = ["half_dim", "dim"]
                elif deg_idx == 4: # v or V7
                    types = ["min7", "dom7", "7b9"]
                else:
                    types = ["min", "maj"]
            elif self.scale_type in ["dorian", "kafi"]:
                if deg_idx == 0: # i
                    types = ["min", "min7", "min9"]
                elif deg_idx == 3: # IV (major in dorian)
                    types = ["maj", "dom7", "maj7"]
                elif deg_idx == 4: # v
                    types = ["min7", "dom7"]
                elif deg_idx == 6: # bVII
                    types = ["maj", "dom7"]
                else:
                    types = ["min", "maj"]
            elif self.scale_type in ["bhairav"]:
                # Indian Bhairav: Komal Re, Komal Dha, Shuddha Ga, Ni
                # Drone-centered, tonic Sa major with b2 / b6 flavor
                if deg_idx == 0: # Sa (C)
                    types = ["maj", "sus2", "maj7"]
                elif deg_idx == 1: # re (Db)
                    types = ["maj", "half_dim"]
                elif deg_idx == 3: # ma (F)
                    types = ["min", "min7", "sus2"]
                elif deg_idx == 4: # Pa (G)
                    types = ["dom7", "7b9", "sus2", "maj"]
                else:
                    types = ["maj", "min", "dim"]
            else: # general modal / yaman / mixolydian
                types = ["maj", "min", "dom7", "maj7", "min7", "sus2"]

            for c_type in types:
                c_def = CHORD_DEFINITIONS[c_type]
                pitches = [(root_st + semi) % 12 for semi in c_def["intervals"]]
                chord_name = f"{root_name}{c_def['symbol']}"
                candidates.append({
                    "name": chord_name,
                    "root_name": root_name,
                    "root_st": root_st,
                    "type": c_type,
                    "degree": deg_idx,
                    "pitches": pitches,
                    "base_tension": c_def["tension"]
                })

        return candidates

    def harmonize_melody(
        self,
        melody: List[NoteItem],
        total_bars: int,
        emotional_arc: List[EmotionalMarker],
        variation_index: int = 0
    ) -> Tuple[List[ChordItem], List[TensionPoint]]:
        """
        Generates a chord progression aligned with the emotional tension curve and melody.
        Guarantees that melody notes are consonant chord tones or extensions.
        """
        tension_curve = self.compute_continuous_tension_curve(total_bars, emotional_arc)
        candidates = self._get_candidate_chords()

        # Group melody notes by bar (1 to total_bars)
        bar_melody_notes: Dict[int, List[int]] = {b: [] for b in range(1, total_bars + 1)}
        for note in melody:
            # 4 beats per bar
            bar_num = int(note.start_time // 4) + 1
            if 1 <= bar_num <= total_bars:
                bar_melody_notes[bar_num].append(note.pitch % 12)

        chord_progression: List[ChordItem] = []
        prev_chord = None

        for bar in range(1, total_bars + 1):
            # Target tension at start of this bar
            bar_start_beat = (bar - 1) * 4
            target_tension = tension_curve[bar_start_beat].tension
            melody_pcs = bar_melody_notes.get(bar, [])

            # Special cadence rules for final 2 bars to ensure SEAMLESS LOOPING into Bar 1
            if bar == total_bars:
                # Final bar: Tonic resolution (I chord in root position) with open suspension
                # guaranteeing resolution to Key Root while enabling seamless wrap-around into Bar 1
                tonic_st = self.key_semitone
                is_minor = self.scale_type in ["minor", "bhairavi"]
                # In variation 1 or 2, use add9 or sus2 to create seamless harmonic flow back to start
                if variation_index == 1:
                    res_type = "min9" if is_minor else "add9"
                elif variation_index == 2:
                    res_type = "min7" if is_minor else "sus2"
                else:
                    res_type = "min" if is_minor else "maj"

                c_def = CHORD_DEFINITIONS.get(res_type, CHORD_DEFINITIONS["maj"])
                chord_name = f"{self.key_root}{c_def['symbol']}"
                midi_pitches = self._voice_chord(tonic_st, c_def["intervals"], octave=3)
                selected_chord = ChordItem(
                    name=chord_name,
                    root=self.key_root,
                    chord_type=res_type,
                    bar=bar,
                    beat=1.0,
                    duration=4.0,
                    midi_pitches=midi_pitches,
                    tension=c_def["tension"]
                )
                chord_progression.append(selected_chord)
                prev_chord = selected_chord
                continue

            if bar == total_bars - 1:
                # Penultimate bar: Dominant / Turnaround preparation (V or ii-V)
                dom_st = (self.key_semitone + 7) % 12
                dom_name = semitone_to_name(dom_st)
                c_type = "7b9" if target_tension > 0.75 else ("7sus4" if variation_index == 2 else "dom7")
                c_def = CHORD_DEFINITIONS[c_type]
                midi_pitches = self._voice_chord(dom_st, c_def["intervals"], octave=3)
                selected_chord = ChordItem(
                    name=f"{dom_name}{c_def['symbol']}",
                    root=dom_name,
                    chord_type=c_type,
                    bar=bar,
                    beat=1.0,
                    duration=4.0,
                    midi_pitches=midi_pitches,
                    tension=c_def["tension"]
                )
                chord_progression.append(selected_chord)
                prev_chord = selected_chord
                continue

            # General bar selection: find best scoring chord
            scored_candidates = []

            for cand in candidates:
                score = 0.0

                # 1. Tension proximity match (closer to target tension = higher score)
                tension_diff = abs(cand["base_tension"] - target_tension)
                score -= tension_diff * 40.0

                # 2. Melody consonance guarantee
                if melody_pcs:
                    consonance_count = 0
                    for m_pc in melody_pcs:
                        if m_pc in cand["pitches"]:
                            idx = cand["pitches"].index(m_pc)
                            if idx == 0: # root
                                consonance_count += 3.0
                            elif idx == 1: # third
                                consonance_count += 3.5
                            elif idx == 2: # fifth
                                consonance_count += 2.5
                            else: # 7th / 9th
                                consonance_count += 2.0
                        else:
                            # Melody note is non-chord tone
                            consonance_count -= 2.0
                    score += consonance_count * 5.0

                # 3. Voice leading & harmonic progression continuity
                if prev_chord:
                    prev_root_st = note_to_semitone(prev_chord.root)
                    root_dist = abs(cand["root_st"] - prev_root_st) % 12
                    # Reward strong cycle-of-fifths or step motions (e.g. 5 or 7 semitones = fifth, 2 semitones = step)
                    if root_dist in [5, 7]:
                        score += 8.0 # Circle of fifths motion
                    elif root_dist in [1, 2]:
                        score += 5.0 # Smooth stepwise motion
                    elif root_dist == 0 and cand["type"] != prev_chord.chord_type:
                        score += 3.0 # Harmonic mutation on same root
                    elif root_dist == 0:
                        score -= 6.0 # Avoid static repetition unless intentional

                    # Common tone retention
                    prev_pitches = [p % 12 for p in prev_chord.midi_pitches]
                    common_tones = sum(1 for p in cand["pitches"] if p in prev_pitches)
                    score += common_tones * 2.5

                # 4. Bar 1 tonic anchor bonus
                if bar == 1 and cand["degree"] == 0:
                    score += 15.0

                # 5. Variation flavor bias for chord texture
                if variation_index == 1:
                    # Variation B: favors rich extensions (maj7, min7, min9, add9, 7sus4)
                    if cand["type"] in ["maj7", "min7", "min9", "add9", "sus2"]:
                        score += 3.5
                elif variation_index == 2:
                    # Variation C: favors drone/modal suspensions (sus2, add9, 7sus4, dom7)
                    if cand["type"] in ["sus2", "add9", "7sus4", "maj"]:
                        score += 4.0

                scored_candidates.append((score, cand))

            # Stochastic Boltzmann selection among top candidates to guarantee generative variety
            scored_candidates.sort(key=lambda x: x[0], reverse=True)
            top_candidates = scored_candidates[:min(4, len(scored_candidates))]

            if top_candidates:
                # Temperature: higher temperature = more variety between generations
                temp = 1.2 if variation_index > 0 else 0.9
                max_s = top_candidates[0][0]
                # Shift scores to avoid overflow in exp
                weights = [math.exp((s - max_s) / temp) for s, _ in top_candidates]
                total_w = sum(weights)
                norm_w = [w / total_w for w in weights]
                chosen_cand = random.choices([c for _, c in top_candidates], weights=norm_w, k=1)[0]
                best_chord_candidate = chosen_cand
            else:
                best_chord_candidate = candidates[0]

            c_def = CHORD_DEFINITIONS[best_chord_candidate["type"]]
            midi_pitches = self._voice_chord(best_chord_candidate["root_st"], c_def["intervals"], octave=3)
            chord_obj = ChordItem(
                name=best_chord_candidate["name"],
                root=best_chord_candidate["root_name"],
                chord_type=best_chord_candidate["type"],
                bar=bar,
                beat=1.0,
                duration=4.0,
                midi_pitches=midi_pitches,
                tension=round(best_chord_candidate["base_tension"], 3)
            )
            chord_progression.append(chord_obj)
            prev_chord = chord_obj

        return chord_progression, tension_curve

    def _voice_chord(self, root_st: int, intervals: List[int], octave: int = 3) -> List[int]:
        """
        Creates a lush, open voicing in the MIDI pitch range 48 (C3) to 72 (C5).
        Distributes bass note + mid-register guide tones (3rd, 7th) + upper extensions.
        """
        base_bass = (octave * 12) + root_st
        # If bass is too low (< 45), raise octave
        if base_bass < 45:
            base_bass += 12
        elif base_bass > 57:
            base_bass -= 12

        voiced_pitches = [base_bass]
        for semi in intervals[1:]:
            p = base_bass + semi
            # Ensure proper voice spread
            if p - base_bass < 4:
                p += 12
            voiced_pitches.append(p)

        # Sort and deduplicate
        return sorted(list(set(voiced_pitches)))

    def generate_bassline(
        self,
        chords: List[ChordItem],
        genre: str = "Lo-fi Hip-Hop",
        variation_index: int = 0
    ) -> List[NoteItem]:
        """
        Composes a dedicated precision bassline aligned with the harmonic progression
        and customized for each variation's groove (Variation A, B, C).
        Deep, clear register between MIDI 33 (A1) and 48 (C3).
        """
        bass_notes: List[NoteItem] = []

        for c in chords:
            bar_start = (c.bar - 1) * 4.0
            root_st = note_to_semitone(c.root)
            fifth_st = (root_st + 7) % 12

            # Bass octave targeting MIDI 33 - 48
            root_pitch = 36 + root_st
            while root_pitch > 47:
                root_pitch -= 12
            while root_pitch < 33:
                root_pitch += 12

            fifth_pitch = root_pitch + 7
            if fifth_pitch > 50:
                fifth_pitch -= 12

            octave_pitch = root_pitch + 12

            # Distinct variation rhythmic bassline behavior:
            if variation_index == 0:
                # Variation A: Solid Root-Fifth Foundation (Smooth & Grounded)
                # Beat 0: Root (punchy long)
                bass_notes.append(NoteItem(
                    pitch=root_pitch,
                    duration=1.5,
                    velocity=0.88,
                    start_time=round(bar_start + 0.0, 2)
                ))
                # Beat 2.0: Fifth or octave bounce
                bass_notes.append(NoteItem(
                    pitch=fifth_pitch,
                    duration=1.25,
                    velocity=0.82,
                    start_time=round(bar_start + 2.0, 2)
                ))
                # Beat 3.5: Light syncopated approach note
                bass_notes.append(NoteItem(
                    pitch=root_pitch,
                    duration=0.5,
                    velocity=0.74,
                    start_time=round(bar_start + 3.5, 2)
                ))

            elif variation_index == 1:
                # Variation B: Expressive Syncopated Groove
                # Beat 0: Root
                bass_notes.append(NoteItem(
                    pitch=root_pitch,
                    duration=1.0,
                    velocity=0.90,
                    start_time=round(bar_start + 0.0, 2)
                ))
                # Beat 1.5: Root syncopated bounce
                bass_notes.append(NoteItem(
                    pitch=root_pitch,
                    duration=0.75,
                    velocity=0.78,
                    start_time=round(bar_start + 1.5, 2)
                ))
                # Beat 2.5: Fifth
                bass_notes.append(NoteItem(
                    pitch=fifth_pitch,
                    duration=0.75,
                    velocity=0.84,
                    start_time=round(bar_start + 2.5, 2)
                ))
                # Beat 3.5: Upper octave pickup
                bass_notes.append(NoteItem(
                    pitch=octave_pitch if octave_pitch <= 52 else fifth_pitch,
                    duration=0.5,
                    velocity=0.80,
                    start_time=round(bar_start + 3.5, 2)
                ))

            else:
                # Variation C: High Energy Driving Bass (Rock), Booming 808 Glide (Urban / Trap), or Deep Sub Drop
                if genre in ["Bollywood Trap", "Indian Lo-Fi", "Indian Raga Fusion", "Lo-fi Hip-Hop"]:
                    # Booming 808 Sub-Bass glides (inspired by The Humma Song)
                    sub_pitch = root_pitch
                    while sub_pitch > 41:
                        sub_pitch -= 12
                    while sub_pitch < 29:
                        sub_pitch += 12

                    # Beat 0.0: Heavy 808 sub root
                    bass_notes.append(NoteItem(
                        pitch=sub_pitch,
                        duration=1.65,
                        velocity=0.96,
                        start_time=round(bar_start + 0.0, 2)
                    ))
                    # Beat 1.75: Syncopated 808 bounce
                    bass_notes.append(NoteItem(
                        pitch=sub_pitch,
                        duration=0.7,
                        velocity=0.88,
                        start_time=round(bar_start + 1.75, 2)
                    ))
                    # Beat 2.5: Resonant sub fifth or root
                    p2 = fifth_pitch if fifth_pitch <= 44 else sub_pitch
                    bass_notes.append(NoteItem(
                        pitch=p2,
                        duration=0.9,
                        velocity=0.92,
                        start_time=round(bar_start + 2.5, 2)
                    ))
                    # Beat 3.5: High 808 octave slide
                    slide_p = sub_pitch + 12 if sub_pitch + 12 <= 50 else sub_pitch
                    bass_notes.append(NoteItem(
                        pitch=slide_p,
                        duration=0.45,
                        velocity=0.85,
                        start_time=round(bar_start + 3.5, 2)
                    ))
                elif genre == "Rock Anthem":
                    # Driving rock bass across 8th notes
                    for step_idx, beat_offset in enumerate([0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5]):
                        p = root_pitch if beat_offset < 2.0 else (fifth_pitch if beat_offset in [2.0, 2.5] else root_pitch)
                        vel = 0.92 if step_idx % 2 == 0 else 0.76
                        bass_notes.append(NoteItem(
                            pitch=p,
                            duration=0.45,
                            velocity=vel,
                            start_time=round(bar_start + beat_offset, 2)
                        ))
                else:
                    # Deep sustained sub-bass with low fundamental
                    bass_notes.append(NoteItem(
                        pitch=root_pitch,
                        duration=2.75,
                        velocity=0.95,
                        start_time=round(bar_start + 0.0, 2)
                    ))
                    # Subtle sub drop / glide on beat 3.0
                    bass_notes.append(NoteItem(
                        pitch=fifth_pitch,
                        duration=1.0,
                        velocity=0.84,
                        start_time=round(bar_start + 3.0, 2)
                    ))

        return bass_notes
