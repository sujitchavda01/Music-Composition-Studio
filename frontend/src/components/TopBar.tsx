import React from 'react';
import { Volume2, VolumeX, Wand2, Palette, Bell, BellOff } from 'lucide-react';
import { SurliLogo } from './SurliLogo';
import type { ThemeId } from '../types/music';

interface TopBarProps {
  projectTitle: string;
  setProjectTitle: (t: string) => void;
  bpm: number;
  setBpm: (b: number) => void;
  keyRoot: string;
  setKeyRoot: (k: string) => void;
  scaleType: string;
  setScaleType: (s: string) => void;
  isAudioReady: boolean;
  onEnableAudio: () => void;
  // Auto Mode
  isAutoMode: boolean;
  onToggleAutoMode: () => void;
  onAutoMatch: () => void;
  // Theme Engine
  currentTheme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
  // UI Sound Effects (SFX)
  isSfxEnabled: boolean;
  onToggleSfx: () => void;
}

const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const SCALES = [
  { id: 'major', label: 'Major' },
  { id: 'minor', label: 'Minor' },
  { id: 'dorian', label: 'Dorian' },
  { id: 'lydian', label: 'Lydian' },
  { id: 'bhairav', label: 'Indian Bhairav' },
  { id: 'yaman', label: 'Indian Yaman' },
];

const THEMES: { id: ThemeId; label: string; iconColor: string }[] = [
  { id: 'midnight', label: 'Midnight Studio', iconColor: 'bg-indigo-500' },
  { id: 'raga-gold', label: 'Surli Raga Gold', iconColor: 'bg-amber-500' },
  { id: 'cyber-dusk', label: 'Cyber Dusk', iconColor: 'bg-pink-500' },
  { id: 'peaceful-emerald', label: 'Peaceful Emerald', iconColor: 'bg-emerald-500' },
];

export const TopBar: React.FC<TopBarProps> = ({
  projectTitle,
  setProjectTitle,
  bpm,
  setBpm,
  keyRoot,
  setKeyRoot,
  scaleType,
  setScaleType,
  isAudioReady,
  onEnableAudio,
  isAutoMode,
  onToggleAutoMode,
  onAutoMatch,
  currentTheme,
  onSelectTheme,
  isSfxEnabled,
  onToggleSfx,
}) => {
  return (
    <header className="h-18 bg-[#14141c]/95 backdrop-blur-xl border-b border-[#252535] px-4 sm:px-6 flex items-center justify-between shadow-xl sticky top-0 z-50">
      {/* 1. Surli Logo & Project Name */}
      <div className="flex items-center space-x-4">
        <SurliLogo size="md" showSubtitle={true} />

        <div className="h-6 w-px bg-[#2b2b3c] hidden sm:block" />

        {/* Project Title Input */}
        <input
          type="text"
          value={projectTitle}
          onChange={(e) => setProjectTitle(e.target.value)}
          className="hidden md:block bg-[#1b1b26] hover:bg-[#20202e] focus:bg-[#20202e] text-xs text-slate-200 px-3 py-1.5 rounded-lg border border-[#2d2d3e] focus:outline-none focus:border-amber-500/60 transition-all w-44 font-medium"
          placeholder="Untitled Session"
          title="Click to rename project"
        />
      </div>

      {/* 2. Global DAW Controls: Auto Tempo & Key, SFX & Theme */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Auto Mode & Instant Auto Match Buttons */}
        <div className="flex items-center space-x-1">
          <button
            onClick={onToggleAutoMode}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isAutoMode
                ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/50 text-amber-300 shadow-sm shadow-amber-500/10'
                : 'bg-[#1b1b24] text-slate-400 hover:text-slate-200 border-[#2c2c3e]'
            }`}
            title={
              isAutoMode
                ? 'Auto Tempo & Key ON: Automatically tunes optimal BPM and Key when genre/preset changes'
                : 'Auto Tempo & Key OFF: Manual override enabled'
            }
          >
            <Wand2 className={`w-3.5 h-3.5 ${isAutoMode ? 'text-amber-400 animate-spin-slow' : ''}`} />
            <span className="font-mono-daw tracking-wide">
              {isAutoMode ? 'Auto BPM & Key' : 'Manual Mode'}
            </span>
          </button>
          <button
            onClick={onAutoMatch}
            className="p-1.5 rounded-lg bg-[#1b1b24] hover:bg-[#232330] text-amber-400 border border-[#2c2c3e] hover:border-amber-500/40 text-xs transition-all cursor-pointer"
            title="Auto-Match: Instantly re-tune optimal Key & BPM for selected genre"
          >
            <Wand2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* BPM Counter */}
        <div className="flex items-center bg-[#181822] px-2.5 py-1.5 rounded-lg border border-[#2c2c3e] space-x-1.5">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">TEMPO</span>
          <input
            type="number"
            min={40}
            max={220}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-12 bg-transparent text-xs font-mono-daw font-bold text-amber-400 focus:outline-none text-right"
          />
          <span className="text-[10px] font-mono-daw text-slate-500">BPM</span>
        </div>

        {/* Key & Scale Selection */}
        <div className="hidden lg:flex items-center bg-[#181822] px-2.5 py-1.5 rounded-lg border border-[#2c2c3e] space-x-1.5">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">KEY</span>
          <select
            value={keyRoot}
            onChange={(e) => setKeyRoot(e.target.value)}
            className="bg-[#21212e] text-xs font-mono-daw font-bold text-cyan-400 rounded px-1.5 py-0.5 border border-[#343446] focus:outline-none cursor-pointer"
          >
            {KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            value={scaleType}
            onChange={(e) => setScaleType(e.target.value)}
            className="bg-[#21212e] text-xs font-mono-daw text-slate-300 rounded px-1.5 py-0.5 border border-[#343446] focus:outline-none cursor-pointer"
          >
            {SCALES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* UI Sound Effects (SFX) Toggle */}
        <button
          onClick={onToggleSfx}
          className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
            isSfxEnabled
              ? 'bg-[#1b1b24] text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10'
              : 'bg-[#1b1b24] text-slate-500 border-[#2c2c3e] hover:text-slate-400'
          }`}
          title={isSfxEnabled ? 'UI SFX Enabled (Click to Mute)' : 'UI SFX Muted (Click to Enable)'}
        >
          {isSfxEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
          <span className="font-mono-daw hidden sm:inline">{isSfxEnabled ? 'SFX On' : 'SFX Mute'}</span>
        </button>

        {/* Theme Switcher Dropdown */}
        <div className="relative group">
          <div className="flex items-center bg-[#181822] p-1.5 rounded-lg border border-[#2c2c3e] hover:border-slate-500/50 cursor-pointer">
            <Palette className="w-4 h-4 text-slate-300" />
            <select
              value={currentTheme}
              onChange={(e) => onSelectTheme(e.target.value as ThemeId)}
              className="bg-transparent text-[11px] font-mono-daw text-slate-300 focus:outline-none cursor-pointer ml-1.5 pr-1"
              title="Select Studio Theme"
            >
              {THEMES.map((th) => (
                <option key={th.id} value={th.id} className="bg-[#181822] text-slate-200">
                  {th.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Audio Engine Online Status */}
        <button
          onClick={onEnableAudio}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border transition-all cursor-pointer ${
            isAudioReady
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse hover:bg-amber-500/30'
          }`}
          title={isAudioReady ? 'Web Audio Engine Active & Glitch-Free' : 'Click to initialize Web Audio Engine'}
        >
          {isAudioReady ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{isAudioReady ? 'Audio Online' : 'Enable Audio'}</span>
        </button>
      </div>
    </header>
  );
};
