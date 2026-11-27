"""
Surli - FastAPI Route Handlers
"""

import os
import uuid
from typing import List, Dict
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse

from backend.models.schemas import (
    GenerationRequest, GenerationResponse, GeneratedVariation,
    PitchExtractionResult, NoteItem, GenreType
)
from backend.audio_processing.pitch_detector import HumPitchExtractor
from backend.generation.melody.markov_chain import MarkovMelodyGenerator
from backend.generation.harmony.theory_engine import MusicTheoryEngine
from backend.midi.midi_exporter import MidiExporter, MIDI_EXPORT_DIR

router = APIRouter()

pitch_extractor = HumPitchExtractor()
markov_generator = MarkovMelodyGenerator()

GENRE_METADATA = [
    {
        "id": "60s Motown",
        "name": "60s Motown",
        "bpm": 118,
        "scale": "major",
        "vibe": "Soulful & Uplifting",
        "instrument": "Vintage Rhodes & Brass",
        "color": "from-amber-500 to-orange-600",
        "description": "Bouncy pentatonic phrasing, energetic syncopation, soulful gospel-inspired cadences."
    },
    {
        "id": "Lo-fi Hip-Hop",
        "name": "Lo-fi Hip-Hop",
        "bpm": 82,
        "scale": "dorian",
        "vibe": "Chill & Nostalgic",
        "instrument": "Tape-Warmed Electric Piano",
        "color": "from-purple-500 to-indigo-600",
        "description": "Lush 7th and 9th chords, laid-back swing timing, bittersweet minor melodies."
    },
    {
        "id": "Epic Film Score",
        "name": "Epic Film Score",
        "bpm": 76,
        "scale": "lydian",
        "vibe": "Cinematic & Grand",
        "instrument": "Symphonic Strings & Brass",
        "color": "from-blue-600 to-cyan-500",
        "description": "Sweeping melodic leaps, soaring sustained lines, dynamic harmonic tension arcs."
    },
    {
        "id": "Jazz Ballad",
        "name": "Jazz Ballad",
        "bpm": 70,
        "scale": "dorian",
        "vibe": "Intimate & Sophisticated",
        "instrument": "Warm Upright & Soft Piano",
        "color": "from-rose-500 to-pink-600",
        "description": "Rich extended harmonies, chromatic approach tones, delicate expressive rubato."
    },
    {
        "id": "Synthwave",
        "name": "Synthwave",
        "bpm": 115,
        "scale": "minor",
        "vibe": "Retro & Driving",
        "instrument": "Analog Saw Poly-Synth",
        "color": "from-fuchsia-600 to-violet-600",
        "description": "Pulsing arpeggiated patterns, 80s neon nostalgia, punchy harmonic progressions."
    },
    {
        "id": "Acoustic Folk",
        "name": "Acoustic Folk",
        "bpm": 92,
        "scale": "major",
        "vibe": "Earthy & Melodic",
        "instrument": "Acoustic Plucks & Harmonics",
        "color": "from-emerald-500 to-teal-600",
        "description": "Stepwise pastoral scalar melodies, gentle open cadences, organic acoustic warmth."
    },
    {
        "id": "Indian Raga Fusion",
        "name": "Indian Raga Fusion",
        "bpm": 90,
        "scale": "bhairav",
        "vibe": "Mystical & Meditative",
        "instrument": "Sitar & Flute Synthesizer",
        "color": "from-yellow-500 to-red-600",
        "description": "Rich Raga Bhairav / Yaman micro-intervals, characteristic ornamental phrasing, modal drone harmony."
    },
    {
        "id": "Indian Lo-Fi",
        "name": "Indian Lo-Fi",
        "bpm": 78,
        "scale": "kafi",
        "vibe": "Chai & Rain Lo-Fi Chill",
        "instrument": "Warm Sitar & Mellow Rhodes",
        "color": "from-amber-600 to-rose-700",
        "description": "Bollywood & classical raga soul, Komal Ga micro-ornaments, relaxing swung boom-bap beats."
    },
    {
        "id": "Rock Anthem",
        "name": "Rock Anthem",
        "bpm": 124,
        "scale": "minor",
        "vibe": "High Energy & Powerful",
        "instrument": "Crunch Guitar Lead & Bass",
        "color": "from-red-600 to-orange-500",
        "description": "Punchy pentatonic riffs, driving 4/4 drums, power chord progressions, anthemic hook resolutions."
    },
    {
        "id": "Peaceful Ambient",
        "name": "Peaceful Ambient",
        "bpm": 64,
        "scale": "major",
        "vibe": "Zen Meditation & Calm",
        "instrument": "Soft Atmospheric Bell & Pad",
        "color": "from-teal-500 to-sky-600",
        "description": "Tranquil open chords, gentle meditative pulse, lush consonant suspensions, peaceful serene resolutions."
    }
]

