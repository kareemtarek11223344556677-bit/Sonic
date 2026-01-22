import { type Message } from "@shared/schema";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { format } from "date-fns";
import { Bot, User, FileText, Download } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "flex w-full gap-4 px-4 py-8 group transition-colors duration-300",
        isUser ? "bg-white/50 dark:bg-zinc-950/50" : "bg-black/5 dark:bg-white/5"
      )}
    >
      <div className="mx-auto flex w-full max-w-3xl gap-4 md:gap-6">
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-sm border shadow-sm transition-colors duration-300",
            isUser 
              ? "bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800" 
              : "bg-primary text-primary-foreground border-primary"
          )}
        >
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </div>

        <div className="relative flex-1 overflow-hidden">
          <div className="mb-1 flex items-center gap-2">
            <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              {isUser ? "You" : "AI Assistant"}
            </span>
            {message.createdAt && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {format(new Date(message.createdAt), "h:mm a")}
              </span>
            )}
          </div>
          
          {/* Attachments Display */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {message.attachments.map((file: any, i: number) => (
                <div key={i} className="relative group max-w-xs overflow-hidden rounded-xl border dark:border-zinc-800 bg-white dark:bg-zinc-900">
                  {file.type.startsWith('image/') ? (
                    <div className="aspect-square w-48 md:w-64">
                      <img src={file.url} alt={file.name} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5 text-zinc-500" />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-medium truncate">{file.name}</p>
                        <p className="text-xs text-zinc-500 uppercase">{file.type.split('/')[1]}</p>
                      </div>
                      <a href={file.url} download={file.name} className="h-8 w-8 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-600 transition-colors">
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="prose prose-zinc prose-sm md:prose-base max-w-none dark:prose-invert break-words text-zinc-900 dark:text-zinc-100">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
