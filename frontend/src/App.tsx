import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import type {
  GenreType,
  GenreMeta,
  NoteItem,
  EmotionalMarker,
  GeneratedVariation,
  GenerationRequest,
  ThemeId,
} from './types/music';
import { fetchGenres, generateMusic } from './services/api';
import { useToneAudio } from './hooks/useToneAudio';
import { TopBar } from './components/TopBar';
import { InputPanel } from './components/InputPanel/InputPanel';
import { EmotionTimeline } from './components/EmotionTimeline/EmotionTimeline';
import { ResultsContainer } from './components/ResultsPanel/ResultsContainer';
import { transposeVariation, retuneVariationBpm, syncRetunedMidi } from './utils/musicTuning';

const GENRE_OPTIMAL_SETTINGS: Record<GenreType, { bpm: number; keyRoot: string; scaleType: string }> = {
  'Indian Lo-Fi': { bpm: 78, keyRoot: 'D', scaleType: 'minor' }, // Raga Kafi
  'Indian Raga Fusion': { bpm: 84, keyRoot: 'C', scaleType: 'bhairav' }, // Raga Bhairav
  'Rock Anthem': { bpm: 126, keyRoot: 'E', scaleType: 'minor' }, // Rock Pentatonic
  'Peaceful Ambient': { bpm: 64, keyRoot: 'C', scaleType: 'major' }, // Serene Lydian/Major
  'Lo-fi Hip-Hop': { bpm: 80, keyRoot: 'F', scaleType: 'dorian' },
  'Jazz Ballad': { bpm: 72, keyRoot: 'G', scaleType: 'dorian' },
  'Synthwave': { bpm: 118, keyRoot: 'A', scaleType: 'minor' },
  'Acoustic Folk': { bpm: 94, keyRoot: 'G', scaleType: 'major' },
  'Epic Film Score': { bpm: 76, keyRoot: 'D', scaleType: 'minor' },
  '60s Motown': { bpm: 116, keyRoot: 'Bb', scaleType: 'major' },
};

const THEME_STYLES: Record<ThemeId, { bg: string; hero: string; border: string }> = {
  midnight: {
    bg: 'bg-[#0d0d14]',
    hero: 'from-[#191929] via-[#161622] to-[#12121c]',
    border: 'border-[#262638]',
  },
  'raga-gold': {
    bg: 'bg-[#0f0c0a]',
    hero: 'from-[#241a12] via-[#1c140e] to-[#140e0a]',
    border: 'border-[#38281c]',
  },
  'cyber-dusk': {
    bg: 'bg-[#0d0b16]',
    hero: 'from-[#221634] via-[#1a1129] to-[#120b1e]',
    border: 'border-[#33224d]',
  },
  'peaceful-emerald': {
    bg: 'bg-[#09110e]',
    hero: 'from-[#132820] via-[#0f2019] to-[#0a1612]',
    border: 'border-[#203c30]',
  },
};

