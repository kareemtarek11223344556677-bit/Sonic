import { useEffect, useRef, useState } from "react";
import { useChatHistory, useSendMessage, useClearChat, useRateLimit } from "@/hooks/use-chat";
import { useAuth } from "@/hooks/use-auth";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { TypingIndicator } from "@/components/TypingIndicator";
import { ThemeToggle } from "@/components/ThemeToggle";
import { VoiceMode } from "@/components/VoiceMode";
import { AlertCircle, LogIn, Trash2, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

const backgrounds: Record<string, string> = {
  "default": "bg-zinc-50 dark:bg-zinc-900",
  "gradient-blue": "bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-950",
  "gradient-purple": "bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-950 dark:to-pink-950",
  "gradient-green": "bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950 dark:to-emerald-950",
  "gradient-orange": "bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-950 dark:to-amber-950",
  "gradient-gray": "bg-gradient-to-br from-gray-100 to-slate-200 dark:from-gray-900 dark:to-slate-900",
};

export default function Home() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { data: messages, isLoading: chatLoading, isError, refetch } = useChatHistory();
  const { mutate: sendMessage, isPending } = useSendMessage();
  const { mutate: clearChat, isPending: isClearing } = useClearChat();
  const { data: rateLimit } = useRateLimit();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [chatBg, setChatBg] = useState("default");
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const savedBg = localStorage.getItem("sonic-chat-background") || "default";
    setChatBg(savedBg);

    const handleStorage = () => {
      setChatBg(localStorage.getItem("sonic-chat-background") || "default");
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isPending]);

  const handleSend = (content: string, attachments?: any[]) => {
    sendMessage({ content, attachments });
  };

  const handleVoiceMessage = async (userTranscript: string, assistantText: string) => {
    // Save both user transcript and assistant response to chat history
    if (userTranscript && assistantText) {
      try {
        const response = await fetch("/api/voice/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ userTranscript, assistantText }),
        });
        
        if (response.status === 429) {
          const data = await response.json();
          toast({
            variant: "destructive",
            title: "Rate Limit Exceeded",
            description: data.message || "Please wait before sending more messages.",
          });
          // Refresh rate limit status
          queryClient.invalidateQueries({ queryKey: ["/api/rate-limit"] });
          return;
        }
        
        if (!response.ok) {
          throw new Error("Failed to save voice message");
        }
        
        // Refetch messages to show the new conversation
        refetch();
        // Also refresh rate limit status
        queryClient.invalidateQueries({ queryKey: ["/api/rate-limit"] });
      } catch (error) {
        console.error("Failed to save voice message:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to save voice conversation to history.",
        });
      }
    }
  };

  // Build conversation history for voice context
  const conversationHistory = messages?.slice(-10).map(msg => ({
    role: msg.role,
    content: msg.content
  })) || [];

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  if (authLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-white dark:bg-zinc-950 transition-colors duration-300">
        <div className="animate-pulse text-center">
          <div className="h-12 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-full mx-auto mb-4"></div>
          <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4 transition-colors duration-300">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mb-8 rounded-3xl bg-white dark:bg-zinc-900 p-10 shadow-2xl border border-zinc-100 dark:border-zinc-800 max-w-md w-full text-center">
          <div className="mx-auto mb-8 flex h-28 w-28 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-xl shadow-primary/20 overflow-hidden">
            <img src="/favicon.png" alt="Sonic 1.0 Logo" className="h-full w-full object-cover scale-110" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">Welcome to Sonic 1.0</h1>
          <p className="text-zinc-500 mb-8 text-sm">
            Sign in with your Replit account to access your private chat history and start your AI-powered journey.
          </p>
          <Button 
            onClick={handleLogin} 
            className="w-full py-6 text-lg font-semibold gap-2 no-default-hover-elevate"
            size="lg"
          >
            <LogIn className="h-5 w-5" />
            Sign in
          </Button>
          <p className="mt-4 text-xs text-zinc-400">
            Secure, device-to-device private chat experience.
          </p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-zinc-950 p-4">
        <div className="rounded-full bg-destructive/10 p-4 text-destructive">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-semibold">Failed to load chat</h2>
        <p className="text-muted-foreground text-center max-sm">
          Something went wrong while connecting to the server. Please try again.
        </p>
        <Button onClick={() => refetch()} variant="outline">
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-950 transition-colors duration-300">
      {/* Top Bar with user info */}
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary p-0 text-primary-foreground shadow-sm overflow-hidden">
            <img src="/favicon.png" alt="Sonic 1.0 Logo" className="h-7 w-7 object-cover scale-110" />
          </div>
          <h1 className="font-semibold text-sm tracking-tight">Sonic 1.0</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVoiceModeOpen(true)}
            className="gap-2 rounded-full text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            data-testid="button-voice-mode"
          >
            <Headphones className="h-4 w-4" />
            <span className="hidden sm:inline text-xs font-medium">Voice</span>
          </Button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700">
              {user?.profileImageUrl ? (
                <img src={user.profileImageUrl} alt={user.firstName || "User"} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-xs font-bold text-zinc-400 dark:text-zinc-500">
                  {user?.firstName?.[0] || "U"}
                </div>
              )}
            </div>
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hidden sm:inline">{user?.firstName || "Account"}</span>
          </div>
          {messages && messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (confirm("Are you sure you want to clear the entire chat history?")) {
                  clearChat();
                }
              }}
              disabled={isClearing}
              className="h-8 w-8 rounded-full text-zinc-400 hover:text-destructive dark:hover:text-destructive hover:bg-destructive/10"
              title="Clear Chat"
              data-testid="button-clear-chat"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <main className={`relative flex-1 overflow-hidden ${backgrounds[chatBg] || backgrounds["default"]}`}>
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto scroll-smooth pb-32"
        >
          {chatLoading ? (
            <div className="flex h-full items-center justify-center p-8">
              <div className="animate-pulse space-y-4 text-center">
                <div className="h-12 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-full mx-auto mb-4"></div>
                <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded mx-auto"></div>
              </div>
            </div>
          ) : messages && messages.length > 0 ? (
            <div className="flex flex-col min-h-full">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isPending && <TypingIndicator />}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="mb-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900 p-8 shadow-sm border border-zinc-100 dark:border-zinc-800">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 overflow-hidden">
                  <img src="/favicon.png" alt="Sonic 1.0 Logo" className="h-full w-full object-cover scale-110" />
                </div>
                <h2 className="mb-2 text-xl font-semibold dark:text-zinc-100">Hello, {user?.firstName || "there"}!</h2>
                <p className="max-w-xs text-sm text-muted-foreground dark:text-zinc-400">
                  Your chat history is private and synced across all your devices.
                </p>
              </div>
              
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-w-2xl w-full">
                {["Explain quantum computing", "Write a python script", "Draft a professional email", "Tell me a joke"].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => handleSend(suggestion)}
                    className="rounded-lg border bg-white dark:bg-zinc-900 dark:border-zinc-800 px-4 py-3 text-left text-sm text-zinc-600 dark:text-zinc-300 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700"
                    data-testid={`button-suggestion-${suggestion.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    "{suggestion}"
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Floating Input Area */}
        <div className="absolute bottom-0 left-0 right-0 pt-10 pb-2">
          <ChatInput 
            onSend={handleSend}
            onVoiceMessage={handleVoiceMessage}
            conversationHistory={conversationHistory}
            disabled={isPending} 
            messagesRemaining={rateLimit?.messagesRemaining ?? 15}
            resetAt={rateLimit?.resetAt ?? null}
          />
        </div>
      </main>

      <VoiceMode
        isOpen={voiceModeOpen}
        onClose={() => setVoiceModeOpen(false)}
        onComplete={handleVoiceMessage}
        conversationHistory={conversationHistory}
      />
    </div>
  );
}
