import pytest
from backend.models.schemas import EmotionalMarker, NoteItem
from backend.generation.harmony.theory_engine import MusicTheoryEngine

def test_tension_curve_interpolation():
    engine = MusicTheoryEngine(key_root="C", scale_type="major")
    arc = [
        EmotionalMarker(id="m1", position=0.0, emotion="Hopeful", intensity=0.7),
        EmotionalMarker(id="m2", position=0.5, emotion="Tense", intensity=0.9),
        EmotionalMarker(id="m3", position=1.0, emotion="Triumphant", intensity=0.8),
    ]
    curve = engine.compute_continuous_tension_curve(total_bars=8, emotional_arc=arc)
    assert len(curve) == 32 # 8 bars * 4 beats

    # Start should be low-to-moderate tension (Hopeful ~ 0.2-0.3)
    assert curve[0].tension < 0.4
    # Midpoint (near beat 16) should peak around Tense (> 0.7)
    mid_point = curve[15]
    assert mid_point.tension >= 0.65
    # Final resolution should drop back down (< 0.4)
    assert curve[-1].tension < 0.4

def test_harmonization_with_melody_consonance():
    engine = MusicTheoryEngine(key_root="C", scale_type="major")
    # Melody: C4 (60), E4 (64), G4 (67) in bar 1; D4 (62), F4 (65), A4 (69) in bar 2
    melody = [
        NoteItem(pitch=60, duration=1.0, velocity=0.8, start_time=0.0),
        NoteItem(pitch=64, duration=1.0, velocity=0.8, start_time=1.0),
        NoteItem(pitch=67, duration=2.0, velocity=0.8, start_time=2.0),
        NoteItem(pitch=62, duration=1.0, velocity=0.8, start_time=4.0),
        NoteItem(pitch=65, duration=1.0, velocity=0.8, start_time=5.0),
        NoteItem(pitch=69, duration=2.0, velocity=0.8, start_time=6.0),
    ]
    arc = [
        EmotionalMarker(id="m1", position=0.0, emotion="Peaceful", intensity=0.6),
        EmotionalMarker(id="m2", position=1.0, emotion="Peaceful", intensity=0.6),
    ]
    chords, curve = engine.harmonize_melody(melody, total_bars=4, emotional_arc=arc)
    assert len(chords) == 4

    # Bar 1 chord should harmonize C, E, G (should be C or Cmaj7)
    bar1_chord = chords[0]
    c_pitch_classes = [p % 12 for p in bar1_chord.midi_pitches]
    assert 0 in c_pitch_classes # Root C is present

    # Final bar must resolve to tonic
    assert chords[-1].root == "C"

def test_indian_raga_bhairav():
    engine = MusicTheoryEngine(key_root="C", scale_type="bhairav")
    assert 1 in engine.scale_pitches # Komal Re (C# / Db)
    assert 4 in engine.scale_pitches # Shuddha Ga (E)
    assert 8 in engine.scale_pitches # Komal Dha (G# / Ab)
    assert 11 in engine.scale_pitches # Shuddha Ni (B)

    arc = [
        EmotionalMarker(id="m1", position=0.0, emotion="Mystical", intensity=0.8),
        EmotionalMarker(id="m2", position=1.0, emotion="Peaceful", intensity=0.5),
    ]
    chords, curve = engine.harmonize_melody([], total_bars=8, emotional_arc=arc)
    assert len(chords) == 8
    # Should resolve on Sa (C)
    assert chords[-1].root == "C"

def test_indian_lofi_and_rock_generation():
    from backend.generation.melody.markov_chain import MarkovMelodyGenerator
    generator = MarkovMelodyGenerator()

    # 1. Test Indian Lo-Fi melody generation
    indian_lofi_notes = generator.generate_melody(
        genre="Indian Lo-Fi",
        key_root="D",
        key_scale="kafi",
        total_bars=8
    )
    assert len(indian_lofi_notes) > 5
    assert all(57 <= n.pitch <= 76 for n in indian_lofi_notes)

    # 2. Test Rock Anthem melody generation
    rock_notes = generator.generate_melody(
        genre="Rock Anthem",
        key_root="E",
        key_scale="minor",
        total_bars=8
    )
    assert len(rock_notes) > 5
    assert all(55 <= n.pitch <= 76 for n in rock_notes)

    # 3. Test Peaceful Ambient melody generation
    peace_notes = generator.generate_melody(
        genre="Peaceful Ambient",
        key_root="C",
        key_scale="major",
        total_bars=8
    )
    assert len(peace_notes) > 3

    # 4. Test Indian Raga Fusion melody generation
    raga_notes = generator.generate_melody(
        genre="Indian Raga Fusion",
        key_root="C",
        key_scale="bhairav",
        total_bars=8
    )
    assert len(raga_notes) > 5
    assert all(58 <= n.pitch <= 77 for n in raga_notes)

def test_midi_export_with_bass_and_percussion():
    import mido
    import os
    from backend.midi.midi_exporter import MidiExporter, MIDI_EXPORT_DIR

    melody = [NoteItem(pitch=60, duration=1.0, velocity=0.8, start_time=0.0)]
    engine = MusicTheoryEngine(key_root="C", scale_type="minor")
    chords, _ = engine.harmonize_melody(melody, total_bars=4, emotional_arc=[])
    bass = engine.generate_bassline(chords, genre="Rock Anthem", variation_index=2)

    assert len(bass) > 0
    assert all(30 <= b.pitch <= 50 for b in bass)

    filename = MidiExporter.create_midi_file(
        melody=melody,
        chords=chords,
        bass=bass,
        tempo_bpm=124,
        genre_name="Rock Anthem",
        variation_id="test_bass_drums"
    )
    filepath = os.path.join(MIDI_EXPORT_DIR, filename)
    assert os.path.exists(filepath)

    mid = mido.MidiFile(filepath)
    # Mid should have Track 0 (Meta), Track 1 (Melody), Track 2 (Chords), Track 3 (Bass), Track 4 (Drums)
    assert len(mid.tracks) == 5
    bass_track = mid.tracks[3]
    assert any(m.type == 'note_on' and m.channel == 2 for m in bass_track)
    drum_track = mid.tracks[4]
    # Verify percussion events exist on channel 9 (GM drum channel)
    drum_msgs = [m for m in drum_track if m.type in ['note_on', 'note_off']]
    assert len(drum_msgs) > 0
    assert any(m.channel == 9 for m in drum_msgs)

