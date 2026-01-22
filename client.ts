import OpenAI from "openai";
import { spawn } from "child_process";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

async function ensureCompatibleFormat(audioBuffer: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-i", "pipe:0",
      "-ar", "16000",
      "-ac", "1",
      "-acodec", "pcm_s16le",
      "-f", "wav",
      "-fflags", "+fastseek+genpts",
      "-flags", "low_delay",
      "-threads", "4",
      "-preset", "ultrafast",
      "pipe:1"
    ], { stdio: ["pipe", "pipe", "ignore"] });

    const chunks: Buffer[] = [];
    
    ffmpeg.stdout.on("data", (chunk) => chunks.push(chunk));
    
    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(Buffer.concat(chunks));
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    ffmpeg.on("error", reject);
    ffmpeg.stdin.write(audioBuffer);
    ffmpeg.stdin.end();
  });
}

export async function speechToText(audioBuffer: Buffer): Promise<string> {
  const wavBuffer = await ensureCompatibleFormat(audioBuffer);
  const file = new File([wavBuffer], "audio.wav", { type: "audio/wav" });
  
  const transcription = await openai.audio.transcriptions.create({
    file,
    model: "whisper-1",
    response_format: "json",
  });
  
  return transcription.text;
}

export async function* voiceChatStream(
  audioBuffer: Buffer,
  conversationHistory: Array<{ role: string; content: string }>,
  voice: string = "alloy"
): AsyncGenerator<{ type: "text" | "audio" | "transcript"; data: string }> {
  const wavBuffer = await ensureCompatibleFormat(audioBuffer);
  const audioBase64 = wavBuffer.toString("base64");

  let systemPrompt = "You are a helpful, friendly AI assistant. Keep responses brief and conversational - like a natural voice chat. Be concise.";
  
  if (conversationHistory.length > 0) {
    const recent = conversationHistory.slice(-4);
    const context = recent
      .map(m => `${m.role === "user" ? "User" : "You"}: ${m.content.slice(0, 150)}`)
      .join("\n");
    systemPrompt = `You are a helpful, friendly AI assistant in a voice conversation. Recent context:\n${context}\n\nRespond briefly and naturally.`;
  }

  const response = await openai.chat.completions.create({
    model: "gpt-audio-mini",
    modalities: ["text", "audio"],
    audio: { voice: voice as any, format: "pcm16" },
    messages: [
      { role: "system", content: systemPrompt },
      { 
        role: "user", 
        content: [
          { 
            type: "input_audio", 
            input_audio: { data: audioBase64, format: "wav" } 
          }
        ] 
      },
    ],
    stream: true,
    stream_options: { include_usage: false },
  });

  let transcriptSent = false;
  let textBuffer = "";
  
  for await (const chunk of response) {
    if (!chunk.choices?.[0]?.delta) continue;
    const delta = chunk.choices[0].delta as any;
    
    if (delta.audio?.transcript && !transcriptSent) {
      yield { type: "transcript", data: delta.audio.transcript };
      transcriptSent = true;
    }
    
    if (delta.content) {
      textBuffer += delta.content;
      yield { type: "text", data: delta.content };
    }
    
    if (delta.audio?.data) {
      yield { type: "audio", data: delta.audio.data };
    }
  }
  
  if (!transcriptSent) {
    yield { type: "transcript", data: textBuffer || "Voice input" };
  }
}

export { openai };
