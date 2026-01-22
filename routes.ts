import { Express, Request, Response } from "express";
import { speechToText, voiceChatStream } from "./client";
import { storage } from "../../storage";

export function registerAudioRoutes(app: Express) {
  app.post("/api/voice/transcribe", async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated || !req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const audioData = req.body.audio;
      if (!audioData) {
        return res.status(400).json({ message: "No audio data provided" });
      }

      const audioBuffer = Buffer.from(audioData, "base64");
      const transcript = await speechToText(audioBuffer);
      
      res.json({ transcript });
    } catch (error) {
      console.error("Transcription error:", error);
      res.status(500).json({ message: "Failed to transcribe audio" });
    }
  });

  app.post("/api/voice/chat", async (req: any, res: Response) => {
    try {
      if (!req.isAuthenticated || !req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      // Check rate limit before streaming
      const rateLimitStatus = await storage.getRateLimitStatus(userId);
      const now = new Date();
      
      if (rateLimitStatus) {
        const resetAt = rateLimitStatus.rateLimitResetAt;
        if (resetAt && now < resetAt && rateLimitStatus.messageCount >= 15) {
          return res.status(429).json({ 
            message: "Rate limit exceeded. Please wait before sending more messages.",
            resetAt: resetAt.toISOString(),
            messagesRemaining: 0
          });
        }
      }

      const { audio, conversationHistory, voice } = req.body;
      if (!audio) {
        return res.status(400).json({ message: "No audio data provided" });
      }

      const audioBuffer = Buffer.from(audio, "base64");
      
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      let userTranscript = "";
      let assistantText = "";

      for await (const chunk of voiceChatStream(audioBuffer, conversationHistory || [], voice || "alloy")) {
        if (chunk.type === "transcript") {
          userTranscript = chunk.data;
          res.write(`data: ${JSON.stringify({ type: "transcript", data: chunk.data })}\n\n`);
        } else if (chunk.type === "text") {
          assistantText += chunk.data;
          res.write(`data: ${JSON.stringify({ type: "text", data: chunk.data })}\n\n`);
        } else if (chunk.type === "audio") {
          res.write(`data: ${JSON.stringify({ type: "audio", data: chunk.data })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ type: "done", userTranscript, assistantText })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Voice chat error:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process voice chat" });
      } else {
        res.write(`data: ${JSON.stringify({ type: "error", message: "Voice chat failed" })}\n\n`);
        res.end();
      }
    }
  });
}
