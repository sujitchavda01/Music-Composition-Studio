"""
Surli - Multi-Track MIDI Exporter
Creates standard Type 1 MIDI files containing separate tracks for:
- Track 1: Melody (Lead voice)
- Track 2: Harmony (Chord voicings / accompaniment)
"""

import os
import uuid
from typing import List, Dict, Optional
import mido
from mido import MidiFile, MidiTrack, Message, MetaMessage
from backend.models.schemas import NoteItem, ChordItem

# Storage directory for exported MIDI files
MIDI_EXPORT_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "midi")
os.makedirs(MIDI_EXPORT_DIR, exist_ok=True)

class MidiExporter:
    @staticmethod
    def create_midi_file(
        melody: List[NoteItem],
        chords: List[ChordItem],
        bass: Optional[List[NoteItem]] = None,
        tempo_bpm: int = 100,
        genre_name: str = "Surli",
        variation_id: str = "var_01",
        ticks_per_beat: int = 480,
        percussion_kit: Optional[str] = None
    ) -> str:
        """
        Builds a Type 1 MIDI file and saves it to disk.
        Returns the filename / ID.
        """
        filename = f"surli_{variation_id}.mid"
        filepath = os.path.join(MIDI_EXPORT_DIR, filename)

        mid = MidiFile(ticks_per_beat=ticks_per_beat, type=1)

        # Microseconds per beat
        tempo_microsec = mido.bpm2tempo(tempo_bpm)

        # Track 0: Tempo and Global Meta Information
        meta_track = MidiTrack()
        mid.tracks.append(meta_track)
        meta_track.append(MetaMessage('track_name', name=f"Surli - {genre_name}", time=0))
        meta_track.append(MetaMessage('set_tempo', tempo=tempo_microsec, time=0))
        meta_track.append(MetaMessage('time_signature', numerator=4, denominator=4, time=0))
        meta_track.append(MetaMessage('end_of_track', time=0))

        # Track 1: Melody Track (Channel 0)
        melody_track = MidiTrack()
        mid.tracks.append(melody_track)
        melody_track.append(MetaMessage('track_name', name="Lead Melody", time=0))
        # Set program (default bright acoustic piano / lead synth)
        melody_track.append(Message('program_change', channel=0, program=0, time=0))

        # Build list of events: (tick_time, 'note_on'/'note_off', pitch, velocity)
        melody_events = []
        for n in melody:
            start_tick = int(n.start_time * ticks_per_beat)
            dur_tick = int(n.duration * ticks_per_beat)
            end_tick = start_tick + dur_tick
            vel = int(max(1, min(127, n.velocity * 127)))
            melody_events.append((start_tick, 'note_on', n.pitch, vel))
            melody_events.append((end_tick, 'note_off', n.pitch, 0))

        # Sort events chronologically. note_off before note_on at same tick
        melody_events.sort(key=lambda e: (e[0], 0 if e[1] == 'note_off' else 1))

        last_tick = 0
        for evt in melody_events:
            delta = evt[0] - last_tick
            melody_track.append(Message(evt[1], channel=0, note=evt[2], velocity=evt[3], time=delta))
            last_tick = evt[0]
        melody_track.append(MetaMessage('end_of_track', time=ticks_per_beat))

        # Track 2: Harmony Track (Channel 1)
        harmony_track = MidiTrack()
        mid.tracks.append(harmony_track)
        harmony_track.append(MetaMessage('track_name', name="Harmonic Progression", time=0))
        # Electric Piano / Pad program (e.g. 4 = Electric Piano 1, 89 = Warm Pad)
        harmony_track.append(Message('program_change', channel=1, program=4, time=0))

        chord_events = []
        for c in chords:
            # Bar is 1-indexed, 4 beats per bar
            start_beat = (c.bar - 1) * 4.0 + (c.beat - 1.0)
            start_tick = int(start_beat * ticks_per_beat)
            dur_tick = int(c.duration * ticks_per_beat)
            end_tick = start_tick + dur_tick
            for pitch in c.midi_pitches:
                chord_events.append((start_tick, 'note_on', pitch, 80))
                chord_events.append((end_tick, 'note_off', pitch, 0))

        chord_events.sort(key=lambda e: (e[0], 0 if e[1] == 'note_off' else 1))

        last_tick = 0
        for evt in chord_events:
            delta = evt[0] - last_tick
            harmony_track.append(Message(evt[1], channel=1, note=evt[2], velocity=evt[3], time=delta))
            last_tick = evt[0]
        harmony_track.append(MetaMessage('end_of_track', time=ticks_per_beat))

        # Track 3: Bassline Track (Channel 2)
        if bass and len(bass) > 0:
            bass_track = MidiTrack()
            mid.tracks.append(bass_track)
            bass_track.append(MetaMessage('track_name', name="Precision Bass", time=0))
            # Program 33: Electric Bass (finger), 38: Synth Bass 1 for Rock/Synthwave/Trap, 32: Acoustic Bass
            prog = 38 if (genre_name in ["Rock Anthem", "Synthwave", "Bollywood Trap"] or percussion_kit == "trap808") else (32 if genre_name in ["Acoustic Folk", "Jazz Ballad", "Peaceful Ambient"] else 33)
            bass_track.append(Message('program_change', channel=2, program=prog, time=0))

            bass_events = []
            for b in bass:
                st_tick = int(b.start_time * ticks_per_beat)
                dur_tick = int(b.duration * ticks_per_beat)
                end_tick = st_tick + dur_tick
                vel = int(max(1, min(127, b.velocity * 127)))
                bass_events.append((st_tick, 'note_on', b.pitch, vel))
                bass_events.append((end_tick, 'note_off', b.pitch, 0))

            bass_events.sort(key=lambda e: (e[0], 0 if e[1] == 'note_off' else 1))
            last_tick = 0
            for evt in bass_events:
                delta = evt[0] - last_tick
                bass_track.append(Message(evt[1], channel=2, note=evt[2], velocity=evt[3], time=delta))
                last_tick = evt[0]
            bass_track.append(MetaMessage('end_of_track', time=ticks_per_beat))

        # Track 4: Percussion Track (Standard GM Channel 9 / 10)
        drum_track = MidiTrack()
        mid.tracks.append(drum_track)
        drum_track.append(MetaMessage('track_name', name="Drum Kit & Percussion", time=0))

        # Calculate song bars
        num_bars = max([c.bar for c in chords], default=16)
        if melody:
            max_melody_beat = max(n.start_time + n.duration for n in melody)
            num_bars = max(num_bars, int((max_melody_beat + 3.99) // 4))

        drum_events = []
        # General MIDI Drum notes:
        # 36 = Bass Drum / 808 Kick, 38 = Snare, 39 = Hand Clap, 42 = Closed Hi-Hat, 46 = Open Hi-Hat, 49 = Crash, 54 = Tambourine
        for bar_idx in range(num_bars):
            bar_start_beat = bar_idx * 4.0

            if percussion_kit == "trap808" or genre_name == "Bollywood Trap":
                # Authentic Trap Beat (The Humma Song / Urban Bounce):
                # 1. Booming 808 Sub Kicks (syncopated)
                trap_kicks = [0.0, 1.75, 2.5] if (bar_idx % 2 == 0) else [0.0, 2.25, 3.25]
                for kb in trap_kicks:
                    st = int((bar_start_beat + kb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 118))
                    drum_events.append((st + int(0.3 * ticks_per_beat), 'note_off', 36, 0))

                # 2. Snappy 808 Claps / Snares on beats 1.0 & 3.0 (Backbeat)
                for sb in [1.0, 3.0]:
                    st = int((bar_start_beat + sb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 39, 112)) # Hand Clap
                    drum_events.append((st, 'note_on', 38, 90))  # Layered Snare
                    drum_events.append((st + int(0.2 * ticks_per_beat), 'note_off', 39, 0))
                    drum_events.append((st + int(0.2 * ticks_per_beat), 'note_off', 38, 0))

                # 3. Rolling Trap Hi-Hats with 32nd-note Ratchet Rolls
                hat_beats = [0.0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25]
                for hb in hat_beats:
                    st = int((bar_start_beat + hb) * ticks_per_beat)
                    vel = 95 if hb in [0.0, 1.0, 2.0, 3.0] else 75
                    drum_events.append((st, 'note_on', 42, vel))
                    drum_events.append((st + int(0.15 * ticks_per_beat), 'note_off', 42, 0))

                # 32nd-note trap rolls on beat 3.5
                for rb in [3.5, 3.625, 3.75, 3.875]:
                    st = int((bar_start_beat + rb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 42, 88))
                    drum_events.append((st + int(0.08 * ticks_per_beat), 'note_off', 42, 0))

                # 4. Open Hi-Hat sizzle on offbeat 0.5 & 2.5
                for ob in [0.5, 2.5]:
                    st = int((bar_start_beat + ob) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 46, 80))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 46, 0))

            elif genre_name == "Rock Anthem":
                # Heavy driving rock beat
                # Kick on 1 and 3 (and syncopated 2.5 on alternate bars)
                kicks = [0.0, 2.0] if (bar_idx % 2 == 0) else [0.0, 1.5, 2.0]
                for kb in kicks:
                    st = int((bar_start_beat + kb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 115))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 36, 0))

                # Snare on 2 and 4
                for sb in [1.0, 3.0]:
                    st = int((bar_start_beat + sb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 38, 105))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 38, 0))

                # Closed Hi-Hat on every 8th note
                for hb in [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5]:
                    st = int((bar_start_beat + hb) * ticks_per_beat)
                    vel = 90 if hb in [0.0, 1.0, 2.0, 3.0] else 70
                    drum_events.append((st, 'note_on', 42, vel))
                    drum_events.append((st + int(0.2 * ticks_per_beat), 'note_off', 42, 0))

                # Crash on bar 1 and midpoint
                if bar_idx in [0, num_bars // 2]:
                    st = int(bar_start_beat * ticks_per_beat)
                    drum_events.append((st, 'note_on', 49, 100))
                    drum_events.append((st + int(ticks_per_beat), 'note_off', 49, 0))

            elif genre_name in ["Indian Lo-Fi", "Lo-fi Hip-Hop"]:
                # Chill hop swing groove
                # Kick: 0.0 and 2.25
                for kb in [0.0, 2.25]:
                    st = int((bar_start_beat + kb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 88))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 36, 0))

                # Snare / Rimshot on 1.0 and 3.0
                for sb in [1.0, 3.0]:
                    st = int((bar_start_beat + sb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 40, 85))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 40, 0))

                # Shaker / Hat on 8ths with lo-fi swing
                for hb in [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5]:
                    st = int((bar_start_beat + hb) * ticks_per_beat)
                    inst = 54 if (genre_name == "Indian Lo-Fi" and hb in [0.5, 2.5]) else 42
                    vel = 65 if hb in [0.0, 2.0] else 45
                    drum_events.append((st, 'note_on', inst, vel))
                    drum_events.append((st + int(0.2 * ticks_per_beat), 'note_off', inst, 0))

            elif genre_name == "Peaceful Ambient":
                # Subtle meditative pulse
                if bar_idx % 2 == 0:
                    st = int(bar_start_beat * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 50))
                    drum_events.append((st + int(0.5 * ticks_per_beat), 'note_off', 36, 0))
                # Gentle soft chime / triangle on beat 1 and 3
                for cb in [0.0, 2.0]:
                    st = int((bar_start_beat + cb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 54, 38))
                    drum_events.append((st + int(0.3 * ticks_per_beat), 'note_off', 54, 0))

            elif genre_name == "Synthwave":
                # Four on the floor
                for kb in [0.0, 1.0, 2.0, 3.0]:
                    st = int((bar_start_beat + kb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 100))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 36, 0))
                for sb in [1.0, 3.0]:
                    st = int((bar_start_beat + sb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 38, 95))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 38, 0))
                for hb in [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5]:
                    st = int((bar_start_beat + hb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 42, 75))
                    drum_events.append((st + int(0.15 * ticks_per_beat), 'note_off', 42, 0))

            else:
                # Standard tasteful pop/motown/folk/jazz groove
                for kb in [0.0, 2.0]:
                    st = int((bar_start_beat + kb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 36, 85))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 36, 0))
                for sb in [1.0, 3.0]:
                    st = int((bar_start_beat + sb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 38, 80))
                    drum_events.append((st + int(0.25 * ticks_per_beat), 'note_off', 38, 0))
                for hb in [0.0, 1.0, 2.0, 3.0]:
                    st = int((bar_start_beat + hb) * ticks_per_beat)
                    drum_events.append((st, 'note_on', 42, 60))
                    drum_events.append((st + int(0.2 * ticks_per_beat), 'note_off', 42, 0))

        drum_events.sort(key=lambda e: (e[0], 0 if e[1] == 'note_off' else 1))
        last_tick = 0
        for evt in drum_events:
            delta = evt[0] - last_tick
            drum_track.append(Message(evt[1], channel=9, note=evt[2], velocity=evt[3], time=delta))
            last_tick = evt[0]
        drum_track.append(MetaMessage('end_of_track', time=ticks_per_beat))

        mid.save(filepath)
        return filename
