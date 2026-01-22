import { useState, useRef, useEffect } from "react";
import { SendHorizontal, Loader2, X, FileText, Paperclip, Clock, Mic, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useVoiceRecorder, useVoiceStream } from "@/replit_integrations/audio";
import { useToast } from "@/hooks/use-toast";

interface Attachment {
  url: string;
  type: string;
  name: string;
}

interface ChatInputProps {
  onSend: (message: string, attachments?: Attachment[]) => void;
  onVoiceMessage?: (userTranscript: string, assistantText: string) => void;
  conversationHistory?: Array<{ role: string; content: string }>;
  disabled?: boolean;
  messagesRemaining?: number;
  resetAt?: string | null;
}

function formatTimeRemaining(resetAt: string): string {
  const reset = new Date(resetAt).getTime();
  const now = Date.now();
  const diff = reset - now;
  
  if (diff <= 0) return "now";
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function ChatInput({ onSend, onVoiceMessage, conversationHistory = [], disabled, messagesRemaining = 15, resetAt }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  
  const isRateLimited = messagesRemaining === 0 && resetAt !== null;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const voiceRecorder = useVoiceRecorder();
  const voiceStream = useVoiceStream({
    onComplete: (userTranscript, assistantText) => {
      onVoiceMessage?.(userTranscript, assistantText);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Voice Error",
        description: error || "Failed to process voice chat",
      });
    },
  });

  // Show toast for voice recorder errors
  useEffect(() => {
    if (voiceRecorder.error) {
      toast({
        variant: "destructive",
        title: "Microphone Error",
        description: voiceRecorder.error,
      });
    }
  }, [voiceRecorder.error, toast]);

  const handleVoiceToggle = async () => {
    if (voiceRecorder.isRecording) {
      const blob = await voiceRecorder.stopRecording();
      if (blob) {
        voiceStream.streamVoiceResponse(blob, conversationHistory);
      }
    } else {
      await voiceRecorder.startRecording();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && attachments.length === 0) || disabled || isUploading || isRateLimited) return;
    
    onSend(input, attachments);
    setInput("");
    setAttachments([]);
    
    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newAttachments: Attachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();

      const attachment = await new Promise<Attachment>((resolve) => {
        reader.onloadend = () => {
          resolve({
            url: reader.result as string,
            type: file.type,
            name: file.name,
          });
        };
        reader.readAsDataURL(file);
      });

      newAttachments.push(attachment);
    }

    setAttachments((prev) => [...prev, ...newAttachments]);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="flex flex-col w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-zinc-100/50 dark:shadow-none rounded-2xl focus-within:ring-2 focus-within:ring-primary/10 focus-within:border-primary/50 transition-all duration-200 overflow-hidden">
        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 border-b dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
            {attachments.map((file, i) => (
              <div key={i} className="relative group rounded-xl border dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2 pr-8 flex items-center gap-2 max-w-[200px] animate-in fade-in zoom-in duration-200">
                {file.type.startsWith('image/') ? (
                  <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 border dark:border-zinc-700">
                    <img src={file.url} alt={file.name} className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4 text-zinc-500" />
                  </div>
                )}
                <span className="text-xs truncate font-medium">{file.name}</span>
                <button
                  onClick={() => removeAttachment(i)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-400 hover:text-destructive transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="relative flex items-end w-full p-2 gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            multiple
          />
          
          <div className="pb-1 pl-1 flex gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || isUploading}
                    className="h-10 w-10 shrink-0 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all active:scale-95 shadow-sm"
                  >
                    <Paperclip className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  Upload images or files
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={handleVoiceToggle}
                    disabled={disabled || isRateLimited || voiceStream.isStreaming}
                    className={`
                      h-10 w-10 shrink-0 rounded-xl transition-all active:scale-95 shadow-sm
                      ${voiceRecorder.isRecording
                        ? 'bg-red-500 text-white animate-pulse hover:bg-red-600'
                        : voiceStream.isStreaming
                          ? 'bg-blue-500 text-white animate-pulse'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }
                    `}
                    data-testid="button-voice-input"
                  >
                    {voiceRecorder.isRecording ? (
                      <Square className="h-4 w-4" />
                    ) : voiceStream.isStreaming ? (
                      <Volume2 className="h-5 w-5" />
                    ) : (
                      <Mic className="h-5 w-5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {voiceRecorder.isRecording 
                    ? "Stop recording" 
                    : voiceStream.isStreaming 
                      ? "AI is responding..."
                      : "Voice input"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isRateLimited ? "Message limit reached. Please wait..." : "Message Sonic 1.0..."}
            disabled={disabled || isRateLimited}
            className="w-full max-h-[200px] bg-transparent border-none focus:ring-0 resize-none py-3 px-1 min-h-[48px] text-sm md:text-base text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            rows={1}
            data-testid="input-chat-message"
          />
          
          <div className="pb-1 pr-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    onClick={() => handleSubmit()}
                    disabled={(!input.trim() && attachments.length === 0) || disabled || isUploading || isRateLimited}
                    className={`
                      h-10 w-10 rounded-xl transition-all duration-200 active:scale-95
                      ${(!input.trim() && attachments.length === 0) || disabled || isUploading || isRateLimited
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600' 
                        : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20'}
                    `}
                    data-testid="button-send-message"
                  >
                    {disabled || isUploading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <SendHorizontal className="h-5 w-5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  Send message
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-col items-center gap-1">
        {/* Rate limit indicator */}
        <div className="flex items-center gap-2 text-[10px] sm:text-xs">
          {messagesRemaining === 0 && resetAt ? (
            <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
              <Clock className="h-3 w-3" />
              <span>Limit reached. Resets in {formatTimeRemaining(resetAt)}</span>
            </div>
          ) : (
            <span className="text-zinc-400 dark:text-zinc-500" data-testid="text-messages-remaining">
              {messagesRemaining} message{messagesRemaining !== 1 ? 's' : ''} remaining
              {resetAt && ` (resets in ${formatTimeRemaining(resetAt)})`}
            </span>
          )}
        </div>
        <p className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-medium tracking-wide">
          SONIC 1.0 MAY PROVIDE INACCURATE INFO. VERIFY IMPORTANT DETAILS.
        </p>
      </div>
    </div>
  );
}
