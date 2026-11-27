import React from 'react';
import { Mic, Grid, Wand2, Info } from 'lucide-react';
import type { GenreType, GenreMeta, NoteItem } from '../../types/music';
import { HumRecorder } from './HumRecorder';
import { PianoRoll } from './PianoRoll';
import { GenreSelector } from './GenreSelector';

interface InputPanelProps {
  inputMode: 'hum' | 'piano_roll' | 'pure';
  setInputMode: (mode: 'hum' | 'piano_roll' | 'pure') => void;
  genres: GenreMeta[];
  selectedGenre: GenreType;
  onSelectGenre: (genre: GenreType) => void;
  seedNotes: NoteItem[];
  setSeedNotes: (notes: NoteItem[]) => void;
  bpm: number;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  inputMode,
  setInputMode,
  genres,
  selectedGenre,
  onSelectGenre,
  seedNotes,
  setSeedNotes,
  bpm,
}) => {
  return (
    <section className="bg-[#181820] border border-[#272733] rounded-2xl p-5 shadow-xl space-y-6">
      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-[#262634] pb-3 gap-3">
        <div className="flex items-center space-x-2 bg-[#121217] p-1 rounded-xl border border-[#242432]">
          <button
            onClick={() => setInputMode('hum')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              inputMode === 'hum'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1c1c24]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Tab 1: Hum It</span>
          </button>

          <button
            onClick={() => setInputMode('piano_roll')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              inputMode === 'piano_roll'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1c1c24]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Tab 2: Piano Roll</span>
          </button>

          <button
            onClick={() => setInputMode('pure')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              inputMode === 'pure'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1c1c24]'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Tab 3: Pure Generation</span>
          </button>
        </div>

        {/* Input summary info */}
        <div className="text-[11px] font-mono-daw text-slate-400">
          {inputMode === 'hum' && (
            <span>Record voice pitch to extract musical seed</span>
          )}
          {inputMode === 'piano_roll' && (
            <span>Seed notes placed: <strong className="text-pink-400">{seedNotes.length}</strong></span>
          )}
          {inputMode === 'pure' && (
            <span className="text-cyan-400 font-medium">Autonomous melodic generation</span>
          )}
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="pt-1">
        {inputMode === 'hum' && (
          <HumRecorder
            tempoBpm={bpm}
            extractedNotes={seedNotes}
            onExtractedNotes={setSeedNotes}
          />
        )}

        {inputMode === 'piano_roll' && (
          <PianoRoll
            notes={seedNotes}
            onChangeNotes={setSeedNotes}
            bpm={bpm}
          />
        )}

        {inputMode === 'pure' && (
          <div className="p-5 rounded-xl bg-gradient-to-br from-[#1c1a2c] to-[#161622] border border-purple-500/20 flex items-start space-x-4">
            <div className="p-2.5 rounded-lg bg-purple-500/20 text-purple-400 flex-shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-200">Pure Generation Mode</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                No initial melodic seed required. The Markov transition model will compose an original 16-bar melodic theme strictly guided by your selected <strong>{selectedGenre}</strong> style profile, musical scale, and your customized <strong>Emotional Arc Timeline</strong> below.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Genre Picker */}
      <div className="border-t border-[#262634] pt-4">
        <GenreSelector
          genres={genres}
          selectedGenre={selectedGenre}
          onSelectGenre={onSelectGenre}
        />
      </div>
    </section>
  );
};
