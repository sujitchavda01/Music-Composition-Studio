import React, { useState, useRef } from 'react';
import { Plus, Trash2, Activity } from 'lucide-react';
import type { EmotionalMarker, EmotionType } from '../../types/music';

interface EmotionTimelineProps {
  markers: EmotionalMarker[];
  onChangeMarkers: (markers: EmotionalMarker[]) => void;
  totalBars: number;
}

const AVAILABLE_EMOTIONS: EmotionType[] = [
  'Hopeful',
  'Peaceful',
  'Mystical',
  'Energetic',
  'Melancholic',
  'Doubtful',
  'Tense',
  'Triumphant',
];

const EMOTION_COLORS: Record<EmotionType, string> = {
  Hopeful: '#38bdf8',    // sky blue
  Peaceful: '#34d399',   // emerald
  Mystical: '#c084fc',   // purple
  Energetic: '#fb923c',  // orange
  Melancholic: '#818cf8',// indigo
  Doubtful: '#fbbf24',   // amber
  Tense: '#f43f5e',      // rose / red
  Triumphant: '#e879f9', // fuchsia
};

export const EmotionTimeline: React.FC<EmotionTimelineProps> = ({
  markers,
  onChangeMarkers,
  totalBars,
}) => {
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Add new marker
  const addMarker = () => {
    if (markers.length >= 5) return;
    const newId = `m_${Date.now()}`;
    // Find open spot along timeline
    const pos = markers.length === 2 ? 0.5 : 0.75;
    const newMarker: EmotionalMarker = {
      id: newId,
      position: pos,
      emotion: 'Tense',
      intensity: 0.8,
    };
    const updated = [...markers, newMarker].sort((a, b) => a.position - b.position);
    onChangeMarkers(updated);
    setActiveMarkerId(newId);
  };

  // Remove marker (min 2 required)
  const removeMarker = (id: string) => {
    if (markers.length <= 2) return;
    const updated = markers.filter((m) => m.id !== id);
    onChangeMarkers(updated);
    if (activeMarkerId === id) setActiveMarkerId(null);
  };

  // Update marker properties
  const updateMarker = (id: string, updates: Partial<EmotionalMarker>) => {
    const updated = markers.map((m) => (m.id === id ? { ...m, ...updates } : m));
    // Re-sort by position
    updated.sort((a, b) => a.position - b.position);
    onChangeMarkers(updated);
  };

  // Timeline click to position marker or drag
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || !activeMarkerId) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const newPos = Math.round((x / rect.width) * 100) / 100;
    updateMarker(activeMarkerId, { position: newPos });
  };

  // Generate smooth SVG Bézier path connecting the markers
  const generateCurvePath = (width: number, height: number): string => {
    if (markers.length === 0) return '';
    const sorted = [...markers].sort((a, b) => a.position - b.position);

    const points = sorted.map((m) => ({
      x: m.position * width,
      // Invert Y so high intensity / tension is higher up
      y: height - m.intensity * (height - 24) - 12,
    }));

    // Ensure edge points
    if (points[0].x > 0) {
      points.unshift({ x: 0, y: points[0].y });
    }
    if (points[points.length - 1].x < width) {
      points.push({ x: width, y: points[points.length - 1].y });
    }

    if (points.length < 2) return '';

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) * 0.5;
      const cpX2 = p0.x + (p1.x - p0.x) * 0.5;
      d += ` C ${cpX1} ${p0.y}, ${cpX2} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const activeMarker = markers.find((m) => m.id === activeMarkerId) || markers[0];

  return (
    <section className="bg-[#181820] border border-[#272733] rounded-2xl p-5 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262634] pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              Emotional Arc & Tension Trajectory
            </h3>
            <p className="text-[11px] text-slate-400">
              Drag markers to shape the song’s emotional progression; the rule-based harmony engine realizes this with harmonic tension.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={addMarker}
            disabled={markers.length >= 5}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#23232f] hover:bg-[#2e2e3d] text-amber-400 text-xs font-semibold border border-[#373748] transition-all disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Node ({markers.length}/5)</span>
          </button>
        </div>
      </div>

      {/* Main Curve Timeline Bar */}
      <div
        ref={timelineRef}
        onClick={handleTimelineClick}
        className="relative w-full h-36 bg-[#131318] rounded-xl border border-[#262634] overflow-hidden cursor-crosshair shadow-inner select-none"
      >
        {/* Bar Grid Markings */}
        <div className="absolute inset-0 flex justify-between pointer-events-none opacity-20">
          {Array.from({ length: totalBars }).map((_, barIdx) => (
            <div
              key={barIdx}
              className="h-full border-r border-slate-400 flex flex-col justify-end p-1 text-[9px] font-mono-daw text-slate-400"
            >
              B{barIdx + 1}
            </div>
          ))}
        </div>

        {/* Tension Level Guidelines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none p-2 opacity-15">
          <div className="border-b border-rose-500 text-[9px] font-mono-daw text-rose-400">High Tension (Diminished / Altered 7th)</div>
          <div className="border-b border-amber-500 text-[9px] font-mono-daw text-amber-400">Moderate Tension (Dominant / Minor 7th)</div>
          <div className="border-b border-emerald-500 text-[9px] font-mono-daw text-emerald-400">Low Tension / Consonance (Major / Tonic)</div>
        </div>

        {/* SVG Tension Automation Curve */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <path
            d={generateCurvePath(800, 144)}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
          />
        </svg>

        {/* Draggable glowing marker nodes */}
        {markers.map((m) => {
          const isSelected = activeMarkerId === m.id;
          const markerColor = EMOTION_COLORS[m.emotion] || '#fbbf24';
          const leftPercent = m.position * 100;
          // Invert intensity for top position
          const topPercent = (1.0 - m.intensity) * 70 + 10;

          return (
            <div
              key={m.id}
              onClick={(e) => {
                e.stopPropagation();
                setActiveMarkerId(m.id);
              }}
              style={{
                left: `${leftPercent}%`,
                top: `${topPercent}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing z-20 group"
            >
              {/* Glowing Node Point */}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                  isSelected ? 'scale-125 ring-4 ring-amber-400/40 shadow-lg' : 'hover:scale-110'
                }`}
                style={{
                  backgroundColor: markerColor,
                  boxShadow: `0 0 15px ${markerColor}99`,
                }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
              </div>

              {/* Marker Tooltip Badge */}
              <div
                className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded text-[10px] font-mono-daw font-bold text-white shadow-md border border-white/20 pointer-events-none"
                style={{ backgroundColor: `${markerColor}ee` }}
              >
                {m.emotion} ({Math.round(m.intensity * 100)}%)
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Marker Control Inspector */}
      {activeMarker && (
        <div className="flex flex-wrap items-center justify-between bg-[#191924] p-3 rounded-xl border border-[#2a2a3a] gap-4">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-semibold text-slate-400">Node Inspector:</span>
            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400">Emotion:</label>
              <select
                value={activeMarker.emotion}
                onChange={(e) =>
                  updateMarker(activeMarker.id, { emotion: e.target.value as EmotionType })
                }
                className="bg-[#242434] text-xs font-semibold text-slate-200 rounded px-2.5 py-1 border border-[#38384e] focus:outline-none cursor-pointer"
              >
                {AVAILABLE_EMOTIONS.map((emo) => (
                  <option key={emo} value={emo}>
                    {emo}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400">Intensity / Tension:</label>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={activeMarker.intensity}
                onChange={(e) =>
                  updateMarker(activeMarker.id, { intensity: Number(e.target.value) })
                }
                className="w-24 accent-amber-400 cursor-pointer h-1.5"
              />
              <span className="text-xs font-mono-daw text-amber-400 font-bold">
                {Math.round(activeMarker.intensity * 100)}%
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400">Position:</label>
              <input
                type="range"
                min={0.0}
                max={1.0}
                step={0.02}
                value={activeMarker.position}
                onChange={(e) =>
                  updateMarker(activeMarker.id, { position: Number(e.target.value) })
                }
                className="w-24 accent-purple-500 cursor-pointer h-1.5"
              />
              <span className="text-xs font-mono-daw text-purple-400 font-bold">
                {Math.round(activeMarker.position * 100)}%
              </span>
            </div>
          </div>

          {markers.length > 2 && (
            <button
              onClick={() => removeMarker(activeMarker.id)}
              className="flex items-center space-x-1 text-xs text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Node</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
};
