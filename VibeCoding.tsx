import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Copy, Check, Download, Loader2, Trash2, Bot, User, Play, X,
  RotateCw, Monitor, Tablet, Smartphone, Sun, Moon, 
  Sparkles, Undo2, Code, ChevronRight
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const frameworks = [
  { id: "react", name: "React", ext: "tsx", color: "#61dafb", previewable: true },
  { id: "html", name: "HTML", ext: "html", color: "#e34c26", previewable: true },
  { id: "node", name: "Node.js", ext: "js", color: "#68a063", previewable: false },
  { id: "python", name: "Python", ext: "py", color: "#3572A5", previewable: false },
  { id: "sql", name: "SQL", ext: "sql", color: "#f29111", previewable: false },
];

type Message = { 
  id: string; 
  role: "user" | "assistant"; 
  content: string; 
  code?: string; 
  framework?: string; 
  thinking?: boolean;
};

// Simple intent detection
const detectIntent = (input: string, hasExistingCode: boolean): { 
  intent: string; 
  enhancedPrompt: string;
} => {
  const lower = input.toLowerCase();
  
  const patterns: { regex: RegExp; intent: string; enhance: (m: RegExpMatchArray) => string }[] = [
    { regex: /^(build|create|make|design|generate|write)\s+(.+)/i, intent: "create", enhance: m => `Create a complete, production-ready ${m[2]} with modern design, dark mode support, responsive layout, loading states, and error handling.` },
    { regex: /^(add|include|insert)\s+(.+)/i, intent: "add", enhance: m => `Add ${m[2]} to the existing code. Preserve all current functionality.` },
    { regex: /^(fix|debug|repair)\s+(.+)/i, intent: "fix", enhance: m => `Fix the ${m[2]} issue with proper error handling.` },
    { regex: /^(change|modify|update)\s+(.+)/i, intent: "modify", enhance: m => `Modify ${m[2]} in the existing code.` },
    { regex: /^(improve|enhance|polish)/i, intent: "improve", enhance: () => `Improve the code with better design and UX.` },
    { regex: /^(style|beautify)/i, intent: "style", enhance: () => `Restyle with modern aesthetics.` },
  ];

  for (const p of patterns) {
    const match = input.match(p.regex);
    if (match) return { intent: p.intent, enhancedPrompt: p.enhance(match) };
  }

  if (hasExistingCode) {
    return { intent: "modify", enhancedPrompt: `${input} - Apply to existing code.` };
  }
  
  return { intent: "create", enhancedPrompt: `Create: ${input}. Production-ready with dark mode, responsive, loading states.` };
};

const starters = [
  "Build a pricing page with 3 tiers",
  "Create a login form with validation", 
  "Design a dashboard with stats cards",
  "Build a todo list with local storage",
];

