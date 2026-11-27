import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Square, Repeat, Trash2 } from 'lucide-react';
import * as Tone from 'tone';
import type { NoteItem } from '../../types/music';

interface PianoRollProps {
  notes: NoteItem[];
  onChangeNotes: (notes: NoteItem[]) => void;
  bpm: number;
}

const PIANO_KEYS = [
  { pitch: 72, name: 'C5', isBlack: false },
  { pitch: 71, name: 'B4', isBlack: false },
  { pitch: 70, name: 'A#4', isBlack: true },
  { pitch: 69, name: 'A4', isBlack: false },
  { pitch: 68, name: 'G#4', isBlack: true },
  { pitch: 67, name: 'G4', isBlack: false },
  { pitch: 66, name: 'F#4', isBlack: true },
  { pitch: 65, name: 'F4', isBlack: false },
  { pitch: 64, name: 'E4', isBlack: false },
  { pitch: 63, name: 'D#4', isBlack: true },
  { pitch: 62, name: 'D4', isBlack: false },
  { pitch: 61, name: 'C#4', isBlack: true },
  { pitch: 60, name: 'C4', isBlack: false },
  { pitch: 59, name: 'B3', isBlack: false },
  { pitch: 57, name: 'A3', isBlack: false },
  { pitch: 55, name: 'G3', isBlack: false },
  { pitch: 53, name: 'F3', isBlack: false },
  { pitch: 48, name: 'C3', isBlack: false },
];

const TOTAL_STEPS = 16; // 16 steps (4 bars of 4 beats)

