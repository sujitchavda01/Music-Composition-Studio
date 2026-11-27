import React from 'react';
import type { GenreType, EmotionalMarker } from '../../types/music';
import { Sparkles, Moon, Coffee, Zap, Radio, Film, Music, Waves, Sun, CheckCircle2, Flame } from 'lucide-react';

export interface VibePreset {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  genre: GenreType;
  bpm: number;
  keyRoot: string;
  scaleType: string;
  icon: React.ReactNode;
  accentColor: string;
  emotionalMarkers: EmotionalMarker[];
  beatDescription: string;
  instrumentsBadge: string;
}

export const VIBE_PRESETS: VibePreset[] = [
  {
    id: 'humma-trap',
    name: 'Humma Bollywood Trap',
    subtitle: 'Urban dance bounce, punchy brass hook, rolling 808 trap hats & sub drops',
    badge: 'Trending Urban Trap',
    genre: 'Indian Lo-Fi',
    bpm: 104,
    keyRoot: 'A',
    scaleType: 'minor',
    icon: <Flame className="w-5 h-5 text-orange-400" />,
    accentColor: 'from-orange-500/20 to-red-500/10 border-orange-500/40 text-orange-300',
    emotionalMarkers: [
      { id: 'bt1', position: 0.0, emotion: 'Energetic', intensity: 0.8 },
      { id: 'bt2', position: 0.6, emotion: 'Tense', intensity: 0.9 },
      { id: 'bt3', position: 1.0, emotion: 'Triumphant', intensity: 0.85 },
    ],
    beatDescription: 'Booming 808 Sub-Bass, 32nd Hat Rolls & Snappy Clap',
    instrumentsBadge: 'Brass/Sitar Hook • 808 Glide Bass • Trap Drums',
  },
  {
    id: 'peace',
    name: 'Peace & Meditation',
    subtitle: 'Calm morning, zen spa relaxation & serene ambient flow',
    badge: 'Tranquil & Serene',
    genre: 'Peaceful Ambient',
    bpm: 64,
    keyRoot: 'C',
    scaleType: 'major',
    icon: <Moon className="w-5 h-5 text-teal-400" />,
    accentColor: 'from-teal-500/20 to-cyan-500/10 border-teal-500/40 text-teal-300',
    emotionalMarkers: [
      { id: 'p1', position: 0.0, emotion: 'Peaceful', intensity: 0.5 },
      { id: 'p2', position: 0.5, emotion: 'Peaceful', intensity: 0.6 },
      { id: 'p3', position: 1.0, emotion: 'Peaceful', intensity: 0.4 },
    ],
    beatDescription: 'Soft meditative pulse & gentle chime',
    instrumentsBadge: 'Bansuri Flute • Felt Piano • Serene Strings',
  },
  {
    id: 'indian-lofi',
    name: 'Indian Lo-Fi Chill',
    subtitle: 'Chai & rain, mellow sitar plucks & relaxed boom-bap rhythm',
    badge: 'Bollywood Chillhop',
    genre: 'Indian Lo-Fi',
    bpm: 78,
    keyRoot: 'D',
    scaleType: 'minor',
    icon: <Coffee className="w-5 h-5 text-amber-400" />,
    accentColor: 'from-amber-500/20 to-rose-500/10 border-amber-500/40 text-amber-300',
    emotionalMarkers: [
      { id: 'il1', position: 0.0, emotion: 'Melancholic', intensity: 0.7 },
      { id: 'il2', position: 0.55, emotion: 'Mystical', intensity: 0.8 },
      { id: 'il3', position: 1.0, emotion: 'Peaceful', intensity: 0.6 },
    ],
    beatDescription: 'Classical Tabla rhythm & swung boom-bap',
    instrumentsBadge: 'Bansuri Flute • Harmonium • Classical Tabla • Upright Bass',
  },
  {
    id: 'rock',
    name: 'High-Energy Rock',
    subtitle: 'Punchy guitar riffs, driving 4/4 drums & anthemic power',
    badge: 'Driving & Powerful',
    genre: 'Rock Anthem',
    bpm: 124,
    keyRoot: 'E',
    scaleType: 'minor',
    icon: <Zap className="w-5 h-5 text-red-400" />,
    accentColor: 'from-red-500/20 to-orange-500/10 border-red-500/40 text-red-300',
    emotionalMarkers: [
      { id: 'r1', position: 0.0, emotion: 'Energetic', intensity: 0.75 },
      { id: 'r2', position: 0.6, emotion: 'Tense', intensity: 0.88 },
      { id: 'r3', position: 1.0, emotion: 'Triumphant', intensity: 0.85 },
    ],
    beatDescription: 'Driving rock kick, snappy snare & 8th hats',
    instrumentsBadge: 'Overdriven Guitar • Bass Guitar • Power Drums',
  },
  {
    id: 'lofi-hiphop',
    name: 'Late Night Lo-Fi',
    subtitle: 'Warm Rhodes keys, chill study vibes & relaxing tape flutter',
    badge: 'Study & Chill',
    genre: 'Lo-fi Hip-Hop',
    bpm: 82,
    keyRoot: 'F',
    scaleType: 'dorian',
    icon: <Radio className="w-5 h-5 text-purple-400" />,
    accentColor: 'from-purple-500/20 to-indigo-500/10 border-purple-500/40 text-purple-300',
    emotionalMarkers: [
      { id: 'lf1', position: 0.0, emotion: 'Melancholic', intensity: 0.7 },
      { id: 'lf2', position: 0.55, emotion: 'Doubtful', intensity: 0.75 },
      { id: 'lf3', position: 1.0, emotion: 'Peaceful', intensity: 0.65 },
    ],
    beatDescription: 'Laid-back swung hip-hop drums',
    instrumentsBadge: 'Felt Piano • Warm Rhodes • Deep Sub-Bass',
  },
  {
    id: 'epic-movie',
    name: 'Epic Movie Climax',
    subtitle: 'Cinematic soaring melody, heroic strings & majestic build',
    badge: 'Hollywood Score',
    genre: 'Epic Film Score',
    bpm: 76,
    keyRoot: 'C',
    scaleType: 'lydian',
    icon: <Film className="w-5 h-5 text-cyan-400" />,
    accentColor: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-300',
    emotionalMarkers: [
      { id: 'em1', position: 0.0, emotion: 'Hopeful', intensity: 0.7 },
      { id: 'em2', position: 0.65, emotion: 'Tense', intensity: 0.9 },
      { id: 'em3', position: 1.0, emotion: 'Triumphant', intensity: 0.85 },
    ],
    beatDescription: 'Cinematic orchestral pulse',
    instrumentsBadge: 'Bowed Strings • Symphonic Brass • Timpani',
  },
  {
    id: 'jazz-cafe',
    name: 'Cozy Jazz Cafe',
    subtitle: 'Sophisticated 7th chords, late-night cafe & smooth keys',
    badge: 'Smooth & Romantic',
    genre: 'Jazz Ballad',
    bpm: 70,
    keyRoot: 'G',
    scaleType: 'dorian',
    icon: <Music className="w-5 h-5 text-rose-400" />,
    accentColor: 'from-rose-500/20 to-pink-500/10 border-rose-500/40 text-rose-300',
    emotionalMarkers: [
      { id: 'jz1', position: 0.0, emotion: 'Peaceful', intensity: 0.6 },
      { id: 'jz2', position: 0.5, emotion: 'Melancholic', intensity: 0.75 },
      { id: 'jz3', position: 1.0, emotion: 'Hopeful', intensity: 0.7 },
    ],
    beatDescription: 'Subtle jazz brushes & gentle taps',
    instrumentsBadge: 'Grand Piano • Walking Bass • Jazz Brushes',
  },
  {
    id: 'synthwave',
    name: 'Retro 80s Synth',
    subtitle: 'Neon arcade highway, analog saws & driving retro electronic beat',
    badge: 'Cyberpunk & Retro',
    genre: 'Synthwave',
    bpm: 115,
    keyRoot: 'A',
    scaleType: 'minor',
    icon: <Waves className="w-5 h-5 text-fuchsia-400" />,
    accentColor: 'from-fuchsia-500/20 to-purple-500/10 border-fuchsia-500/40 text-fuchsia-300',
    emotionalMarkers: [
      { id: 'sw1', position: 0.0, emotion: 'Energetic', intensity: 0.8 },
      { id: 'sw2', position: 0.6, emotion: 'Tense', intensity: 0.85 },
      { id: 'sw3', position: 1.0, emotion: 'Triumphant', intensity: 0.8 },
    ],
    beatDescription: 'Four-on-the-floor driving electronic beat',
    instrumentsBadge: 'Analog Lead • 80s Bass • Electronic Drums',
  },
  {
    id: 'acoustic-folk',
    name: 'Campfire Acoustic',
    subtitle: 'Sunny acoustic guitar, earthy warmth & cheerful melodies',
    badge: 'Organic & Joyful',
    genre: 'Acoustic Folk',
    bpm: 92,
    keyRoot: 'G',
    scaleType: 'major',
    icon: <Sun className="w-5 h-5 text-emerald-400" />,
    accentColor: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-300',
    emotionalMarkers: [
      { id: 'af1', position: 0.0, emotion: 'Hopeful', intensity: 0.7 },
      { id: 'af2', position: 0.5, emotion: 'Energetic', intensity: 0.8 },
      { id: 'af3', position: 1.0, emotion: 'Triumphant', intensity: 0.75 },
    ],
    beatDescription: 'Upbeat organic acoustic groove',
    instrumentsBadge: 'Acoustic Guitar • Violin • Folk Shakers',
  },
];

