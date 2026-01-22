import { useState, useEffect, useRef, useCallback } from "react";
import { X, Mic, Square, Volume2, VolumeX, Phone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVoiceRecorder, useVoiceStream } from "@/replit_integrations/audio";

interface VoiceModeProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: (userTranscript: string, assistantText: string) => void;
  conversationHistory?: Array<{ role: string; content: string }>;
}

const VOICES = [
  { id: "alloy", name: "Alloy", color: "#8b5cf6" },
  { id: "echo", name: "Echo", color: "#06b6d4" },
  { id: "fable", name: "Fable", color: "#f59e0b" },
  { id: "onyx", name: "Onyx", color: "#6b7280" },
  { id: "nova", name: "Nova", color: "#ec4899" },
  { id: "shimmer", name: "Shimmer", color: "#10b981" },
];

export function VoiceMode({ isOpen, onClose, onComplete, conversationHistory = [] }: VoiceModeProps) {
  const [phase, setPhase] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [transcript, setTranscript] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0]);
  const [showVoices, setShowVoices] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const animationRef = useRef<number>();
  const autoListenRef = useRef(true);
  const audioContextRef = useRef<AudioContext>();
  const analyserRef = useRef<AnalyserNode>();
  const streamRef = useRef<MediaStream>();
  const conversationRef = useRef(conversationHistory);

  useEffect(() => {
    conversationRef.current = conversationHistory;
  }, [conversationHistory]);

  const voiceRecorder = useVoiceRecorder();

  const handleTranscript = useCallback((text: string) => {
    setTranscript(text);
    setPhase("thinking");
  }, []);

  const handleTextChunk = useCallback((chunk: string) => {
    setPhase("speaking");
    setStreamingText(prev => prev + chunk);
  }, []);

  const handleComplete = useCallback((userTranscript: string, assistantText: string) => {
    setStreamingText("");
    onComplete?.(userTranscript, assistantText);
    setTimeout(() => {
      if (autoListenRef.current && isOpen) {
        startListening();
      }
    }, 200);
  }, [onComplete, isOpen]);

  const handleError = useCallback(() => {
    setPhase("idle");
    setStreamingText("");
  }, []);

  const voiceStream = useVoiceStream({
    onUserTranscript: handleTranscript,
    onTextChunk: handleTextChunk,
    onComplete: handleComplete,
    onError: handleError,
  });

  const setupAudio = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 64;
      analyserRef.current.smoothingTimeConstant = 0.5;
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
    } catch {}
  }, []);

  const getLevel = useCallback(() => {
    if (!analyserRef.current) return 0;
    const data = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(data);
    return data.reduce((a, b) => a + b, 0) / data.length / 255;
  }, []);

  const startListening = useCallback(async () => {
    setPhase("listening");
    setTranscript("");
    setStreamingText("");
    await setupAudio();
    await voiceRecorder.startRecording();
  }, [voiceRecorder, setupAudio]);

  const stopListening = useCallback(async () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    const blob = await voiceRecorder.stopRecording();
    if (blob && blob.size > 500) {
      setPhase("thinking");
      voiceStream.streamVoiceResponse(blob, conversationRef.current, selectedVoice.id);
    } else {
      setPhase("idle");
    }
  }, [voiceRecorder, voiceStream, selectedVoice]);

  const handleMicClick = useCallback(() => {
    if (voiceRecorder.isRecording) {
      stopListening();
    } else if (phase === "idle" || phase === "speaking") {
      startListening();
    }
  }, [voiceRecorder.isRecording, phase, startListening, stopListening]);

  const handleClose = useCallback(() => {
    autoListenRef.current = false;
    voiceRecorder.stopRecording();
    voiceStream.cancel();
    setPhase("idle");
    setTranscript("");
    setStreamingText("");
    streamRef.current?.getTracks().forEach(t => t.stop());
    onClose();
  }, [voiceRecorder, voiceStream, onClose]);

  useEffect(() => {
    if (isOpen && phase === "idle") {
      autoListenRef.current = true;
      const t = setTimeout(() => startListening(), 200);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const animate = () => {
      if (phase === "listening") {
        setAudioLevel(getLevel());
      } else {
        setAudioLevel(phase === "speaking" ? 0.3 + Math.random() * 0.3 : 0);
      }
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [isOpen, phase, getLevel]);

  useEffect(() => {
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  if (!isOpen) return null;

  const color = selectedVoice.color;
  const scale = 1 + audioLevel * 0.3;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black overflow-hidden">
      <div 
        className="absolute inset-0 transition-opacity duration-500"
        style={{ 
          background: `radial-gradient(circle at center, ${color}20 0%, transparent 70%)`,
          opacity: phase === "listening" || phase === "speaking" ? 1 : 0.3
        }}
      />

      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
        <button
          onClick={() => setShowVoices(!showVoices)}
          className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white/80 text-sm transition-colors"
          data-testid="voice-selector"
        >
          <Sparkles className="h-4 w-4" style={{ color }} />
          <span>{selectedVoice.name}</span>
        </button>
        
        <button
          onClick={handleClose}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white transition-colors"
          data-testid="voice-close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {showVoices && (
        <div className="absolute top-14 left-4 bg-zinc-900 rounded-xl p-1.5 border border-white/10 z-20 shadow-xl">
          {VOICES.map(v => (
            <button
              key={v.id}
              onClick={() => { setSelectedVoice(v); setShowVoices(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedVoice.id === v.id ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10"
              }`}
            >
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: v.color }} />
              <span>{v.name}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col items-center justify-center flex-1 w-full max-w-md px-6 z-10">
        <div className="relative mb-8">
          <div 
            className="absolute inset-0 rounded-full blur-2xl transition-all duration-200"
            style={{ 
              background: color,
              opacity: phase === "listening" ? 0.4 + audioLevel * 0.3 : phase === "speaking" ? 0.35 : 0.15,
              transform: `scale(${scale * 1.3})`
            }}
          />
          
          <button
            onClick={handleMicClick}
            disabled={phase === "thinking"}
            className="relative w-28 h-28 rounded-full flex items-center justify-center shadow-xl transition-transform duration-150 border border-white/20 disabled:cursor-wait"
            style={{ 
              background: color,
              transform: `scale(${phase === "listening" ? scale : 1})`,
            }}
            data-testid="voice-main-btn"
          >
            {phase === "thinking" ? (
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: `${i * 100}ms` }} />
                ))}
              </div>
            ) : phase === "listening" ? (
              <Square className="h-8 w-8 text-white" />
            ) : (
              <Mic className="h-10 w-10 text-white" />
            )}
          </button>
        </div>

        <p className="text-white/80 text-lg font-medium mb-4">
          {phase === "idle" ? "Tap to speak" : phase === "listening" ? "Listening..." : phase === "thinking" ? "Thinking..." : "Speaking..."}
        </p>

        {transcript && (
          <div className="w-full mb-3 animate-in fade-in duration-200">
            <p className="text-white/40 text-xs uppercase tracking-wide mb-1 text-center">You</p>
            <p className="text-white/70 text-center">{transcript}</p>
          </div>
        )}

        {streamingText && (
          <div className="w-full animate-in fade-in duration-200">
            <p className="text-white/40 text-xs uppercase tracking-wide mb-1 text-center">Sonic</p>
            <p className="text-white text-center leading-relaxed">{streamingText}</p>
          </div>
        )}
      </div>

      <div className="pb-8 flex items-center gap-4 z-10">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setIsMuted(!isMuted)}
          className="h-12 w-12 rounded-full bg-white/10 hover:bg-white/15 text-white"
          data-testid="voice-mute"
        >
          {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </Button>

        <Button
          size="icon"
          variant="ghost"
          onClick={handleClose}
          className="h-14 w-14 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg"
          data-testid="voice-end"
        >
          <Phone className="h-6 w-6 rotate-[135deg]" />
        </Button>

        <div className="w-12" />
      </div>
    </div>
  );
}