@router.get("/genres")
async def get_genres():
    return {"genres": GENRE_METADATA}

@router.post("/record-to-melody", response_model=PitchExtractionResult)
async def record_to_melody(
    audio_file: UploadFile = File(...),
    tempo_bpm: int = Form(100)
):
    """
    Accepts recorded voice audio (WAV, WebM, etc.), extracts pitch contour,
    and returns quantized musical notes.
    """
    try:
        content = await audio_file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Empty audio recording submitted.")

        result = pitch_extractor.extract_notes_from_audio(content, tempo_bpm=tempo_bpm)
        return result
    except HTTPException:
        raise
    except Exception as e:
        return PitchExtractionResult(
            success=False,
            detected_notes=[],
            sample_rate=0,
            duration_seconds=0.0,
            message=f"Audio processing error: {str(e)}. Please check microphone recording."
        )

@router.post("/generate", response_model=GenerationResponse)
async def generate_compositions(request: GenerationRequest):
    """
    Core AI Generation pipeline:
    Generates 3 distinct variations of complete melody + chord progressions + tension curve.
    """
    try:
        # Determine scale type from genre default if not overridden
        scale_type = request.key_scale
        matched_genre = next((g for g in GENRE_METADATA if g["name"] == request.genre), None)
        if matched_genre and scale_type == "major" and matched_genre["scale"] != "major":
            scale_type = matched_genre["scale"]

        # Genre-specific authentic instrument profiles (Flute, Guitar, Piano, Harmonium, Tabla, Bass, Strings, Violin)
        is_indian = request.genre in ["Indian Lo-Fi", "Indian Raga Fusion"]
        is_rock = request.genre == "Rock Anthem"
        is_ambient = request.genre == "Peaceful Ambient"
        is_folk = request.genre == "Acoustic Folk"

        if is_indian:
            profiles = [
                {
                    "melody": "Pure Sitar / Sarod Pluck",
                    "chords": "Harmonium Bellows Drone",
                    "bass": "Warm Upright Bass",
                    "drums": "Classical Tabla (Dayan & Bayan)"
                },
                {
                    "melody": "Bansuri Bamboo Flute",
                    "chords": "Lush Shimmer Keys",
                    "bass": "Groovy Syncopated Bass",
                    "drums": "Folk Dholak & Swung Groove"
                },
                {
                    "melody": "Catchy Brass / Sitar Hook",
                    "chords": "Urban Keys & Stabs",
                    "bass": "Booming 808 Sub-Bass",
                    "drums": "Urban 808 Trap Beat & Rolling Hats"
                }
            ]
            variation_configs = [
                {
                    "type": "foundation",
                    "title": "Variation A: Classical Melodic Foundation",
                    "desc": "Traditional sitar & harmonium with authentic classical tabla groove",
                    "instrument_profile": profiles[0],
                    "percussion_kit": "tabla"
                },
                {
                    "type": "expressive",
                    "title": "Variation B: Expressive Folk Acoustic",
                    "desc": "Lyrical bansuri flute and shimmer keys with resonant folk dholak rhythm",
                    "instrument_profile": profiles[1],
                    "percussion_kit": "dholak"
                },
                {
                    "type": "modern_trap",
                    "title": "Variation C: Modern Urban 808 Beat",
                    "desc": "Punchy hook with booming 808 sub-bass, snappy claps & rolling trap hats (The Humma Song style)",
                    "instrument_profile": profiles[2],
                    "percussion_kit": "trap808"
                }
            ]
        elif is_rock:
            profiles = [
                {
                    "melody": "Clean Electric Guitar Solo",
                    "chords": "Rock Rhythm Guitar",
                    "bass": "Solid Precision Bass Guitar",
                    "drums": "Punchy Studio Rock Kit"
                },
                {
                    "melody": "Overdriven Guitar Hook",
                    "chords": "Power Chord Chorus",
                    "bass": "Driving 8th Bass Guitar",
                    "drums": "Tight Anthemic Rock Beat"
                },
                {
                    "melody": "Soaring Rock Anthem Lead",
                    "chords": "Full Stack Guitar & Pad",
                    "bass": "Heavy Distorted Bass Guitar",
                    "drums": "Heavy Rock Drums & Open Crashes"
                }
            ]
            variation_configs = [
                {
                    "type": "foundation",
                    "title": "Variation A: Classic Rock Foundation",
                    "desc": "Clean electric guitar solo with driving studio drums",
                    "instrument_profile": profiles[0],
                    "percussion_kit": "studio"
                },
                {
                    "type": "expressive",
                    "title": "Variation B: Overdriven Rock Hook",
                    "desc": "Crunch rhythm guitars and tight syncopated rock kick & snare",
                    "instrument_profile": profiles[1],
                    "percussion_kit": "studio"
                },
                {
                    "type": "anthem",
                    "title": "Variation C: Heavy Rock Anthem",
                    "desc": "Soaring lead guitar with thunderous bass and crash accents",
                    "instrument_profile": profiles[2],
                    "percussion_kit": "studio"
                }
            ]
        elif is_ambient:
            profiles = [
                {
                    "melody": "Bansuri Flute / Felt Piano",
                    "chords": "Serene Ambient Pad",
                    "bass": "Gentle Warm Sub-Bass",
                    "drums": "Meditative Pulse & Chimes"
                },
                {
                    "melody": "Gentle Acoustic Guitar",
                    "chords": "Lush Shimmering Strings",
                    "bass": "Deep Sub Drone",
                    "drums": "Soft Atmospheric Percussion"
                },
                {
                    "melody": "Expressive Solo Violin",
                    "chords": "Symphonic String Ensemble",
                    "bass": "Resonant Low Pedals",
                    "drums": "Subtle Downbeat Chime"
                }
            ]
            variation_configs = [
                {
                    "type": "foundation",
                    "title": "Variation A: Serene Bamboo Flute",
                    "desc": "Breathy bansuri flute and felt piano with gentle meditative pulse",
                    "instrument_profile": profiles[0],
                    "percussion_kit": "ambient"
                },
                {
                    "type": "expressive",
                    "title": "Variation B: Peaceful Acoustic Plucks",
                    "desc": "Gentle acoustic guitar and warm tanpura drone",
                    "instrument_profile": profiles[1],
                    "percussion_kit": "ambient"
                },
                {
                    "type": "meditation",
                    "title": "Variation C: Sacred Temple Meditation",
                    "desc": "Lush strings and temple bell downbeat accents",
                    "instrument_profile": profiles[2],
                    "percussion_kit": "ambient"
                }
            ]
        elif is_folk:
            profiles = [
                {
                    "melody": "Acoustic Fingerstyle Guitar",
                    "chords": "Warm Acoustic Strums",
                    "bass": "Upright Acoustic Bass",
                    "drums": "Organic Hand Percussion"
                },
                {
                    "melody": "Folk Violin / Fiddle",
                    "chords": "Fingerpicked Guitar Chords",
                    "bass": "Melodic Root-Fifth Bass",
                    "drums": "Tambourine & Shakers"
                },
                {
                    "melody": "Soaring Flute & Guitar Duet",
                    "chords": "Full Acoustic Ensemble",
                    "bass": "Warm Low-End Acoustic",
                    "drums": "Driving Folk Stomp & Snare"
                }
            ]
            variation_configs = [
                {
                    "type": "foundation",
                    "title": "Variation A: Folk Acoustic Foundation",
                    "desc": "Fingerstyle guitar and upright bass",
                    "instrument_profile": profiles[0],
                    "percussion_kit": "studio"
                },
                {
                    "type": "expressive",
                    "title": "Variation B: Expressive Fiddle & Shakers",
                    "desc": "Lively folk violin with acoustic strums",
                    "instrument_profile": profiles[1],
                    "percussion_kit": "studio"
                },
                {
                    "type": "energetic",
                    "title": "Variation C: Full Folk Ensemble",
                    "desc": "Flute & guitar duet with driving acoustic rhythm",
                    "instrument_profile": profiles[2],
                    "percussion_kit": "studio"
                }
            ]
        else:
            profiles = [
                {
                    "melody": "Acoustic Grand Piano",
                    "chords": "Warm Electric Piano / Rhodes",
                    "bass": "Fingered Bass Guitar",
                    "drums": "Organic Studio Kit"
                },
                {
                    "melody": "Expressive Solo Lead / Flute",
                    "chords": "Lush Chorus Shimmer Keys",
                    "bass": "Groovy Electric Bass Guitar",
                    "drums": "Tight Modern Boom-Bap Kit"
                },
                {
                    "melody": "Bowed Strings / Brass Lead",
                    "chords": "Symphonic String Ensemble",
                    "bass": "Deep 808 Sub-Bass",
                    "drums": "Heavy Anthemic Drums & Crashes"
                }
            ]
            variation_configs = [
                {
                    "type": "foundation",
                    "title": "Variation A: Classic Foundation",
                    "desc": "Direct thematic continuation with warm acoustic lead and solid bassline",
                    "instrument_profile": profiles[0],
                    "percussion_kit": "studio"
                },
                {
                    "type": "expressive",
                    "title": "Variation B: Expressive Groove",
                    "desc": "Syncopated phrasing with upper extensions and shimmering keys",
                    "instrument_profile": profiles[1],
                    "percussion_kit": "studio"
                },
                {
                    "type": "modern_trap" if request.genre in ["Lo-fi Hip-Hop", "Synthwave"] else "cinematic",
                    "title": "Variation C: Modern Dynamic Beat" if request.genre in ["Lo-fi Hip-Hop", "Synthwave"] else "Variation C: Cinematic Climax",
                    "desc": "Bold progression with soaring lead and punchy modern beat",
                    "instrument_profile": profiles[2],
                    "percussion_kit": "trap808" if request.genre in ["Lo-fi Hip-Hop", "Synthwave"] else "studio"
                }
            ]

        variations = []
        for v_idx in range(3):
            v_id = str(uuid.uuid4())[:8]
            cfg = variation_configs[v_idx]

            # 1. Markov Chain Melody generation
            melody = markov_generator.generate_melody(
                genre=request.genre,
                key_root=request.key_root,
                key_scale=scale_type,
                total_bars=request.total_bars,
                seed_notes=request.seed_notes if request.input_mode != "pure" else None,
                variation_index=v_idx
            )

            # 2. Music Theory Harmony & Tension Engine
            theory_engine = MusicTheoryEngine(key_root=request.key_root, scale_type=scale_type)
            chords, tension_curve = theory_engine.harmonize_melody(
                melody=melody,
                total_bars=request.total_bars,
                emotional_arc=request.emotional_arc,
                variation_index=v_idx
            )

            # 3. Precision Bassline Generation
            bass = theory_engine.generate_bassline(
                chords=chords,
                genre=request.genre,
                variation_index=v_idx
            )

            # 4. Export Multi-track MIDI file (Melody, Chords, Bass, Drums)
            percussion_kit = cfg.get("percussion_kit", "studio")
            midi_filename = MidiExporter.create_midi_file(
                melody=melody,
                chords=chords,
                bass=bass,
                tempo_bpm=request.tempo_bpm,
                genre_name=request.genre,
                variation_id=v_id,
                percussion_kit=percussion_kit
            )

            variations.append(GeneratedVariation(
                id=v_id,
                title=cfg["title"],
                genre=request.genre,
                tempo_bpm=request.tempo_bpm,
                key=f"{request.key_root} {scale_type.capitalize()}",
                melody=melody,
                chords=chords,
                bass=bass,
                instrument_profile=cfg["instrument_profile"],
                variation_type=cfg["type"],
                percussion_kit=percussion_kit,
                tension_curve=tension_curve,
                midi_url=f"/api/export/{v_id}",
                bars=request.total_bars
            ))

        return GenerationResponse(
            success=True,
            variations=variations,
            message="Successfully composed 3 unique variations!"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

@router.post("/update-midi")
async def update_midi(variation: GeneratedVariation):
    """
    Updates the exported multi-track MIDI file on disk with newly transposed notes or adjusted BPM,
    and invalidates old cached audio renders.
    """
    try:
        MidiExporter.create_midi_file(
            melody=variation.melody,
            chords=variation.chords,
            bass=variation.bass,
            tempo_bpm=variation.tempo_bpm,
            genre_name=variation.genre,
            variation_id=variation.id,
            percussion_kit=variation.percussion_kit
        )
        # Invalidate cached WAVs so next audio export reflects the updated key and bpm
        wav_path = os.path.join(MIDI_EXPORT_DIR, f"surli_{variation.id}.wav")
        if os.path.exists(wav_path):
            try:
                os.remove(wav_path)
            except Exception:
                pass
        for s in ["melody", "chords", "bass", "drums"]:
            stem_path = os.path.join(MIDI_EXPORT_DIR, f"surli_{variation.id}_stem_{s}.wav")
            if os.path.exists(stem_path):
                try:
                    os.remove(stem_path)
                except Exception:
                    pass

        return {"success": True, "midi_url": f"/api/export/{variation.id}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update MIDI: {str(e)}")

@router.get("/export/{variation_id}")
async def export_midi(variation_id: str):
    """
    Downloads the multi-track MIDI file for the specified variation ID.
    """
    filename = f"surli_{variation_id}.mid"
    filepath = os.path.join(MIDI_EXPORT_DIR, filename)

    if not os.path.exists(filepath):
        # Check legacy prefix
        legacy_path = os.path.join(MIDI_EXPORT_DIR, f"melodyforge_{variation_id}.mid")
        if os.path.exists(legacy_path):
            filepath = legacy_path
            filename = f"surli_{variation_id}.mid"
        else:
            raise HTTPException(status_code=404, detail="MIDI file not found or expired.")

    return FileResponse(
        path=filepath,
        filename=filename,
        media_type="audio/midi"
    )

def synthesize_midi_to_wav(pm, output_filepath: str):
    """
    Synthesizes a PrettyMIDI object into a studio-grade 16-bit 44.1kHz WAV file
    with NaN protection, drum channel synthesis, headroom normalization,
    and anti-click boundary fades.
    """
    import scipy.io.wavfile
    import numpy as np

    # Ensure drum tracks are synthesized rather than skipped
    for inst in pm.instruments:
        if inst.is_drum:
            inst.is_drum = False
            inst.program = 118  # GM Synth Drum

    audio = pm.synthesize(fs=44100)
    audio = np.nan_to_num(audio, nan=0.0)

    max_val = float(np.max(np.abs(audio))) if len(audio) > 0 else 0.0
    if max_val > 0.0001:
        # Scale to -1.0 dBFS (0.89) to eliminate digital clipping and inter-sample peaks
        audio = (audio / max_val) * 0.89
    else:
        # Fallback to 2.0 seconds of digital silence if empty
        audio = np.zeros(int(44100 * 2.0), dtype=np.float32)

    # 5ms fade-in and 50ms fade-out to prevent boundary clicks/pops
    fade_in = min(int(44100 * 0.005), len(audio))
    if fade_in > 0:
        audio[:fade_in] *= np.linspace(0.0, 1.0, fade_in)
    fade_out = min(int(44100 * 0.05), len(audio))
    if fade_out > 0:
        audio[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)

    audio_int16 = (np.clip(audio, -1.0, 1.0) * 32767).astype(np.int16)
    scipy.io.wavfile.write(output_filepath, 44100, audio_int16)


@router.get("/export-wav/{variation_id}")
async def export_wav(variation_id: str):
    """
    Synthesizes and streams a 16-bit 44.1kHz PCM lossless WAV audio file for the variation.
    """
    midi_filename = f"surli_{variation_id}.mid"
    midi_filepath = os.path.join(MIDI_EXPORT_DIR, midi_filename)
    wav_filename = f"surli_{variation_id}.wav"
    wav_filepath = os.path.join(MIDI_EXPORT_DIR, wav_filename)

    # Return cached WAV if already synthesized
    if os.path.exists(wav_filepath) and os.path.getsize(wav_filepath) > 1000:
        return FileResponse(
            path=wav_filepath,
            filename=wav_filename,
            media_type="audio/wav"
        )

    # Resolve MIDI filepath
    if not os.path.exists(midi_filepath):
        legacy_midi = os.path.join(MIDI_EXPORT_DIR, f"melodyforge_{variation_id}.mid")
        if os.path.exists(legacy_midi):
            midi_filepath = legacy_midi
        else:
            raise HTTPException(status_code=404, detail="Audio/MIDI source not found.")

    try:
        import pretty_midi
        pm = pretty_midi.PrettyMIDI(midi_filepath)
        synthesize_midi_to_wav(pm, wav_filepath)

        return FileResponse(
            path=wav_filepath,
            filename=wav_filename,
            media_type="audio/wav"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to synthesize WAV: {str(e)}")

@router.get("/export-stem/{variation_id}/{stem_name}")
async def export_stem(variation_id: str, stem_name: str):
    """
    Synthesizes and streams an isolated track stem (melody, chords, bass, or drums)
    as a 16-bit 44.1kHz PCM lossless WAV audio file.
    """
    stem_clean = stem_name.lower().strip()
    if stem_clean not in ["melody", "chords", "bass", "drums", "percussion"]:
        raise HTTPException(status_code=400, detail="Invalid stem name. Must be melody, chords, bass, or drums.")

    if stem_clean == "percussion":
        stem_clean = "drums"

    midi_filename = f"surli_{variation_id}.mid"
    midi_filepath = os.path.join(MIDI_EXPORT_DIR, midi_filename)
    stem_wav_filename = f"surli_{variation_id}_stem_{stem_clean}.wav"
    stem_wav_filepath = os.path.join(MIDI_EXPORT_DIR, stem_wav_filename)

    # Return cached stem WAV if already synthesized
    if os.path.exists(stem_wav_filepath) and os.path.getsize(stem_wav_filepath) > 1000:
        return FileResponse(
            path=stem_wav_filepath,
            filename=stem_wav_filename,
            media_type="audio/wav"
        )

    # Resolve MIDI filepath
    if not os.path.exists(midi_filepath):
        legacy_midi = os.path.join(MIDI_EXPORT_DIR, f"melodyforge_{variation_id}.mid")
        if os.path.exists(legacy_midi):
            midi_filepath = legacy_midi
        else:
            raise HTTPException(status_code=404, detail="Audio/MIDI source not found.")

    try:
        import pretty_midi

        pm = pretty_midi.PrettyMIDI(midi_filepath)

        # Create an isolated stem PrettyMIDI instance
        tempo_changes = pm.get_tempo_changes()
        init_bpm = float(tempo_changes[1][0]) if len(tempo_changes[1]) > 0 else 120.0
        stem_pm = pretty_midi.PrettyMIDI(initial_tempo=init_bpm)

        for inst in pm.instruments:
            inst_name = (inst.name or "").lower()
            is_match = False
            if stem_clean == "melody" and ("melody" in inst_name or (not inst.is_drum and inst.program == 0)):
                is_match = True
            elif stem_clean == "chords" and ("harm" in inst_name or "chord" in inst_name or (not inst.is_drum and inst.program in [4, 89])):
                is_match = True
            elif stem_clean == "bass" and ("bass" in inst_name or (not inst.is_drum and inst.program in [32, 33, 38])):
                is_match = True
            elif stem_clean == "drums" and (inst.is_drum or "drum" in inst_name or "perc" in inst_name):
                is_match = True

            if is_match:
                stem_pm.instruments.append(inst)

        # If no explicit instrument matched, fallback by track index
        if len(stem_pm.instruments) == 0 and len(pm.instruments) > 0:
            order_map = {"melody": 0, "chords": 1, "bass": 2, "drums": 3}
            target_idx = order_map.get(stem_clean, 0)
            if target_idx < len(pm.instruments):
                stem_pm.instruments.append(pm.instruments[target_idx])
            else:
                stem_pm.instruments.append(pm.instruments[0])

        synthesize_midi_to_wav(stem_pm, stem_wav_filepath)

        return FileResponse(
            path=stem_wav_filepath,
            filename=stem_wav_filename,
            media_type="audio/wav"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to synthesize stem WAV: {str(e)}")