export const PianoRoll: React.FC<PianoRollProps> = ({
  notes,
  onChangeNotes,
  bpm,
}) => {
  const [selectedDuration, setSelectedDuration] = useState<number>(1.0);
  const [selectedVelocity, setSelectedVelocity] = useState<number>(0.85);
  const [isAuditioning, setIsAuditioning] = useState<boolean>(false);
  const [isLoopAudition, setIsLoopAudition] = useState<boolean>(false);
  const [auditionStep, setAuditionStep] = useState<number | null>(null);

  const isPlayingRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const isLoopAuditionRef = useRef<boolean>(false);
  const notesRef = useRef<NoteItem[]>(notes);
  const synthRef = useRef<Tone.PolySynth | null>(null);

  useEffect(() => {
    isLoopAuditionRef.current = isLoopAudition;
  }, [isLoopAudition]);

  useEffect(() => {
    notesRef.current = notes;
    if (notes.length === 0 && isPlayingRef.current) {
      stopAudition();
    }
  }, [notes]);

  const stopAudition = useCallback(() => {
    isPlayingRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (synthRef.current) {
      try {
        synthRef.current.releaseAll();
        synthRef.current.disconnect();
        synthRef.current.dispose();
      } catch {
        // ignore
      }
      synthRef.current = null;
    }
    setIsAuditioning(false);
    setAuditionStep(null);
  }, []);

  useEffect(() => {
    return () => {
      stopAudition();
    };
  }, [stopAudition]);

  const getSynth = () => {
    if (!synthRef.current) {
      synthRef.current = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 2.0,
        modulationIndex: 2.5,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.008, decay: 2.0, sustain: 0.15, release: 0.8 },
        modulation: { type: 'triangle' },
        modulationEnvelope: { attack: 0.005, decay: 0.3, sustain: 0.05, release: 0.4 },
      }).toDestination();
      synthRef.current.volume.value = -6;
    }
    return synthRef.current;
  };

  const toggleNote = (pitch: number, stepIndex: number) => {
    // Check if a note already exists around this step for this pitch
    const existingIndex = notes.findIndex(
      (n) => n.pitch === pitch && Math.abs(n.start_time - stepIndex) < 0.5
    );

    if (existingIndex >= 0) {
      // Remove note
      const updated = [...notes];
      updated.splice(existingIndex, 1);
      onChangeNotes(updated);
    } else {
      // Add note
      const newNote: NoteItem = {
        pitch,
        duration: selectedDuration,
        velocity: selectedVelocity,
        start_time: stepIndex,
      };
      onChangeNotes([...notes, newNote]);

      // Quick audition sound of clicked note
      try {
        if (Tone.getContext().state !== 'running') {
          Tone.start();
        }
        const noteName = PIANO_KEYS.find((k) => k.pitch === pitch)?.name || 'C4';
        getSynth().triggerAttackRelease(noteName, '8n');
      } catch {
        // AudioContext may need gesture
      }
    }
  };

  const startAudition = async () => {
    if (notes.length === 0) return;

    try {
      if (Tone.getContext().state !== 'running') {
        await Tone.start();
      }
    } catch {
      // ignore
    }

    // Stop any existing playback and mark as active
    stopAudition();
    isPlayingRef.current = true;
    setIsAuditioning(true);

    const safeBpm = bpm && bpm >= 20 && bpm <= 300 ? bpm : 120;
    const secondsPerBeat = 60.0 / safeBpm;

    const runCycle = () => {
      if (!isPlayingRef.current) return;
      const currentNotes = notesRef.current;
      if (currentNotes.length === 0) {
        stopAudition();
        return;
      }

      const synth = getSynth();
      const startTime = Tone.now() + 0.05; // 50ms buffer lookahead for zero-jitter attack

      // Calculate musical phrase length in bars (4 beats per bar)
      const maxBeat = currentNotes.reduce(
        (acc, n) => Math.max(acc, n.start_time + n.duration),
        0
      );
      const phraseBeats = Math.min(TOTAL_STEPS, Math.max(4, Math.ceil(maxBeat / 4) * 4));
      const phraseDurationSec = phraseBeats * secondsPerBeat;

      // Schedule each note by its exact start_time so it plays key-by-key like a melody
      currentNotes.forEach((n) => {
        const keyObj = PIANO_KEYS.find((k) => k.pitch === n.pitch);
        const noteName = keyObj ? keyObj.name : 'C4';
        const noteTime = startTime + n.start_time * secondsPerBeat;
        const noteDur = Math.max(0.1, n.duration * secondsPerBeat * 0.95);
        try {
          synth.triggerAttackRelease(noteName, noteDur, noteTime, n.velocity);
        } catch {
          // ignore trigger errors
        }
      });

      // Frame loop to animate playhead and trigger continuous loop or end
      const tick = () => {
        if (!isPlayingRef.current) return;

        const now = Tone.now();
        const elapsed = now - startTime;

        if (elapsed >= phraseDurationSec) {
          if (isLoopAuditionRef.current && notesRef.current.length > 0) {
            // Re-schedule next seamless cycle
            runCycle();
            return;
          } else {
            stopAudition();
            return;
          }
        }

        if (elapsed >= 0) {
          const beat = elapsed / secondsPerBeat;
          const step = Math.floor(beat) % TOTAL_STEPS;
          setAuditionStep(step);
        }

        animFrameRef.current = requestAnimationFrame(tick);
      };

      animFrameRef.current = requestAnimationFrame(tick);
    };

    runCycle();
  };

  return (
    <div className="space-y-3">
      {/* Mini toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#171720] p-2.5 rounded-lg border border-[#272734]">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-xs text-slate-400">
            <span>Duration:</span>
            {[0.5, 1.0, 2.0].map((dur) => (
              <button
                key={dur}
                onClick={() => setSelectedDuration(dur)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono-daw transition-colors ${
                  selectedDuration === dur
                    ? 'bg-purple-600 text-white font-bold'
                    : 'bg-[#222230] text-slate-400 hover:text-white'
                }`}
              >
                {dur}b
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <span>Velocity:</span>
            <input
              type="range"
              min={0.3}
              max={1.0}
              step={0.05}
              value={selectedVelocity}
              onChange={(e) => setSelectedVelocity(Number(e.target.value))}
              className="w-20 accent-purple-500 cursor-pointer h-1.5"
            />
            <span className="font-mono-daw text-[11px] text-purple-400">
              {Math.round(selectedVelocity * 100)}%
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isAuditioning ? (
            <button
              onClick={stopAudition}
              title="Stop audition playback immediately"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-amber-500/25 hover:bg-amber-500/35 text-amber-300 text-xs font-semibold border border-amber-500/60 shadow-sm shadow-amber-500/30 transition-all cursor-pointer animate-pulse"
            >
              <Square className="w-3.5 h-3.5 fill-amber-300" />
              <span>Stop Audition</span>
            </button>
          ) : (
            <button
              onClick={startAudition}
              disabled={notes.length === 0}
              title={notes.length === 0 ? "Place notes on the grid first" : "Audition the placed seed notes"}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#222230] hover:bg-[#2d2d40] text-cyan-400 hover:text-cyan-300 text-xs font-semibold border border-cyan-500/40 hover:border-cyan-400 transition-all disabled:opacity-40 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-cyan-400" />
              <span>Audition Seed</span>
            </button>
          )}

          <button
            onClick={() => setIsLoopAudition(!isLoopAudition)}
            title={
              isLoopAudition
                ? 'Loop audition enabled (repeats continuously until stopped)'
                : 'Click to enable continuous loop audition'
            }
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-all cursor-pointer ${
              isLoopAudition
                ? 'bg-purple-600/35 text-purple-200 border-purple-400 shadow-sm shadow-purple-500/25'
                : 'bg-[#222230] text-slate-400 hover:text-slate-200 border-[#333348]'
            }`}
          >
            <Repeat className={`w-3.5 h-3.5 ${isLoopAudition ? 'text-purple-300' : ''}`} />
            <span>Loop</span>
          </button>

          <button
            onClick={() => {
              stopAudition();
              onChangeNotes([]);
            }}
            disabled={notes.length === 0}
            title="Clear all notes from grid"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#222230] hover:bg-red-500/20 text-slate-400 hover:text-red-400 text-xs font-semibold border border-[#333348] transition-all disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Grid</span>
          </button>
        </div>
      </div>

      {/* Piano Roll Grid Canvas */}
      <div className="border border-[#262634] rounded-xl overflow-hidden bg-[#131318] shadow-inner">
        {/* Step Header with moving playhead indicator */}
        <div className="flex border-b border-[#242432] bg-[#171720]">
          <div className="w-14 flex-shrink-0 border-r border-[#242432] p-1.5 text-[10px] font-mono-daw text-slate-500 text-center">
            KEY
          </div>
          <div className="flex-1 grid grid-cols-16">
            {Array.from({ length: TOTAL_STEPS }).map((_, step) => (
              <div
                key={step}
                className={`text-center text-[9px] font-mono-daw py-1 border-r border-[#1e1e2a] transition-colors ${
                  auditionStep === step
                    ? 'bg-cyan-500/30 text-cyan-300 font-bold border-b-2 border-cyan-400 shadow-sm'
                    : step % 4 === 0
                    ? 'bg-[#1b1b26] text-purple-400 font-bold'
                    : 'text-slate-600'
                }`}
              >
                {step + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Note Rows */}
        <div className="max-h-64 overflow-y-auto">
          {PIANO_KEYS.map((key) => {
            return (
              <div
                key={key.pitch}
                className={`flex border-b border-[#1b1b24] h-6 ${
                  key.isBlack ? 'bg-[#15151c]' : 'bg-[#181822]'
                }`}
              >
                {/* Key Label on left */}
                <div
                  className={`w-14 flex-shrink-0 flex items-center justify-end pr-2 text-[10px] font-mono-daw border-r border-[#262634] ${
                    key.isBlack ? 'text-slate-400 font-medium' : 'text-slate-200 font-bold'
                  }`}
                >
                  {key.name}
                </div>

                {/* 16 Grid Columns */}
                <div className="flex-1 grid grid-cols-16 relative">
                  {Array.from({ length: TOTAL_STEPS }).map((_, step) => {
                    const activeNote = notes.find(
                      (n) => n.pitch === key.pitch && Math.abs(n.start_time - step) < 0.5
                    );
                    const isStepPlaying = auditionStep === step;

                    return (
                      <div
                        key={step}
                        onClick={() => toggleNote(key.pitch, step)}
                        className={`border-r border-[#1f1f2c] cursor-pointer transition-colors relative hover:bg-purple-500/20 ${
                          isStepPlaying ? 'bg-cyan-500/15' : ''
                        } ${step % 4 === 0 ? 'border-r-[#2c2c3e]' : ''}`}
                      >
                        {activeNote && (
                          <div
                            className={`absolute inset-0.5 rounded border shadow-sm z-10 flex items-center justify-center transition-transform ${
                              isStepPlaying
                                ? 'bg-gradient-to-r from-cyan-400 to-purple-500 border-cyan-300 shadow-cyan-500/50 scale-105'
                                : 'bg-gradient-to-r from-purple-500 to-pink-500 border-pink-400 shadow-pink-500/40'
                            }`}
                            style={{ opacity: 0.5 + activeNote.velocity * 0.5 }}
                          >
                            <span className="text-[8px] font-mono-daw text-white font-bold pointer-events-none">
                              {activeNote.duration}b
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>Click any cell to place/remove a note. Grid: 16 beats (4 bars).</span>
        <span className="font-mono-daw text-purple-400">
          Placed notes: <strong>{notes.length}</strong> / 10 max seed
        </span>
      </div>
    </div>
  );
};
