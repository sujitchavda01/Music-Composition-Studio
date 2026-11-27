import React, { useState } from 'react';
import {
  Play,
  Square,
  Download,
  SlidersHorizontal,
  FileAudio,
  Loader2,
  RotateCcw,
  Repeat,
  Layers,
  ChevronDown,
} from 'lucide-react';
import type { GeneratedVariation, MixerTrackState } from '../../types/music';

interface VariationCardProps {
  variation: GeneratedVariation;
  isPlaying: boolean;
  onPlayToggle: () => void;
  playbackProgress: number; // 0.0 to 1.0
  currentBeat?: number;
  mixer: MixerTrackState;
  onSetMelodyVolume: (v: number) => void;
  onSetChordsVolume: (v: number) => void;
  onSetBassVolume: (v: number) => void;
  onSetDrumsVolume: (v: number) => void;
  onToggleMelodyMute: () => void;
  onToggleChordsMute: () => void;
  onToggleBassMute: () => void;
  onToggleDrumsMute: () => void;
  // Solo Track Handlers
  onToggleMelodySolo: () => void;
  onToggleChordsSolo: () => void;
  onToggleBassSolo: () => void;
  onToggleDrumsSolo: () => void;
  // Volume Reset Handlers
  onResetVolume: (channel: 'melody' | 'chords' | 'bass' | 'drums') => void;
  onResetAllVolumes: () => void;
  // Loop Handlers
  onToggleLoopMode: () => void;
  onExportAudio: (variation: GeneratedVariation) => void;
  isExportingAudio?: boolean;
  // Stems Audio Export
  onExportStem?: (variation: GeneratedVariation, stem: 'melody' | 'chords' | 'bass' | 'drums') => void;
  onExportAllStems?: (variation: GeneratedVariation) => void;
  isExportingStem?: string | boolean;
  // Dynamic Retuning & Transposition Handlers
  onRetuneBpm?: (varId: string, bpm: number) => void;
  onTranspose?: (varId: string, semitones: number, newKeyRoot?: string) => void;
}

