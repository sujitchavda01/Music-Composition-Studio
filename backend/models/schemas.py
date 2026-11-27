from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Dict

GenreType = Literal[
    "60s Motown",
    "Lo-fi Hip-Hop",
    "Epic Film Score",
    "Jazz Ballad",
    "Synthwave",
    "Acoustic Folk",
    "Indian Raga Fusion",
    "Indian Lo-Fi",
    "Rock Anthem",
    "Peaceful Ambient"
]

class NoteItem(BaseModel):
    pitch: int = Field(..., description="MIDI pitch number (21-108)")
    duration: float = Field(..., description="Duration in beats (e.g. 1.0 = quarter note)")
    velocity: float = Field(default=0.8, ge=0.0, le=1.0, description="Velocity scaled 0.0-1.0")
    start_time: float = Field(..., ge=0.0, description="Start offset in beats from beginning")

class EmotionalMarker(BaseModel):
    id: str
    position: float = Field(..., ge=0.0, le=1.0, description="Normalized song position 0.0 to 1.0")
    emotion: str = Field(..., description="Emotion name: Hopeful, Doubtful, Triumphant, Melancholic, Tense, Peaceful, Mystical, Energetic")
    intensity: float = Field(default=0.7, ge=0.0, le=1.0, description="Tension intensity 0.0-1.0")

class GenerationRequest(BaseModel):
    input_mode: Literal["hum", "piano_roll", "pure"]
    genre: GenreType
    tempo_bpm: int = Field(default=100, ge=40, le=240)
    key_root: str = Field(default="C")
    key_scale: str = Field(default="major")
    total_bars: int = Field(default=16, ge=8, le=32)
    emotional_arc: List[EmotionalMarker] = Field(default_factory=list)
    seed_notes: List[NoteItem] = Field(default_factory=list)

class TensionPoint(BaseModel):
    bar: int
    beat: float
    tension: float
    emotion_label: Optional[str] = None

class ChordItem(BaseModel):
    name: str
    root: str
    chord_type: str
    bar: int
    beat: float
    duration: float
    midi_pitches: List[int]
    tension: float

class GeneratedVariation(BaseModel):
    id: str
    title: str
    genre: GenreType
    tempo_bpm: int
    key: str
    melody: List[NoteItem]
    chords: List[ChordItem]
    bass: List[NoteItem] = Field(default_factory=list)
    instrument_profile: Dict[str, str] = Field(default_factory=dict)
    variation_type: str = "foundation"
    percussion_kit: str = "tabla"
    tension_curve: List[TensionPoint]
    midi_url: str
    bars: int

class GenerationResponse(BaseModel):
    success: bool
    variations: List[GeneratedVariation]
    message: Optional[str] = None

class PitchExtractionResult(BaseModel):
    success: bool
    detected_notes: List[NoteItem]
    sample_rate: int
    duration_seconds: float
    message: Optional[str] = None
