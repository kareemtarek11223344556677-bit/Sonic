import { useRef, useCallback, useState } from "react";

export function useAudioPlayback() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const nextPlayTimeRef = useRef(0);
  const isStartedRef = useRef(false);
  const gainNodeRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      gainNodeRef.current = audioContextRef.current.createGain();
      gainNodeRef.current.gain.value = 1;
      gainNodeRef.current.connect(audioContextRef.current.destination);
    }
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  const pushAudio = useCallback((base64Audio: string) => {
    const audioContext = initAudioContext();
    const gainNode = gainNodeRef.current!;

    const binaryString = atob(base64Audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const int16Array = new Int16Array(bytes.buffer);
    const float32Array = new Float32Array(int16Array.length);
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768;
    }

    const audioBuffer = audioContext.createBuffer(1, float32Array.length, 24000);
    audioBuffer.copyToChannel(float32Array, 0);

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(gainNode);
    
    activeSourcesRef.current.push(source);

    const currentTime = audioContext.currentTime;
    
    if (!isStartedRef.current) {
      isStartedRef.current = true;
      nextPlayTimeRef.current = currentTime + 0.02;
      setIsPlaying(true);
    }

    const startTime = Math.max(nextPlayTimeRef.current, currentTime);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + audioBuffer.duration;

    source.onended = () => {
      const idx = activeSourcesRef.current.indexOf(source);
      if (idx > -1) activeSourcesRef.current.splice(idx, 1);
      
      if (activeSourcesRef.current.length === 0) {
        setTimeout(() => {
          if (activeSourcesRef.current.length === 0) {
            setIsPlaying(false);
            isStartedRef.current = false;
          }
        }, 100);
      }
    };
  }, [initAudioContext]);

  const stopPlayback = useCallback(() => {
    activeSourcesRef.current.forEach(source => {
      try { source.stop(); } catch {}
    });
    activeSourcesRef.current = [];
    isStartedRef.current = false;
    nextPlayTimeRef.current = 0;
    setIsPlaying(false);
  }, []);

  return {
    isPlaying,
    pushAudio,
    stopPlayback,
    initAudioContext,
  };
}