export const VariationCard: React.FC<VariationCardProps> = ({
  variation,
  isPlaying,
  onPlayToggle,
  playbackProgress,
  currentBeat = 0,
  mixer,
  onSetMelodyVolume,
  onSetChordsVolume,
  onSetBassVolume,
  onSetDrumsVolume,
  onToggleMelodyMute,
  onToggleChordsMute,
  onToggleBassMute,
  onToggleDrumsMute,
  onToggleMelodySolo,
  onToggleChordsSolo,
  onToggleBassSolo,
  onToggleDrumsSolo,
  onResetVolume,
  onResetAllVolumes,
  onToggleLoopMode,
  onExportAudio,
  isExportingAudio = false,
  onExportStem,
  onExportAllStems,
  isExportingStem,
  onRetuneBpm,
  onTranspose,
}) => {
  const [isStemsMenuOpen, setIsStemsMenuOpen] = useState<boolean>(false);
  const totalBeats = variation.bars * 4;

  // Calculate note position bounds for mini piano-roll
  const melodyPitches = variation.melody.map((n) => n.pitch);
  const minPitch = melodyPitches.length > 0 ? Math.min(...melodyPitches) - 1 : 55;
  const maxPitch = melodyPitches.length > 0 ? Math.max(...melodyPitches) + 1 : 77;
  const pitchRange = Math.max(12, maxPitch - minPitch);

  return (
    <div
      className={`rounded-2xl border transition-all flex flex-col justify-between overflow-hidden shadow-xl bg-[#191922] ${
        isPlaying
          ? 'border-purple-500 shadow-purple-500/20 ring-1 ring-purple-500/50'
          : 'border-[#292938] hover:border-[#38384c]'
      }`}
    >
      {/* Card Header */}
      <div className="p-4 border-b border-[#252532] flex items-center justify-between bg-[#15151c]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-pink-500" />
            <h4 className="text-sm font-bold text-white tracking-wide">{variation.title}</h4>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] font-mono-daw text-slate-400">
            <span className="text-cyan-400 font-semibold">{variation.genre}</span>
            <span>•</span>
            {/* Interactive BPM Nudge */}
            <div className="inline-flex items-center space-x-1 bg-[#1a1a24] px-1.5 py-0.5 rounded border border-[#2d2d3e]">
              <button
                onClick={() => onRetuneBpm?.(variation.id, variation.tempo_bpm - 4)}
                className="text-slate-400 hover:text-amber-300 font-bold px-1 transition-colors cursor-pointer"
                title="Slow down tempo (-4 BPM)"
              >
                -
              </button>
              <span className="text-amber-300 font-bold">{variation.tempo_bpm} BPM</span>
              <button
                onClick={() => onRetuneBpm?.(variation.id, variation.tempo_bpm + 4)}
                className="text-slate-400 hover:text-amber-300 font-bold px-1 transition-colors cursor-pointer"
                title="Speed up tempo (+4 BPM)"
              >
                +
              </button>
            </div>
            <span>•</span>
            {/* Interactive Key Transpose */}
            <div className="inline-flex items-center space-x-1 bg-[#1a1a24] px-1.5 py-0.5 rounded border border-[#2d2d3e]">
              <button
                onClick={() => onTranspose?.(variation.id, -1)}
                className="text-slate-400 hover:text-purple-300 font-bold px-1 transition-colors cursor-pointer"
                title="Transpose down 1 semitone (♭)"
              >
                ♭
              </button>
              <span className="text-purple-300 font-bold">{variation.key}</span>
              <button
                onClick={() => onTranspose?.(variation.id, 1)}
                className="text-slate-400 hover:text-purple-300 font-bold px-1 transition-colors cursor-pointer"
                title="Transpose up 1 semitone (♯)"
              >
                ♯
              </button>
            </div>
            <span>•</span>
            <span>{variation.bars} Bars</span>
          </div>
        </div>

        {/* Play / Stop Primary Trigger */}
        <button
          onClick={onPlayToggle}
          className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md ${
            isPlaying
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/30 active:scale-95'
              : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-pink-500/20 active:scale-95'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>STOP</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>PLAY</span>
            </>
          )}
        </button>
      </div>

      {/* Distinct Instrument Arrangement Profile */}
      {variation.instrument_profile && (
        <div className="px-4 py-2 bg-[#13131a] border-b border-[#20202c] text-[10px] font-mono-daw space-y-1">
          <div className="text-slate-500 uppercase tracking-wider text-[9px] font-bold">Studio Arrangement:</div>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2 py-0.5 rounded bg-[#1c1a29] border border-pink-500/30 text-pink-300">
              🎹 {variation.instrument_profile.melody || 'Lead'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1a1b2b] border border-purple-500/30 text-purple-300">
              🎼 {variation.instrument_profile.chords || 'Chords'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1b1f24] border border-amber-500/30 text-amber-300">
              🎸 {variation.instrument_profile.bass || 'Bass'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#162224] border border-teal-500/30 text-teal-300">
              🥁 {variation.instrument_profile.drums || 'Drums'}
            </span>
          </div>
        </div>
      )}

      {/* Chords Progression Bar at Top */}
      <div className="px-4 py-2 bg-[#121217] border-b border-[#22222e] flex items-center space-x-1 overflow-x-auto">
        <span className="text-[10px] font-mono-daw text-slate-500 uppercase flex-shrink-0 mr-1.5">
          CHORDS:
        </span>
        {variation.chords.map((c, i) => (
          <div
            key={i}
            className="px-2 py-0.5 rounded bg-[#1c1c28] border border-[#2d2d3e] text-[10px] font-mono-daw font-bold text-cyan-300 flex-shrink-0"
            title={`Bar ${c.bar}: ${c.name} (Tension: ${c.tension})`}
          >
            {c.name}
          </div>
        ))}
      </div>

      {/* Mini Piano Roll & Tension Graph Canvas Container */}
      <div className="p-4 space-y-3">
        <div className="relative h-44 bg-[#111116] rounded-xl border border-[#22222e] overflow-hidden shadow-inner">
          {/* Bar Grid Guides */}
          <div className="absolute inset-0 flex justify-between pointer-events-none opacity-20">
            {Array.from({ length: variation.bars }).map((_, barIdx) => (
              <div
                key={barIdx}
                className="h-full border-r border-slate-500 flex flex-col justify-end p-1 text-[8px] font-mono-daw text-slate-400"
              >
                {barIdx + 1}
              </div>
            ))}
          </div>

          {/* Melody Notes Blocks */}
          <div className="absolute inset-0 p-1">
            {variation.melody.map((note, idx) => {
              const leftPercent = (note.start_time / totalBeats) * 100;
              const widthPercent = (note.duration / totalBeats) * 100;
              const bottomPercent = ((note.pitch - minPitch) / pitchRange) * 75 + 15;

              return (
                <div
                  key={idx}
                  style={{
                    left: `${leftPercent}%`,
                    width: `${Math.max(1.2, widthPercent)}%`,
                    bottom: `${bottomPercent}%`,
                    height: '6px',
                    opacity: 0.5 + note.velocity * 0.5,
                  }}
                  className="absolute rounded-sm bg-gradient-to-r from-purple-400 to-pink-500 shadow-sm shadow-pink-500/50"
                  title={`Note: MIDI ${note.pitch} (${note.duration} beats)`}
                />
              );
            })}
          </div>

          {/* Tension Curve Overlay (Warm Amber) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-80">
            {variation.tension_curve.length > 1 && (
              <path
                d={variation.tension_curve.reduce((acc, pt, i) => {
                  const x = (i / (variation.tension_curve.length - 1)) * 100;
                  // Invert tension so high tension is near top
                  const y = 100 - pt.tension * 70 - 15;
                  return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                }, '')}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.8"
                strokeDasharray="3 2"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          {/* Real-time Synced Playhead / Beat Head */}
          {isPlaying && (
            <div
              style={{ left: `${playbackProgress * 100}%` }}
              className="absolute top-0 bottom-0 w-[2.5px] bg-gradient-to-b from-white via-cyan-300 to-cyan-500 shadow-[0_0_12px_#22d3ee,0_0_24px_#38bdf8] z-30 pointer-events-none"
            >
              {/* Dynamic Beat Head Cursor Badge */}
              <div className="absolute -top-3.5 -left-3 px-1.5 py-0.5 rounded bg-cyan-400 text-black font-mono-daw text-[9px] font-black shadow-[0_0_12px_#22d3ee] flex items-center justify-center select-none">
                {Math.floor((currentBeat || 0) % 4) + 1}
              </div>
              <div className="w-2.5 h-2.5 -ml-[3.5px] bg-cyan-300 rotate-45 shadow-[0_0_8px_#22d3ee]" />
            </div>
          )}

          {/* Overlay Labels */}
          <div className="absolute bottom-1 right-2 flex items-center space-x-2 text-[9px] font-mono-daw pointer-events-none">
            <span className="flex items-center space-x-1 text-pink-400">
              <span className="w-2 h-1.5 rounded-sm bg-pink-400" />
              <span>Melody</span>
            </span>
            <span className="flex items-center space-x-1 text-amber-400">
              <span className="w-2 h-0.5 bg-amber-400" />
              <span>Tension</span>
            </span>
          </div>
        </div>

        {/* Real-Time 4-Beat Rhythm & Beat Head HUD */}
        <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#111118] border border-[#232332] shadow-inner">
          <div className="flex items-center space-x-2">
            <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`} />
            <span className="text-[10px] font-mono-daw uppercase tracking-wider text-slate-300 font-bold">
              Beat Head:
            </span>
            <span className="text-[9px] font-mono-daw text-cyan-400">
              {isPlaying ? `Beat ${(Math.floor((currentBeat || 0) % 4) + 1)} / 4` : 'Ready'}
            </span>
          </div>
          <div className="flex items-center space-x-1.5">
            {[0, 1, 2, 3].map((bIdx) => {
              const isCurrent = isPlaying && Math.floor((currentBeat || 0) % 4) === bIdx;
              return (
                <div
                  key={bIdx}
                  className={`w-6 h-5 rounded-md flex items-center justify-center text-[10px] font-mono-daw transition-all select-none ${
                    isCurrent
                      ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-black shadow-[0_0_12px_#22d3ee] scale-110 font-black'
                      : 'bg-[#181824] text-slate-500 border border-[#262638] font-medium'
                  }`}
                >
                  {bIdx + 1}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mini DAW Mixer Controls */}
        <div className="bg-[#14141c] p-3 rounded-xl border border-[#22222e] space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <div className="flex items-center space-x-1.5">
              <SlidersHorizontal className="w-3 h-3 text-purple-400" />
              <span>Mini Mixer</span>
              <span className="text-slate-600">|</span>
              <button
                onClick={onResetAllVolumes}
                className="text-[9px] text-slate-400 hover:text-amber-300 transition-colors cursor-pointer flex items-center space-x-1"
                title="Reset all tracks to balanced default studio volume"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset All</span>
              </button>
            </div>

            {/* Seamless Loop Toggle */}
            <button
              onClick={onToggleLoopMode}
              className={`flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono-daw font-bold transition-all cursor-pointer border ${
                mixer.isLoopEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                  : 'bg-[#1b1b26] text-slate-400 border-[#2b2b3c] hover:text-slate-200'
              }`}
              title="Seamless Loop Mode: End connects smoothly back into the beginning of the music"
            >
              <Repeat className={`w-3 h-3 ${mixer.isLoopEnabled ? 'text-emerald-400' : ''}`} />
              <span>{mixer.isLoopEnabled ? 'Loop ON' : 'Loop OFF'}</span>
            </button>
          </div>

          {/* Automatic Rhythm Beat Badge (Equipped automatically, no need to select style twice) */}
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#181824] border border-[#262638] text-[10px] font-mono-daw">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">
              Automatic Beat:
            </span>
            <div className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              <span className="text-cyan-300 font-bold">
                {variation.percussion_kit === 'trap808' || variation.variation_type === 'modern_trap' || (variation.title && variation.title.toLowerCase().includes('trap'))
                  ? '🔥 Urban 808 Trap Beat'
                  : variation.percussion_kit === 'dholak' || (variation.variation_type === 'expressive' && variation.genre.includes('Indian'))
                  ? '🥁 Folk Dholak Rhythm'
                  : variation.percussion_kit === 'tabla' || variation.genre.includes('Indian')
                  ? '🥁 Classical Tabla Groove'
                  : variation.genre === 'Rock Anthem'
                  ? '🥁 Studio Rock Drum Kit'
                  : variation.genre === 'Peaceful Ambient'
                  ? '🔔 Meditative Chimes & Bell'
                  : '🥁 Studio Groove'}
              </span>
            </div>
          </div>

          {/* Melody Track Strip */}
          <div
            onDoubleClick={() => onResetVolume('melody')}
            className="flex items-center justify-between text-xs space-x-2 rounded-lg p-1 hover:bg-[#1a1a24] transition-colors cursor-pointer group"
            title="Double-click to reset Melody volume to default (0 dB)"
          >
            <div className="flex items-center space-x-1 w-32">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMelodyMute(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.melodyMuted
                    ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                    : 'bg-[#21212d] text-slate-300 hover:text-white'
                }`}
                title="Mute Lead Melody"
              >
                M
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMelodySolo(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.melodySolo
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : 'bg-[#21212d] text-slate-300 hover:text-amber-300'
                }`}
                title="Solo: Hear Melody Track Separately"
              >
                S
              </button>
              <span className="text-slate-300 font-medium text-[11px] truncate select-none">Melody</span>
            </div>
            <input
              type="range"
              min={-30}
              max={6}
              value={mixer.melodyMuted ? -30 : mixer.melodyVolume}
              onChange={(e) => onSetMelodyVolume(Number(e.target.value))}
              onDoubleClick={(e) => { e.stopPropagation(); onResetVolume('melody'); }}
              disabled={mixer.melodyMuted}
              className="flex-1 accent-pink-500 h-1.5 cursor-pointer disabled:opacity-30"
              title="Drag volume • Double-click to reset to 0 dB"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onResetVolume('melody'); }}
              className="p-1 text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
              title="Reset Melody Volume to default (0 dB)"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <span className="font-mono-daw text-[10px] text-pink-400 w-9 text-right select-none">
              {mixer.melodyMuted ? 'MUTED' : `${mixer.melodyVolume}dB`}
            </span>
          </div>

          {/* Chords Track Strip */}
          <div
            onDoubleClick={() => onResetVolume('chords')}
            className="flex items-center justify-between text-xs space-x-2 rounded-lg p-1 hover:bg-[#1a1a24] transition-colors cursor-pointer group"
            title="Double-click to reset Chords volume to default (-4 dB)"
          >
            <div className="flex items-center space-x-1 w-32">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleChordsMute(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.chordsMuted
                    ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                    : 'bg-[#21212d] text-slate-300 hover:text-white'
                }`}
                title="Mute Chords"
              >
                M
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleChordsSolo(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.chordsSolo
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : 'bg-[#21212d] text-slate-300 hover:text-amber-300'
                }`}
                title="Solo: Hear Chords Track Separately"
              >
                S
              </button>
              <span className="text-slate-300 font-medium text-[11px] truncate select-none">Chords</span>
            </div>
            <input
              type="range"
              min={-30}
              max={6}
              value={mixer.chordsMuted ? -30 : mixer.chordsVolume}
              onChange={(e) => onSetChordsVolume(Number(e.target.value))}
              onDoubleClick={(e) => { e.stopPropagation(); onResetVolume('chords'); }}
              disabled={mixer.chordsMuted}
              className="flex-1 accent-purple-500 h-1.5 cursor-pointer disabled:opacity-30"
              title="Drag volume • Double-click to reset to -4 dB"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onResetVolume('chords'); }}
              className="p-1 text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
              title="Reset Chords Volume to default (-4 dB)"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <span className="font-mono-daw text-[10px] text-purple-400 w-9 text-right select-none">
              {mixer.chordsMuted ? 'MUTED' : `${mixer.chordsVolume}dB`}
            </span>
          </div>

          {/* Precision Bass Track Strip */}
          <div
            onDoubleClick={() => onResetVolume('bass')}
            className="flex items-center justify-between text-xs space-x-2 rounded-lg p-1 hover:bg-[#1a1a24] transition-colors cursor-pointer group"
            title="Double-click to reset Bass volume to default (-3 dB)"
          >
            <div className="flex items-center space-x-1 w-32">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleBassMute(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.bassMuted
                    ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                    : 'bg-[#21212d] text-slate-300 hover:text-white'
                }`}
                title="Mute Bass"
              >
                M
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleBassSolo(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.bassSolo
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : 'bg-[#21212d] text-slate-300 hover:text-amber-300'
                }`}
                title="Solo: Hear Bass Track Separately"
              >
                S
              </button>
              <span className="text-slate-300 font-medium text-[11px] truncate select-none">Bass</span>
            </div>
            <input
              type="range"
              min={-30}
              max={6}
              value={mixer.bassMuted ? -30 : mixer.bassVolume}
              onChange={(e) => onSetBassVolume(Number(e.target.value))}
              onDoubleClick={(e) => { e.stopPropagation(); onResetVolume('bass'); }}
              disabled={mixer.bassMuted}
              className="flex-1 accent-amber-500 h-1.5 cursor-pointer disabled:opacity-30"
              title="Drag volume • Double-click to reset to -3 dB"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onResetVolume('bass'); }}
              className="p-1 text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
              title="Reset Bass Volume to default (-3 dB)"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <span className="font-mono-daw text-[10px] text-amber-400 w-9 text-right select-none">
              {mixer.bassMuted ? 'MUTED' : `${mixer.bassVolume}dB`}
            </span>
          </div>

          {/* Percussion & Drums Track Strip */}
          <div
            onDoubleClick={() => onResetVolume('drums')}
            className="flex items-center justify-between text-xs space-x-2 rounded-lg p-1 hover:bg-[#1a1a24] transition-colors cursor-pointer group"
            title="Double-click to reset Percussion volume to default (-1 dB)"
          >
            <div className="flex items-center space-x-1 w-32">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleDrumsMute(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.drumsMuted
                    ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                    : 'bg-[#21212d] text-slate-300 hover:text-white'
                }`}
                title="Mute Percussion"
              >
                M
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleDrumsSolo(); }}
                className={`w-5 h-5 rounded text-[10px] font-mono-daw font-bold transition-colors cursor-pointer flex items-center justify-center ${
                  mixer.drumsSolo
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : 'bg-[#21212d] text-slate-300 hover:text-amber-300'
                }`}
                title="Solo: Hear Percussion (Tabla/Dholak/Darbuka/Trap) Separately"
              >
                S
              </button>
              <span className="text-slate-300 font-medium text-[11px] truncate capitalize select-none">
                {variation.percussion_kit === 'trap808' || variation.variation_type === 'modern_trap' || (variation.title && variation.title.toLowerCase().includes('trap'))
                  ? 'Trap 808'
                  : variation.percussion_kit === 'dholak' || (variation.variation_type === 'expressive' && variation.genre.includes('Indian'))
                  ? 'Dholak'
                  : variation.percussion_kit === 'tabla' || variation.genre.includes('Indian')
                  ? 'Tabla'
                  : 'Drums'}
              </span>
            </div>
            <input
              type="range"
              min={-30}
              max={6}
              value={mixer.drumsMuted ? -30 : mixer.drumsVolume}
              onChange={(e) => onSetDrumsVolume(Number(e.target.value))}
              onDoubleClick={(e) => { e.stopPropagation(); onResetVolume('drums'); }}
              disabled={mixer.drumsMuted}
              className="flex-1 accent-teal-500 h-1.5 cursor-pointer disabled:opacity-30"
              title="Drag volume • Double-click to reset to -1 dB"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onResetVolume('drums'); }}
              className="p-1 text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
              title="Reset Percussion Volume to default (-1 dB)"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <span className="font-mono-daw text-[10px] text-teal-400 w-9 text-right select-none">
              {mixer.drumsMuted ? 'MUTED' : `${mixer.drumsVolume}dB`}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer: Export Actions (Merged Audio, Stems Audio, and MIDI) */}
      <div className="p-3 border-t border-[#252532] bg-[#15151c] flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-mono-daw text-slate-500">
          Ch. 1-3 + 10 Drums
        </span>

        <div className="flex items-center space-x-2">
          {/* Merged Audio WAV Download Button */}
          <button
            onClick={() => onExportAudio(variation)}
            disabled={isExportingAudio}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isExportingAudio
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 cursor-wait'
                : 'bg-gradient-to-r from-amber-500/15 to-orange-500/15 hover:from-amber-500/25 hover:to-orange-500/25 border-amber-500/30 hover:border-amber-500/60 text-amber-300 hover:text-white shadow-sm'
            }`}
            title="Download full merged studio mix (Lossless 16-bit WAV)"
          >
            {isExportingAudio ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                <span>Rendering WAV...</span>
              </>
            ) : (
              <>
                <FileAudio className="w-3.5 h-3.5 text-amber-400" />
                <span>Merged Audio (WAV)</span>
              </>
            )}
          </button>

          {/* Separate Tracks & Stems Dropdown Menu */}
          <div className="relative">
            <button
              onClick={() => setIsStemsMenuOpen((prev) => !prev)}
              className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                isStemsMenuOpen
                  ? 'bg-purple-500/25 border-purple-500/60 text-purple-200'
                  : 'bg-[#1e1e2c] hover:bg-[#28283a] border-[#34344c] hover:border-purple-500/40 text-slate-300 hover:text-white'
              }`}
              title="Download separate track stems (Melody, Chords, Bass, Drums)"
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>Stems</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isStemsMenuOpen ? 'rotate-180 text-purple-300' : 'text-slate-400'}`} />
            </button>

            {/* Dropdown Menu Popover */}
            {isStemsMenuOpen && (
              <div className="absolute bottom-full right-0 mb-2 w-64 bg-[#161622] border border-[#2f2f45] rounded-xl shadow-2xl p-2 z-50 space-y-1">
                <div className="px-2 py-1 border-b border-[#252538] flex items-center justify-between text-[10px] font-mono-daw text-slate-400">
                  <span className="font-bold uppercase tracking-wider text-purple-300">Isolated Stems</span>
                  <span>16-bit WAV</span>
                </div>

                {/* Individual Stem Rows */}
                {[
                  { id: 'melody' as const, label: 'Lead Melody', icon: '🎵', color: 'text-pink-300' },
                  { id: 'chords' as const, label: 'Harmony Chords', icon: '🎹', color: 'text-purple-300' },
                  { id: 'bass' as const, label: 'Bass & 808', icon: '🎸', color: 'text-amber-300' },
                  { id: 'drums' as const, label: 'Drums & Beat', icon: '🥁', color: 'text-teal-300' },
                ].map((stem) => (
                  <button
                    key={stem.id}
                    onClick={() => {
                      onExportStem?.(variation, stem.id);
                      setIsStemsMenuOpen(false);
                    }}
                    disabled={Boolean(isExportingStem)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-[#222234] text-slate-200 hover:text-white transition-colors cursor-pointer text-left disabled:opacity-50"
                  >
                    <span className="flex items-center space-x-2">
                      <span>{stem.icon}</span>
                      <span className={stem.color}>{stem.label}</span>
                    </span>
                    {isExportingStem === stem.id ? (
                      <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                    ) : (
                      <span className="text-[10px] font-mono-daw text-slate-500">.WAV</span>
                    )}
                  </button>
                ))}

                <div className="border-t border-[#252538] my-1" />

                {/* Download All 4 Stems */}
                <button
                  onClick={() => {
                    onExportAllStems?.(variation);
                    setIsStemsMenuOpen(false);
                  }}
                  disabled={Boolean(isExportingStem)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs bg-gradient-to-r from-purple-500/20 to-pink-500/20 hover:from-purple-500/30 hover:to-pink-500/30 border border-purple-500/30 text-purple-200 hover:text-white font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  <span className="flex items-center space-x-1.5">
                    <span>📦</span>
                    <span>Download All 4 Stems</span>
                  </span>
                  {isExportingStem === 'all' ? (
                    <Loader2 className="w-3 h-3 animate-spin text-purple-300" />
                  ) : (
                    <span className="text-[9px] font-mono-daw text-purple-300">ZIP / 4 WAVs</span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* MIDI Export Button */}
          <a
            href={variation.midi_url}
            download={`surli_${variation.id}.mid`}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#222230] hover:bg-[#2d2d40] text-slate-200 hover:text-white text-xs font-semibold border border-[#333348] transition-all cursor-pointer"
            title="Download multi-track standard MIDI file (Melody, Chords, Bass, Drums)"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>MIDI</span>
          </a>
        </div>
      </div>
    </div>
  );
};