export default function VibeCoding() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingCode, setStreamingCode] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [framework, setFramework] = useState("react");
  const [showPreview, setShowPreview] = useState(false);
  const [previewCode, setPreviewCode] = useState("");
  const [device, setDevice] = useState("desktop");
  const [previewKey, setPreviewKey] = useState(0);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [history, setHistory] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, streamingCode]);

  const streamCode = useCallback((code: string, msgId: string) => {
    setIsStreaming(true);
    setStreamingCode("");
    let i = 0;
    const speed = 60;
    const run = setInterval(() => {
      if (i < code.length) {
        setStreamingCode(p => p + code.slice(i, i + speed));
        i += speed;
      } else {
        clearInterval(run);
        setIsStreaming(false);
        setStreamingCode("");
        setMessages(m => m.map(x => x.id === msgId ? { ...x, code, thinking: false } : x));
        setHistory(h => [...h, code]);
      }
    }, 1);
    return () => clearInterval(run);
  }, []);

  const generate = async (text?: string, isAction?: boolean) => {
    const input = text || prompt;
    if (!input.trim() || isGenerating) return;
    
    const hasExistingCode = messages.some(m => m.code);
    const { intent, enhancedPrompt } = detectIntent(input, hasExistingCode || !!isAction);
    
    const userMsg: Message = { id: Date.now().toString(), role: "user", content: input };
    const asstId = (Date.now() + 1).toString();
    const asstMsg: Message = { id: asstId, role: "assistant", content: "", framework, thinking: true };
    
    setMessages(m => [...m, userMsg, asstMsg]);
    setPrompt("");
    setIsGenerating(true);
    
    const lastCode = messages.filter(m => m.code).slice(-1)[0]?.code;
    let finalPrompt = enhancedPrompt;
    if (lastCode && (isAction || intent !== "create")) {
      finalPrompt = `${enhancedPrompt}\n\nExisting code:\n\`\`\`\n${lastCode}\n\`\`\``;
    }
    
    try {
      const res = await fetch("/api/vibe-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: finalPrompt, framework, history: messages.slice(-6), intent }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages(m => m.map(x => x.id === asstId ? { ...x, content: "", thinking: false } : x));
      streamCode(data.code, asstId);
    } catch {
      setMessages(m => m.map(x => x.id === asstId ? { ...x, content: "Failed to generate. Try again.", thinking: false } : x));
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const undo = () => {
    if (history.length < 2) return;
    const prev = history[history.length - 2];
    const last = [...messages].reverse().find(m => m.code);
    if (last) {
      setMessages(m => m.map(x => x.id === last.id ? { ...x, code: prev } : x));
      setHistory(h => h.slice(0, -1));
    }
  };

  const copy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const download = (code: string, fw: string) => {
    const ext = frameworks.find(f => f.id === fw)?.ext || "txt";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    a.download = `code.${ext}`;
    a.click();
  };

  const preview = (code: string) => {
    setPreviewCode(code);
    setShowPreview(true);
    setPreviewKey(k => k + 1);
  };

  const fw = frameworks.find(f => f.id === framework);
  const hasCode = messages.some(m => m.code);
  const deviceW: Record<string, string> = { desktop: "100%", tablet: "768px", mobile: "375px" };

  const html = useMemo(() => {
    if (!previewCode) return "";
    const clean = previewCode.replace(/```[\w]*\n?|```/g, '').trim().replace(/className=/g, 'class=');
    const bg = theme === "dark" ? "#0f172a" : "#fff";
    const txt = theme === "dark" ? "#f1f5f9" : "#1e293b";
    return `<!DOCTYPE html><html class="${theme}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="https://cdn.tailwindcss.com"></script><script>tailwind.config={darkMode:'class'}</script><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><style>*{font-family:Inter,system-ui,sans-serif}body{margin:0;padding:20px;background:${bg};color:${txt}}</style></head><body class="${theme}">${clean}</body></html>`;
  }, [previewCode, previewKey, theme]);

  const streamingId = isStreaming ? messages[messages.length - 1]?.id : null;

  return (
    <div className="flex h-full bg-white dark:bg-zinc-950">
      <div className={`flex-1 flex flex-col ${showPreview ? 'w-1/2' : ''}`}>
        {/* Minimal Header */}
        <header className="h-12 px-4 border-b border-zinc-100 dark:border-zinc-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Code className="h-5 w-5 text-zinc-400" />
            <span className="font-medium text-sm text-zinc-600 dark:text-zinc-400">Vibe Coder</span>
          </div>
          
          <div className="flex items-center gap-1">
            {hasCode && history.length > 1 && (
              <button onClick={undo} className="p-2 text-zinc-400 hover:text-zinc-600 transition-colors" title="Undo" data-testid="btn-undo">
                <Undo2 className="h-4 w-4" />
              </button>
            )}
            {messages.length > 0 && (
              <button onClick={() => { setMessages([]); setHistory([]); }} className="p-2 text-zinc-400 hover:text-zinc-600 transition-colors" data-testid="btn-clear">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-auto">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-4">
              <div className="max-w-md w-full">
                <h1 className="text-xl font-semibold text-zinc-900 dark:text-white mb-1 text-center">What do you want to build?</h1>
                <p className="text-sm text-zinc-500 mb-6 text-center">Describe your component and I'll generate production-ready code.</p>
                
                <div className="space-y-2">
                  {starters.map((s, i) => (
                    <button key={i} onClick={() => { setPrompt(s); inputRef.current?.focus(); }} className="w-full flex items-center justify-between p-3 text-left text-sm text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors group" data-testid={`starter-${i}`}>
                      <span>{s}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-6 px-4 space-y-6">
              {messages.map(msg => (
                <div key={msg.id} className="space-y-3">
                  {msg.role === "user" && (
                    <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="h-3.5 w-3.5 text-zinc-500" />
                      </div>
                      <p className="text-sm text-zinc-900 dark:text-white pt-0.5">{msg.content}</p>
                    </div>
                  )}
                  
                  {msg.role === "assistant" && (
                    <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-zinc-900 dark:bg-white flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="h-3.5 w-3.5 text-white dark:text-zinc-900" />
                      </div>
                      <div className="flex-1 min-w-0">
                        {msg.thinking && (
                          <div className="flex items-center gap-2 text-sm text-zinc-500">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Generating...</span>
                          </div>
                        )}
                        {msg.content && !msg.thinking && !msg.code && (
                          <p className="text-sm text-zinc-500">{msg.content}</p>
                        )}
                        {(msg.code || streamingId === msg.id) && (
                          <div className="rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950">
                            <div className="flex items-center justify-between px-3 py-2 bg-zinc-900 border-b border-zinc-800">
                              <span className="text-xs text-zinc-500 font-mono">code.{fw?.ext}</span>
                              {!isStreaming && msg.code && (
                                <div className="flex gap-1">
                                  <button onClick={() => copy(msg.code!, msg.id)} className={`p-1.5 rounded ${copied === msg.id ? 'text-green-400' : 'text-zinc-500 hover:text-white'} transition-colors`} data-testid={`copy-${msg.id}`}>
                                    {copied === msg.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                  </button>
                                  <button onClick={() => download(msg.code!, msg.framework!)} className="p-1.5 text-zinc-500 hover:text-white rounded transition-colors" data-testid={`dl-${msg.id}`}>
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                  {fw?.previewable && (
                                    <button onClick={() => preview(msg.code!)} className="p-1.5 text-zinc-500 hover:text-white rounded transition-colors" data-testid={`preview-${msg.id}`}>
                                      <Play className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                            <pre className="p-4 overflow-auto max-h-[500px] text-[13px] text-zinc-300 font-mono leading-relaxed" data-testid="code-block">
                              {streamingId === msg.id ? streamingCode : msg.code}
                              {streamingId === msg.id && <span className="inline-block w-2 h-4 bg-zinc-400 animate-pulse ml-0.5" />}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-zinc-100 dark:border-zinc-900 p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-2 mb-3">
              {frameworks.map(f => (
                <button key={f.id} onClick={() => setFramework(f.id)} className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${framework === f.id ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`} data-testid={`fw-${f.id}`}>
                  {f.name}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Textarea
                ref={inputRef}
                placeholder="Describe what you want to build..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); generate(); } }}
                className="min-h-[44px] max-h-32 resize-none text-sm rounded-lg border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:border-zinc-400 focus:ring-0"
                rows={1}
                data-testid="prompt-input"
              />
              <Button onClick={() => generate()} disabled={!prompt.trim() || isGenerating} className="h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900" data-testid="btn-generate">
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Panel */}
      {showPreview && (
        <div className="w-1/2 flex flex-col bg-zinc-100 dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800">
          <div className="h-10 px-3 bg-white dark:bg-zinc-950 flex items-center justify-between shrink-0 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-1">
              {(["desktop", "tablet", "mobile"] as const).map(d => {
                const I = { desktop: Monitor, tablet: Tablet, mobile: Smartphone }[d];
                return (
                  <button key={d} onClick={() => setDevice(d)} className={`p-1.5 rounded ${device === d ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white' : 'text-zinc-400 hover:text-zinc-600'} transition-colors`} data-testid={`device-${d}`}>
                    <I className="h-4 w-4" />
                  </button>
                );
              })}
              <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />
              <button onClick={() => setTheme(t => t === "light" ? "dark" : "light")} className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded transition-colors" data-testid="theme-toggle">
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
              <button onClick={() => setPreviewKey(k => k + 1)} className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded transition-colors" data-testid="refresh">
                <RotateCw className="h-4 w-4" />
              </button>
            </div>
            <button onClick={() => setShowPreview(false)} className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded transition-colors" data-testid="close-preview">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 p-4 overflow-auto">
            <div className="h-full mx-auto transition-all" style={{ maxWidth: deviceW[device] }}>
              <iframe key={previewKey} srcDoc={html} className="w-full h-full bg-white rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-700" title="Preview" sandbox="allow-scripts" data-testid="preview-frame" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