export const App: React.FC = () => {
  // Global Project & Studio State
  const [projectTitle, setProjectTitle] = useState<string>('Surli Session 01');
  const [bpm, setBpm] = useState<number>(78);
  const [keyRoot, setKeyRoot] = useState<string>('D');
  const [scaleType, setScaleType] = useState<string>('minor');
  const [totalBars, setTotalBars] = useState<number>(16);

  // Auto Mode (Auto Tempo & Key tuning)
  const [isAutoMode, setIsAutoMode] = useState<boolean>(true);

  // Studio Theme State
  const [currentTheme, setCurrentTheme] = useState<ThemeId>('midnight');

  // Input Panel State
  const [inputMode, setInputMode] = useState<'hum' | 'piano_roll' | 'pure'>('pure');
  const [genres, setGenres] = useState<GenreMeta[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<GenreType>('Indian Lo-Fi');
  const [seedNotes, setSeedNotes] = useState<NoteItem[]>([]);

  // Emotional Arc State
  const [emotionalMarkers, setEmotionalMarkers] = useState<EmotionalMarker[]>([
    { id: 'm1', position: 0.0, emotion: 'Peaceful', intensity: 0.7 },
    { id: 'm2', position: 0.55, emotion: 'Mystical', intensity: 0.85 },
    { id: 'm3', position: 1.0, emotion: 'Hopeful', intensity: 0.8 },
  ]);

  // Generation & Results State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [variations, setVariations] = useState<GeneratedVariation[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Tone.js Audio Engine
  const audio = useToneAudio();

  // Load genres on startup
  useEffect(() => {
    fetchGenres().then((loadedGenres) => {
      if (loadedGenres.length > 0) {
        setGenres(loadedGenres);
      }
    });
  }, []);

  // Auto Match helper: instantly applies optimal Key and BPM for selected genre
  const handleAutoMatch = () => {
    const opt = GENRE_OPTIMAL_SETTINGS[selectedGenre];
    if (opt) {
      setBpm(opt.bpm);
      setKeyRoot(opt.keyRoot);
      setScaleType(opt.scaleType);
      audio.playSfx('click');
    }
  };

  // Toggle Auto Mode
  const handleToggleAutoMode = () => {
    setIsAutoMode((prev) => {
      const next = !prev;
      if (next) {
        const opt = GENRE_OPTIMAL_SETTINGS[selectedGenre];
        if (opt) {
          setBpm(opt.bpm);
          setKeyRoot(opt.keyRoot);
          setScaleType(opt.scaleType);
        }
      }
      audio.playSfx('click');
      return next;
    });
  };

  // Update BPM, Scale, and Beat Style when genre changes (Auto or Manual)
  const handleSelectGenre = (genreName: GenreType) => {
    setSelectedGenre(genreName);
    audio.playSfx('click');

    if (isAutoMode) {
      const opt = GENRE_OPTIMAL_SETTINGS[genreName];
      if (opt) {
        setBpm(opt.bpm);
        setKeyRoot(opt.keyRoot);
        setScaleType(opt.scaleType);
        return;
      }
    }

    const found = genres.find((g) => g.name === genreName);
    if (found) {
      setBpm(found.bpm);
      if (found.scale) setScaleType(found.scale);
    }
  };

  // Theme switch handler
  const handleSelectTheme = (theme: ThemeId) => {
    setCurrentTheme(theme);
    audio.playSfx('click');
  };

  // Debounced MIDI syncing to prevent spamming backend on slider drags / key changes
  const syncMidiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedSyncMidi = useCallback((vars: GeneratedVariation[]) => {
    if (syncMidiTimerRef.current) clearTimeout(syncMidiTimerRef.current);
    syncMidiTimerRef.current = setTimeout(() => {
      vars.forEach(syncRetunedMidi);
    }, 350);
  }, []);

  // Retune all variations to a new BPM in real-time
  const handleRetuneAllBpm = (newBpm: number) => {
    const clamped = Math.max(40, Math.min(240, Math.round(newBpm)));
    setBpm(clamped);
    if (variations.length === 0) return;

    const updated = variations.map((v) => retuneVariationBpm(v, clamped));
    setVariations(updated);
    debouncedSyncMidi(updated);

    if (audio.isPlaying && audio.activeVariationId) {
      const active = updated.find((v) => v.id === audio.activeVariationId);
      if (active) audio.playVariation(active, true);
    }
  };

  // Transpose all variations by semitones or to a new key root in real-time
  const handleTransposeAll = (semitones: number, newKeyRoot?: string) => {
    if (newKeyRoot) setKeyRoot(newKeyRoot);
    if (variations.length === 0) return;

    const updated = variations.map((v) => transposeVariation(v, semitones, newKeyRoot));
    setVariations(updated);
    debouncedSyncMidi(updated);

    if (audio.isPlaying && audio.activeVariationId) {
      const active = updated.find((v) => v.id === audio.activeVariationId);
      if (active) audio.playVariation(active, true);
    }
  };

  // Retune a single variation's BPM
  const handleRetuneVariationBpm = (varId: string, newBpm: number) => {
    const clamped = Math.max(40, Math.min(240, Math.round(newBpm)));
    const updated = variations.map((v) => (v.id === varId ? retuneVariationBpm(v, clamped) : v));
    setVariations(updated);
    const target = updated.find((v) => v.id === varId);
    if (target) debouncedSyncMidi([target]);

    if (audio.isPlaying && audio.activeVariationId === varId && target) {
      audio.playVariation(target, true);
    }
  };

  // Transpose a single variation
  const handleTransposeVariation = (varId: string, semitones: number, newKeyRoot?: string) => {
    const updated = variations.map((v) =>
      v.id === varId ? transposeVariation(v, semitones, newKeyRoot) : v
    );
    setVariations(updated);
    const target = updated.find((v) => v.id === varId);
    if (target) debouncedSyncMidi([target]);

    if (audio.isPlaying && audio.activeVariationId === varId && target) {
      audio.playVariation(target, true);
    }
  };

  // Generate action
  const handleGenerate = async () => {
    setErrorMessage(null);
    audio.playSfx('click');

    // Validation
    if (inputMode === 'hum' && seedNotes.length === 0) {
      setErrorMessage('Please record your humming and extract notes, or switch to Pure Generation mode.');
      return;
    }
    if (inputMode === 'piano_roll' && seedNotes.length === 0) {
      setErrorMessage('Please place at least 2 notes on the piano roll as a seed, or switch to Pure Generation mode.');
      return;
    }

    setIsGenerating(true);
    setGenerationStep('Analyzing melodic contour & genre Markov models...');

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/generate`;
      let ws: WebSocket | null = null;
      try {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          ws?.send(JSON.stringify({ genre: selectedGenre }));
        };
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.message) setGenerationStep(data.message);
          } catch (e) {
            // ignore
          }
        };
      } catch (wsErr) {
        // WebSocket optional, continue with HTTP
      }

      await new Promise((r) => setTimeout(r, 600));
      setGenerationStep('Harmonizing emotional tension arc with rule-based music theory...');

      const reqPayload: GenerationRequest = {
        input_mode: inputMode,
        genre: selectedGenre,
        tempo_bpm: bpm,
        key_root: keyRoot,
        key_scale: scaleType,
        total_bars: totalBars,
        emotional_arc: emotionalMarkers,
        seed_notes: inputMode === 'pure' ? [] : seedNotes,
      };

      const resultVariations = await generateMusic(reqPayload);
      setVariations(resultVariations);
      setGenerationStep('Rendering multi-track MIDI & synthesis channels...');

      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }

      // Play success chime
      audio.playSfx('success');

      setTimeout(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }, 300);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setErrorMessage(msg);
    } finally {
      setIsGenerating(false);
      setGenerationStep('');
    }
  };

  const currentThemeStyle = THEME_STYLES[currentTheme] || THEME_STYLES.midnight;

  return (
    <div className={`min-h-screen ${currentThemeStyle.bg} text-[#e2e8f0] pb-24 selection:bg-amber-500 selection:text-black transition-colors duration-300`}>
      {/* Surli DAW Top Bar */}
      <TopBar
        projectTitle={projectTitle}
        setProjectTitle={setProjectTitle}
        bpm={bpm}
        setBpm={(val: number) => handleRetuneAllBpm(val)}
        keyRoot={keyRoot}
        setKeyRoot={(val: string) => handleTransposeAll(0, val)}
        scaleType={scaleType}
        setScaleType={setScaleType}
        isAudioReady={audio.isAudioReady}
        onEnableAudio={audio.ensureAudioContext}
        isAutoMode={isAutoMode}
        onToggleAutoMode={handleToggleAutoMode}
        onAutoMatch={handleAutoMatch}
        currentTheme={currentTheme}
        onSelectTheme={handleSelectTheme}
        isSfxEnabled={audio.isSfxEnabled}
        onToggleSfx={audio.toggleSfx}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Workspace Intro Hero Banner */}
        <div className={`flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r ${currentThemeStyle.hero} border ${currentThemeStyle.border} shadow-2xl`}>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono-daw tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                SURLI STUDIO
              </span>
              <span className="text-[11px] font-mono-daw text-slate-500">•</span>
              <span className="text-[11px] font-mono-daw text-cyan-400">
                Indian & Global AI Composition
              </span>
              <span className="text-[11px] font-mono-daw text-slate-500">•</span>
              <span className="text-[11px] font-mono-daw text-pink-400">
                Zero-Crackling Web Audio
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white m-0">
              Transform Musical Ideas into Studio-Grade Compositions
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Hum a melody, sketch notes on the piano roll, or direct emotional arcs. <strong>Surli</strong> crafts 3 distinct studio variations with authentic instruments — <em>Bansuri Flute, Acoustic Guitar, Grand Piano, Harmonium, Classical Tabla, Precision Bass, and Bowed Strings</em>.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-[#13131c]/80 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#272738]">
            <div className="text-right">
              <div className="flex items-center justify-end space-x-1">
                <span className="text-[10px] font-mono-daw text-slate-500 uppercase">Session Tuning</span>
                {isAutoMode && (
                  <span className="text-[9px] font-mono-daw px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    AUTO
                  </span>
                )}
              </div>
              <div className="text-xs font-bold font-mono-daw text-slate-200">
                {keyRoot} {scaleType.toUpperCase()} @ {bpm} BPM
              </div>
            </div>
            <div className="h-7 w-px bg-[#2a2a38]" />
            <div className="text-left">
              <div className="text-[10px] font-mono-daw text-slate-500 uppercase">Length</div>
              <select
                value={totalBars}
                onChange={(e) => {
                  setTotalBars(Number(e.target.value));
                  audio.playSfx('click');
                }}
                className="bg-transparent text-xs font-bold font-mono-daw text-amber-400 focus:outline-none cursor-pointer"
              >
                <option value={8} className="bg-[#1a1a24] text-slate-200">8 Bars</option>
                <option value={16} className="bg-[#1a1a24] text-slate-200">16 Bars</option>
                <option value={24} className="bg-[#1a1a24] text-slate-200">24 Bars</option>
                <option value={32} className="bg-[#1a1a24] text-slate-200">32 Bars</option>
              </select>
            </div>
          </div>
        </div>

        {/* 1. Input Panel (Hum, Piano Roll, Pure Gen + Genre Picker + 1-Click Beginner Presets) */}
        <InputPanel
          inputMode={inputMode}
          setInputMode={(m) => {
            setInputMode(m);
            audio.playSfx('click');
          }}
          genres={genres}
          selectedGenre={selectedGenre}
          onSelectGenre={handleSelectGenre}
          seedNotes={seedNotes}
          setSeedNotes={setSeedNotes}
          bpm={bpm}
        />

        {/* 2. Emotional Arc Timeline */}
        <EmotionTimeline
          markers={emotionalMarkers}
          onChangeMarkers={setEmotionalMarkers}
          totalBars={totalBars}
        />

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-900/30 border border-red-500/50 flex items-center space-x-3 text-red-200 text-sm">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 3. Primary Generate Action Bar */}
        <div className="flex flex-col items-center justify-center pt-2 pb-2">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`group relative flex items-center justify-center space-x-3 px-10 py-4 rounded-2xl font-bold text-base tracking-wide text-white shadow-2xl transition-all cursor-pointer select-none active:scale-95 ${
              isGenerating
                ? 'bg-amber-900/60 border border-amber-500/40 cursor-wait'
                : 'bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 hover:from-amber-400 hover:via-rose-400 hover:to-indigo-500 shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-[1.02] border border-amber-400/30'
            }`}
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin text-amber-200" />
                <span className="bg-gradient-to-r from-white via-amber-200 to-rose-200 bg-clip-text text-transparent">
                  {generationStep || 'Composing Pieces...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-200 group-hover:rotate-12 transition-transform" />
                <span>Generate 3 Surli Compositions</span>
              </>
            )}
          </button>

          {isGenerating && (
            <div className="mt-3 flex items-center space-x-2 text-xs font-mono-daw text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>{generationStep || 'Building harmonic tension and Markov transitions...'}</span>
            </div>
          )}
        </div>

        {/* 4. Results Panel (3 Variations with Mini Piano Roll, Tension Curve, Mixer, and MIDI export) */}
        <ResultsContainer
          variations={variations}
          onRegenerate={handleGenerate}
          isGenerating={isGenerating}
          isPlaying={audio.isPlaying}
          activeVariationId={audio.activeVariationId}
          playbackProgress={audio.playbackProgress}
          currentBeat={audio.currentBeat}
          onPlayVariation={audio.playVariation}
          mixer={audio.mixer}
          onSetMelodyVolume={audio.setMelodyVolume}
          onSetChordsVolume={audio.setChordsVolume}
          onSetBassVolume={audio.setBassVolume}
          onSetDrumsVolume={audio.setDrumsVolume}
          onToggleMelodyMute={audio.toggleMelodyMute}
          onToggleChordsMute={audio.toggleChordsMute}
          onToggleBassMute={audio.toggleBassMute}
          onToggleDrumsMute={audio.toggleDrumsMute}
          onToggleMelodySolo={audio.toggleMelodySolo}
          onToggleChordsSolo={audio.toggleChordsSolo}
          onToggleBassSolo={audio.toggleBassSolo}
          onToggleDrumsSolo={audio.toggleDrumsSolo}
          onResetVolume={audio.resetChannelVolume}
          onResetAllVolumes={audio.resetAllVolumes}
          onToggleLoopMode={audio.toggleLoopMode}
          onExportAudio={audio.exportVariationAudio}
          isExportingAudio={audio.isExportingAudio}
          onExportStem={audio.exportVariationStem}
          onExportAllStems={audio.exportAllStems}
          isExportingStem={audio.isExportingStem}
          onRetuneAllBpm={handleRetuneAllBpm}
          onTransposeAll={handleTransposeAll}
          onRetuneVariationBpm={handleRetuneVariationBpm}
          onTransposeVariation={handleTransposeVariation}
          globalBpm={bpm}
          globalKeyRoot={keyRoot}
        />
      </main>
    </div>
  );
};

export default App;