interface BeginnerPresetsProps {
  currentGenre: GenreType;
  onApplyPreset: (preset: VibePreset) => void;
}

export const BeginnerPresets: React.FC<BeginnerPresetsProps> = ({
  currentGenre,
  onApplyPreset,
}) => {
  const activePreset = VIBE_PRESETS.find((p) => p.genre === currentGenre);

  return (
    <div className="w-full space-y-3 bg-[#161620] p-4 sm:p-5 rounded-2xl border border-[#2b2b3d] shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-amber-500 to-pink-500 text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                1-Click Mood & Style Presets
              </h3>
              <span className="text-[10px] font-mono-daw px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                No Music Knowledge Needed
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Click any vibe below — we instantly configure the key, scale, tempo, drum beat, and emotion arc for you!
            </p>
          </div>
        </div>

        {activePreset && (
          <div className="flex items-center space-x-2 px-3 py-1 rounded-xl bg-[#1d1c2b] border border-purple-500/30 text-xs">
            <span className="text-slate-400 text-[11px]">Active Vibe:</span>
            <span className="font-bold text-purple-300">{activePreset.name}</span>
            <span className="text-[10px] font-mono-daw text-slate-500">• {activePreset.instrumentsBadge}</span>
          </div>
        )}
      </div>

      {/* Preset Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {VIBE_PRESETS.map((preset) => {
          const isActive = currentGenre === preset.genre;
          return (
            <button
              key={preset.id}
              onClick={() => onApplyPreset(preset)}
              className={`group relative p-3 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-br ' + preset.accentColor + ' shadow-lg shadow-purple-500/10 ring-1 ring-purple-400/50'
                  : 'bg-[#191924] border-[#292938] hover:border-[#3d3d52] hover:bg-[#20202e]'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-2">
                <div className="p-1.5 rounded-lg bg-[#121218] border border-[#2a2a38]">
                  {preset.icon}
                </div>
                <span className="text-[9px] font-mono-daw px-1.5 py-0.5 rounded bg-[#121218] text-slate-400 border border-[#282836]">
                  {preset.badge}
                </span>
              </div>

              <div>
                <div className="flex items-center space-x-1">
                  <h4 className="text-xs font-bold text-slate-100 group-hover:text-white leading-snug">
                    {preset.name}
                  </h4>
                  {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />}
                </div>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {preset.subtitle}
                </p>
                <div className="mt-2 text-[9px] font-mono-daw text-amber-400/90 font-medium truncate">
                  {preset.instrumentsBadge}
                </div>
                <div className="mt-1 text-[9px] font-mono-daw text-slate-500 flex items-center justify-between">
                  <span>{preset.bpm} BPM</span>
                  <span className="text-cyan-400/80">{preset.beatDescription}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};


