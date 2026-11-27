import React from 'react';
import type { GenreType, GenreMeta } from '../../types/music';
import { Radio, Disc, Sparkles, Sliders, Waves, Compass, Flame, Coffee, Zap, Moon } from 'lucide-react';

interface GenreSelectorProps {
  genres: GenreMeta[];
  selectedGenre: GenreType;
  onSelectGenre: (genre: GenreType) => void;
}

const GENRE_ICONS: Record<string, React.ReactNode> = {
  '60s Motown': <Disc className="w-5 h-5 text-amber-400" />,
  'Lo-fi Hip-Hop': <Radio className="w-5 h-5 text-purple-400" />,
  'Epic Film Score': <Sparkles className="w-5 h-5 text-cyan-400" />,
  'Jazz Ballad': <Sliders className="w-5 h-5 text-rose-400" />,
  'Synthwave': <Waves className="w-5 h-5 text-fuchsia-400" />,
  'Acoustic Folk': <Compass className="w-5 h-5 text-emerald-400" />,
  'Indian Raga Fusion': <Flame className="w-5 h-5 text-yellow-400" />,
  'Indian Lo-Fi': <Coffee className="w-5 h-5 text-amber-400" />,
  'Rock Anthem': <Zap className="w-5 h-5 text-red-400" />,
  'Peaceful Ambient': <Moon className="w-5 h-5 text-teal-400" />,
};

export const GenreSelector: React.FC<GenreSelectorProps> = ({
  genres,
  selectedGenre,
  onSelectGenre,
}) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Style & Genre Signature
        </label>
        <span className="text-[11px] font-mono-daw text-slate-500">
          Selected: <strong className="text-purple-400 font-bold">{selectedGenre}</strong>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {genres.map((g) => {
          const isSelected = selectedGenre === g.name;
          return (
            <button
              key={g.id}
              onClick={() => onSelectGenre(g.name)}
              className={`relative p-3 rounded-lg border text-left transition-all group flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#221f33] border-purple-500 shadow-md shadow-purple-500/20 ring-1 ring-purple-500/50'
                  : 'bg-[#1a1a22] border-[#292934] hover:border-[#3d3d4e] hover:bg-[#20202a]'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1.5">
                <div className="p-1.5 rounded-md bg-[#13131a] border border-[#2d2d38]">
                  {GENRE_ICONS[g.name] || <Disc className="w-4 h-4 text-slate-400" />}
                </div>
                <span className="text-[10px] font-mono-daw px-1.5 py-0.5 rounded bg-[#15151c] text-slate-400 border border-[#2b2b36]">
                  {g.bpm} BPM
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-200 group-hover:text-white leading-tight">
                  {g.name}
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{g.vibe}</p>
                <div className="mt-1 text-[9px] text-slate-500 font-mono-daw truncate">
                  {g.instrument}
                </div>
              </div>

              {isSelected && (
                <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-500 shadow-sm shadow-purple-400" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
