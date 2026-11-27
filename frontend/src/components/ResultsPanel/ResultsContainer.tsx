import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { GeneratedVariation, MixerTrackState } from '../../types/music';
import { VariationCard } from './VariationCard';
import { CHROMATIC_KEYS } from '../../utils/musicTuning';

interface ResultsContainerProps {
  variations: GeneratedVariation[];
  onRegenerate: () => void;
  isGenerating: boolean;
  isPlaying: boolean;
  activeVariationId: string | null;
  playbackProgress: number;
  currentBeat?: number;
  onPlayVariation: (variation: GeneratedVariation) => void;
  mixer: MixerTrackState;
  onSetMelodyVolume: (v: number) => void;
  onSetChordsVolume: (v: number) => void;
  onSetBassVolume: (v: number) => void;
  onSetDrumsVolume: (v: number) => void;
  onToggleMelodyMute: () => void;
  onToggleChordsMute: () => void;
  onToggleBassMute: () => void;
  onToggleDrumsMute: () => void;
  // Solo Handlers
  onToggleMelodySolo: () => void;
  onToggleChordsSolo: () => void;
  onToggleBassSolo: () => void;
  onToggleDrumsSolo: () => void;
  // Volume Reset Handlers
  onResetVolume: (channel: 'melody' | 'chords' | 'bass' | 'drums') => void;
  onResetAllVolumes: () => void;
  // Percussion Kit & Loop
  onToggleLoopMode: () => void;
  onExportAudio: (variation: GeneratedVariation) => void;
  isExportingAudio?: Record<string, boolean>;
  onExportStem?: (variation: GeneratedVariation, stem: 'melody' | 'chords' | 'bass' | 'drums') => void;
  onExportAllStems?: (variation: GeneratedVariation) => void;
  isExportingStem?: Record<string, string | boolean>;
  // Dynamic Retune & Transposition Handlers
  onRetuneAllBpm?: (bpm: number) => void;
  onTransposeAll?: (semitones: number, newKeyRoot?: string) => void;
  onRetuneVariationBpm?: (varId: string, bpm: number) => void;
  onTransposeVariation?: (varId: string, semitones: number, newKeyRoot?: string) => void;
  globalBpm?: number;
  globalKeyRoot?: string;
}

