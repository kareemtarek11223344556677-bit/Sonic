import { useCallback, useState, useRef, useEffect } from "react";
import { useAudioPlayback } from "./useAudioPlayback";

interface VoiceStreamOptions {
  onUserTranscript?: (text: string) => void;
  onTextChunk?: (text: string) => void;
  onComplete?: (userTranscript: string, assistantText: string) => void;
  onError?: (error: string) => void;
}

export function useVoiceStream(options: VoiceStreamOptions = {}) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const optionsRef = useRef(options);
  const { pushAudio, stopPlayback, isPlaying } = useAudioPlayback();

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const streamVoiceResponse = useCallback(async (
    audioBlob: Blob,
    conversationHistory: Array<{ role: string; content: string }> = [],
    voice: string = "alloy"
  ) => {
    setIsStreaming(true);
    setTranscript("");
    setResponse("");
    stopPlayback();

    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const base64Audio = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );

      abortControllerRef.current = new AbortController();

      const res = await fetch("/api/voice/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio: base64Audio,
          conversationHistory,
          voice,
        }),
        signal: abortControllerRef.current.signal,
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 429) {
          const data = await res.json();
          optionsRef.current.onError?.(data.message || "Rate limit exceeded. Please wait before sending more messages.");
          return;
        }
        throw new Error("Voice chat request failed");
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let userTranscript = "";
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === "transcript") {
                userTranscript = data.data;
                setTranscript(data.data);
                optionsRef.current.onUserTranscript?.(data.data);
              } else if (data.type === "text") {
                assistantText += data.data;
                setResponse(assistantText);
                optionsRef.current.onTextChunk?.(data.data);
              } else if (data.type === "audio") {
                pushAudio(data.data);
              } else if (data.type === "done") {
                optionsRef.current.onComplete?.(data.userTranscript, data.assistantText);
              }
            } catch (e) {
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("Voice stream error:", err);
        optionsRef.current.onError?.(err.message || "Voice chat failed");
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [pushAudio, stopPlayback]);

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
    stopPlayback();
    setIsStreaming(false);
  }, [stopPlayback]);

  return {
    isStreaming,
    isPlaying,
    transcript,
    response,
    streamVoiceResponse,
    cancel,
  };
}