def test_wav_export_synthesis():
    import os
    import pretty_midi
    import scipy.io.wavfile
    import numpy as np
    from backend.midi.midi_exporter import MIDI_EXPORT_DIR

    midi_path = os.path.join(MIDI_EXPORT_DIR, "surli_test_bass_drums.mid")
    assert os.path.exists(midi_path)

    pm = pretty_midi.PrettyMIDI(midi_path)
    audio = pm.synthesize(fs=44100)
    assert len(audio) > 0

    wav_path = os.path.join(MIDI_EXPORT_DIR, "surli_test_bass_drums.wav")
    audio_int16 = (np.clip(audio, -1.0, 1.0) * 32767).astype(np.int16)
    scipy.io.wavfile.write(wav_path, 44100, audio_int16)

    assert os.path.exists(wav_path)
    assert os.path.getsize(wav_path) > 1000

def test_stem_export_isolation():
    import os
    import pretty_midi
    import scipy.io.wavfile
    import numpy as np
    from backend.midi.midi_exporter import MIDI_EXPORT_DIR

    midi_path = os.path.join(MIDI_EXPORT_DIR, "surli_test_bass_drums.mid")
    assert os.path.exists(midi_path)

    pm = pretty_midi.PrettyMIDI(midi_path)
    for stem in ["melody", "chords", "bass", "drums"]:
        stem_pm = pretty_midi.PrettyMIDI(initial_tempo=124.0)
        for inst in pm.instruments:
            name = (inst.name or "").lower()
            if stem == "melody" and ("melody" in name or (not inst.is_drum and inst.program == 0)):
                stem_pm.instruments.append(inst)
            elif stem == "chords" and ("harm" in name or (not inst.is_drum and inst.program in [4, 89])):
                stem_pm.instruments.append(inst)
            elif stem == "bass" and ("bass" in name or (not inst.is_drum and inst.program in [32, 33, 38])):
                stem_pm.instruments.append(inst)
            elif stem == "drums" and (inst.is_drum or "drum" in name):
                stem_pm.instruments.append(inst)

        from backend.api.routes import synthesize_midi_to_wav
        stem_wav_path = os.path.join(MIDI_EXPORT_DIR, f"surli_test_stem_{stem}.wav")
        synthesize_midi_to_wav(stem_pm, stem_wav_path)
        assert os.path.exists(stem_wav_path)
        assert os.path.getsize(stem_wav_path) > 1000


if __name__ == "__main__":
    # Script execution to print outputs for test emotional arcs
    print("=== TEST RUN: MusicTheoryEngine Output Demos ===")
    test_cases = [
        ("Hopeful -> Tense -> Triumphant (Epic Film Arc)", [
            EmotionalMarker(id="1", position=0.0, emotion="Hopeful", intensity=0.7),
            EmotionalMarker(id="2", position=0.5, emotion="Tense", intensity=0.9),
            EmotionalMarker(id="3", position=1.0, emotion="Triumphant", intensity=0.8),
        ], "major"),
        ("Melancholic -> Doubtful -> Peaceful (Lo-fi / Jazz Arc)", [
            EmotionalMarker(id="1", position=0.0, emotion="Melancholic", intensity=0.75),
            EmotionalMarker(id="2", position=0.6, emotion="Doubtful", intensity=0.8),
            EmotionalMarker(id="3", position=1.0, emotion="Peaceful", intensity=0.6),
        ], "minor"),
        ("Mystical -> Tense -> Peaceful (Indian Bhairav Raga Arc)", [
            EmotionalMarker(id="1", position=0.0, emotion="Mystical", intensity=0.85),
            EmotionalMarker(id="2", position=0.7, emotion="Tense", intensity=0.9),
            EmotionalMarker(id="3", position=1.0, emotion="Peaceful", intensity=0.5),
        ], "bhairav"),
    ]

    for title, arc, scale in test_cases:
        print(f"\n--- Scenario: {title} (Key: C {scale}, 8 Bars) ---")
        eng = MusicTheoryEngine(key_root="C", scale_type=scale)
        melody = [
            NoteItem(pitch=60, duration=2.0, velocity=0.8, start_time=0.0),
            NoteItem(pitch=64, duration=2.0, velocity=0.8, start_time=2.0),
            NoteItem(pitch=67, duration=2.0, velocity=0.8, start_time=4.0),
            NoteItem(pitch=71, duration=2.0, velocity=0.8, start_time=6.0),
        ]
        chords, curve = eng.harmonize_melody(melody, total_bars=8, emotional_arc=arc)
        print("Generated Chord Progression:")
        for c in chords:
            print(f"  Bar {c.bar}: {c.name:<8} [Tension: {c.tension:.2f}] Voicing: {c.midi_pitches}")
        tensions_str = " -> ".join([f"B{c.bar}:{c.tension:.2f}" for c in chords])
        print(f"Tension Progression: {tensions_str}")
