import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, RefreshCw, AlertCircle, CheckCircle2, Music2 } from 'lucide-react';
import type { NoteItem } from '../../types/music';
import { extractNotesFromAudio } from '../../services/api';
import { audioBufferToWav } from '../../utils/audioWav';
import { extractNotesFromAudioBuffer } from '../../utils/browserPitchDetector';

interface HumRecorderProps {
  tempoBpm: number;
  onExtractedNotes: (notes: NoteItem[]) => void;
  extractedNotes: NoteItem[];
}

export const HumRecorder: React.FC<HumRecorderProps> = ({
  tempoBpm,
  onExtractedNotes,
  extractedNotes,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [decodedBuffer, setDecodedBuffer] = useState<AudioBuffer | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animIdRef = useRef<number | null>(null);
  const timerIdRef = useRef<number | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
      if (timerIdRef.current) clearInterval(timerIdRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  const startRecording = async () => {
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const rawBlob = new Blob(audioChunksRef.current);
        try {
          // Decode browser recording to raw uncompressed AudioBuffer
          const arrayBuf = await rawBlob.arrayBuffer();
          const decodeCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const buffer = await decodeCtx.decodeAudioData(arrayBuf);
          setDecodedBuffer(buffer);

          // Convert AudioBuffer to standard 16-bit PCM WAV
          const pcmWavBlob = audioBufferToWav(buffer);
          setAudioBlob(pcmWavBlob);
          const url = URL.createObjectURL(pcmWavBlob);
          setRecordedAudioUrl(url);
          decodeCtx.close();
        } catch (decodeErr) {
          console.warn('Browser decode fallback:', decodeErr);
          setAudioBlob(rawBlob);
          setRecordedAudioUrl(URL.createObjectURL(rawBlob));
        }

        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close().catch(() => {});
          audioContextRef.current = null;
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIdRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      drawLiveWaveform();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Microphone access denied or not available';
      setErrorMessage(msg);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIdRef.current) clearInterval(timerIdRef.current);
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    }
  };

  const drawLiveWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animIdRef.current = requestAnimationFrame(render);
      analyser.getByteTimeDomainData(dataArray);

      ctx.fillStyle = '#121217';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#22d3ee'; // Studio Cyan
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#22d3ee';

      ctx.beginPath();
      const sliceWidth = (canvas.width * 1.0) / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }

      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };

    render();
  };

  const handleExtractMelody = async () => {
    if (!audioBlob) return;
    setIsProcessing(true);
    setErrorMessage(null);

    // Try backend extraction first
    try {
      const res = await extractNotesFromAudio(audioBlob, tempoBpm);
      if (res.success && res.detected_notes.length > 0) {
        onExtractedNotes(res.detected_notes);
        setIsProcessing(false);
        return;
      }
    } catch (backendErr) {
      console.warn('Backend pitch extraction attempt failed, attempting client-side fallback:', backendErr);
    }

    // Client-side fallback if backend fails or reports format error
    try {
      if (decodedBuffer) {
        const clientNotes = extractNotesFromAudioBuffer(decodedBuffer, tempoBpm);
        if (clientNotes.length > 0) {
          onExtractedNotes(clientNotes);
          setIsProcessing(false);
          return;
        }
      }
      setErrorMessage('No clear pitched humming detected. Please hum a distinct melody without background noise.');
    } catch (clientErr: unknown) {
      setErrorMessage(clientErr instanceof Error ? clientErr.message : 'Error extracting melody');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Waveform Canvas / Recording Visualizer */}
      <div className="relative w-full h-36 bg-[#121217] rounded-xl border border-[#262632] overflow-hidden flex flex-col items-center justify-center p-3 shadow-inner">
        <canvas
          ref={canvasRef}
          width={600}
          height={140}
          className="w-full h-full object-cover"
        />

        {!isRecording && !recordedAudioUrl && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-500">
            <Mic className="w-8 h-8 mb-2 opacity-50 text-cyan-400" />
            <p className="text-xs font-medium">Click Record and hum or whistle a 5–10 second melody</p>
          </div>
        )}

        {isRecording && (
          <div className="absolute top-3 left-3 flex items-center space-x-2 bg-red-500/20 border border-red-500/40 px-2.5 py-1 rounded-full text-red-400 text-xs font-mono-daw">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>RECORDING: {recordingSeconds}s</span>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {!isRecording ? (
            <button
              onClick={startRecording}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-semibold text-sm shadow-md shadow-red-500/20 transition-all cursor-pointer active:scale-95"
            >
              <Mic className="w-4 h-4" />
              <span>Record Hum</span>
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold text-sm border border-red-400/50 shadow-md transition-all cursor-pointer active:scale-95 recording-pulse"
            >
              <Square className="w-4 h-4 text-red-400 fill-red-400" />
              <span>Stop Recording ({recordingSeconds}s)</span>
            </button>
          )}

          {recordedAudioUrl && (
            <audio
              src={recordedAudioUrl}
              controls
              className="h-9 w-60 rounded bg-[#1d1d26] border border-[#2f2f3e]"
            />
          )}
        </div>

        {recordedAudioUrl && (
          <button
            onClick={handleExtractMelody}
            disabled={isProcessing}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold text-sm shadow-md shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analyzing Pitch...</span>
              </>
            ) : (
              <>
                <Music2 className="w-4 h-4" />
                <span>Convert to Notes</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="flex items-center space-x-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-300 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Extracted Notes Preview */}
      {extractedNotes.length > 0 && (
        <div className="p-3 bg-[#191922] border border-[#2b2b38] rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{extractedNotes.length} Notes Extracted from Audio</span>
            </div>
            <button
              onClick={() => onExtractedNotes([])}
              className="text-[11px] text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
            >
              Clear Seed Notes
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {extractedNotes.map((n, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded bg-[#222230] border border-[#333346] text-[11px] font-mono-daw text-cyan-300"
              >
                MIDI {n.pitch} ({n.duration}b @ {n.start_time}b)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