export const ResultsContainer: React.FC<ResultsContainerProps> = ({
  variations,
  onRegenerate,
  isGenerating,
  isPlaying,
  activeVariationId,
  playbackProgress,
  currentBeat = 0,
  onPlayVariation,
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
  isExportingAudio,
  onExportStem,
  onExportAllStems,
  isExportingStem,
  onRetuneAllBpm,
  onTransposeAll,
  onRetuneVariationBpm,
  onTransposeVariation,
  globalBpm = 100,
  globalKeyRoot = 'C',
}) => {
  if (variations.length === 0 && !isGenerating) {
    return null;
  }

  return (
    <section className="space-y-4 pt-2">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#181822] p-4 rounded-2xl border border-[#272733] shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-md shadow-pink-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-white tracking-wide">
                Generated Compositions
              </h3>
              <span className="text-[10px] font-mono-daw px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                3 Studio Variations Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare different melodic continuations, harmonic voicings, and tension realizations.
            </p>
          </div>
        </div>

        <button
          onClick={onRegenerate}
          disabled={isGenerating}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#232330] hover:bg-[#2c2c3d] text-purple-300 hover:text-white text-xs font-semibold border border-purple-500/30 hover:border-purple-500/60 shadow-md transition-all cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>Regenerate Variations</span>
        </button>
      </div>

      {/* Real-Time Post-Generation Key & BPM Tuning Console */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#15151f] p-3.5 rounded-xl border border-[#2c2c3e] shadow-md">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {/* Live BPM Tuning Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-[#1c1c28] px-3 py-1.5 rounded-lg border border-[#313146]">
            <span className="text-[10px] font-mono-daw font-bold text-slate-400 uppercase tracking-wider">
              ⚡ Live Tempo:
            </span>
            <button
              onClick={() => onRetuneAllBpm?.(Math.max(40, globalBpm - 5))}
              className="px-2 py-0.5 rounded bg-[#262638] hover:bg-[#32324a] text-amber-400 text-xs font-mono-daw font-bold transition-colors cursor-pointer"
              title="Decrease all variations by 5 BPM"
            >
              -5
            </button>
            <input
              type="number"
              min={40}
              max={220}
              value={globalBpm}
              onChange={(e) => onRetuneAllBpm?.(Number(e.target.value))}
              className="w-12 bg-transparent text-center font-mono-daw text-xs font-bold text-amber-300 focus:outline-none"
            />
            <button
              onClick={() => onRetuneAllBpm?.(Math.min(220, globalBpm + 5))}
              className="px-2 py-0.5 rounded bg-[#262638] hover:bg-[#32324a] text-amber-400 text-xs font-mono-daw font-bold transition-colors cursor-pointer"
              title="Increase all variations by 5 BPM"
            >
              +5
            </button>
            <input
              type="range"
              min={50}
              max={180}
              value={globalBpm}
              onChange={(e) => onRetuneAllBpm?.(Number(e.target.value))}
              className="w-20 sm:w-28 accent-amber-500 h-1.5 cursor-pointer hidden md:inline-block"
            />
            <span className="text-[10px] font-mono-daw text-slate-500">BPM</span>
          </div>

          {/* Live Key Transposition Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-[#1c1c28] px-3 py-1.5 rounded-lg border border-[#313146]">
            <span className="text-[10px] font-mono-daw font-bold text-slate-400 uppercase tracking-wider">
              🎵 Live Key:
            </span>
            <button
              onClick={() => onTransposeAll?.(-1)}
              className="px-2 py-0.5 rounded bg-[#262638] hover:bg-[#32324a] text-cyan-400 text-xs font-mono-daw font-bold transition-colors cursor-pointer"
              title="Transpose all variations down 1 semitone (♭)"
            >
              -1 ♭
            </button>
            <select
              value={globalKeyRoot}
              onChange={(e) => onTransposeAll?.(0, e.target.value)}
              className="bg-[#262638] text-cyan-300 text-xs font-mono-daw font-bold rounded px-2 py-0.5 border border-[#383852] focus:outline-none cursor-pointer"
            >
              {CHROMATIC_KEYS.map((k) => (
                <option key={k} value={k} className="bg-[#181822] text-slate-200">
                  Key of {k}
                </option>
              ))}
            </select>
            <button
              onClick={() => onTransposeAll?.(1)}
              className="px-2 py-0.5 rounded bg-[#262638] hover:bg-[#32324a] text-cyan-400 text-xs font-mono-daw font-bold transition-colors cursor-pointer"
              title="Transpose all variations up 1 semitone (♯)"
            >
              +1 ♯
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-mono-daw text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md hidden lg:inline-block">
            ✨ Real-time Pitch & Tempo Sync
          </span>
        </div>
      </div>

      {/* 3 Variations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {variations.map((v) => (
          <VariationCard
            key={v.id}
            variation={v}
            isPlaying={isPlaying && activeVariationId === v.id}
            onPlayToggle={() => onPlayVariation(v)}
            playbackProgress={activeVariationId === v.id ? playbackProgress : 0}
            currentBeat={activeVariationId === v.id ? currentBeat : 0}
            mixer={mixer}
            onSetMelodyVolume={onSetMelodyVolume}
            onSetChordsVolume={onSetChordsVolume}
            onSetBassVolume={onSetBassVolume}
            onSetDrumsVolume={onSetDrumsVolume}
            onToggleMelodyMute={onToggleMelodyMute}
            onToggleChordsMute={onToggleChordsMute}
            onToggleBassMute={onToggleBassMute}
            onToggleDrumsMute={onToggleDrumsMute}
            onToggleMelodySolo={onToggleMelodySolo}
            onToggleChordsSolo={onToggleChordsSolo}
            onToggleBassSolo={onToggleBassSolo}
            onToggleDrumsSolo={onToggleDrumsSolo}
            onResetVolume={onResetVolume}
            onResetAllVolumes={onResetAllVolumes}
            onToggleLoopMode={onToggleLoopMode}
            onExportAudio={onExportAudio}
            isExportingAudio={isExportingAudio?.[v.id] || false}
            onExportStem={onExportStem}
            onExportAllStems={onExportAllStems}
            isExportingStem={isExportingStem?.[v.id]}
            onRetuneBpm={onRetuneVariationBpm}
            onTranspose={onTransposeVariation}
          />
        ))}
      </div>
    </section>
  );
};
